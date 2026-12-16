#!/usr/bin/env python3
"""Run locally on one server as root. Input files are public keys only."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from receiver import Project, SERVICES, STATE, atomic, rewrite


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('compose', type=Path)
    parser.add_argument('--project', default='integrationbt')
    parser.add_argument('--new', action='store_true', help='allow the fresh, pending template')
    parser.add_argument('--web-key', type=Path, required=True)
    parser.add_argument('--api-key', type=Path, required=True)
    args = parser.parse_args()
    if os.geteuid() != 0 or not re.fullmatch('[a-z0-9][a-z0-9_-]*', args.project):
        raise SystemExit('Run as root and specify a valid Compose project')
    os.umask(0o077)
    file = args.compose.resolve(strict=True)
    project = Project(file, args.project)
    images = project.images()
    keys = {}
    for svc, path in [('web', args.web_key), ('api', args.api_key)]:
        public = path.read_text().strip()
        if not re.fullmatch(r'ssh-ed25519 [A-Za-z0-9+/=]+(?: [^\r\n]*)?', public):
            raise SystemExit('Expected one Ed25519 public key per file')
        subprocess.run(['ssh-keygen', '-lf', str(path)], check=True, stdout=subprocess.DEVNULL)
        keys[svc] = public.split()[1]
        rewrite(file.read_bytes(), svc, images[svc], images[svc])
    if keys['web'] == keys['api']:
        raise SystemExit('Use distinct keys for the two repositories')
    if args.new:
        if any(not v.endswith(':pending') for v in images.values()) or project.compose('ps', '-a', '-q'):
            raise SystemExit('Fresh installation requires the pending template and an unused project')
        for kind in ('container', 'volume'):
            if subprocess.check_output(['docker',kind,'ls','-q','--filter',
                                        'label=com.docker.compose.project='+args.project]).strip():
                raise SystemExit('Existing resources found; use the original Compose file')
    else:
        project.check(SERVICES)
    STATE.mkdir(mode=0o700, parents=True, exist_ok=True)
    cfg = {'file': str(file), 'project': args.project}
    config = STATE / 'config.json'
    if config.exists() and json.loads(config.read_text()) != cfg:
        raise SystemExit('Another project is already registered')
    if not Path('/usr/bin/python3').is_file():
        raise SystemExit('Requires /usr/bin/python3')
    home = Path('/root')
    auth = home / '.ssh' / 'authorized_keys'
    auth.parent.mkdir(mode=0o700, exist_ok=True)
    if auth.is_symlink():
        raise SystemExit('Use a regular authorized_keys file')
    contents = auth.read_text() if auth.exists() else ''
    lines = []
    for svc,key in keys.items():
        entry = ('restrict,command="/usr/bin/python3 -I /usr/local/sbin/bt-release.py receive '
                 + svc + '" ssh-ed25519 ' + key + ' integration-' + svc)
        if any(key in line and line != entry for line in contents.splitlines()):
            raise SystemExit('This public key is already used for another purpose')
        if entry not in contents.splitlines():
            lines.append(entry)
    atomic(config, json.dumps(cfg).encode())
    script = Path('/usr/local/sbin/bt-release.py')
    atomic(script, Path(__file__).with_name('receiver.py').read_bytes())
    script.chmod(0o700)
    if lines:
        with auth.open('a') as output:
            output.write('\n' + '\n'.join(lines) + '\n')
    print('Installed', cfg, 'current images', images)
    print('Verify the following SSH host key through your trusted server console:')
    print(Path('/etc/ssh/ssh_host_ed25519_key.pub').read_text().strip())


if __name__ == '__main__':
    main()
