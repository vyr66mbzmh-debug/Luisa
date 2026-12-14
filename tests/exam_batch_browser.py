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
