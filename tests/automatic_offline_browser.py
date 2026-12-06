"""Tiny real-browser releases prove incremental transfer, recovery and AL-only admission."""
import functools
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import tempfile
import threading
import unittest
from playwright.sync_api import sync_playwright, expect
from werkzeug.serving import make_server
from tests import test_student_auth as fixtures

ROOT=Path(__file__).resolve().parents[1]
class AutomaticOfflineBrowser(unittest.TestCase):
 def test_public_updates_transfer_only_changed_missing_and_corrupt_files(self):
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder);requests=[];fail=set()
   for name in ['sw.js','automatic-downloads.js']:shutil.copy(ROOT/name,root/name)
   (root/'index.html').write_text('<!doctype html><head><meta charset="utf-8"><script defer src="automatic-downloads.js"></script></head><body><h1>Offline fixture</h1><button style="position:fixed;bottom:8px;right:12px;width:260px;height:40px" onclick="window.continued=true">Continue lesson</button><script src="bundle.js"></script></body>')
   (root/'bundle.js').write_text('window.edition="one";');(root/'lesson.pdf').write_bytes(b'%PDF-first')
   def publish(revision):
    files={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in root.iterdir() if p.name not in {'sw.js','offline-catalogue.json'}}
    data=dict(schemaVersion=1,revision=hashlib.sha256(revision.encode()).hexdigest(),version='1.09',shared=['index.html','bundle.js','automatic-downloads.js'],files=files,packs=[dict(id='test',book='Test',chapter=1,title='Lesson',files=['lesson.pdf'])])
    (root/'offline-catalogue.json').write_text(json.dumps(data));return data['revision']
   one=publish('one')
   class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
     path=self.path.split('?',1)[0];requests.append(path)
     if path in fail:self.send_error(503);return
     super().do_GET()
   server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
   try:
    with sync_playwright() as w:
     b=w.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'));context=b.new_context();p=context.new_page();base=f'http://127.0.0.1:{server.server_port}/';p.goto(base)
     p.get_by_role('button',name='Continue lesson').click();self.assertTrue(p.evaluate('window.continued'))
     expect(p.get_by_role('button',name='Enable automatic downloads')).to_be_visible();p.get_by_role('button',name='Enable automatic downloads').click();expect(p.locator('#automatic-offline-status')).to_contain_text('Ready offline',timeout=30000)
     p.evaluate("window.transferMessages=[];new MutationObserver(()=>transferMessages.push(document.getElementById('automatic-offline-status').textContent)).observe(document.getElementById('automatic-offline-status'),{childList:true})")
     (root/'lesson.pdf').write_bytes(b'%PDF-second');two=publish('two');requests.clear();p.evaluate('window.dispatchEvent(new Event("online"))')
     expect(p.locator('#automatic-offline-status')).to_contain_text('latest version downloaded',timeout=30000)
     self.assertEqual([x for x in requests if x in ['/bundle.js','/index.html','/lesson.pdf']],['/lesson.pdf'])
     self.assertTrue(any('1/1 files' in x for x in p.evaluate('window.transferMessages')),'counter must count the one transferred file')
     # Missing content at the same revision must be repaired, not falsely called up to date.
     p.evaluate("""async()=>{const m=await caches.open('luisa-offline-v1-%2F-meta');const a=await(await m.match(location.origin+'/__offline/active')).json();await(await caches.open(a.packs.test.cache)).delete(location.origin+'/lesson.pdf');}""")
     requests.clear();p.evaluate('window.dispatchEvent(new Event("online"))');expect(p.locator('#automatic-offline-status')).to_contain_text('latest version downloaded',timeout=30000);self.assertEqual(requests.count('/lesson.pdf'),1);self.assertNotIn('/bundle.js',requests)
     # Fail a changed file, retain the previous complete copy, then recover.
     (root/'lesson.pdf').write_bytes(b'%PDF-third');three=publish('three');fail.add('/lesson.pdf');p.evaluate('window.dispatchEvent(new Event("online"))');expect(p.locator('#automatic-offline-status')).to_contain_text('paused',timeout=30000)
     context.set_offline(True);p.reload();expect(p.locator('h1')).to_have_text('Offline fixture');self.assertEqual(p.evaluate('window.edition'),'one');self.assertEqual(p.evaluate("fetch('lesson.pdf').then(r=>r.text())"),'%PDF-second')
     fail.clear();requests.clear();context.set_offline(False);p.evaluate('window.dispatchEvent(new Event("online"))');expect(p.locator('#automatic-offline-status')).to_contain_text('Ready offline',timeout=30000);p.reload();self.assertEqual(p.evaluate("fetch('lesson.pdf').then(r=>r.text())"),'%PDF-third');self.assertEqual(requests.count('/lesson.pdf'),1);self.assertNotIn('/bundle.js',requests)
     # Corrupt saved bytes need a network replacement during the next update.
     p.evaluate("""async()=>{const m=await caches.open('luisa-offline-v1-%2F-meta');const a=await(await m.match(location.origin+'/__offline/active')).json();await(await caches.open(a.shell)).put(location.origin+'/bundle.js',new Response('broken'));}""")
     requests.clear();p.evaluate('window.dispatchEvent(new Event("online"))');expect(p.locator('#automatic-offline-status')).to_contain_text('latest version downloaded',timeout=30000);self.assertEqual(requests.count('/bundle.js'),1)
     # An older saved HTML page receives the opt-in bootstrap in its response,
     # without mutating its original cached bytes or losing offline navigation.
     p.evaluate("""async()=>{const m=await caches.open('luisa-offline-v1-%2F-meta');const a=await(await m.match(location.origin+'/__offline/active')).json();const c=await caches.open(a.shell);const r=await c.match(location.origin+'/index.html');const text=(await r.text()).replace('<script defer src="automatic-downloads.js"></script>','');await c.put(location.origin+'/index.html',new Response(text,{headers:{'Content-Type':'text/html; charset=utf-8'}}));}""")
     p.reload();expect(p.locator('#automatic-offline-status')).to_contain_text('Ready offline',timeout=30000)
     self.assertGreater(p.locator('script[src$="automatic-downloads.js"]').count(),0)
     b.close()
   finally:server.shutdown();server.server_close();thread.join()

 def test_al_personal_downloads_require_al_and_clear_on_logout(self):
  f=fixtures.StudentAuthAcceptance();f.setUp();server=None
  try:
   (f.build/'index.html').write_text('<!doctype html><html><head><title>AL offline</title></head><body><h1>AL fixture</h1><script src="question-bundle.js"></script></body></html>')
   (f.build/'question-bundle.js').write_text('window.personalLesson="saved";')
   from scripts import luisa
   actual=luisa.student_content('teaching-chapters.html',(ROOT/'teaching-chapters.html').read_bytes(),set(),set(),ROOT,staff=True)
   (f.build/'teaching-chapters.html').write_bytes(actual)
   (f.build/'development-progress.html').write_text('<!doctype html><meta charset="utf-8"><title>Legacy report</title><h1>Course report</h1>')

   files={str(p.relative_to(f.build)):dict(bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in f.build.rglob('*') if p.is_file() and p.name!='build-manifest.json'}
   (f.build/'build-manifest.json').write_text(json.dumps(dict(edition='student',revision='one',files=files)))
   f.app=fixtures.create_app({**f.app.config});conn=sqlite3.connect(f.db_path);password='Test-only-password-123!'
   for name in ['al','other']:conn.execute("INSERT INTO staff_accounts(username,password_hash,force_change)VALUES(?,?,0)",(name,fixtures.PasswordHasher().hash(password)))
   conn.commit();conn.close()
   # Production deliberately restricts next= to course HTML. Force a protected
   # PDF redirect in this fixture to exercise the worker's defensive login path
   # without weakening that production redirect allowlist.
   from flask import request
   original_login=f.app.view_functions['student_login']
   def login_with_pdf_redirect():
    result=original_login()
    if request.method=='POST' and request.args.get('next')=='/resources/printouts/sample.pdf' and getattr(result,'status_code',0)==302:
     result.headers['Location']='/resources/printouts/sample.pdf'
    return result
   f.app.view_functions['student_login']=login_with_pdf_redirect
   guest=f.app.test_client();self.assertEqual(guest.get('/teacher-pack',base_url='https://ada.test').status_code,401)
   cert,key=f.root/'cert.pem',f.root/'key.pem';subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(key),'-out',str(cert),'-days','1','-subj','/CN=localhost'],check=True,capture_output=True)
   server=make_server('127.0.0.1',0,f.app,ssl_context=(str(cert),str(key)),threaded=True);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'https://127.0.0.1:{server.server_port}/'
   with sync_playwright() as w:
    b=w.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'),args=['--ignore-certificate-errors']);context=b.new_context(ignore_https_errors=True);context.add_init_script('window.LUISA_TEACHING={};');p=context.new_page();p.goto(base+'login');p.locator('[name=email]').fill('AL');p.locator('[name=password]').fill(password);p.get_by_role('button',name='Sign in',exact=True).click();expect(p.locator('h1')).to_have_text('AL fixture');expect(p.get_by_role('status').last).to_contain_text('Ready offline',timeout=30000)
    self.assertEqual(context.request.get(base+'teacher-pack').status,200);self.assertIn('personal-offline',p.content())
    context.set_offline(True);p.reload();expect(p.locator('h1')).to_have_text('AL fixture');self.assertEqual(p.evaluate('window.personalLesson'),'saved');context.set_offline(False)
    cache_state="async()=>{const c=await caches.open('luisa-teacher-metadata-v1-/');const r=await c.match(location.origin+'/room-cache-state');return r?await r.json():null;}"
    saved=p.evaluate(cache_state)['name']
    # Use the actual shipped Resources markup, not only an idealised index fixture.
    p.goto(base+'teaching-chapters.html');expect(p.get_by_role('status').last).to_contain_text('Ready offline',timeout=30000)
    self.assertEqual(p.locator('meta[name="personal-offline"]').count(),1)
    self.assertEqual(p.locator('script[src*="room-client.js"]').count(),1)
    self.assertEqual(p.evaluate(cache_state)['name'],saved)
    p.goto(base+'development-progress.html');expect(p.get_by_role('status').last).to_contain_text('Ready offline',timeout=30000)
    self.assertTrue(p.evaluate("!!document.head.querySelector('meta[name=\"personal-offline\"]')"))
    self.assertEqual(p.evaluate(cache_state)['name'],saved)

    # PDF wrappers are authenticated HTML without the course marker. Opening one
    # must not destroy the AL library; the PWA root alias must repair in-place.
    p.goto(base+'resources/printouts/sample.pdf');p.wait_for_timeout(200)
    self.assertEqual(p.evaluate(cache_state)['name'],saved)
    p.goto(base);expect(p.locator('h1')).to_have_text('AL fixture')
    p.evaluate("""async()=>{const m=await caches.open('luisa-teacher-metadata-v1-/');const a=await(await m.match(location.origin+'/room-cache-state')).json();await(await caches.open(a.name)).delete(location.origin+'/');}""")
    p.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
    p.wait_for_function("async()=>{const m=await caches.open('luisa-teacher-metadata-v1-/');const a=await(await m.match(location.origin+'/room-cache-state')).json();return !!await(await caches.open(a.name)).match(location.origin+'/');}")
    context.set_offline(True);p.goto(base);expect(p.locator('h1')).to_have_text('AL fixture');context.set_offline(False)

    conn=sqlite3.connect(f.db_path);conn.execute("DELETE FROM sessions WHERE staff_username='al'");conn.commit();conn.close()
    p.goto(base+'login');expect(p.locator('[name=email]')).to_be_visible();self.assertTrue(p.evaluate(cache_state)['locked'])
    context.set_offline(True);self.assertEqual(p.evaluate("fetch('resources/printouts/sample.pdf').then(r=>r.status)"),503);context.set_offline(False)
    p.goto(base+'login?next=/resources/printouts/sample.pdf')
    p.locator('[name=email]').fill('AL');p.locator('[name=password]').fill(password);p.get_by_role('button',name='Sign in',exact=True).click()
    p.wait_for_url('**/resources/printouts/sample.pdf');self.assertEqual(p.evaluate(cache_state)['name'],saved)
    p.goto(base);expect(p.get_by_role('status').last).to_contain_text('Ready offline',timeout=30000)
    restored=p.evaluate(cache_state);self.assertEqual(restored['name'],saved);self.assertFalse(restored.get('locked',False))
    # An unchanged private generation must repair corrupted non-HTML bytes.
    p.evaluate("""async()=>{const m=await caches.open('luisa-teacher-metadata-v1-/');const a=await(await m.match(location.origin+'/room-cache-state')).json();await(await caches.open(a.name)).put(location.origin+'/question-bundle.js',new Response('CORRUPT'));}""")
    p.evaluate("navigator.serviceWorker.controller.postMessage({type:'room-update'})")
    p.wait_for_function("async()=>{const m=await caches.open('luisa-teacher-metadata-v1-/');const a=await(await m.match(location.origin+'/room-cache-state')).json();const r=await(await caches.open(a.name)).match(location.origin+'/question-bundle.js');return !!r&&(await r.text()).includes('personalLesson');}",timeout=30000)
    # Browser logout, including an in-flight reconnect update, clears private downloads.
    p.evaluate("""async()=>{const csrf=document.querySelector('meta[name="room-session"]').dataset.csrf;await fetch('logout',{method:'POST',body:new URLSearchParams({_csrf:csrf})});}""")
    self.assertFalse(p.evaluate("async()=> (await caches.keys()).some(k=>k.startsWith('luisa-teacher-'))"))
    # Explicit logout removed private bytes before another identity can enter.
    p.goto(base+'login');expect(p.locator('[name=email]')).to_be_visible();self.assertFalse(p.evaluate("async()=> (await caches.keys()).some(k=>k.startsWith('luisa-teacher-'))"))
    p.locator('[name=email]').fill('OTHER');p.locator('[name=password]').fill(password);p.get_by_role('button',name='Sign in',exact=True).click();self.assertNotIn('personal-offline',p.content());self.assertEqual(context.request.get(base+'teacher-pack').status,403)
    b.close()
  finally:
   if server:server.shutdown();server.server_close();thread.join()
   f.tearDown()

