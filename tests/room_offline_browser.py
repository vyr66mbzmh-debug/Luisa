"""Real-browser classroom offline provisioning and incremental-update acceptance."""
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import threading
import time
import subprocess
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
            (f.build / 'index.html').write_text('<!doctype html><html><head><title>Room test</title></head><body><h1>Room test</h1><form><input name="_csrf" value="__LUISA_SESSION_CSRF__"></form><script src="question-bundle.js"></script></body></html>')
            (f.build / 'question-bundle.js').write_text('window.verifiedQuestion="first";')
            for size in (192, 512):
                relative = Path('assets/luisa') / f'icon-{size}.png'
                destination = f.build / relative
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(relative.read_bytes())
            def publish(revision):
                files = {}
                for path in f.build.rglob('*'):
                    if path.is_file() and path.name != 'build-manifest.json':
                        raw = path.read_bytes()
                        files[str(path.relative_to(f.build))] = dict(sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw))
                (f.build / 'build-manifest.json').write_text(json.dumps(dict(edition='student', revision=revision, files=files)))
            publish('one')
            # The production gateway freezes its allow-list at startup, after
            # the artifact (including these real icon bytes) has been built.
            f.app = fixtures.create_app({**f.app.config})
            f.post_form(f.admin, '/admin/groups/rooms/add', {'identifier': 'ZZ'})
            f.post_form(f.admin, '/admin/groups/rooms/action', {'identifier':'Room_ZZ','action':'password','password':'synthetic board password'})
            cert, key = f.root/'test.crt', f.root/'test.key'
            subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(key),'-out',str(cert),'-days','1','-subj','/CN=localhost'], check=True, capture_output=True)
            requests, transfers = [], []
            hold_pack = threading.Event()
            pack_entered = threading.Event()
            release_pack = threading.Event()
            original_wsgi = f.app.wsgi_app
            disconnected = threading.Event()
            from io import BytesIO
            drop_failed = threading.Event()
            drop_begin = threading.Event()
            def counted(environ, start_response):
                if (drop_failed.is_set() or drop_begin.is_set()) and environ['PATH_INFO']=='/room-offline':
                    payload = environ['wsgi.input'].read(int(environ.get('CONTENT_LENGTH') or '0'))
                    environ['wsgi.input'] = BytesIO(payload)
                    if drop_begin.is_set() and b'action=begin' in payload:
                        drop_begin.clear()
                        committed = original_wsgi(environ, lambda *args: None)
                        list(committed)
                        committed.close()
                        start_response('503 Service Unavailable', [('Content-Type','text/plain')])
                        return [b'Offline']
                    if drop_failed.is_set() and b'action=failed' in payload:
                        drop_failed.clear()
                        start_response('503 Service Unavailable', [('Content-Type','text/plain')])
                        return [b'Offline']
                if disconnected.is_set() and (environ.get('HTTP_X_LUISA_OFFLINE_PACK') or
                        (environ['PATH_INFO']=='/room-offline' and len(transfers)>len(copied))):
                    start_response('503 Service Unavailable', [('Content-Type','text/plain')])
                    if environ.get('HTTP_X_LUISA_OFFLINE_PACK'):
                        transfers.append('interrupted')
                    return [b'Offline']
                if environ.get('HTTP_X_LUISA_OFFLINE_PACK'):
                    transfers.append(environ['PATH_INFO'])
                requests.append(environ.get('PATH_INFO', ''))
                response = original_wsgi(environ, start_response)
                if environ.get('PATH_INFO') == '/room-pack' and hold_pack.is_set():
                    hold_pack.clear()
                    pack_entered.set()
                    release_pack.wait(10)
                return response
            f.app.wsgi_app = counted
            server = make_server('127.0.0.1', 0, f.app, ssl_context=(str(cert),str(key)), threaded=True)
            thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
            origin = 'https://127.0.0.1:' + str(server.server_port)
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'), headless=True, args=['--ignore-certificate-errors'])
                context = browser.new_context(ignore_https_errors=True)
                page = context.new_page()
                page.goto(origin + '/room?room=Room_ZZ')
                page.locator('[name=email]').fill('ZZ')
                page.locator('[name=password]').fill('synthetic board password')
                page.get_by_role('button',name='Sign in').click()
                page.locator('link[rel=manifest]').wait_for(state='attached')
                def ready():
                    page.wait_for_function("() => document.body.innerText.includes('Ready offline')",timeout=60000)
                    self.assertNotIn('Assign this board',page.locator('body').inner_text())
                ready()
                with sqlite3.connect(f.db_path) as conn:
                    device = conn.execute('SELECT token_hash FROM room_bindings').fetchone()[0]
                    self.assertEqual(conn.execute('SELECT installation FROM board_offline').fetchone()[0],device)
                    # Emulate an abruptly terminated worker with no pause marker.
                    conn.execute("UPDATE board_offline SET state='checking',attempt='orphaned'")
                conn.close()
                initial = list(transfers)
                page.reload()
                ready()
                self.assertEqual(transfers, initial)
                with sqlite3.connect(f.db_path) as conn:
                    self.assertEqual(conn.execute("SELECT state,detail FROM board_offline").fetchone(),('enabled','Verified.'))
                conn.close()
                copied = list(transfers)
                drop_begin.set()
                page.reload()
                page.wait_for_function("() => document.body.innerText.includes('Download paused')", timeout=15000)
                self.assertFalse(drop_begin.is_set())
                with sqlite3.connect(f.db_path) as conn:
                    self.assertEqual(conn.execute("SELECT state FROM board_offline").fetchone()[0], 'checking')
                conn.close()
                page.reload()
                page.wait_for_function("() => document.body.innerText.includes('0 bytes downloaded')", timeout=15000)
                self.assertEqual(transfers, copied)
                pdf = context.new_page()
                self.assertEqual(pdf.goto(origin+'/resources/printouts/sample.pdf').status,200)
                pdf.close()
                self.assertTrue(page.evaluate("caches.has('luisa-room-metadata-v1-/')"))
                # Remove one file and interrupt both the replacement and the
                # gateway acknowledgement. The next launch must repair only it.
                page.evaluate('''async()=>{
                  const meta=await caches.open('luisa-room-metadata-v1-/');
                  const gen=await (await meta.match('/room-cache-state')).json();
                  await (await caches.open(gen.name)).delete('/assets/question.png');
                }''')
                disconnected.set()
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                page.wait_for_function("() => document.body.innerText.includes('Download paused')", timeout=15000)
                self.assertTrue(page.evaluate("caches.has('luisa-room-metadata-v1-/')"))
                disconnected.clear()
                page.reload()
                page.wait_for_function("() => document.body.innerText.includes('Ready offline')",timeout=15000)
                self.assertEqual(transfers[len(copied):],['interrupted','/assets/question.png'])
                copied=list(transfers)
                # Corrupt the saved index at the post-download boundary.
                # Delivery must stop across both tabs, keeping unrelated data.
                other = context.new_page()
                other.goto(origin+'/')
                other.wait_for_function("() => document.body.innerText.includes('0 bytes downloaded')",timeout=15000)
                drop_failed.set()  # A lost failure report must never trigger another download.
                page.evaluate('''async()=>{
                  localStorage.setItem('test-work','keep');
                  for(const key of ['luisa-room-partial-/','luisa-teacher-old-/','unrelated'])
                    await (await caches.open(key)).put('/test',new Response('saved'));
                  await (await caches.open('luisa-room-metadata-v1-/')).put('/room-cache-state',new Response('broken'));
                  for(let i=0;i<3;i++)navigator.serviceWorker.controller.postMessage({type:'room-update'});
                }''')
                for tab in (page,other):
                    tab.wait_for_function("() => document.body.innerText.includes('Stopped while checking saved files')",timeout=15000)
                other.close()
                self.assertFalse(drop_failed.is_set())
                page.reload()
                page.wait_for_function("() => document.body.innerText.includes('Online only')",timeout=15000)
                self.assertEqual(page.evaluate("caches.keys()"),['unrelated'])
                self.assertEqual(page.evaluate("localStorage.getItem('test-work')"),'keep')
                self.assertEqual(transfers,copied)
                with sqlite3.connect(f.db_path) as conn:
                    self.assertEqual(conn.execute('SELECT state FROM board_offline').fetchone()[0],'cleared')
                conn.close()
                with sqlite3.connect(f.db_path) as conn:
                    attempt = conn.execute('SELECT attempt FROM board_offline').fetchone()[0]
                conn.close()
                self.assertEqual(f.post_form(f.admin, '/admin/board-offline', dict(action='start',attempt=attempt)).status_code,302)
                page.reload()
                ready()
                # Chrome's installation fetch omits the room session. It must
                # receive actual metadata/icons, never a sign-in HTML redirect.
                cdp = context.new_cdp_session(page)
                app_manifest = cdp.send('Page.getAppManifest')
                self.assertEqual(app_manifest['errors'], [])
                metadata = json.loads(app_manifest['data'])
                self.assertEqual((metadata['name'], metadata['display']), ('Luisa','standalone'))
                anonymous = pw.request.new_context(ignore_https_errors=True)
                for icon in metadata['icons']:
                    image = anonymous.get(origin + icon['src'])
                    self.assertEqual(image.status, 200)
                    self.assertTrue(image.headers['content-type'].startswith('image/png'))
                anonymous.dispose()
                errors = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
                # Temporary Playwright contexts are incognito by definition.
                self.assertTrue(all(e['errorId'] == 'in-incognito' for e in errors), errors)
                context.set_offline(True)
                page.reload()
                self.assertEqual(page.locator('h1').inner_text(), 'Room test')
                self.assertEqual(page.evaluate('window.verifiedQuestion'), 'first')
                slide=context.new_page()
                self.assertEqual(slide.goto(origin+'/igcse/9-28/index.html').status,503)
                self.assertIn('teaching slides need a connection',slide.locator('body').inner_text())
                slide.close()
                # Change exactly one question file. Record network fetches during the update.
                # Simulate metadata from the earlier gateway, which did not
                # fingerprint its HTML decoration. Only HTML must be refreshed.
                page.evaluate("""async () => {
                    const cache=await caches.open('luisa-room-metadata-v1-/');
                    const key=location.origin+'/room-cache-state';
                    const data=await (await cache.match(key)).json();
                    delete data.htmlTransform;
                    await cache.put(key,new Response(JSON.stringify(data)));
                }""")
                # Hold a manifest response from before publication. The later
                # refresh must survive while this earlier update is in flight.
                hold_pack.set()
                context.set_offline(False)
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                self.assertTrue(pack_entered.wait(5), 'earlier update did not start')
                (f.build / 'question-bundle.js').write_text('window.verifiedQuestion="second";')
                publish('two')
                before = requests.count('/content/questions.json')
                before_html = requests.count('/index.html')
                requested = []
                page.on('request', lambda request: requested.append(request.url))
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                # Let the worker receive the queued message before releasing
                # the earlier response (the server thread does not block JS).
                page.wait_for_timeout(100)
                release_pack.set()
                for _ in range(200):
                    if page.evaluate("async () => {const c=await caches.open('luisa-room-metadata-v1-/');const r=await c.match(location.origin+'/room-cache-state');return r && (await r.json()).revision;}") == 'two':
                        break
                    time.sleep(.1)
                self.assertEqual(page.evaluate("async () => {const c=await caches.open('luisa-room-metadata-v1-/');return (await (await c.match(location.origin+'/room-cache-state')).json()).revision;}"), 'two')
                self.assertEqual(requests.count('/content/questions.json'), before)
                self.assertGreater(requests.count('/index.html'), before_html)
                context.set_offline(True)
                self.assertIn('first', page.evaluate("() => fetch('question-bundle.js').then(r=>r.text())"))
                context.set_offline(False)
                # Service-worker fetches are checked by cache content as well as the browser request events.
                context.set_offline(True)
                page.reload()
                self.assertEqual(page.evaluate('window.verifiedQuestion'), 'second')
                context.set_offline(False)
                conn = sqlite3.connect(f.db_path)
                conn.execute("DELETE FROM sessions WHERE role='staff'"); conn.commit(); conn.close()
                page.reload()
                code = page.locator('input[name=_csrf]').input_value()
                checked = page.evaluate("async csrf => (await fetch('preferences',{method:'POST',body:new URLSearchParams({_csrf:csrf,last:'courses'})})).status", code)
                self.assertEqual(checked, 204)
                signed_out = page.evaluate("async csrf => (await fetch('logout',{method:'POST',body:new URLSearchParams({_csrf:csrf})})).url", code)
                self.assertTrue(signed_out.endswith('/login'))
                self.assertFalse(page.evaluate("async () => (await caches.keys()).some(k=>k.startsWith('luisa-room-'))"))
                page.goto(origin + '/login')
                page.locator('[name=email]').fill('ZZ')
                page.locator('[name=password]').fill('synthetic board password')
                page.get_by_role('button',name='Sign in').click()
                ready()
                f.post_form(f.admin, '/admin/room-device', {'device': device, 'action': 'revoke'})
                page.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
                for _ in range(200):
                    if not page.evaluate("async () => (await caches.keys()).some(k=>k.startsWith('luisa-room-'))"):
                        break
                    time.sleep(.1)
                self.assertFalse(page.evaluate("async () => (await caches.keys()).some(k=>k.startsWith('luisa-room-'))"))
                context.set_offline(True)
                page.reload()
                self.assertNotIn('Room test', page.locator('body').inner_text())
                context.set_offline(False)
                page.goto(origin + '/login')
                page.locator('[name=email]').fill('ZZ')
                page.locator('[name=password]').fill('synthetic board password')
                page.get_by_role('button',name='Sign in').click()
                ready()
                context.set_offline(True)
                page.close()
                page=context.new_page()
                page.goto(origin+'/')
                self.assertEqual(page.evaluate('window.verifiedQuestion'), 'second')
                f.post_form(f.admin,'/admin/all-rooms/logout',{'confirm':'logout'})
                context.set_offline(False)
                page.wait_for_url('**/login',timeout=16000)
                page.locator('[name=email]').wait_for()
                browser.close()
        finally:
            if 'release_pack' in locals(): release_pack.set()
            if server:
                server.shutdown()
            f.tearDown()


if __name__ == '__main__':
    unittest.main()
