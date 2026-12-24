"""Phone entrance layout and A Level return navigation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import threading
import unittest
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

ROOT = Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?', 1)[0] == '/course-home':
            self.path = '/courses/index.html'
        return super().do_GET()
    def log_message(self, *_args):
        pass

@unittest.skipUnless(sync_playwright, 'Playwright is required for course entrance checks')
class CourseEntrance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT)))
        cls.server.request_queue_size = 128
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL') or None)
        cls.base = f'http://127.0.0.1:{cls.server.server_port}/'
    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.playwright.stop(); cls.server.shutdown(); cls.server.server_close()
    def test_triangle_names_follow_midpoints(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-13/index.html?slide=1')
        page.click('#clear')
        for step in range(1, 7):
            page.click('#next-step')
            if step not in (2, 6):
                continue
            names = page.locator('.example svg text[transform]').evaluate_all(
                """tags=>Object.fromEntries(tags.map(t=>{
                    const m=t.transform.baseVal.consolidate().matrix;
                    return [t.textContent,[m.e,m.f]];
                }))""")
            base, upright = ('adjacent', 'opposite') if step == 2 else ('opposite', 'adjacent')
            self.assertEqual(names[base][0], (50+235)/2)
            self.assertEqual(names[upright][1], (20+125)/2)
            x, y = names['hypotenuse']
            self.assertAlmostEqual((x-142.5)*185-(y-72.5)*105, 0, delta=.01)

    def test_original_selection_leaves_artwork_unchanged(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/11-9/index.html?page=3')
        page.click('#colours .red')
        page.click('#clear')
        page.evaluate('document.fonts.ready')
        for mode in ('band', 'full'):
            if mode == 'full':
                page.click('#view')
            crop = page.locator('.data-crop')
            before = crop.screenshot()
            target = crop.locator('.hit-area[data-q="1"]')
            target.hover()
            self.assertEqual(page.locator('.pick.indicated').get_attribute('data-q'), '1')
            target.click()
            target.click()
            crop.locator('.hit-area[data-q="0"]').focus()
            self.assertEqual(page.locator('.pick[aria-pressed=true]').get_attribute('data-q'), '1')
            self.assertTrue(before == crop.screenshot(), mode)
            # Tap inside (c) where the previous (b) rectangle extended over it.
            box = crop.locator('.hit-area[data-q="2"]').bounding_box()
            page.mouse.click(box['x']+.6*box['width'], box['y']+.6*box['height'])
            self.assertEqual(page.locator('.pick[aria-pressed=true]').get_attribute('data-q'), '2')
            page.click('#clear')

    def test_student_finance_reading_survives_chapter_restriction(self):
        context = self.browser.new_context(service_workers='block')
        self.addCleanup(context.close)
        page = context.new_page()
        page.add_init_script("""document.addEventListener('DOMContentLoaded', () => {
            document.documentElement.dataset.luisaEdition = 'student';
        });""")
        for book, lessons in [('quant-finance-intro', ['T00-L1']), ('quant-finance', ['T01-L1', 'T01-L2', 'T02-L1'])]:
            base = self.base + 'resources/teaching/v003/' + book + '/'
            index = {'topics': {}, 'skills': {}, 'chapters': [{'number': 1, 'title': 'Example'}]}
            slides = [{'sourceSlide': n, 'lesson': lesson, 'title': 'Example', 'shapes': [],
                       'headerShapes': [], 'animation': [], 'covers': []}
                      for n, lesson in enumerate(lessons, 1)]
            page.route(base + 'index.json*', lambda route: route.fulfill(json=index))
            page.route(base + 'chapter-01.json*', lambda route: route.fulfill(
                json={'width': 960, 'height': 540, 'slides': slides}))
            page.goto(self.base + 'teaching-lesson-viewer.html?book=' + book + '&chapter=1')
            page.locator('#slide-select option').first.wait_for(state='attached', timeout=10000)
            page.locator('details.resources summary').click()
            link = page.locator('#book-pdf')
            for n, lesson in enumerate(lessons):
                if n:
                    page.locator('#slide-select').select_option(str(n))
                if lesson == 'T02-L1':  # Wrong chapter must clear the previous entry.
                    self.assertIsNone(link.get_attribute('href'))
                    self.assertFalse(link.is_visible())
                    continue
                self.assertEqual(link.get_attribute('href'), 'resources/teaching/v003/quant-finance/lesson-pdf/'
                                 + lesson.lower() + '-reading.pdf')
                self.assertTrue(link.is_visible(), lesson)
        page.goto(self.base + 'teaching-lesson-viewer.html?book=further-core-pure-2&chapter=1')
        page.locator('#slide-select option').first.wait_for(state='attached', timeout=10000)
        page.locator('details.resources summary').click()
        self.assertFalse(page.locator('#book-pdf').is_visible())
        self.assertIsNone(page.locator('#book-pdf').get_attribute('href'))

    def test_revision_waits_for_decoded_pages_before_first_tap(self):
        # Hold the embedded artwork at the actual asynchronous boundary.
        context = self.browser.new_context(has_touch=True, service_workers='block')
        self.addCleanup(context.close)
        page = context.new_page()
        page.add_init_script("""{
            const read = Response.prototype.json;
            const pending = new Promise(resolve => { window.finishLoading = resolve; });
            Response.prototype.json = async function () {
                if (!this.url) await pending;
                return read.call(this);
            };
        }""")
        for number in range(1, 14):
            with self.subTest(booklet=number):
                page.goto(self.base + f'igcse/rev-{number:02}/index.html')
                self.assertTrue(page.locator('#status').is_visible())
                self.assertTrue(page.locator('#home').is_visible())
                for selector in ('#toggle', '#book', '#next', '#scheme', '#fullscreen', '#worked', '#pupil'):
                    self.assertFalse(page.locator(selector).is_visible(), selector)
                page.evaluate('finishLoading()')
                page.locator('#toggle').tap()
                self.assertTrue(page.locator('#credit').is_visible())
                self.assertEqual(page.locator('#toggle').inner_text(), 'Hide')
                page.locator('#scheme').tap()
                self.assertTrue(page.locator('#guide').is_visible())
                page.locator('#next').tap()
                self.assertEqual(page.locator('#pane').inner_html(), '')

    def test_unit_circle_and_discontinuities(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/fm-11-38/index.html?slide=0')
        frame = page.frame_locator('main iframe')
        frame.locator('#range').select_option('720')
        frame.locator('[data-mode=tan]').click()
        for angle, expected in [(-270, 'undefined'), (-90, 'undefined'), (45, '1'),
                                (90, 'undefined'), (270, 'undefined'), (360, '0')]:
            slider = frame.locator('#slider')
            slider.evaluate("""(s,v)=>{s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}))}""", angle)
            value = frame.locator('#valtan').inner_text()
            if expected == 'undefined':
                self.assertEqual(value, expected)
            else:
                self.assertEqual(float(value.replace('−', '-')), float(expected))
        self.assertGreaterEqual(frame.locator('#tracetan').get_attribute('d').count('M'), 5)
        page.click('#clear')
        self.assertEqual(slider.input_value(), '0')
        frame.locator('#next').click()
        self.assertEqual(slider.input_value(), '15')

        slider.evaluate("""s=>{s.value=-120;s.dispatchEvent(new Event('input',{bubbles:true}))}""")
        for expected in ('-120', '0'):
            page.click('#next')
            page.click('#previous')
            frame.locator('#slider').wait_for()
            self.assertEqual(frame.locator('#slider').input_value(), expected)
            self.assertEqual(frame.locator('#range').input_value(), '720')
            self.assertEqual(frame.locator('[data-mode=tan]').get_attribute('aria-pressed'), 'true')
            page.click('#clear')

    def test_lesson_anchor_survives_regrouping(self):
        page = self.browser.new_page(viewport={'width': 820, 'height': 1180})
        self.addCleanup(page.close)
        lesson = self.base + 'igcse/10-7/index.html'
        def owner_page(route):
            response = route.fetch()
            html = response.text().replace('</head>', '<meta name="igcse-access" content="owner" data-classes="R9" data-scope="public"></head>')
            route.fulfill(response=response, body=html)
        page.route(lesson + '*', owner_page)
        page.goto(lesson + '?page=3')
        title = page.locator('#slide-select option:checked').inner_text()
        self.assertIn('p. 3', title)
        page.set_viewport_size({'width': 1366, 'height': 768})
        page.goto(lesson)
        self.assertEqual(page.locator('#slide-select option:checked').inner_text(), title)
        page.click('#more')
        page.locator('a[href*="practice="]').first.click()
        page.set_viewport_size({'width': 820, 'height': 1180})
        page.click('#pupil')
        self.assertEqual(page.locator('#slide-select option:checked').inner_text(), title)

    def test_metric_speed_table_respects_printed_givens(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/10-11/?practice=3.10.20')
        page.wait_for_selector('.pick[data-q="1"]')
        values = page.locator('.data-crop .drawn .in-answer')
        first = page.locator('.pick[data-q="1"]')
        for expected in ([], ['1500 m'], ['1500 m', '25 m']):
            first.click()
            self.assertEqual(values.all_text_contents(), expected)
        page.click('#all')
        self.assertEqual(values.count(), 11)
        self.assertEqual(values.all_text_contents().count('1 hour'), 1)
        if page.locator('#view').inner_text() == 'Full':
            page.click('#view')
        page.click('#all')
        self.assertEqual(values.count(), 22)
        self.assertEqual(values.all_text_contents(), [
            '1500 m', '25 m', '45000 m', '750 m', '12.5 m',
            '126000 m', '1 hour', '2100 m', '1 minute', '35 m', '1 second',
            '9000 m', '9 km', '1800 m', '108000 m', '108 km',
            '450 m', '1 minute', '27000 m', '1 hour', '27 km', '1 hour',
        ])
        page.click('#clear')
        self.assertEqual(values.count(), 0)

    def test_frequency_tables_reveal_only_the_blank_cells(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        for topic, sheet, count in [('10-19', '4.2.01', 45), ('10-19', '4.2.03', 25), ('9-55', '5.2.10', 54)]:
            with self.subTest(sheet=sheet):
                page.goto(self.base + f'igcse/{topic}/index.html?practice={sheet}')
                if page.locator('#view').inner_text() == 'Full':
                    page.click('#view')
                answer = page.locator('.field .in-answer')
                self.assertEqual(answer.count(), 0)
                page.click('#next-step')
                self.assertEqual(answer.count(), int(sheet == '5.2.10'))
                page.click('#all')
                self.assertEqual(answer.count(), count)
                page.click('#clear')
                self.assertEqual(answer.count(), 0)

    def test_compact_original_answers_stay_beside_each_question(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-9/index.html?practice=1.6.01')
        page.evaluate('document.fonts.ready')
        source = page.locator('.data-crop img').get_attribute('src')
        answers = page.locator('.data-crop .box-working .answer:visible')
        first = page.locator('.pick[data-q="0"]')
        first.click()
        self.assertEqual(answers.count(), 0)
        first.click()
        self.assertEqual(answers.count(), 1)
        self.assertIn('25', answers.first.inner_text())
        self.assertEqual(first.locator('.in-answer').count(), 0)
        page.click('#all')
        self.assertEqual(answers.count(), 10)
        page.set_viewport_size({'width': 1024, 'height': 768})
        first.click()
        self.assertEqual(answers.count(), 10)
        self.assertTrue(answers.evaluate_all("""xs => xs.every(el => {
            const r=el.getBoundingClientRect(), box=el.closest('.box-working').getBoundingClientRect();
            return r.left>=box.left-1 && r.right<=box.right+1 &&
                r.top>=box.top-1 && r.bottom<=box.bottom+1;
        })"""))
        page.click('#clear')
        self.assertEqual(answers.count(), 0)
        self.assertEqual(page.locator('.data-crop img').get_attribute('src'), source)

    def test_part_reveals_keep_their_original_diagrams(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/11-28/index.html?page=14')
        for question in (6, 8):
            page.click('#next')
            if question == 8:
                page.click('#next')
            diagram = page.locator('main .question svg')
            original = diagram.evaluate('x=>x.outerHTML')
            page.click('#all')
            self.assertEqual(diagram.count(), 1)
            self.assertEqual(diagram.evaluate('x=>x.outerHTML'), original)
            self.assertGreater(page.locator('main .question .answer').count(), 0)
        page.goto(self.base + 'igcse/rev-10/index.html')
        page.select_option('#question', 'B10-1-02')
        parts = page.locator('.part')
        parts.nth(1).click()
        parts.nth(1).click()
        self.assertEqual(page.locator('.working-row').count(), 1)
        self.assertIn('2.755', page.locator('#working').inner_text())
        self.assertNotIn('2.745', page.locator('#working').inner_text())
        page.click('#scheme')
        self.assertEqual(page.locator('#pane .criterion').count(), 1)
        parts.first.click()
        self.assertIn('2.745', page.locator('.working-row').first.inner_text())
        page.click('#method')
        self.assertEqual(page.locator('#working, #pane').all_inner_texts(), ['', ''])

    def test_activity_reveal_reset_and_completion(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        for topic, slide, steps in [('10-26', 0, 3), ('10-26', 1, 6), ('10-62', 3, 2), ('10-62', 4, 6)]:
            with self.subTest(topic=topic, slide=slide):
                page.goto(self.base + f'igcse/{topic}/index.html?slide={slide}')
                page.frame_locator('main iframe').locator('body').wait_for()
                page.click('#clear')
                self.assertEqual(page.locator('.counter').inner_text(), f'0 / {steps}')
                page.click('#next-step')
                self.assertEqual(page.locator('.counter').inner_text(), f'1 / {steps}')
                page.click('#all')
                self.assertEqual(page.locator('.counter').inner_text(), f'{steps} / {steps}')
                page.click('#clear')
                self.assertEqual(page.locator('.counter').inner_text(), f'0 / {steps}')

    def test_menu_and_question_sources(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://**', lambda r: r.abort())
        page.goto(self.base + 'lesson-viewer.html?chapter=2&slide=8')
        page.wait_for_function('window.FMQ_TEST?.getState()?.slide?.sourceSlide===8')
        page.locator('a[href*="geogebra.org/classic"]').first.click()
        buttons = page.locator('.luisa-model-menu button')
        buttons.first.wait_for(timeout=7000)
        self.assertEqual(buttons.evaluate_all('bs=>bs.map(b=>b.firstChild.textContent)'),
                         ['Question 3i', 'Question 3h', 'Question 4', 'Question 5'])
        self.assertIn('6x²-7=11x', buttons.nth(0).inner_text())
        self.assertIn('5x²-10x²=-7+x+x²', buttons.nth(1).inner_text())
        labels = page.evaluate(r"""async ()=>{
            const {models}=await import('/resources/models/catalogue.js');
            const {questionParts}=await import('/resources/models/question-parts.js');
            const slide=(await (await fetch('/resources/pure-year-1/v11/chapter-02.json')).json()).slides[8];
            const labelled=(d,count,prompt)=>questionParts(d,Array.from({length:count},
                ()=>({label:'Question 7',prompt}))).map(m=>m.label);
            const data=models({slide,n:slide.sourceSlide,pure:true,title:slide.title});
            return [data.map(m=>m.label),data[1].desc,
                labelled({revision:{number:'7',parts:['a','b.i','b.ii']}},2),
                labelled({},3,'7. (a) Sets (i) Integers (ii) Naturals (b) Rationals'),
                labelled({},2,'\\begin{parts}\\item One \\item Two\\end{parts}'),
                labelled({},1,'Find f(x) and g(y).')];
        }""")
        self.assertEqual(labels, [['Question 2h', 'Question 3e', 'Question 3f'], '(2x+8)²=100',
                                  ['Question 7a', 'Question 7b(i), 7b(ii)'],
                                  ['Question 7a(i)', 'Question 7a(ii)', 'Question 7b'],
                                  ['Question 7a', 'Question 7b'], ['Question 7']])

        mixed = page.evaluate('''async ()=>{
            const {models}=await import('/resources/models/catalogue.js');
            const check=async (c,id)=>{
                const deck=await (await fetch('/resources/pure-year-1/v11/chapter-'+c+'.json')).json();
                const slide=deck.slides.find(s=>s.id==='p1-c'+c+'-s'+id);
                return models({slide,n:slide.sourceSlide,title:slide.title}).map(m=>m.label);
            };
            return Promise.all([check('06','031'),check('07','019'),check('14','015'),check('14','025')]);
        }''')
        self.assertEqual(mixed, [
            ['Question 1', 'Question 2a, 2b', 'Question 2c', 'Question 3i', 'Question 3ii, 3iii'],
            ['Question 1a', 'Question 1b, 1c', 'Question 2'],
            ['Question 7a, 7b, 7c', 'Question 7a', 'Question 7b', 'Question 7c'],
            ['Question 6a, 6b']])

    def test_question_models_and_blank_option(self):
        page = self.browser.new_page(service_workers='block', has_touch=True)
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda route: route.abort())
        page.goto(self.base + 'igcse/11-9/?anchor=3:band0')
        page.wait_for_selector('.pick[data-q="1"]')
        page.locator('.pick[data-q="1"]').click()
        before = page.locator('main').inner_text()
        trigger = page.locator('a[href*="geogebra.org/classic"]').first
        trigger.press('ArrowDown')
        panel = page.locator('.luisa-model-menu')
        panel.locator('button').first.wait_for()
        self.assertIn('(b)', panel.locator('button.selected').inner_text())
        self.assertIn('Open blank GeoGebra', panel.get_by_role('menuitem').last.inner_text())
        self.assertEqual(panel.locator('a').get_attribute('target'), '_blank')
        page.keyboard.press('Enter')
        frame = page.frame_locator('dialog.luisa-construction iframe')
        frame.locator('#controls input').first.wait_for()
        self.assertEqual(frame.locator('#controls input').evaluate_all('a=>a.map(e=>e.valueAsNumber)'), [15,11,32])
        frame.locator('#close').tap()
        self.assertEqual(page.locator('main').inner_text(), before)
        trigger.tap()
        panel.locator('button').first.wait_for()
        page.keyboard.press('Escape')
        self.assertEqual(panel.count(), 0)
        page.context.route('https://www.geogebra.org/classic*', lambda route: route.fulfill(body='Classic'))
        trigger.tap()
        with page.expect_popup(timeout=5000) as popup:
            panel.locator('a').tap()
        self.assertIn('www.geogebra.org/classic', popup.value.url)
        popup.value.close()
        self.assertEqual(panel.count(), 0)
        self.assertEqual(page.locator('main').inner_text(), before)
        page.goto(self.base + 'igcse/9-13/')
        out = page.evaluate(r"""async () => {
            const {models}=await import('/resources/models/catalogue.js');
            const {curve}=await import('/resources/models/functions.js');
            const revision={number:'15',maths:['y=-\\frac2x','y=5-x^2','y=-2x^3']};
            const items=models({revision});
            const source={slide:{title:'Graphs',shapes:[
                {transcription:{tex:'\\textbf{2(a)}\\quad \\[y=x^3+1\\]'}},
                {answerFor:'a',transcription:{tex:'y=x+2'}}
            ]}};
            const lines=models({line:[['x',2],['y',-2.5],['m',1],['m',-1]].map((axis,i)=>({task:{axis},label:String(i+1)}))});
            return [lines.map(m=>m.abc||[m.kind,m.dir,m.value]),items.map(m=>m.label),curve(items[0].source).at(2),items[1].abc,
                curve(items[2].source).at(-2),models(source).map(q=>q.label),
                curve('x+Delete(A)'),curve('x+y'),curve('\\frac{x^2}{x+1}').at(2)];
        }""")
        self.assertEqual(out, [[['axis','x',2],['axis','y',-2.5],[0,1,0],[0,-1,0]],['Question 15'] * 3, -1, [-1,0,5], 16, ['Question 2a'], None, None, 4/3])

    def test_contained_green_crop_keeps_its_bookmark(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/11-50/?anchor=6:band4')
        page.wait_for_function('window.LuisaModelPage?.().s.page===6')
        self.assertEqual(page.locator('#colours button').all_text_contents(), ['Red','Amber','Green','Purple'])
        self.assertEqual(page.evaluate('LuisaModelPage().targets.map(t=>t.label)'), ['(h)','(i)','(j)'])
        page.locator('#all').click()
        self.assertIn('2.7', page.locator('main').inner_text())

    def test_decimal_is_not_a_question_number(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/10-16/')
        data = page.evaluate("""async () => {
            const {models}=await import('/resources/models/catalogue.js');
            const targets=['0.06x=1.5','1.0035x=291015','6.5-5x=2.5x-4'].map((text,idx)=>
              ({idx,label:'(d)',colour:'red',work:['$'+text+'$']}));
            return models({ig:{code:'10-16',s:{original:true,p:{}},targets}}).map(q=>[q.label,q.abc]);
        }""")
        self.assertEqual(data,[['Red  (d)',[0,.06,-1.5]],['Red  (d)',[0,1.0035,-291015]],['Red  (d)',[0,-7.5,10.5]]])

    def test_gradient_units_rounding_and_cosine_sources(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda r: r.abort())
        page.goto(self.base + 'resources/models/index.html')
        data = page.evaluate(r"""async () => {
            const {models}=await import('./catalogue.js');
            const {plotStudy}=await import('./studies.js');
            function worksheet(sheet,idx,work=[]){
              return models({ig:{code:'11-9',s:{original:true,p:{sheet}},targets:[{idx,label:'(a)',work}]}})[0];
            }
            const answer=(q,show=true)=>{
              let results=[];
              plotStudy(q,{api:{setCoordSystem(){}},obj(){},pt(){},show,fmt:n=>n,stats:r=>results=r});
              return results.map(r=>r[1]);
            };
            const topic=(code,title,lead)=>models({ig:{code,s:{d:{title,lead},p:{title}},targets:[]}});
            for(const [code,title] of [['fm-10-28','Count by stages'],['9-23','Area of a Trapezium'],
              ['9-23','Angles and parallel lines'],['10-11','Speed and average speed'],['9-9','Simplifying index expressions'],
              ['fm-10-41','Exponential functions'],['fm-10-41','Completing the square']]){
              if(topic(code,title).length)throw Error('A title is not a question');
            }
            for(const [a,b,c] of [[5,8,120],[6,9,105]]){
              const [q]=topic('11-9','Obtuse angles and the cosine rule',
                'Two sides measure '+a+' and '+b+' with an included angle of '+c+'°.');
              if(q.kind!=='triangle'||q.sides.join()!==[a,b,c].join())throw Error('Wrong printed givens');
            }
            const angle=worksheet('3.9.06-1.svg',5,['$\\cos m=\\frac{7^2+6^2-8^2}{2\\times 7\\times 6}$']);
            const line=models({line:[{label:'12',task:{set:17,ask:'$(-5,-2.5)$ and $(5,-6.5)$',steps:['']}}]})[0];
            const volume=worksheet('3.10.06-1.svg',0);
            const signed=worksheet('1.10.09-1.svg',0);
            const motion=models({revision:{number:12,topic:'Calculus',maths:['s=t^3-5t^2-8t+3'],skills:['Velocity']}})[0];
            if(!motion.time||motion.source!=='y=x^3-5x^2-8x+3')throw Error('Displacement expression');
            const wait=models({slide:{id:'fs1-03-23',chapter:3,sourceSlide:23,shapes:[]}})[0];
            window.postMessage({luisaModel:{result:{out:[angle]},i:0,d:{title:'Cosine rule'}}},location.origin);
            return [angle.params.map(row=>row[1]),angle.commands[2].includes('acos('),answer(line),answer(volume),answer(signed),
                    answer(worksheet('1.9.01-1.svg',0)),answer(volume,false),answer(wait)[0],
                    answer(worksheet('1.9.01-1.svg',27))[2],answer({...wait,values:[.9,1]})[1]];
        }""")
        self.assertEqual(data, [[7,6,8],True,[-4,10,-.4],[500],[-10],['9','10','10'],[],12,'1.00','1e-24'])
        fields = page.locator('#controls input')
        fields.first.wait_for(state='attached')
        self.assertEqual(fields.evaluate_all('a=>a.map(e=>e.getAttribute("aria-label"))'), ['AB (cm)', 'AC (cm)', 'BC (cm)'])
        field = fields.nth(2)
        self.assertEqual(field.input_value(), '8')

    def test_distinct_questions_constants_and_covered_answers(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda r: r.abort())
        page.goto(self.base + 'resources/models/index.html')
        data = page.evaluate(r"""async () => {
            const {models}=await import('./catalogue.js');
            const {question}=await import('./source-panel.js');
            const get=async (book,c,n)=>{
                const path='../'+book+'/chapter-'+String(c).padStart(2,'0')+'.json';
                const slide=(await (await fetch(path)).json()).slides[n-1];
                return models({slide,pure:true,title:slide.title});
            };
            const pure=(c,n)=>get('pure-year-1/v11',c,n);
            const alg=await pure(2,17), trig=await pure(10,22), pop=await pure(14,17);
            const imaginary=await get('teaching/v003/core-pure-1',1,26);
            const energy=await get('teaching/v003/further-mechanics-1',2,10);
            question((await pure(1,21))[0],{});
            return {alg:alg.map(m=>m.label),last:alg.at(-1).commands[0],
                tangent:trig.map(m=>m.commands[0]),population:pop[0].commands[0],
                trial:imaginary.some(m=>m.params?.some(p=>p[0]==='Trial i')),
                energy:energy.map(m=>m.prompt),math:document.querySelectorAll('#source .katex').length};
        }""")
        self.assertEqual(data['alg'], ['Question 4 · 2C', 'Question 5', 'Question 4 · 2D'])
        self.assertIn('2*@1*x+@2', data['last'])
        self.assertIn('2*cos', data['tangent'][0])
        self.assertIn('tan', data['tangent'][1])
        self.assertIn('100*exp(3*x)', data['population'])
        self.assertFalse(data['trial'])
        self.assertEqual(len(data['energy']), 4)
        self.assertNotRegex(' '.join(data['energy']), r'(125|9000|50|1690)\s*J')
        self.assertGreater(data['math'], 0)

    def test_geo_question_groups_and_intervals(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda r: r.abort())
        page.goto(self.base + 'resources/models/index.html')
        data = page.evaluate(r"""async () => {
            const {models}=await import('./catalogue.js');
            const {discovery}=await import('./discovery.js');
            const {prompts}=await import('./discovery-data.js');
            const {question}=await import('./source-panel.js');
            const {validCommand}=await import('./construction.js');
            const get=async (c,n)=>{
                const url='../pure-year-1/v11/chapter-'+String(c).padStart(2,'0')+'.json';
                const slide=(await (await fetch(url)).json()).slides[n-1];
                return models({slide,pure:true,title:slide.title});
            };
            const {groupedTable}=await import('./comparisons.js');
            const source=String.raw`\begin{array}{l|ccc}\text{Height (cm)}&0\!-\!5&5\!-\!8&8\!-\!10\\\hline\text{Frequency}&15&24&18\end{array}`;
            const study=t=>groupedTable(t+' '+source,'We do')[0];
            const bars=Object.entries(prompts).filter(([,a])=>a[0]==='bins').map(([key])=>{
                const j=key.indexOf('/');
                return discovery(key.slice(0,j),key.slice(j+1))[0].bins;
            });
            const sketches=await get(12,67),pairs=await get(4,24),starter=await get(14,2);
            const choices=sketches.map(m=>m.figures.join());
            const pic=question(sketches[1],{byId:{'given-a':'data:image/png;base64,AA==',
                'given-b':'data:image/png;base64,AQ=='}});
            return {classes:study('Draw a histogram').bins,
                totals:study('Cumulative frequency').commands,
                products:study('Estimate the mean').readouts,bars,choices,second:pic?.src,pairs:pairs.map(m=>m.commands.slice(0,3)),
                scatter:starter.find(m=>m.desc==='Line of best fit')?.commands,
                paths:sketches.every(m=>m.commands.some(x=>x.includes('Curve('))),
                safe:sketches.concat(starter,pairs).every(m=>m.commands.every(validCommand)),
                unknown:models({slide:{id:'test-only',title:'Trigonometry',
                    shapes:[{transcription:{tex:'Explore the topic.'}}]}}).length};
        }""")
        self.assertEqual(data['classes'], [[0, 5, 15], [5, 8, 24], [8, 10, 18]])
        self.assertIn('D=(10,@0+@1+@2)', data['totals'])
        self.assertEqual(data['products'][1][1], '6.5*@1')
        self.assertIn([[0, 2, 8], [2, 6, 8], [6, 10, 12]], data['bars'])
        for bars in data['bars']:
            self.assertTrue(all(a < b and f >= 0 for a, b, f in bars))
            self.assertTrue(all(a[1] == b[0] for a, b in zip(bars, bars[1:])))
        self.assertEqual(data['choices'], ['given-' + s for s in 'abcdef'])
        self.assertEqual(data['second'], 'data:image/png;base64,AQ==')
        self.assertTrue(data['paths'] and data['safe'])
        self.assertEqual(len(data['pairs']), 5)
        self.assertEqual(data['pairs'][-1][::2], ['f(x)=-3/x', 'g(x)=-8/x'])
        self.assertIn('E=(5.8,12.8)', data['scatter'])
        self.assertEqual(data['unknown'], 0)

    def test_source_model_regressions(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda r: r.abort())
        page.goto(self.base + 'resources/models/index.html')
        result = page.evaluate(r"""async () => {
            const {models}=await import('./catalogue.js');
            const {plotStudy}=await import('./studies.js');
            const get=(id,topic='',maths=[])=>models({revision:{id,topic,number:1,maths}})[0];
            const targets=Array.from({length:27},(_,idx)=>({idx,label:String(idx)}));
            const rows=models({ig:{code:'9-9',s:{original:true,p:{sheet:'1.6.21-1.svg'}},targets}});
            const solutions=rows.map(m=>{
              let x;
              plotStudy(m,{api:{setCoordSystem(){}},obj(){},pt(){},fmt:n=>n,show:true,stats:r=>x=r[1][1]});
              return x;
            });
            const names=['24','27','28'].map(id=>get('B08-2-'+id).labels);
            const offsets=get('B01-4-12','Angles',['line','(Q)+(2.7,0.28)']);
            const set=get('B11-2-02','Venn diagrams',['\\{1,2,3,4,5\\}']);
            const ig=(code,s)=>models({ig:{code,s,targets:[]}})[0];
            const tan=ig('fm-11-38',{p:{ref:'E15.7',qs:[['7. Write down three angles']] ,start:6},ids:[0]});
            const party=ig('10-26',{p:{},d:{interactive:true,title:'Pablo’s party'}});
            const solid=get('B11-1-25');
            window.postMessage({luisaModel:{result:{out:[solid]},i:0,d:{title:'Thickness'}}},location.origin);
            return [solutions,names,get('B08-2-28').values,offsets.type,set.type,tan.wave,tan.label,tan.angle,party.bins,solid.dims[1]];
        }""")
        expected = [6,6,-3,-2,5,4,.5,.25,1/3,-.5,-1/3,-1,1,3,2,-3,-3,2,1.5,2/3,-1.5,1.5,-1.5,-4/3,.5,7/3,-3.5]
        self.assertEqual(len(result[0]), len(expected))
        for x, target in zip(result[0], expected):
            self.assertAlmostEqual(x, target)
        self.assertEqual(result[1:3], [['OA','ABD','ABC'],[-2,10,-5.4,4,4,-5]])
        self.assertNotEqual(result[3], 'points')
        self.assertNotEqual(result[4], 'sequence')
        self.assertEqual(result[5:9], ['tan','Question 7',132,[[15,20,15],[20,50,15]]])
        field = page.locator('#controls input[aria-label^="Thickness"]')
        field.wait_for(state='attached',timeout=5000)
        self.assertFalse(field.is_visible())
        self.assertAlmostEqual(field.evaluate('e=>{e.stepUp();e.stepDown();return +e.value}'),result[9])

    def test_model_answers_wait_for_explicit_reveal(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.route('https://www.geogebra.org/**', lambda r: r.abort())
        page.goto(self.base + 'resources/models/index.html')
        examples = page.evaluate("""async () => {
            const {models}=await import('./catalogue.js');
            const worksheet=(code,page,idx)=>models({ig:{code,s:{page,original:true},targets:[{idx,label:'(a)'}]}})[0];
            const qs=[['No diagrams have been drawn to scale.\\n1.(a) Find YC.']];
            const [yc]=models({ig:{code:'11-28',s:{page:13,p:{qs},ids:[0]},targets:[]}});
            const out=[worksheet('10-14',10,3),worksheet('11-28',6,1),worksheet('fm-11-18',15,0),
                ...models({revision:{number:'2',topic:'Algebra',maths:['(x+2)(x-5)','5x+2y=10']}})];
            window.postMessage({luisaModel:{result:{out},i:0,d:{title:'Example'}}},location.origin);
            return [yc.data,out[3].desc,out[4].rearranged,worksheet('10-14',2,2).printedSide];
        }""")
        self.assertEqual(examples, [['tangents',8,17], '(x+2)(x−5)', True, 8.7])
        page.wait_for_selector('#choices select')
        for i in range(5):
            page.select_option('#choices select', str(i))
            for _ in range(2):
                self.assertEqual(page.locator('#controls input:visible').count(), 0)
                self.assertEqual(page.locator('#answer').text_content(), '')
                page.click('#reveal')
                self.assertGreater(page.locator('#controls input:visible').count(), 0)
                if i == 4:
                    self.assertIn('make y the subject', page.locator('#equation').inner_text())
                page.click('#reset')

    def test_worked_prediction_steps_before_summary(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-9/?slide=0')
        page.wait_for_selector('#slide-select option', state='attached')
        position = page.locator('#slide-select option').evaluate_all(
            "a=>a.findIndex(e=>e.text.includes('Division and brackets')&&e.text.includes('Theory'))")
        self.assertGreaterEqual(position, 0)
        page.select_option('#slide-select', index=position)
        page.click('#clear')
        rows = page.locator('.paired-step:visible')
        self.assertEqual(rows.count(), 0)
        for i in range(1, 4):
            page.click('#next-step')
            self.assertEqual(rows.count(), i)
            self.assertEqual(rows.nth(i-1).locator('div').first.locator('.katex').count(), 1)
            self.assertEqual(page.locator('.teach-list li:not(.pending)').count(), 0)
        page.click('#all')
        self.assertGreater(page.locator('.teach-list li:not(.pending)').count(), 0)
        page.click('#clear')
        self.assertEqual(rows.count(), 0)

    def test_course_tabs_and_wheel_momentum(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        links = ['#year9', '#year10', '#year11']
        for topic in ('9-28', '9-13', 'fm-11-38', 'rev-01'):
            with self.subTest(topic=topic):
                page.goto(self.base + f'igcse/{topic}/index.html')
                selector = '#question' if topic.startswith('rev-') else '#slide-select'
                page.wait_for_selector(selector + ' option', state='attached', timeout=10000)
                tabs = page.locator('header nav[aria-label="Courses"] a')
                self.assertEqual(tabs.all_text_contents(), ['Shell', 'Remove', 'Hundred'])
                self.assertEqual(tabs.evaluate_all('a=>a.map(x=>x.href)'), [self.base + link for link in links])
                self.assertEqual(page.locator('header nav[aria-label="Courses"] a[aria-current]').count(), 1)
                for width in (1280, 820, 390, 320):
                    page.set_viewport_size({'width':width, 'height':800})
                    self.assertTrue(tabs.evaluate_all('''a=>a.every(x=>x.offsetWidth &&
                        x.getBoundingClientRect().left>=0 && x.getBoundingClientRect().right<=innerWidth+1)'''))
                page.set_viewport_size({'width':1280, 'height':800})
                def swipe(direction, expected):
                    # A separate wheel gesture, then momentum over the newly rendered page.
                    page.wait_for_timeout(310)
                    result = page.evaluate('''([direction,selector])=>{
                        const wheel=(x,y)=>document.querySelector('main').dispatchEvent(
                            new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaX:x,deltaY:y}));
                        const vertical=wheel(3,70);
                        const horizontal=[10,25,18,80,70,40,10].map(x=>wheel(x*direction,1));
                        return [vertical, horizontal.some(Boolean), document.querySelector(selector).selectedIndex];
                    }''', [direction, selector])
                    self.assertEqual(result, [True, False, expected])
                swipe(-1, 0)
                swipe(1, 1)
                swipe(-1, 0)

    def test_swipe_before_first_click(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        for topic in ('9-13', '11-9/?anchor=3:band0', '9-28', 'rev-08'):
            with self.subTest(topic=topic):
                page.goto(self.base+'igcse/'+topic+('' if '?' in topic else '/index.html'))
                region = {'9-28':'#slide-region','rev-08':'#revision-board'}.get(topic,'#slide-content')
                selector = '#question' if topic=='rev-08' else '#slide-select'
                page.wait_for_function('s=>document.activeElement.matches(s)', arg=region, timeout=5000)
                page.mouse.move(430, 360)
                for dx, wanted in [(100,1),(-100,0),(-100,-1)]:
                    if dx==100:
                        start = page.locator(selector).evaluate('e=>e.selectedIndex')
                    page.mouse.wheel(dx,0)
                    page.wait_for_timeout(340)
                    self.assertEqual(page.locator(selector).evaluate('e=>e.selectedIndex'),max(0,start+wanted))

    def test_new_mouse_contact_during_momentum(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-13/')
        turns = page.evaluate("""()=>{
          const turns=[],handle=LUISA_NAVIGATION.pageSwipe(d=>turns.push(d));
          const run=(t,values)=>values.forEach((deltaX,i)=>handle({
            deltaX,deltaY:0,deltaMode:0,timeStamp:t+i*16,cancelable:false
          }));
          run(10,[1,33,74,145,144,190,21,29,58,64,66,66,64,61,69,65,60,54,49,45,41,38,35,32]);
          run(405,[2,34,98,179,234,160,113,204,210,206,198,189,180,173,164,156,147,139]);
          run(712,[3,38,113,219,170,129,200,204,200,193,183,175,166,159,150,143,135]);
          run(1000,[-1,-11,-45,-80,-60,-30,-19,-10,-4,-2,-1]);
          return turns;
        }""")
        self.assertEqual(turns,[1,1,1,-1])

    def test_swipe_over_controls_and_non_cancelable_momentum(self):
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        for topic in ('9-28','9-13','rev-01'):
            with self.subTest(topic=topic):
                page.goto(self.base + 'igcse/' + topic + '/index.html')
                target = '#question' if topic == 'rev-01' else '#slide-select'
                page.wait_for_selector(target + ' option', state='attached')
                result = page.evaluate("""selector=>{
                    const control=document.querySelector(selector);
                    const start=control.selectedIndex;
                    const send=(deltaX, cancelable)=>control.dispatchEvent(
                        new WheelEvent('wheel',{deltaX,cancelable,bubbles:true}));
                    control.addEventListener('wheel',e=>e.stopPropagation());
                    const cancelled=!send(12,true);
                    send(38,false);
                    send(85,false);
                    return [cancelled,control.selectedIndex-start];
                }""",target)
                self.assertEqual(result,[True,1])

    def test_a_level_fallback_respects_account_access(self):
        html = (ROOT / 'courses/index.html').read_text()
        for modules, expected in [('skill', 'by-skill.html'), ('courses', None)]:
            context = self.browser.new_context(service_workers='block')
            page = context.new_page()
            content = html.replace('<meta name="luisa-preferences" content="local">',
                                   f'<meta name="luisa-preferences" content="ada" data-scope="test" data-modules="{modules}" data-state="{{}}">')
            page.route('**/course-home', lambda route: route.fulfill(content_type='text/html', body=content))
            page.goto(self.base + 'course-home#home')
            page.wait_for_selector('.quadrants')
            link = page.locator('.quadrants a').last
            if expected:
                self.assertTrue(link.is_visible())
                self.assertTrue(link.get_attribute('href').endswith(expected))
            else:
                self.assertTrue(link.is_hidden())
            context.close()

    def test_phone_entrance_and_last_a_level_page(self):
        context = self.browser.new_context(viewport={'width':393,'height':720}, service_workers='block')
        page = context.new_page()
        page.goto(self.base + 'papers.html')
        page.wait_for_selector('#papers-source-im:enabled')
        page.goto(self.base + 'course-home#home')
        page.wait_for_selector('.footer-trace')
        dimensions = page.evaluate('''() => ({height: innerHeight, top: document.querySelector('.banner-frame').getBoundingClientRect().top,
          footer: document.querySelector('.footer-trace').getBoundingClientRect().bottom,
          scroll: document.documentElement.scrollHeight})''')
        self.assertLessEqual(dimensions['top'], 1)
        self.assertLessEqual(dimensions['footer'], dimensions['height'])
        self.assertLessEqual(dimensions['scroll'], dimensions['height'])
        page.get_by_role('link', name='A Level').click()
        page.wait_for_url('**/papers.html')
        context.close()

    def test_igcse_scheme_access_coverage_and_layout(self):
        from student_server import banner
        context = self.browser.new_context(service_workers='block', reduced_motion='reduce')
        self.addCleanup(context.close)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(3000)
        page.route('**/courses/igcse-topics.js', lambda route: route.fulfill(
            content_type='application/javascript', body="""window.IGCSE_TOPICS = Object.fromEntries(
              ['9-28','10-7','11-9'].map(key => [key, {title:'Synthetic topic',
                slides:'igcse/'+key+'/index.html', pupil:'courses/pupils/'+key+'.pdf',
                solutions:'igcse/'+key+'/worked.pdf'}]));"""))
        page.route('**/preferences', lambda route: route.fulfill(status=204))
        template = banner.add_assets((ROOT / 'courses/index.html').read_text())
        page.route('**/course-home', lambda route: route.fulfill(content_type='text/html', body=html))

        def visit(role='', scope='', classes='', year=10):
            nonlocal html
            html = template
            if role:
                html = html.replace('<meta name="luisa-preferences" content="local">',
                    f'<meta name="luisa-preferences" content="ada" data-modules="courses" data-scope="{scope}">'
                    f'<meta name="igcse-access" content="{role}" data-classes="{classes}" data-scope="{scope}">')
                html = html.replace('</header>', banner.account_link('logout') + '</header>')
            else:
                html = html.replace('</head>', '<meta name="igcse-access" content="owner" data-classes="Sx1,R9" data-scope="public"></head>')
            if role in ('teacher',''):
                html = html.replace('</head>', '<script id="luisa-picker-config" type="application/json">'
                    '{"root":"./randomiser/"}</script><script defer src="student_server/randomiser-client.js"></script></head>')
            page.goto('about:blank')
            page.goto(self.base + f'course-home#year{year}')
            page.wait_for_selector('.scheme')

        html = template
        visit('teacher', 'alpha', 'S-Ma-4,R-Ma-9,H2')
        self.assertEqual(page.locator('h1').inner_text(), 'Remove R9')
        self.assertEqual(page.locator('main select, header select, #class-select').count(), 0)
        self.assertTrue(page.locator('header #luisa-picker-toggle').is_visible())
        self.assertEqual(page.locator('th:has-text("AQA")').count(), 0)
        self.assertEqual(page.locator('[data-start]').get_attribute('href'), 'igcse/10-7/index.html')
        self.assertEqual(page.locator('.booklet a').evaluate_all('links => links.map(a => a.getAttribute("href"))'),
                         ['courses/pupils/10-7.pdf', 'igcse/10-7/worked.pdf'])
        page.locator('#further').check()
        self.assertGreater(page.locator('th:has-text("AQA")').count(), 0)
        self.assertEqual(page.locator('.further a').count(), 0)
        done = page.locator('[data-topic=main7]')
        colour = 'el => getComputedStyle(el.closest("td")).backgroundColor'
        baseline = done.evaluate(colour)
        done.check()
        self.assertNotEqual(done.evaluate(colour), baseline)
        self.assertEqual(page.locator('#done').inner_text(), '1')
        page.reload()
        self.assertTrue(done.is_checked())
        self.assertTrue(page.locator('#further').is_checked())
        for width in [1280, 820, 768, 390, 320]:
            page.set_viewport_size({'width':width,'height':800})
            for year, heading in [(9, 'Shell S4'), (11, 'Hundred H2'), (10, 'Remove R9')]:
                page.locator(f'.view-tabs a[href="#year{year}"]').click()
                page.wait_for_selector(f'h1:text-is("{heading}")')
                self.assertEqual(page.locator('#further').count(), int(year != 9))
                if year == 11:
                    page.locator('#further').check()
                self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
                self.assertTrue(page.locator('.booklet a').first.is_visible())
        page.locator('#further').uncheck()
        self.assertEqual(page.locator('.further, [data-topic^=fm]').count(), 0)
        done.uncheck()
        self.assertEqual(done.evaluate(colour), baseline)
        page.reload()
        self.assertFalse(done.is_checked())
        self.assertFalse(page.locator('#further').is_checked())
        done.check()
        visit('teacher', 'beta', 'R9')
        self.assertFalse(done.is_checked())
        visit('teacher', 'alpha', 'R8')
        self.assertFalse(done.is_checked())
        visit('teacher', 'alpha', 'R9,R8')
        self.assertEqual(page.locator('h1').inner_text(), 'Remove')
        self.assertFalse(done.is_checked())
        visit('reader', 'gamma', 'r9')
        self.assertEqual(page.locator('h1').inner_text(), 'Remove R9')
        self.assertEqual(page.locator('[data-start]').get_attribute('href'), 'igcse/10-7/index.html')
        self.assertEqual(page.locator('.booklet a').get_attribute('href'), 'courses/pupils/10-7.pdf')
        self.assertEqual(page.locator('a[href*="worked"], th:has-text("Solutions"), #luisa-picker-toggle').count(), 0)
        context.set_offline(True)
        page.locator('[data-start]').click()
        self.assertIn('need a connection', page.locator('#status').inner_text())
        self.assertTrue(page.url.endswith('#year10'))
        self.assertEqual(page.locator('iframe[role=dialog]').count(), 0)
        page.evaluate("location.hash = '#teach/Core'")
        page.wait_for_url('**/course-home#year9')
        self.assertIn('need a connection', page.locator('#status').inner_text())
        context.set_offline(False)
        visit('booklet', 'external', '')
        self.assertEqual(page.locator('[data-start]').get_attribute('href'), 'courses/pupils/10-7.pdf')
        self.assertEqual(page.locator('a[href*="worked"], th:has-text("Worked"), .teacher-login').count(), 0)
        visit()
        self.assertEqual(page.locator('h1').inner_text(), 'Remove R9')
        self.assertEqual(page.locator('[data-start]').get_attribute('href'), 'igcse/10-7/index.html')
        self.assertEqual(page.locator('.teacher-login').count(), 0)
        self.assertTrue(page.locator('#luisa-picker-toggle').is_visible())
        self.assertEqual(page.locator('td.booklet a').all_text_contents(), ['Student booklet', 'Solutions'])
        page.locator('#up').click()
        page.wait_for_selector('.quadrants')
        self.assertEqual(page.locator('.quadrants a:visible').count(), 4)
        self.assertEqual(errors, [])

    def test_resumed_level_two_models_include_their_data_and_typeset_radicals(self):
        page = self.browser.new_page(viewport={'width':1280,'height':720},service_workers='block')
        self.addCleanup(page.close)
        for topic, title, first, second in [
            ('fm-11-9','Across a solid','3 by 4 base','6 by 8 base'),
            ('fm-11-23','Choose the best dimensions','rectangle','rectangular pen'),
        ]:
            base = f'{self.base}igcse/{topic}/'
            page.goto(base)
            opts = page.locator('#slide-select option').all_text_contents()
            slide = next(n for n,s in enumerate(opts) if title in s and 'I do · We do' in s)
            page.goto(base+'?slide='+str(slide))
            self.assertEqual(page.locator('main .task').count(),1)
            self.assertIn(first,page.locator('main .task').inner_text())
            page.locator('#all').click()
            page.keyboard.press('Space')
            self.assertIn(second,page.locator('main .task').nth(1).inner_text())
            if topic == 'fm-11-9':
                radical = page.locator('main .katex .sqrt svg').first
                self.assertTrue(radical.is_visible())
                self.assertTrue(radical.evaluate("""e=>{
                    const style=getComputedStyle(e);
                    return style.marginTop==='0px' && style.maxHeight==='none' &&
                      Math.abs(e.getBoundingClientRect().width-e.parentElement.getBoundingClientRect().width)<1;
                }"""))

    def test_igcse_working_and_strip_answers_fit(self):
        context = self.browser.new_context(service_workers='block', has_touch=True)
        self.addCleanup(context.close)
        page = context.new_page()
        for width, height in [(768, 1024), (820, 1180), (1366, 768)]:
            page.set_viewport_size({'width': width, 'height': height})
            for topic, slide in [('9-33', 7), ('11-38', 4), ('9-23', 5), ('10-7', None)]:
                with self.subTest(width=width, topic=topic):
                    # Compact colour groups change the slide index with viewport height.
                    jump = 'page=6' if topic == '10-7' else f'slide={slide}'
                    page.goto(f'{self.base}igcse/{topic}/?{jump}')
                    if topic == '10-7':
                        page.locator('#colours .amber').tap()
                        self.assertEqual(page.locator('#lesson-title').inner_text(), 'Solving Compound Inequalities')
                    page.evaluate('document.fonts.ready')
                    page.locator('#all').tap()
                    if topic == '10-7':
                        page.locator('.pick[data-q="7"]').tap()
                        self.assertEqual(page.locator('.scratchpad .step').count(), 17)
                    pad = page.locator('.scratchpad')
                    self.assertTrue(pad.locator('.step').first.is_visible())
                    self.assertTrue(pad.evaluate("""el => {
                      const box = el.getBoundingClientRect();
                      return [...el.children].every(step => {
                        const r = step.getBoundingClientRect();
                        return r.top >= box.top-1 && r.bottom <= box.bottom+1;
                      });
                    }"""))
                    self.assertTrue(page.locator('.pick .in-answer:visible').evaluate_all(
                        'xs => xs.every(x => x.getBoundingClientRect().height >= 14)'))
                    if topic == '9-33':
                        choice = page.locator('.pick').nth(4)
                        self.assertIn('148°', choice.inner_text())
                        self.assertTrue(choice.locator('.drawing-result svg').is_visible())
                        self.assertTrue(choice.locator('.in-answer').is_visible())
                        choice.tap()
                        self.assertIn('protractor reading', pad.inner_text())

    def test_original_grid_builds_one_vector_at_a_time(self):
        page = self.browser.new_page(viewport={'width': 1366, 'height': 768}, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/11-41/?practice=3.13.01')
        page.click('#clear')
        page.evaluate('document.fonts.ready')
        crop = page.locator('.data-crop')
        source = crop.locator('img').get_attribute('src')
        first = crop.locator('.hit-area[data-q="0"]')
        ink = crop.locator('.worksheet-ink[data-target="0"] path')
        self.assertEqual(ink.count(), 0)
        first.tap()
        self.assertEqual(ink.count(), 1)
        self.assertEqual(ink.first.get_attribute('d'), 'M56 294L251 294')
        first.tap()
        self.assertEqual(ink.count(), 2)
        self.assertEqual(ink.last.get_attribute('d'), 'M251 294L251 177')
        page.click('#view')
        page.set_viewport_size({'width': 1120, 'height': 1450})
        self.assertEqual(ink.count(), 2)
        first.tap()
        self.assertEqual(ink.count(), 4)
        bounds = crop.bounding_box()
        first.tap()
        self.assertEqual(crop.bounding_box(), bounds)
        crop.locator('.hit-area[data-q="1"]').tap()
        self.assertEqual(ink.count(), 4)
        page.click('#all')
        self.assertEqual(crop.locator('.worksheet-ink').count(), 15)
        page.click('#clear')
        self.assertEqual(crop.locator('.worksheet-ink').count(), 0)
        self.assertEqual(crop.locator('img').get_attribute('src'), source)

    def test_further_maths_working_tracks_the_question_on_resize(self):
        page = self.browser.new_page(viewport={'width': 1120, 'height': 1450})
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/fm-11-13/?page=16')
        page.evaluate('document.fonts.ready')
        for width, height in [(1120, 1450), (1366, 768), (1093, 614)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.wait_for_function("""() => {
              const q = document.querySelector('.question svg.source').getBoundingClientRect();
              const a = document.querySelector('.question svg.record').getBoundingClientRect();
              return a.top >= q.bottom && a.top - q.bottom <= 20;
            }""")
            page.click('#clear')
            start = page.locator('svg.source').bounding_box()
            page.keyboard.press('Space')
            page.click('#all')
            self.assertEqual(page.locator('svg.source').bounding_box(), start)
            self.assertTrue(page.locator('main .question,main .work .body').evaluate_all(
                'xs => xs.every(x => x.scrollHeight <= x.clientHeight + 2)'))

    def test_original_full_follows_selected_colour_and_skips_repeated_groups(self):
        page = self.browser.new_page(viewport={'width': 1366, 'height': 720}, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-21/?page=3')
        page.evaluate('document.fonts.ready')
        view = page.locator('#view')
        question = page.locator('.pick[data-q="14"]')
        selected = page.locator('#slide-select option:checked')
        self.assertEqual(question.count(), 0)
        view.tap()
        self.assertEqual(page.locator('.pick').count(), 16)
        question.tap()
        step = page.locator('.scratchpad .step').first
        answer = step.inner_text()
        view.tap()
        self.assertTrue(question.is_visible())
        self.assertEqual(step.inner_text(), answer)
        self.assertEqual(page.locator('.pick').count(), 8)
        view.tap()
        page.keyboard.press('ArrowLeft')
        self.assertTrue(selected.inner_text().startswith('p. 2 '))
        self.assertEqual(view.inner_text(), 'Band')
        page.evaluate("""()=>{
          const main=document.querySelector('main');
          const contact=x=>new Touch({identifier:1,target:main,clientX:x,clientY:180});
          main.dispatchEvent(new TouchEvent('touchstart',{touches:[contact(350)]}));
          main.dispatchEvent(new TouchEvent('touchend',{changedTouches:[contact(150)]}));
        }""")
        self.assertTrue(selected.inner_text().startswith('p. 3 '))
        self.assertEqual(page.locator('.pick').count(), 16)
        self.assertEqual(question.get_attribute('aria-pressed'), 'true')
        self.assertEqual(step.inner_text(), answer)
        page.click('#clear')
        self.assertEqual(page.locator('.scratchpad .step').count(), 0)

    def test_original_scale_designs_keep_the_reference_and_true_aspect(self):
        page = self.browser.new_page(viewport={'width': 1366, 'height': 768})
        self.addCleanup(page.close)
        page.goto(self.base + 'igcse/9-33/?practice=3.12.11')
        page.evaluate('document.fonts.ready')
        image = page.locator('.data-crop img')
        source = image.get_attribute('src')
        for part, count in [(0, 7), (1, 8)]:
            pick = page.locator(f'.pick[data-q="{part}"]')
            plan = page.locator(f'.worksheet-ink[data-target="{part}"]')
            self.assertEqual(plan.count(), 0)
            for objects in (0, 0, 4, count, count):
                pick.click()
                self.assertEqual(plan.locator('rect,circle').count(), objects)
                self.assertEqual(image.get_attribute('src'), source)
            aspect = plan.locator('path').first.evaluate('''path => {
              const box = path.getBBox(), matrix = path.getScreenCTM();
              return box.width * matrix.a / (box.height * matrix.d);
            }''')
            self.assertAlmostEqual(aspect, 19/16 if part == 0 else 18/25, places=3)
        page.click('#all')
        self.assertEqual(page.locator('.worksheet-ink').count(), 2)
        page.click('#clear')
        self.assertEqual(page.locator('.worksheet-ink').count(), 0)
        self.assertEqual(image.get_attribute('src'), source)

    def test_single_lesson_banner_and_role_tools(self):
        from scripts import luisa
        page = self.browser.new_page(service_workers='block')
        self.addCleanup(page.close)
        page.set_default_timeout(5000)
        name = 'pure1-native-viewer.html'
        page.route(self.base + name + '*', lambda route: route.fulfill(content_type='text/html', body=html))
        page.route(self.base + 'logout', lambda route: route.fulfill(status=204))
        for role in ('student', 'staff', 'owner'):
            source = (ROOT / name).read_bytes()
            if role != 'owner':
                source = luisa.student_content(name, source, set(), set(), ROOT, staff=role == 'staff')
            html = luisa.banner.add_assets(source.decode()).replace('<!--luisa-account-name-->', 'LUISA TEST')
            html = html.replace('__LUISA_SESSION_CSRF__', 'test-token')
            if role != 'student':
                html = html.replace('</head>', '<script id="luisa-picker-config" type="application/json">'
                    '{"root":"./randomiser/"}</script><script defer src="student_server/randomiser-client.js"></script></head>')
            page.goto(self.base + name + '?chapter=2&slide=50')
            page.locator('#compact-slide').filter(has_text='50 / 50').wait_for()
            page.evaluate('document.fonts.ready')
            self.assertTrue(page.locator('#slide-number').is_hidden())
            self.assertEqual(page.locator('body > header').count(), 1)
            self.assertEqual(page.locator('.luisa-signout').count(), int(role != 'owner'))
            self.assertEqual(page.locator('.luisa-account').count(), int(role != 'owner'))
            self.assertEqual(page.locator('#slide-calculator').count(), int(role != 'student'))
            self.assertEqual(page.locator('#luisa-picker-toggle').count(), int(role != 'student'))
            for width in (1800, 1440, 1280, 1024, 768, 390, 320):
                with self.subTest(role=role, width=width):
                    page.set_viewport_size(dict(width=width, height=800))
                    self.assertTrue(page.locator('header').evaluate(
                        'h => h.scrollWidth <= h.clientWidth + 1 && h.clientHeight < 60'))
                    if width >= 1024:
                        self.assertTrue(page.locator('#lesson-title').evaluate('t => t.scrollWidth <= t.clientWidth + 1'))
                    if role != 'owner':
                        account = page.locator('header .luisa-account')
                        self.assertTrue(account.is_visible())
                        self.assertEqual(account.inner_text(), 'LUISA TEST')
                        page.locator('header .luisa-signout').click(trial=True)
                    if width == 320:
                        # Even when the action strip scrolls, the account stays in place.
                        for tool in page.locator('.slide-actions > :not(details), .resources summary').all():
                            if not tool.is_disabled():
                                tool.click(trial=True)
                        page.locator('details.resources summary').click()
                        page.locator('#chapter-select').click(trial=True)
                        page.locator('details.resources summary').click()
            if role != 'owner':
                with page.expect_request(self.base + 'logout') as logout:
                    page.locator('.luisa-signout').click()
                self.assertEqual(logout.value.method, 'POST')
                self.assertEqual(logout.value.post_data, '_csrf=test-token')
