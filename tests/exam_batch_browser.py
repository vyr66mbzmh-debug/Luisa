"""Exercise the teacher's real browser exporter with synthetic identities."""
import zipfile
import os
from pathlib import Path
import pymupdf as fitz
from tests import papers_print_browser as suite
import unittest

class TeacherBatch(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        suite.PapersPrintTests.setUpClass.__func__(cls)
    @classmethod
    def tearDownClass(cls):
        suite.PapersPrintTests.tearDownClass.__func__(cls)

    def test_named_zip(self):
        with self.context.new_page() as page:
            page.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            page.wait_for_function("!!window.LUISA_PAPERS_EXAM")
            with page.expect_popup() as opened:
                result=page.evaluate("""async()=>{
                    const source=(await (await fetch('exam-catalogue.json')).json()).questions[0];
                    const q=(await (await fetch(source.dataPath)).json()).questions[0];
                    const result=await LUISA_PAPERS_EXAM.create([{...q,...source,sourceKind:'past-exam'}],
                       {title:'Test / A',stride:1,content:'both', recipients:[
                        {name:'Tess Bell',number:'00105',group:'A-1'},
                        {name:'Tess Bell',number:'95310',group:'A-1'}]});
                    return result.ready;
                }""")
            self.assertTrue(result)
            win=opened.value
            try:
                self.assertEqual(win.locator('.exam-code').count(),4)
                self.assertEqual(win.locator('.exam-scheme-page .exam-code').count(),0)
                with win.expect_download(timeout=30000) as pending:
                    win.locator('button',has_text='Download individual').click()
                    win.wait_for_function("document.querySelector('.print-status').textContent.includes('ZIP')", timeout=29000)
                    self.assertNotIn('unavailable',win.locator('.print-status').inner_text())
                with zipfile.ZipFile(pending.value.path()) as z:
                    self.assertIsNone(z.testzip())
                    self.assertEqual(z.namelist(),['A-1_Tess Bell_Test A.pdf','A-1_Tess Bell_Test A (2).pdf'])
                    for i,name in enumerate(z.namelist()):
                        with fitz.open(stream=z.read(name),filetype='pdf') as pdf:
                            self.assertEqual(len(pdf),2)
                            if os.getenv('LUISA_BATCH_CHECK'):
                                pdf.save(str(Path(os.environ['LUISA_BATCH_CHECK'])/f'check{i}.pdf'))
            finally:
                win.close()

    def test_history_mix_reuse(self):
        with self.context.new_page() as p:
            p.set_default_timeout(12000)
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.evaluate('sessionStorage.clear();localStorage.clear()')
            p.reload()
            p.wait_for_selector('#papers-source-past-papers:enabled')
            for source in ('practice','exam-style','im','madas','old-spec'):
                p.locator('#papers-source-'+source).uncheck()
            p.click('#mix summary')
            for level in ('easy','difficult'):
                p.check('#levels input[value='+level+']')
            p.fill('#papers-count','6')
            p.click('#papers-generate')
            p.wait_for_selector('#archives article')
            levels=p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r=>r.difficulty)')
            self.assertEqual(sorted(levels),['difficult']*3+['easy']*3)
            for width in (390, 768):
                p.set_viewport_size({'width':width,'height':844})
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                self.assertEqual(p.locator('.selected-item').first.get_by_role('button',name='Move up').count(),1)
            p.set_viewport_size({'width':1280,'height':800})
            p.check('#skip-used')
            p.click('#papers-regenerate')
            p.wait_for_selector('#archives article:nth-child(2)')
            self.assertFalse(p.evaluate('LuisaHistory.list()[0].state.selected.some(id=>LuisaHistory.list()[1].used.includes(id))'))
            p.uncheck('#skip-used')
            p.click('#papers-exam > summary')
            p.wait_for_selector('#save-template:enabled')
            p.fill('#papers-exam-title','Mock summer')
            p.select_option('#exam-stride','1')
            p.locator('.exam-move [data-exam-move="1"]').first.click()
            p.locator('.row-actions button').first.click()
            p.locator('#swap-level button:enabled').first.click()
            p.click('#swap-use')
            ordered=p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.id)')
            p.click('#save-template')
            p.evaluate('LuisaHistory.flush()')
            p.click('#papers-clear')
            p.locator('#archives button',has_text='Reuse exam').first.click()
            p.wait_for_selector('#papers-exam[open] #save-template:enabled')
            self.assertEqual(p.input_value('#papers-exam-title'),'Mock summer')
            self.assertEqual(p.input_value('#exam-stride'),'1')
            self.assertEqual(p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.id)'),ordered)
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            self.assertEqual(p.locator('#levels :checked').count(),2)

    def test_cross_view(self):
        with self.context.new_page() as p:
            p.set_default_timeout(9000)
            base=f'http://127.0.0.1:{self.server.server_port}/'
            p.goto(base+'textbook-view.html')
            p.evaluate('localStorage.clear()')
            p.reload()
            p.wait_for_selector('#question-select option',state='attached')
            key=p.input_value('#question-select')
            p.click('#use-question')
            p.wait_for_function("document.getElementById('used-state').textContent.includes('Previously')")
            p.check('#exclude-previous')
            self.assertNotIn(key,p.locator('#question-select option').evaluate_all('opts=>opts.map(o=>o.value)'))
            p.uncheck('#exclude-previous')
            p.locator('#question-select').select_option(key)
            url=p.locator('#original-question').get_attribute('href')
            p.goto(base+'index.html'+url[url.index('#'):])
            p.wait_for_function("document.getElementById('used-state').textContent.includes('Previously')",timeout=9000)
            p.check('#exclude-previous')
            p.wait_for_function("!document.getElementById('used-state').textContent.includes('Previously')",timeout=9000)
            p.goto(base+'papers.html')
            p.click('#archives article:first-child button')
            p.wait_for_selector('#papers-selected .selected-item')

    def test_month_rollover_and_tabs(self):
        with self.browser.new_context(service_workers='block') as context, context.new_page() as p:
            p.set_default_timeout(8000)
            p.clock.set_fixed_time('2026-12-31T23:59:30Z')
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            self.assertEqual(p.input_value('#papers-exam-month'),'December 2026')
            self.assertFalse(p.is_visible('#papers-print'))
            self.assertTrue(p.is_visible('#class-open'))
            p.click('#pupil-mode')
            p.wait_for_selector('#papers-print')
            self.assertFalse(p.is_visible('#class-open'))
            p.clock.set_fixed_time('2027-01-01T00:01:00Z')
            p.click('#papers-exam > summary')
            from playwright.sync_api import expect
            expect(p.locator('#papers-exam-month')).to_have_value('January 2027')
            p.fill('#papers-exam-month','March 2027')
            self.assertTrue(p.evaluate('LuisaExamSettings().monthEdited'))
            p.reload()
            self.assertEqual(p.input_value('#papers-exam-month'),'March 2027')
            with context.new_page() as fresh:
                fresh.goto(p.url)
                self.assertEqual(fresh.input_value('#papers-exam-month'),'March 2027')

    def test_teacher_class_selection(self):
        with self.browser.new_context(service_workers="block") as context, context.new_page() as p:
            p.set_default_timeout(8000)
            def teacher(route):
                text=route.fetch().text().replace('name="luisa-preferences" content="local"','name="luisa-preferences" content="ada"')
                route.fulfill(body=text.replace('</head>','<meta name="exam-teacher" content="yes"></head>'),content_type='text/html')
            p.route('**/papers.html',teacher)
            p.route('**/paper-history',lambda r:r.fulfill(json={'papers':[]}))
            p.route('**/preferences',lambda r:r.fulfill(status=204))
            first=dict(name='Example',number='00123')
            second=dict(name='Test',number='00124')
            p.route('**/exam-classes',lambda r:r.fulfill(json={'classes':[
                dict(code='A',label='Group A',members=[first]),dict(code='B',label='Group B',members=[first,second])]}))
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            p.click('#class-open')
            p.wait_for_function("document.getElementById('class-note').textContent.length>0",timeout=4000)
            self.assertFalse(p.locator('#class-controls').is_hidden(),p.locator('#class-note').inner_text())
            p.select_option('#exam-class','A')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            p.check('#class-personal')
            self.assertEqual(len(p.evaluate('LuisaClassPrint.recipients()')),1)
            p.click('[data-class-mode="1"]')
            for i in range(2):
                p.locator('#class-choices input').nth(i).check()
            self.assertEqual(len(p.evaluate('LuisaClassPrint.recipients()')),2)
            p.click('[data-class-mode="2"]')
            p.select_option('#exam-class','B')
            p.locator('#class-choices label',has_text='Test').locator('input').uncheck()
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(p=>p.number)'),['00123'])
            p.click('#class-clear')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])

    def test_maths_skill_selection(self):
        with self.context.new_page() as p:
            p.set_default_timeout(8000)
            base=f'http://127.0.0.1:{self.server.server_port}/'
            p.goto(base+'index.html#course=maths-a-level&book=maths-pure-year-1&topic=algebra-and-functions&skill=smq-1.01&question=1')
            p.wait_for_selector('#question .katex')
            p.click('#use-question')
            p.wait_for_function("document.getElementById('used-state').textContent.includes('Previously')",timeout=8000)
            p.goto(base+'papers.html')
            p.click('#archives article:first-child button')
            p.wait_for_selector('#papers-selected .selected-item')
            self.assertTrue(p.evaluate("LUISA_PAPERS_BUILDER.snapshot()[0].id.endsWith('/smq-1.01/q1')"))

    def test_cloudflare_classes_with_teacher_consent(self):
        from tests.test_student_auth import StudentAuthAcceptance
        from argon2 import PasswordHasher
        import sqlite3
        from contextlib import closing
        import urllib.parse
        f=StudentAuthAcceptance()
        f.setUp()
        self.addCleanup(f.tearDown)
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute('INSERT INTO staff_accounts(username,password_hash,force_change) VALUES(?,?,0)',('tt',PasswordHasher().hash('Synthetic-teacher-example')))
            c.execute("""INSERT INTO picker_classes(code,label,teachers) VALUES('A','A','["tt"]')""")
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('00123','Example','AB')")
            c.execute("INSERT INTO picker_members VALUES('A','00123')")
        teacher,result=f.sign_in('tt','Synthetic-teacher-example')
        self.assertEqual(result.location,'/')
        def fixture(route):
            url=urllib.parse.urlsplit(route.request.url)
            if url.hostname=='fmq-6d9.pages.dev':
                path=url.path.strip('/')
                if not path or '..' in path or not (suite.ROOT/path).is_file():
                    route.fulfill(status=404)
                else:
                    route.fulfill(path=suite.ROOT/path)
            elif url.hostname=='adazmq.marlboroughcollege.org':
                reply=teacher.get(url.path.removeprefix('/AL'),base_url='https://ada.test')
                route.fulfill(body=reply.data,status=reply.status_code,content_type=reply.content_type)
            else:
                route.abort()
        with self.browser.new_context(service_workers='block') as context, context.new_page() as p:
            context.route('**/*',fixture)
            p.set_default_timeout(10000)
            p.goto('https://fmq-6d9.pages.dev/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            with p.expect_popup() as opener:
                p.click('#class-open')
            confirm=opener.value
            confirm.wait_for_selector('#allow')
            self.assertTrue(p.is_hidden('#class-controls'))
            confirm.click('#allow')
            p.select_option('#exam-class','A')
            p.check('#class-personal')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(r=>r.number)'),['00123'])
            self.assertNotIn('Example',p.evaluate('JSON.stringify([localStorage,sessionStorage])'))
