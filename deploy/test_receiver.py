import hashlib
import io
import json
from pathlib import Path
import re
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import receiver


class DeployTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.path = self.root / 'compose.yml'
        self.path.write_bytes(Path(__file__).with_name('virginia.yml').read_bytes())
        self.project = receiver.Project(self.path, 'test')
        self.project.images = lambda: {
            svc: tag for tag, svc in re.findall(
                r'image: (bt-integration-(api|web):[a-z0-9-]+)', self.path.read_text())
        }
        self.project.running = lambda s: s
        self.project.start = lambda *_: None
        state = patch.object(receiver, 'STATE', self.root)
        inspect = patch.object(receiver, 'run', lambda *args: self.project.images()[args[-1]])
        state.start()
        inspect.start()
        self.addCleanup(state.stop)
        self.addCleanup(inspect.stop)

    def test_restricted_service(self):
        cmd = 'deploy api ci-' + 'a'*40 + '-123-1 ' + '1'*64
        self.assertEqual(receiver.parse(cmd, 'api')[0], 'api')
        for bad, svc in [(cmd, 'web'), (cmd + ' extra', 'api'), ('', 'api')]:
            with self.assertRaises(ValueError):
                receiver.parse(bad, svc)

    def test_rewrite_preserves_file(self):
        old, new = 'bt-integration-web:v5', 'bt-integration-web:ci-2'
        text = b'  image: "bt-integration-web:v5" # before\r\n'
        self.assertEqual(receiver.rewrite(text,'web',old,new),text.replace(b'v5',b'ci-2'))
        for bad in (text*2, b''):
            with self.assertRaises(ValueError):
                receiver.rewrite(bad,'web',old,new)

    def test_archive_hash_and_tag(self):
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode='w:gz') as archive:
            data = json.dumps([{'RepoTags':['bt-integration-api:test']}]).encode()
            info = tarfile.TarInfo('manifest.json')
            info.size = len(data)
            archive.addfile(info,io.BytesIO(data))
        data = buf.getvalue()
        digest = hashlib.sha256(data).hexdigest()
        receiver.receive(io.BytesIO(data), self.root/'ok', digest,'bt-integration-api:test')
        for wrong in (digest, '0'*64):
            with self.assertRaises(ValueError):
                receiver.receive(io.BytesIO(data), self.root/wrong, wrong,'bt-integration-web:test')

    def test_first_start_upgrade_and_rollback(self):
        calls = []
        self.project.start = lambda *args: calls.append(args)
        self.project.activate('web','bt-integration-web:first')
        self.assertEqual(calls, [])
        self.project.activate('api','bt-integration-api:first')
        self.assertEqual(calls, [('api',True)])
        self.project.activate('web','bt-integration-web:next')
        self.assertEqual((self.root / 'previous-web').read_text(), 'bt-integration-web:first')
        before = self.path.read_bytes()

        def fail(service, fresh):
            if self.project.images()[service].endswith(':fail'):
                raise RuntimeError('unhealthy')
            calls.append((service, fresh))
        self.project.start = fail
        with self.assertRaises(RuntimeError):
            self.project.activate('api','bt-integration-api:fail')
        self.assertEqual(self.path.read_bytes(), before)
        self.assertEqual(calls[-1], ('api',False))