class AutomaticDownloadContinuity(unittest.TestCase):
 def test_navigation_attaches_and_interruption_resumes_verified_files(self):
  import time
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder);transfers=[];failed=set()
   for name in ['sw.js','automatic-downloads.js']:shutil.copy(ROOT/name,root/name)
   html='<!doctype html><html><head><meta charset="utf-8"><script defer src="automatic-downloads.js"></script></head><body><h1>Teaching while downloading</h1><a href="lesson.html">Lesson</a></body></html>'
   (root/'index.html').write_text(html);(root/'lesson.html').write_text(html)
   for i in range(20):(root/f'file{i:02}.pdf').write_bytes(b'%PDF-'+str(i).encode())
   files={p.name:dict(bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in root.iterdir() if p.name!='sw.js'}
   (root/'offline-catalogue.json').write_text(json.dumps(dict(schemaVersion=1,revision='a'*64,version='1.10',shared=['index.html','lesson.html','automatic-downloads.js'],files=files,packs=[dict(id='test',book='Test',chapter=1,title='Lesson',files=sorted(p for p in files if p.endswith('.pdf')))])))
   class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
     name=self.path.split('?',1)[0].lstrip('/')
     if name.endswith('.pdf'):
      time.sleep(.12)
      if name in failed:self.send_error(503);return
      transfers.append(name)
     super().do_GET()
   server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
   try:
    with sync_playwright() as w:
     browser=w.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'));context=browser.new_context();page=context.new_page();base=f'http://127.0.0.1:{server.server_port}/'
     page.goto(base);page.get_by_role('button',name='Enable automatic downloads').click()
     page.wait_for_function("/Downloading updates · [3-9]\\//.test(document.getElementById('automatic-offline-status').textContent)")
     failed.add('file12.pdf');page.goto(base+'lesson.html')
     expect(page.locator('#automatic-offline-status')).to_contain_text('Downloading updates')
     self.assertNotIn('· 0/',page.locator('#automatic-offline-status').inner_text())
     expect(page.locator('#automatic-offline-status')).to_contain_text('paused',timeout=30000)
     before=list(transfers);self.assertGreater(len(before),8)
     failed.clear();page.reload();expect(page.locator('#automatic-offline-status')).to_contain_text('Ready offline',timeout=30000)
     for name in before:self.assertEqual(transfers.count(name),1,name)
     context.set_offline(True);page.goto(base);expect(page.locator('h1')).to_have_text('Teaching while downloading');page.goto(base+'lesson.html');self.assertEqual(page.evaluate("fetch('file19.pdf').then(r=>r.text())"),'%PDF-19')
     browser.close()
   finally:server.shutdown();server.server_close();thread.join()

 def test_full_library_does_not_accept_a_concurrent_subset_as_complete(self):
  import time
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder);started=threading.Event();release=threading.Event();requests=[]
   shutil.copy(ROOT/'sw.js',root/'sw.js');(root/'index.html').write_text('<!doctype html><meta charset=utf-8><h1>Manual download</h1>')
   for name in ['a.pdf','b.pdf']:(root/name).write_bytes(b'%PDF-'+name.encode())
   files={p.name:dict(bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in root.iterdir() if p.name!='sw.js'}
   (root/'offline-catalogue.json').write_text(json.dumps(dict(schemaVersion=1,revision='b'*64,version='1.10',shared=['index.html'],files=files,packs=[dict(id=x,book='Test',chapter=i,title=x,files=[x+'.pdf']) for i,x in enumerate(['a','b'],1)])))
   class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
     name=self.path.lstrip('/');requests.append(name)
     if name=='a.pdf':started.set();release.wait(15)
     super().do_GET()
   server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
   try:
    with sync_playwright() as w:
     browser=w.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'));page=browser.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/')
     page.evaluate("""async()=>{await navigator.serviceWorker.register('sw.js');const r=await navigator.serviceWorker.ready;window.ask=data=>new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=e=>{if(e.data.type!=='progress')resolve(e.data);};r.active.postMessage(data,[c.port2]);});window.manual=ask({type:'download',ids:['a']});}""")
     self.assertTrue(started.wait(10));result=page.evaluate("ask({type:'download',all:true})")
     self.assertEqual(result['type'],'error');self.assertIn('different download',result['message'])
     release.set();self.assertEqual(page.evaluate('manual')['type'],'complete')
     result=page.evaluate("ask({type:'download',all:true})");self.assertEqual(result['type'],'complete');self.assertEqual(sorted(p['id'] for p in result['status']['packs']),['a','b']);self.assertEqual(requests.count('a.pdf'),1);self.assertEqual(requests.count('b.pdf'),1)
     browser.close()
   finally:release.set();server.shutdown();server.server_close();thread.join()
