"""Exercise the teacher's real browser exporter with synthetic identities."""
import zipfile
import os
from pathlib import Path
from playwright.sync_api import expect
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
                self.assertEqual(win.locator('.exam-code').count(),2)
                win.locator('select').select_option('1')
                self.assertEqual(win.locator('.exam-name-blank').inner_text(),'Tess Bell')
                win.locator('select').select_option('all')
                self.assertEqual(win.locator('.exam-code').count(),4)
                self.assertEqual(win.locator('.exam-scheme-page .exam-code').count(),0)
                with win.expect_download(timeout=30000) as pending:
                    win.locator('button',has_text='Download individual').click()
                    expect(win.locator('.print-status')).to_contain_text('ZIP',timeout=29000)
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

    def test_combined_spare_and_scheme(self):
        with self.context.new_page() as page:
            page.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            page.wait_for_function("!!window.LUISA_PAPERS_EXAM")
            for mode in ('both','scheme'):
                with page.expect_popup() as opened:
                    result=page.evaluate("""async mode=>{
                        const source=(await (await fetch('exam-catalogue.json')).json()).questions[0];
                        const q=(await (await fetch(source.dataPath)).json()).questions[0];
                        const result=await LUISA_PAPERS_EXAM.create([{...q,...source,sourceKind:'past-exam'}],
                          {title:'Test',pageOverrides:{[source.id]:2},content:mode,recipients:[
                            {name:'Tess Bell',number:'00105',group:'L6A'},
                            {name:'Alex Green',number:'95310',group:'U6B'}]});
                        return [result.ready,result.schemePageCount];
                    }""",mode)
                win=opened.value
                try:
                    self.assertTrue(result[0])
                    self.assertEqual(win.locator('.exam-scheme-title').count(),1)
                    if mode=='scheme':
                        self.assertEqual(win.locator('.exam-name-blank,.exam-code,.exam-downloads').count(),0)
                        continue
                    win.locator('select').select_option('1')
                    self.assertEqual(win.locator('.exam-name-blank').inner_text(),'Alex Green')
                    self.assertEqual(win.locator('.exam-code').count(),3)
                    for label in ('Download class PDF','Download blank copy'):
                        with win.expect_download(timeout=45000) as download:
                            win.get_by_role('button',name=label).click()
                        with fitz.open(download.value.path(),filetype='pdf') as pdf:
                            if label=='Download class PDF':
                                self.assertEqual(len(pdf),8+result[1])
                                for i in (0,1,2,4,5,6):
                                    self.assertTrue(pdf[i].get_drawings())
                                for i in (3,7):
                                    self.assertEqual(pdf[i].get_images(),[])
                                    self.assertEqual(pdf[i].get_drawings(),[])
                                self.assertFalse(pdf[8].get_drawings())
                                self.assertEqual(pdf[1].get_images()[0][0],pdf[5].get_images()[0][0])
                            else:
                                self.assertEqual(len(pdf),3)
                                self.assertTrue(all(not sh.get_drawings() for sh in pdf))
                            if os.getenv('LUISA_BATCH_CHECK'):
                                pdf.save(str(Path(os.environ['LUISA_BATCH_CHECK'])/(label+'.pdf')))
                finally:win.close()

    def test_topic_title(self):
        with self.browser.new_context() as context, context.new_page() as p:
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            expect(p.locator('#pupil-mode')).to_have_attribute('aria-pressed','false')
            topics=p.locator('#papers-topics input')
            field=p.locator('#papers-exam-title')
            p.locator('#papers-topics input').first.evaluate("e=>e.click()")
            titles=p.evaluate("LUISA_PAPERS_BUILDER.topicTitles()")
            self.assertEqual(field.input_value(),titles[0]+' topic test')
            topics.nth(1).evaluate("e=>e.click()")
            titles=p.evaluate("LUISA_PAPERS_BUILDER.topicTitles()")
            self.assertEqual(field.input_value(),' and '.join(titles)+' test')
            topics.nth(2).evaluate("e=>e.click()")
            self.assertEqual(field.input_value(),'Maths Assessment')
            field.fill('My exam')
            topics.nth(1).evaluate("e=>e.click()")
            titles=p.evaluate("LUISA_PAPERS_BUILDER.topicTitles()")
            self.assertEqual(field.input_value(),' and '.join(titles)+' test')
            field.fill('Override')
            p.fill('#papers-exam-year','Custom')
            self.assertEqual(field.input_value(),'Override')
            topics.first.evaluate("e=>e.click()")
            self.assertTrue(field.input_value().endswith(' topic test'))
            self.assertEqual(p.input_value('#papers-exam-year'),'Custom')

    def test_history_mix_reuse(self):
        with self.context.new_page() as p:
            p.set_default_timeout(12000)
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.evaluate('sessionStorage.clear();localStorage.clear()')
            p.reload()
            p.wait_for_selector('#papers-source-past-papers:enabled')
            for source in ('practice','exam-style','im','madas','old-spec'):
                p.locator('#papers-source-'+source).uncheck()
            p.click('#toggle-levels')
            for level in ('easy','difficult'):
                p.check('#levels input[value='+level+']')
            p.fill('#papers-count','6')
            p.click('#papers-generate')
            def preview_paper(n,button='#papers-print'):
                with p.expect_popup() as preview:
                    p.click(button)
                try:
                    p.wait_for_selector(button+':enabled',timeout=45000)
                    self.assertEqual(p.locator('#archives article').count(),n,p.inner_text('#papers-status'))
                finally:
                    preview.value.close()
            p.wait_for_selector('.selected-item:nth-child(6)')
            self.assertEqual(p.locator('#archives article').count(),0)
            preview_paper(1)
            levels=p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r=>r.difficulty)')
            self.assertEqual(sorted(levels),['difficult']*3+['easy']*3)
            for width in (390, 768):
                p.set_viewport_size({'width':width,'height':844})
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
                self.assertEqual(p.locator('.selected-item').first.get_by_role('button',name='Move up').count(),1)
            p.set_viewport_size({'width':1280,'height':800})
            p.check('#skip-used')
            p.click('#papers-regenerate')
            p.wait_for_selector('#papers-print:enabled')
            preview_paper(2)
            self.assertFalse(p.evaluate('LuisaHistory.list()[0].state.selected.some(id=>LuisaHistory.list()[1].used.includes(id))'))
            p.uncheck('#skip-used')
            p.click('#papers-exam > summary')
            p.wait_for_selector('#papers-exam-print:enabled')
            p.fill('#papers-exam-title','Mock summer')
            self.assertEqual(p.locator('#exam-stride').count(),0)
            control=p.locator('.exam-move select').first
            self.assertEqual(control.input_value(),'')
            control.select_option('1')
            p.locator('.exam-move [data-exam-move="1"]').first.click()
            p.locator('.row-actions button').first.click()
            p.locator('#swap-level button:enabled').first.click()
            p.click('#swap-use')
            ordered=p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.id)')
            p.set_viewport_size({'width':390,'height':844})
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            p.set_viewport_size({'width':1280,'height':800})
            self.assertEqual(p.locator('#archives article').count(),2)
            p.check('input[name="papers-exam-content"][value="scheme"]')
            preview_paper(2,'#papers-exam-print')
            p.check('input[name="papers-exam-content"][value="questions"]')
            preview_paper(3,'#papers-exam-print')
            self.assertEqual(p.evaluate('LuisaHistory.list()[0].state.selected'),ordered)
            p.evaluate('LuisaHistory.flush()')
            p.click('#papers-clear')
            p.locator('#archives button',has_text='Reuse exam').first.click()
            p.wait_for_selector('#papers-exam[open] #papers-exam-print:enabled')
            self.assertEqual(p.input_value('#papers-exam-title'),'Mock summer')
            self.assertEqual(p.locator('.exam-move select').nth(1).input_value(),'1')
            self.assertEqual(p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.id)'),ordered)
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            self.assertEqual(p.locator('#levels :checked').count(),2)
            p.locator('[data-remove]').last.click()
            ordered.pop()
            p.locator('input[name="papers-exam-content"][value="both"]').check()
            with p.expect_popup() as preview:
                p.click('#papers-exam-print')
            win=preview.value
            try:
                expect(win.get_by_role('button',name='Print / Save PDF')).to_be_enabled(timeout=45000)
                for selector in ('.exam-question','.exam-scheme'):
                    self.assertEqual(win.locator(selector).evaluate_all('els=>[...new Set(els.map(e=>e.dataset.questionId))]'),ordered)
                    self.assertEqual([h for h in win.locator(selector+' .exam-heading h2').all_inner_texts() if 'continued' not in h],
                                     ['Question '+str(n+1) for n in range(len(ordered))])
            finally:
                win.close()

    def test_cross_view(self):
        with self.context.new_page() as p:
            p.set_default_timeout(9000)
            base=f'http://127.0.0.1:{self.server.server_port}/'
            p.goto(base+'textbook-view.html')
            p.evaluate('localStorage.clear()')
            p.reload()
            p.wait_for_selector('#question-select option',state='attached')
            key=p.input_value('#question-select')
            p.click('#show-all')
            expect(p.locator('#used-state')).to_contain_text('Solution viewed on')
            p.check('#exclude-previous')
            self.assertNotIn(key,p.locator('#question-select option').evaluate_all('opts=>opts.map(o=>o.value)'))
            p.uncheck('#exclude-previous')
            p.locator('#question-select').select_option(key)
            url=p.locator('#original-question').get_attribute('href')
            p.goto(base+'index.html'+url[url.index('#'):])
            expect(p.locator('#used-state')).to_contain_text('Solution viewed on')
            p.click('.reset-history')
            expect(p.locator('#used-state')).to_be_hidden()
            p.click('#full')
            expect(p.locator('#used-state')).to_contain_text('Solution viewed on')
            p.goto(base+'textbook-view.html')
            p.locator('#question-select').select_option(key)
            expect(p.locator('#used-state')).to_contain_text('Solution viewed on')
            p.goto(base+'papers.html')
            p.wait_for_selector('#papers-generate:enabled')
            expect(p.locator('#archives article')).to_have_count(0)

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

    def route_teacher(self, p, **history):
        def teacher(route):
            text=route.fetch().text().replace('name="luisa-preferences" content="local"','name="luisa-preferences" content="ada"')
            route.fulfill(body=text.replace('</head>','<meta name="exam-teacher" content="yes"></head>'),content_type='text/html')
        p.route('**/papers.html',teacher)
        p.route('**/paper-history',lambda r:r.fulfill(json={'papers':[]}))
        p.route('**/preferences',lambda r:r.fulfill(status=204))
        p.route('**/question-history',lambda r:r.fulfill(json=dict(personal={},coverage={},positions={},**history)))

    def test_independent_views_and_analytics(self):
        with self.browser.new_context(service_workers='block') as context, context.new_page() as p:
            p.set_default_timeout(10000)
            group=dict(code='L6-Ma-1e',label='L6e')
            self.route_teacher(p,classes=[group],lesson='day:1',suggested=group['code'])
            stamp='2025-04-01T12:00:00Z'
            people=[dict(name='LUISA TEST',seen={'original':stamp,'copy':stamp}),dict(name='Other',seen={})]
            p.route('**/class-activity',lambda r:r.fulfill(json={'classes':[dict(**group,pupils=people)]}))
            p.add_init_script("""window.addEventListener('DOMContentLoaded',()=>LuisaHistory.registerAliases([['original','copy']]))""")
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_function("typeof LuisaHistory!=='undefined'&&LuisaHistory.independent('copy')===1")
            p.evaluate("""()=>{
              const el=document.createElement('div');document.body.append(el);
              LuisaHistory.badge(el,el,'original',()=>{});
            }""")
            expect(p.locator('body > div > .activity-count')).to_have_text('1')
            p.get_by_role('button',name='Analytics',exact=True).click()
            expect(p.locator('.activity-metrics strong')).to_have_text(['1 / 2','1','1','0'])
            p.locator('.activity-sheet summary').first.click()
            expect(p.locator('.activity-sheet details[open] p')).to_have_count(1)
            p.locator('.activity-sheet select').select_option('7')
            expect(p.locator('.activity-metrics strong')).to_have_text(['0 / 2','0','0','0'])
            self.assertNotIn('LUISA TEST',p.evaluate('JSON.stringify([localStorage,sessionStorage])'))
            p.locator('.activity-sheet button').first.click()
            p.locator('#paper-classes').get_by_role('button',name='General').click()
            expect(p.locator('.activity-count')).to_have_count(0)

    def test_active_class_defaults_and_preview(self):
        with self.browser.new_context(service_workers='block') as context, context.new_page() as p:
            p.set_default_timeout(12000)
            classes=[dict(code='L6-Ma-1e',label='L6e'),dict(code='U6-Ma-5Y',label='U6Y')]
            self.route_teacher(p,classes=classes,lesson='day:1',suggested='U6-Ma-5Y')
            groups=[dict(**group,own=True,members=[dict(preferred='Example',surname=name,number=number)])
                    for group,name,number in zip(classes,['Wood','Ash'],['00123','00124'])]
            p.route('**/exam-classes',lambda r:r.fulfill(json={'classes':groups}))
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            def choose(name):
                p.locator('#paper-classes').get_by_role('button',name=name).click()
            year=p.locator('#papers-exam-year')
            picker=p.locator('#exam-class')
            p.click('#papers-exam > summary')
            expect(year).to_have_value('U6')
            choose('L6e')
            expect(year).to_have_value('L6')
            choose('General')
            expect(year).to_have_value('')
            choose('U6Y')
            expect(year).to_have_value('U6')
            for source in ('practice','exam-style','im','madas','old-spec'):
                p.locator('#papers-source-'+source).uncheck()
            p.check('[name="exam-mode"][value="count"]')
            p.fill('#exam-count','1')
            p.click('#papers-exam-generate')
            with p.expect_popup() as preview:
                p.click('#papers-exam-print')
            try:
                win=preview.value
                expect(win.get_by_role('button',name='Print / Save PDF')).to_be_enabled(timeout=45000)
                expect(win.locator('.exam-title')).to_have_text('U6 Maths Assessment')
                expect(win.locator('.exam-code')).to_have_count(0)
                expect(p.locator('#archives article')).to_have_count(1)
                expect(p.locator('#archives article small')).to_contain_text('U6Y')
            finally:
                preview.value.close()
            expect(picker.locator('option')).to_have_count(0)
            p.click('#class-open')
            expect(picker).to_have_value('U6-Ma-5Y')
            expect(p.locator('#class-personal')).not_to_be_checked()
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            choose('General')
            expect(picker).to_have_value('')
            expect(p.locator('#class-picked button')).to_have_count(0)
            p.click('#class-open')
            choose('L6e')
            p.click('#class-open')
            expect(picker).to_have_value('L6-Ma-1e')
            p.check('#class-personal')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()[0].name'),'Example Wood')
            p.fill('#papers-exam-year','Custom')
            picker.select_option('U6-Ma-5Y')
            expect(year).to_have_value('U6')
            year.fill('Custom')
            choose('L6e')
            expect(year).to_have_value('L6')
            expect(p.locator('#class-personal')).not_to_be_checked()
            picker.select_option('U6-Ma-5Y')
            expect(year).to_have_value('U6')
            p.check('#class-personal')
            year.fill('Custom')
            p.click('#class-open')
            p.click('#class-open')
            expect(picker).to_have_value('U6-Ma-5Y')
            expect(year).to_have_value('Custom')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()[0].name'),'Example Ash')
            p.locator('#class-choices input').last.uncheck()
            choose('General')
            expect(p.locator('#class-picked button')).to_have_count(0)
            expect(year).to_have_value('')
            choose('L6e')
            p.click('#papers-clear')
            expect(year).to_have_value('L6')
            expect(picker).to_have_value('L6-Ma-1e')
            expect(p.locator('#class-personal')).not_to_be_checked()

    def test_preserve_explicit_recipients(self):
        with self.browser.new_context(service_workers='block',viewport=dict(width=390,height=830)) as context,context.new_page() as p:
            classes=[dict(code='L6X',label='L6x'),dict(code='U6Y',label='U6Y')]
            self.route_teacher(p,classes=classes,lesson='day:1',suggested='L6X')
            groups=[dict(**group,own=True,members=[dict(preferred='LUISA TEST',surname=str(i),number=str(i)) for i in pair])
                    for group,pair in zip(classes,[[12345,12346],[12347,12348]])]
            p.route('**/exam-classes',lambda r:r.fulfill(json={'classes':groups}))
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            p.click('#class-open')
            p.check('#class-personal')
            p.locator('#class-choices input').last.uncheck()
            p.click('#class-open')
            p.locator('#paper-classes').get_by_role('button',name='U6Y').click()
            expect(p.locator('#papers-exam-year')).to_have_value('U6')
            expect(p.locator('#class-personal')).not_to_be_checked()
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            p.click('#class-open')
            expect(p.locator('#class-picked button')).to_have_count(1)
            p.check('#class-personal')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(r=>r.number)'),['12345'])

    def test_teacher_class_selection(self):
        with self.browser.new_context(service_workers="block") as context, context.new_page() as p:
            p.set_default_timeout(8000)
            self.route_teacher(p,classes=[dict(code='L6X',label='X')])
            first=dict(preferred='Example',surname='Wood',number='00123')
            second=dict(preferred='Test',surname='Ash',number='00124')
            p.route('**/exam-classes',lambda r:r.fulfill(json={'classes':[
                dict(code='U6B',label='Group B',members=[first,second],own=False),
                dict(code='H1',label='Hundred',members=[first]),dict(code='L6X',label='X',members=[first],own=True)]}))
            p.goto(f'http://127.0.0.1:{self.server.server_port}/papers.html')
            p.wait_for_selector('#papers-source-past-papers:enabled')
            p.click('#papers-exam > summary')
            p.click('#class-open')
            p.wait_for_function("document.getElementById('class-note').textContent.length>0",timeout=4000)
            self.assertFalse(p.locator('#class-controls').is_hidden(),p.locator('#class-note').inner_text())
            p.select_option('#exam-class','L6X')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])
            p.check('#class-personal')
            self.assertEqual(p.input_value('#papers-exam-year'),'L6')
            self.assertEqual(p.locator('#exam-class option').all_text_contents(),['Choose a class','X','── Other A-level classes ──','Group B'])
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()[0].name'),'Example Wood')
            p.click('[data-class-mode="1"]')
            for i in range(2):
                p.locator('#class-choices input').nth(i).check()
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(r=>r.name)'),['Test Ash','Example Wood'])
            self.assertEqual(p.input_value('#papers-exam-year'),'Sixth Form')
            self.assertTrue(p.is_visible('#exam-year-warning'))
            p.locator('#paper-classes').get_by_role('button',name='General').click()
            self.assertEqual(p.input_value('#papers-exam-year'),'Sixth Form')
            self.assertTrue(p.is_visible('#exam-year-warning'))
            p.fill('#papers-exam-year','Custom year')
            p.click('[data-class-mode="2"]')
            p.select_option('#exam-class','U6B')
            p.locator('#class-choices label',has_text='Test').locator('input').uncheck()
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(p=>p.number)'),['00123'])
            self.assertEqual(p.input_value('#papers-exam-year'),'L6')
            p.click('#class-clear')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients()'),[])

    def test_maths_skill_selection(self):
        with self.context.new_page() as p:
            p.set_default_timeout(8000)
            base=f'http://127.0.0.1:{self.server.server_port}/'
            p.goto(base+'index.html#course=maths-a-level&book=maths-pure-year-1&topic=algebra-and-functions&skill=smq-1.01&question=1')
            p.wait_for_selector('#question .katex')
            p.evaluate('localStorage.clear()')
            p.reload()
            p.click('#full')
            expect(p.locator('#used-state')).to_contain_text('Solution viewed on')
            p.goto(base+'papers.html')
            p.wait_for_selector('#papers-generate:enabled')
            self.assertTrue(p.evaluate("LuisaHistory.used('maths-a-level/maths-pure-year-1/algebra-and-functions/smq-1.01/q1')"))
            expect(p.locator('#archives article')).to_have_count(0)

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
            c.execute("""INSERT INTO picker_classes(code,label,teachers) VALUES('L6-Ma-1x','L6X','["tt"]')""")
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('00123','Example','AB')")
            c.execute("INSERT INTO picker_members VALUES('L6-Ma-1x','00123')")
            c.execute("INSERT INTO pupil_question_state VALUES('00123','seen','sample','2026-01-01T10:00:00Z')")
        teacher,result=f.sign_in('tt','Synthetic-teacher-example')
        self.assertEqual(result.location,'/')
        def fixture(route):
            url=urllib.parse.urlsplit(route.request.url)
            if url.hostname=='fmq-6d9.pages.dev':
                path=url.path.strip('/')
                if path=='papers.html':
                    text=(suite.ROOT/path).read_text().replace('</head>','<script data-roster="al-wheel.json"></script></head>')
                    route.fulfill(body=text,content_type='text/html')
                elif path=='al-wheel.json':
                    route.fulfill(json={'L6x':[],'u6c':[]})
                elif not path or '..' in path or not (suite.ROOT/path).is_file():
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
            p.locator('#paper-classes').get_by_role('button',name='u6c').click()
            expect(p.locator('#papers-exam-year')).to_have_value('U6')
            p.locator('#paper-classes').get_by_role('button',name='L6x').click()
            expect(p.locator('#papers-exam-year')).to_have_value('L6')
            p.evaluate("window.addEventListener('message',e=>{if(e.data.type==='luisa-counts')window.shared=e.data})")
            p.fill('#papers-exam-year','Lower Sixth')
            with p.expect_popup() as bridge:
                p.get_by_role('button',name='Connect class counts').click()
            bridge.value.click('#allow',timeout=8000)
            p.wait_for_function("LuisaHistory.independent('sample')===1")
            self.assertEqual(p.evaluate('window.shared.classes[0]'),
                dict(label='L6X',code='L6-Ma-1x',size=1,counts={'sample':1}))
            expect(p.get_by_role('button',name='Analytics',exact=True)).to_be_visible()
            with p.expect_popup() as opener:
                p.click('#class-open')
            confirm=opener.value
            confirm.wait_for_selector('#allow')
            self.assertTrue(p.is_hidden('#class-controls'))
            confirm.click('#allow')
            expect(p.locator('#exam-class')).to_have_value('L6-Ma-1x')
            expect(p.locator('#papers-exam-year')).to_have_value('Lower Sixth')
            p.locator('#paper-classes').get_by_role('button',name='u6c').click()
            expect(p.locator('#exam-class')).to_have_value('')
            expect(p.locator('#papers-exam-year')).to_have_value('U6')
            p.select_option('#exam-class','L6-Ma-1x')
            self.assertEqual(p.evaluate('LuisaHistory.currentClass()'),'L6x')
            p.check('#class-personal')
            p.fill('#class-missing input','TestSurname')
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(r=>r.name)'),['Example TestSurname'])
            self.assertEqual(p.evaluate('LuisaClassPrint.recipients().map(r=>r.number)'),['00123'])
            self.assertNotIn('Example',p.evaluate('JSON.stringify([localStorage,sessionStorage])'))
            self.assertEqual(p.input_value('#papers-exam-year'),'L6')
            p.fill('#papers-exam-title','Outgoing exam')
            # Simulate the handoff after Reuse has staged the incoming exam.
            incoming={'title':'Incoming exam','instructions':'Different','pageOverrides':{'qB':2}}
            p.evaluate('''settings=>{
              sessionStorage.setItem('luisa-papers-exam-v1',JSON.stringify(settings));
              dispatchEvent(new PageTransitionEvent('pagehide'));
            }''',incoming)
            self.assertEqual(p.evaluate("JSON.parse(sessionStorage.getItem('luisa-papers-exam-v1'))"),incoming)
            self.assertEqual(p.evaluate("LuisaClassPrint.recipients()"),[])
            self.assertEqual(p.locator('#class-picked button,#class-missing input,#exam-class option').count(),0)
