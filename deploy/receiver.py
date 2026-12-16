#!/usr/bin/env python3
"""One Compose project per host. Installed locally by an administrator, never from CI."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

STATE = Path('/var/lib/integration-release')
TAG = r'ci-[0-9a-f]{40}-[0-9]+-[0-9]+'
SERVICES = ('api', 'web')


def parse(command, allowed):
    match = re.fullmatch(r'deploy (api|web) (' + TAG + r') ([a-f0-9]{64})', command)
    if not match or match[1] != allowed:
        raise ValueError('Invalid deployment request')
    return match.groups()


def receive(source, target, digest, image):
    h = hashlib.sha256()
    remaining = 512 * 1024**2
    with target.open('xb') as out:
        while True:
            chunk = source.read(1024**2)
            if not chunk:
                break
            remaining -= len(chunk)
            if remaining < 0:
                raise ValueError('Archive exceeds 512 MiB')
            h.update(chunk)
            out.write(chunk)
    if h.hexdigest() != digest:
        raise ValueError('Archive checksum mismatch')
    with tarfile.open(target, 'r:gz') as archive:
        manifest = json.load(archive.extractfile('manifest.json'))
        if len(manifest) != 1 or manifest[0]['RepoTags'] != [image]:
            raise ValueError('Unexpected Docker archive tag')


def run(*args, quiet=False, timeout=360):
    result = subprocess.run(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, timeout=timeout, text=True)
    if result.returncode:
        if quiet:
            return ''
        # Compose diagnostics can expose environment values. Keep them off CI logs.
        raise RuntimeError('Docker command failed: ' + ' '.join(str(a) for a in args[:2]))
    return result.stdout.strip()


def atomic(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        temp = Path(f.name)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    try:
        if path.exists():
            stat = path.stat()
            os.chmod(temp, stat.st_mode & 0o777)
            if hasattr(os, 'chown'):
                os.chown(temp, stat.st_uid, stat.st_gid)
        os.replace(temp, path)
    finally:
        if temp.exists():
            temp.unlink()


def rewrite(content, service, old, new):
    # Require one literal image line. Never serialize interpolated Compose secrets.
    pattern = rb"""(?m)^([ \t]+image:[ \t]*)(['"]?)""" + re.escape(old.encode()) + rb"""\2([ \t]*(?:#[^\r\n]*)?\r?)$"""
    if not old.startswith('bt-integration-' + service + ':') or not new.startswith('bt-integration-' + service + ':'):
        raise ValueError('Unexpected repository')
    data, n = re.subn(pattern, lambda m: m[1]+m[2]+new.encode()+m[2]+m[3], content)
    if n != 1:
        raise ValueError('Expected exactly one literal image line for ' + service)
    return data


class Project:
    def __init__(self, path, name):
        self.path = Path(path).resolve(strict=True)
        self.name = name

    def compose(self, *args):
        return run('docker', 'compose', '-p', self.name, '-f', str(self.path), *args)

    def images(self):
        config = json.loads(self.compose('config', '--format', 'json'))
        return {s: config['services'][s]['image'] for s in SERVICES}

    def running(self, service):
        return self.compose('ps', '-a', '-q', service)

    def check(self, services):
        for s in services:
            cid = self.running(s)
            if not cid or run('docker', 'inspect', '-f', '{{.State.Health.Status}}', cid) != 'healthy':
                raise RuntimeError(s + ' is not healthy')
            actual = run('docker', 'inspect', '-f', '{{.Image}}', cid)
            expected = run('docker', 'image', 'inspect', '-f', '{{.Id}}', self.images()[s])
            if actual != expected:
                raise RuntimeError(s + ' image mismatch')

    def start(self, service, bootstrap):
        flags = ['up', '-d', '--wait', '--wait-timeout', '150']
        if not bootstrap:
            flags += ['--no-deps', '--pull', 'never']
        self.compose(*flags, *SERVICES if bootstrap else [service])
        self.check(SERVICES if bootstrap else [service])

    def activate(self, service, image):
        old = self.images()
        original = self.path.read_bytes()
        changed = rewrite(original, service, old[service], image)
        pending = any(v.endswith(':pending') for v in old.values())
        if not pending:
            # Refuse a different project or a manually changed panel configuration.
            for s in SERVICES:
                cid = self.running(s)
                if not cid or run('docker','inspect','-f','{{.Config.Image}}',cid) != old[s]:
                    raise RuntimeError('Running stack differs from Compose; reconcile in panel first')
        if self.path.read_bytes() != original:
            raise RuntimeError('Compose was edited during deployment')
        atomic(self.path, changed)
        try:
            after = self.images()
            if after != {**old, service: image}:
                raise RuntimeError('Compose verification failed')
            if any(v.endswith(':pending') for v in after.values()):
                print('STAGED: waiting for the other service on this new server')
                return
            print('Starting', service, image, flush=True)
            self.start(service, pending)
        except Exception:
            if self.path.read_bytes() != changed:
                raise RuntimeError('Concurrent panel edit; manual check required')
            atomic(self.path, original)
            if not pending:
                print('Health check failed; restoring ' + old[service], flush=True)
                self.start(service, False)
                print('Previous image healthy')
            raise
        print('HEALTHY', after)
        if not pending and old[service] != image:
            atomic(STATE / ('previous-' + service), old[service].encode())


def main():
    import fcntl
    os.umask(0o077)
    config = json.loads((STATE / 'config.json').read_text())
    project = Project(config['file'], config['project'])
    action, service = sys.argv[1:]
    if service not in SERVICES:
        raise ValueError('Invalid service')
    with (STATE / 'lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if action == 'rollback':
            project.activate(service, (STATE / ('previous-' + service)).read_text().strip())
            return
        if action != 'receive':
            raise ValueError('Invalid operation')
        service, tag, digest = parse(os.getenv('SSH_ORIGINAL_COMMAND', ''), service)
        image = 'bt-integration-' + service + ':' + tag
        if shutil.disk_usage(STATE).free < 1024**3:
            raise RuntimeError('Need at least 1 GiB free for staging')
        with tempfile.TemporaryDirectory(dir=STATE) as directory:
            path = Path(directory) / 'image.tar.gz'
            receive(sys.stdin.buffer, path, digest, image)
            run('docker','image','load','-i',str(path))
        rev = run('docker','image','inspect','-f','{{index .Config.Labels "org.opencontainers.image.revision"}}',image)
        if rev != tag.split('-')[1]:
            raise RuntimeError('Source revision mismatch')
        project.activate(service, image)


if __name__ == '__main__':
    main()
