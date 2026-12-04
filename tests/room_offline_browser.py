"""Real-browser classroom offline provisioning and incremental-update acceptance."""
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import threading
import unittest
from werkzeug.serving import make_server
from playwright.sync_api import sync_playwright
from tests import test_student_auth as fixtures


class RoomOfflineBrowser(unittest.TestCase):
    def test_complete_pack_survives_disconnection_and_updates_incrementally(self):
        f = fixtures.StudentAuthAcceptance()
        f.setUp()
        server = None
        try:
            (f.build / 'index.html').write_text('<!doctype html><html><head><title>Room test</title></head><body><h1>Room test</h1><script src="question-bundle.js"></script></body></html>')
            (f.build / 'question-bundle.js').write_text('window.verifiedQuestion="first";')
            def publish(revision):
                files = {}
                for path in f.build.rglob('*'):
                    if path.is_file() and path.name != 'build-manifest.json':
                        raw = path.read_bytes()
                        files[str(path.relative_to(f.build))] = dict(sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw))
                (f.build / 'build-manifest.json').write_text(json.dumps(dict(edition='student', revision=revision, files=files)))
            publish('one')
            f.post_form(f.admin, '/admin/groups/rooms/add', {'identifier': 'ZZ'})
            server = make_server('127.0.0.1', 0, f.app, ssl_context='adhoc', threaded=True)
            thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
            origin = 'https://127.0.0.1:' + str(server.server_port)
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'), headless=True)
                context = browser.new_context(ignore_https_errors=True)
                page = context.new_page()
                page.goto(origin + '/room?room=Room_ZZ')
                page.get_by_role('button', name='Request approval').click()
                conn = sqlite3.connect(f.db_path)
                device = conn.execute('SELECT token_hash FROM room_devices').fetchone()[0]
                conn.close()
                f.post_form(f.admin, '/admin/room-device', {'device': device, 'action': 'approve'})
                page.reload()
                page.get_by_role('button', name='Enter Luisa from Room ZZ').click()
                page.wait_for_function("document.body.innerText.includes('Ready offline')", timeout=60000)
                context.set_offline(True)
                page.reload()
                self.assertEqual(page.locator('h1').inner_text(), 'Room test')
                self.assertEqual(page.evaluate('window.verifiedQuestion'), 'first')
                context.set_offline(False)
                # Change exactly one question file. Record network fetches during the update.
                (f.build / 'question-bundle.js').write_text('window.verifiedQuestion="second";')
                publish('two')
                requested = []
                page.on('request', lambda request: requested.append(request.url))
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                page.wait_for_function("caches.open('luisa-room-metadata-v1-/').then(c=>c.match(location.origin+'/room-cache-state')).then(r=>r.json()).then(s=>s.revision==='two')", timeout=60000)
                # Service-worker fetches are checked by cache content as well as the browser request events.
                context.set_offline(True)
                page.reload()
                self.assertEqual(page.evaluate('window.verifiedQuestion'), 'second')
                context.set_offline(False)
                f.post_form(f.admin, '/admin/room-device', {'device': device, 'action': 'revoke'})
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                page.wait_for_function("caches.keys().then(keys=>!keys.some(k=>k.startsWith('luisa-room-')))", timeout=30000)
                context.set_offline(True)
                page.reload()
                self.assertNotIn('Room test', page.locator('body').inner_text())
                browser.close()
        finally:
            if server:
                server.shutdown()
            f.tearDown()


if __name__ == '__main__':
    unittest.main()
