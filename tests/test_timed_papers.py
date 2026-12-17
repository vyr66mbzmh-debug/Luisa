"""PAP-091/PAP-092/NAV-091 browser checks on the owner edition source.

Uses one Chromium worker and a local static server. Printing is stubbed where the
measured layout is not under test; tests/papers_print_browser.py covers pagination.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import threading
import unittest
from scripts.release.paper_controls import select_levels

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

ROOT = Path(__file__).resolve().parents[1]
WORKED_ONLY = 'practice/maths-a-level/maths-mechanics-year-1/ch10/10.2/q7'
CHAPTER = 'maths-a-level/maths-mechanics-year-1/10'


class Server(ThreadingHTTPServer):
    request_queue_size = 128


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


@unittest.skipUnless(sync_playwright, 'Playwright is required for timed paper checks')
class TimedPapers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL') or None)
        cls.base = f'http://127.0.0.1:{cls.server.server_port}/'

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(service_workers='block')
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.open_papers()

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def open_papers(self, page=None):
        page = page or self.page
        page.goto(self.base + 'papers.html')
        page.wait_for_function("!document.querySelector('#papers-generate').disabled && !document.querySelector('#papers-reset').disabled", timeout=90000)

    def time_mode(self):
        self.page.locator('.generate-panel label.mode-choice:has-text("Time")').click()

    def only(self, sources, chapter=None, difficulty=''):
        for source in ('practice', 'exam-style', 'madas', 'im', 'past-papers', 'old-spec'):
            self.page.locator('#papers-source-' + source).set_checked(source in sources)
        select_levels(self.page, difficulty)
        if chapter:
            self.page.locator(f'#papers-topics input[value="{chapter}"]').check()

    def generate(self):
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function("(() => { const r = document.querySelector('#papers-time-report'); return !r.hidden && !/^Checking/.test(r.textContent); })()", timeout=180000)
        return self.page.locator('#papers-time-report').inner_text()

    def paper(self):
        return self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q => [q.id, q.marks])')

    def test_marks_formula_presets_and_verified_layouts(self):
        values = self.page.evaluate("""() => ({
          ten: LUISA_PAPERS_PRINT.paperMinutes(10), fives: LUISA_PAPERS_PRINT.paperMinutes(5 + 5),
          exact: LUISA_PAPERS_TIMING.presets.map(m => LUISA_PAPERS_TIMING.targetMarks(m)[0]),
          presets: [...document.querySelectorAll('[data-minutes]')].map(b => b.dataset.minutes)})""")
        self.assertEqual((values['ten'], values['fives']), (12, 12))
        self.assertEqual(values['exact'], [13, 25, 38, 50, 75, 100])
        self.assertEqual(values['presets'], ['15', '30', '45', '60', '90', '120'])
        cases = {
            # The two verified Pearson layouts.
            'combined': '<ol type="a"><li>A <span class="marks">(3 marks)</span></li><li>B<ol type="i"><li>i</li><li>ii <span class="marks">(4 marks)</span></li></ol></li></ol>',
            'prose': 'Intro <ol type="a"><li>A <span class="marks">(3 marks)</span></li></ol> The force is removed. <span class="marks">(2 marks)</span>\n<ol type="a"><li>B</li><li>C <span class="marks">(3 marks)</span></li></ol>',
            # Incomplete or ambiguous allocations are never summed.
            'first-only': '<ol type="a"><li>A<ol type="i"><li>i <span class="marks">(2 marks)</span></li><li>ii</li></ol></li></ol>',
            'missing-part': '<ol type="a"><li>A <span class="marks">(3 marks)</span></li><li>B</li></ol>',
            'parent-and-child': '<ol type="a"><li>A <span class="marks">(5 marks)</span><ol type="i"><li>i <span class="marks">(2 marks)</span></li><li>ii <span class="marks">(3 marks)</span></li></ol></li></ol>',
            'label-only': '<span class="practice-tag">E/P</span> Show that x = 2.',
        }
        totals = self.page.evaluate('cases => Object.fromEntries(Object.entries(cases).map(([k, h]) => [k, LUISA_PAPERS_BUILDER.practiceMarks(h) ?? null]))', cases)
        self.assertEqual(totals, {'combined': 7, 'prose': 8, 'first-only': None, 'missing-part': None, 'parent-and-child': None, 'label-only': None})

    def test_mode_switch_keyboard_presets_and_custom_target(self):
        self.assertTrue(self.page.locator('input[name="papers-generate-mode"][value="count"]').is_checked())
        self.assertEqual(self.page.locator('#generate-title').inner_text(), 'Generate a paper')
        self.assertTrue(self.page.locator('#papers-time-fields').is_hidden())
        self.page.locator('input[name="papers-generate-mode"][value="count"]').focus()
        self.page.keyboard.press('ArrowRight')
        self.assertTrue(self.page.locator('input[name="papers-generate-mode"][value="time"]').is_checked())
        self.assertEqual(self.page.locator('#papers-minutes').input_value(), '30')
        self.assertEqual(self.page.locator('[aria-pressed="true"][data-minutes]').inner_text(), '30 min')
        self.assertEqual(self.page.locator('#papers-generate').inner_text(), 'Generate timed paper')
        self.assertEqual(self.page.get_by_label('Custom minutes').count(), 1)
        self.page.locator('[data-minutes="90"]').focus()
        self.page.keyboard.press('Enter')
        self.assertEqual(self.page.locator('#papers-minutes').input_value(), '90')
        self.page.locator('#papers-minutes').fill('37')
        self.assertEqual(self.page.locator('[aria-pressed="true"][data-minutes]').count(), 0)
        self.page.locator('#papers-minutes').fill('601')
        self.assertIn('2 to 600', self.generate())
        # Each preset and a custom target produce a paper within ±2 minutes, in its generated order.
        self.only({'practice', 'exam-style', 'past-papers'})
        for minutes in ('15', '30', '45', '60', '90', '120', '37'):
            if minutes == '37': self.page.locator('#papers-minutes').fill(minutes)
            else: self.page.locator(f'[data-minutes="{minutes}"]').click()
            report = self.generate()
            marks = sum(m for _, m in self.paper())
            self.assertLessEqual(abs(int(marks * 6 / 5) - int(minutes)), 2, report)
            self.assertIn(f'{marks} marks · estimated time {int(marks * 6 / 5)} minutes', report)
            self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'selection')
            self.assertIn(f'Time: {int(marks * 6 / 5)} minutes', self.page.locator('#papers-summary').inner_text())
        # Count mode still works after switching back.
        self.page.locator('.generate-panel label.mode-choice:has-text("Number of questions")').click()
        self.page.locator('#papers-count').fill('4')
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function("LUISA_PAPERS_BUILDER.snapshot().length === 4")
        self.assertTrue(self.page.locator('#papers-time-report').is_hidden())

    def test_worked_only_pearson_question_is_student_eligible_but_not_exam(self):
        self.time_mode()
        self.only({'practice'}, CHAPTER)
        self.page.locator('#papers-minutes').fill('10')
        self.generate()
        rows = self.paper()
        self.assertTrue(rows and all(isinstance(m, int) and m > 0 for _, m in rows))
        self.assertLessEqual(abs(int(sum(m for _, m in rows) * 6 / 5) - 10), 2)
        verdict = self.page.evaluate("""async id => {
          const [row] = await LUISA_PAPERS_BUILDER.load(LUISA_PAPERS_BUILDER.pool().filter(q => q.id === id));
          return [row.marks, row.markScheme, LUISA_PAPERS_EXAM.hasMarkScheme(row), (row.markSchemeSteps || []).length, row.steps.length > 0];
        }""", WORKED_ONLY)
        self.assertEqual(verdict, [8, 'worked', False, 0, True])
        # The teacher exam generator never uses it: its pool is questions with a scheme.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("LUISA_PAPERS_BUILDER.mode() === 'exam'")
        self.assertRegex(self.page.locator('#papers-exam-eligible').inner_text(), r'^0 of [\d,]+ questions .* mark scheme')
        self.assertTrue(self.page.locator('#papers-exam-generate').is_disabled())
        # The exam browser and generators no longer offer it.
        self.assertNotIn(WORKED_ONLY, self.page.evaluate("LUISA_PAPERS_BUILDER.snapshot().map(q => q.id)"))
        # Its exam draft omits the worked-only question; the practice paper keeps it.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("LUISA_PAPERS_BUILDER.mode() === 'practice'")
        self.assertEqual(self.paper(), rows)

    def test_easy_only_offers_alternative_and_changing_filters_withdraws_it(self):
        self.time_mode()
        self.only({'exam-style'}, 'maths-a-level/maths-pure-year-2/8', 'easy')
        self.page.locator('[data-minutes="120"]').click()
        report = self.generate()
        offer = self.page.locator('#papers-time-accept')
        self.assertTrue(offer.is_visible(), report)
        self.assertRegex(offer.inner_text(), r'^Use \d+-minute paper$')
        self.assertIn('unchanged', report)
        self.assertEqual(self.paper(), [])
        # Changing the filters (or the target) withdraws the offer.
        select_levels(self.page, '')
        self.assertTrue(offer.is_hidden())
        select_levels(self.page, 'easy')
        self.generate()
        minutes = int(offer.inner_text().split()[1].split('-')[0])
        offer.click()
        self.page.wait_for_function("document.querySelector('#papers-time-accept').hidden && /Using the/.test(document.querySelector('#papers-time-report').textContent)")
        self.assertEqual(int(sum(m for _, m in self.paper()) * 6 / 5), minutes)
        # An Easy-only paper that meets its time is a valid student result.
        self.page.locator('#papers-minutes').fill(str(minutes))
        report = self.generate()
        self.assertIn(f'Target {minutes} minutes', report)
        self.assertTrue(offer.is_hidden())
        self.assertEqual(set(self.page.evaluate("LUISA_PAPERS_BUILDER.snapshot().map(q => q.difficulty)")), {'easy'})

    def test_no_known_totals_and_cancelling_by_changing_filters(self):
        self.time_mode()
        self.page.route('**/content/practice/**', lambda route: route.abort())
        self.only({'practice'}, 'maths-a-level/maths-pure-year-1/2')
        self.assertIn('no questions with a known mark total', self.generate().lower())
        self.page.unroute('**/content/practice/**')
        # A by-count paper, then a timed run whose Pearson content is held while the filters change.
        self.page.locator('.generate-panel label.mode-choice:has-text("Number of questions")').click()
        self.only({'past-papers'})
        self.page.locator('#papers-count').fill('3')
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function("LUISA_PAPERS_BUILDER.snapshot().length === 3")
        kept = self.paper()
        held = []
        self.page.route('**/content/practice/**', lambda route: held.append(route))
        self.time_mode()
        self.only({'practice', 'past-papers'})
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function("!document.querySelector('#papers-cancel').hidden")
        self.page.locator('#papers-source-past-papers').uncheck()
        self.page.wait_for_function("document.querySelector('#papers-cancel').hidden")
        self.assertIn('Loading cancelled', self.page.locator('#papers-status').inner_text())
        self.assertEqual(self.paper(), kept)
        for route in held:
            route.abort()

    def test_reset_keeps_draft_settings_and_owner_course(self):
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('#papers-book').select_option('maths-a-level/maths-pure-year-1')
        self.page.locator('#papers-topics input').first.check()
        self.page.locator('#papers-source-madas').check(); self.page.locator('#papers-source-old-spec').check()
        select_levels(self.page, 'medium')
        self.time_mode(); self.page.locator('[data-minutes="45"]').click()
        self.page.locator('#papers-answers').uncheck()
        self.generate()
        draft = self.paper()
        self.page.locator('#papers-past-paper').select_option(index=1)
        reset = self.page.get_by_role('button', name='Reset question filters')
        self.assertEqual((reset.inner_text(), reset.get_attribute('type')), ('Reset', 'button'))
        # Immediately to the right of the Question sources legend.
        box, legend = reset.bounding_box(), self.page.locator('.source-fieldset > legend').bounding_box()
        self.assertGreater(box['x'], legend['x'] + legend['width'] - 1)
        self.assertLess(abs((box['y'] + box['height'] / 2) - (legend['y'] + legend['height'] / 2)), 12)
        reset.press('Enter')
        state = self.page.evaluate("""() => ({sources: ['practice','exam-style','madas','past-papers','old-spec'].map(s => document.querySelector('#papers-source-' + s).checked),
          course: document.querySelector('#papers-course').value, book: document.querySelector('#papers-book').value,
          topics: document.querySelectorAll('#papers-topics input:checked').length, difficulty: document.querySelectorAll('#levels input:not(:checked)').length,
          paper: document.querySelector('#papers-past-paper').value, minutes: document.querySelector('#papers-minutes').value,
          mode: document.querySelector('input[name="papers-generate-mode"]:checked').value, answers: document.querySelector('#papers-answers').checked,
          offer: document.querySelector('#papers-time-accept').hidden})""")
        self.assertEqual(state, {'sources': [True, True, True, True, True], 'course': 'maths-a-level', 'book': '', 'topics': 0,
                                 'difficulty': 0, 'paper': '', 'minutes': '45', 'mode': 'time', 'answers': False, 'offer': True})
        self.assertEqual(self.paper(), draft)
        self.assertIn('questions in the selection', self.page.locator('#filter-title').inner_text())
        stored = self.page.evaluate("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).modules.papers")
        self.assertEqual((stored['course'], stored['chapters'], stored['sources']['old-spec'], stored['selected']), ('maths-a-level', [], True, [i for i, _ in draft]))

    def test_new_tab_restores_draft_without_generating_and_explicit_clear(self):
        self.page.locator('#papers-topics input[value="maths-a-level/maths-pure-year-1/2"]').check()
        self.page.locator('#papers-topics input[value="maths-a-level/maths-pure-year-1/3"]').check()
        self.page.locator('#papers-source-old-spec').check()
        self.time_mode(); self.page.locator('[data-minutes="45"]').click()
        self.only({'practice', 'exam-style', 'past-papers', 'old-spec'})
        self.generate()
        draft = self.paper()
        # A new tab in the same profile is an ordinary reopening: same draft and settings, no generation.
        other = self.context.new_page()
        self.open_papers(other)
        other.wait_for_function("/restored/.test(document.querySelector('#papers-status').textContent)")
        self.assertEqual(other.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q => [q.id, q.marks])'), draft)
        self.assertEqual(other.evaluate("[document.querySelector('#papers-minutes').value, document.querySelector('input[name=\"papers-generate-mode\"]:checked').value, document.querySelector('#papers-source-old-spec').checked, document.querySelector('#papers-time-report').hidden]"), ['45', 'time', True, True])
        other.locator('#papers-clear').click()
        third = self.context.new_page()
        self.open_papers(third)
        self.assertEqual(third.evaluate('LUISA_PAPERS_BUILDER.snapshot().length'), 0)

    def test_owner_launch_returns_to_last_page_but_tabs_and_home_do_not_bounce(self):
        self.page.locator('#papers-source-madas').check()
        self.assertEqual(self.page.evaluate("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).last"), 'papers')
        launch = self.context.new_page()
        launch.goto(self.base)
        launch.wait_for_url('**/papers.html')
        # The By skill tab is a deliberate destination.
        launch.locator('nav.view-tabs a', has_text='Questions').click()
        launch.wait_for_function("document.querySelector('#skilltitle')?.textContent.trim().length > 0")
        self.assertTrue(launch.url.startswith(self.base + '#'))
        launch.locator('#course').evaluate("el=>{el.value='maths-a-level';el.dispatchEvent(new Event('change'))}")
        launch.wait_for_function("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).modules.skill?.course === 'maths-a-level'")
        launch.goto(self.base+'textbook-view.html')
        launch.wait_for_function("document.querySelector('#chapter-title')?.textContent.startsWith('Chapter')")
        launch.locator('#chapter').select_option('3')
        launch.wait_for_function("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).modules.textbook?.chapter === '3'")
        # Browser Back returns through the in-page chapter change to By skill, which stays put.
        launch.go_back()
        launch.wait_for_function("location.hash.includes('chapter=1')")
        launch.go_back()
        launch.wait_for_function("!location.pathname.includes('textbook-view')")
        launch.wait_for_function("document.querySelector('#skilltitle')?.textContent.trim().length > 0")
        launch.wait_for_timeout(500)
        self.assertNotIn('textbook-view', launch.url)
        self.assertEqual(self.page.evaluate("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).last"), 'skill')
        # The main tab reopens By textbook with its own saved selection.
        # Back re-showed chapter 1, so that is now the latest By textbook selection; the tab reopens it.
        self.assertEqual(self.page.evaluate("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).modules.textbook.chapter"), '1')
        launch.locator('#course').evaluate("el=>{el.value='maths-a-level';el.dispatchEvent(new Event('change'))}")
        launch.goto(self.base+'textbook-view.html')
        launch.wait_for_function("document.querySelector('#chapter-title')?.textContent.startsWith('Chapter 1')")
        launch.locator('#chapter').select_option('3')
        launch.wait_for_function("JSON.parse(localStorage.getItem('luisa-preferences-v1:/')).modules.textbook?.chapter === '3'")
        self.assertIn('course=maths-a-level', launch.url)
        # A fresh launch now reopens By textbook with its chapter; a retired chapter falls back to its book.
        fresh = self.context.new_page(); fresh.goto(self.base)
        fresh.wait_for_url('**/textbook-view.html#*')
        self.assertIn('chapter=3', fresh.url)
        fresh.evaluate("""() => { const k = 'luisa-preferences-v1:/', s = JSON.parse(localStorage.getItem(k)); s.modules.textbook.chapter = '99'; s.modules.textbook.entry = 'retired'; localStorage.setItem(k, JSON.stringify(s)); }""")
        retired = self.context.new_page(); retired.goto(self.base)
        retired.wait_for_function("document.querySelector('#chapter-title')?.textContent.startsWith('Chapter')")
        self.assertIn('book=', retired.url)
        self.assertIn('Chapter 1:', retired.locator('#chapter-title').inner_text())
        # An explicit By skill link opens exactly that destination.
        link = self.context.new_page(); link.goto(self.base + '#course=maths-a-level&book=maths-pure-year-1')
        link.wait_for_function("document.querySelector('#skilltitle')?.textContent.trim().length > 0")
        self.assertTrue(link.url.startswith(self.base + '#course=maths-a-level'))
        # Resources keeps the resource last opened.
        res = self.context.new_page(); res.goto(self.base + 'teaching-chapters.html')
        first = res.locator('#catalogue a[data-resource]').nth(3)
        key = first.evaluate('a => [a.dataset.book, a.dataset.chapter, a.dataset.resource]')
        res.evaluate("a => a.addEventListener('click', e => e.preventDefault(), {once: true})", first.element_handle())
        first.click()
        again = self.context.new_page(); again.goto(self.base + 'teaching-chapters.html')
        self.assertEqual(again.locator('.resume-current').evaluate('a => [a.dataset.book, a.dataset.chapter, a.dataset.resource]'), key)


    def preview_and_save(self, number, exam=False):
        page=self.page
        button='#papers-exam-print' if exam else '#papers-print'
        with page.expect_popup() as preview:
            page.click(button)
        try:
            page.wait_for_selector(button+':enabled',timeout=45000)
            self.assertEqual(page.locator('#archives article').count(),number,page.inner_text('#papers-status'))
        finally:
            preview.value.close()

    def test_only_ready_preview_records_the_final_selection(self):
        page=self.page
        self.only({'past-papers'})
        page.fill('#papers-count','3')
        page.click('#papers-generate')
        page.wait_for_selector('.selected-item:nth-child(3)')
        page.click('#papers-regenerate')
        page.wait_for_selector('#papers-print:enabled')
        page.locator('.selected-item summary').first.click()
        page.locator('[data-remove]').first.click()
        expected=self.paper()
        self.assertEqual(len(expected),2)
        page.reload()
        page.wait_for_selector('.selected-item:nth-child(2)')
        self.assertEqual(page.locator('#archives article').count(),0)
        self.assertEqual(page.inner_text('#pool-used'),'0')
        page.evaluate("window.originalOpen=window.open;window.open=()=>null")
        page.click('#papers-print')
        page.wait_for_selector('#papers-print:enabled')
        self.assertEqual(page.locator('#archives article').count(),0)
        self.assertEqual(page.inner_text('#pool-used'),'0')
        page.evaluate("window.open=window.originalOpen")
        self.preview_and_save(1)
        self.assertEqual(page.evaluate('LuisaHistory.list()[0].state.selected'),[r[0] for r in expected])
        self.assertEqual(page.inner_text('#pool-used'),'2')
        page.reload()
        page.wait_for_selector('.selected-item:nth-child(2)')
        self.preview_and_save(1)
        page.locator('[data-remove]').last.click()
        self.assertEqual(page.evaluate('LuisaHistory.list()[0].state.selected'),[r[0] for r in expected])
        self.preview_and_save(2)
        self.assertEqual(page.evaluate('LuisaHistory.list()[0].state.selected'),[expected[0][0]])

        page.locator('#archives article').first.get_by_text('Rename').click()
        page.fill('#archives form input','Practice set')
        page.click('#archives form button:text-is("Save")')
        page.wait_for_selector('#archives strong:text("Paper 002 · Practice set")')
        page.reload()
        page.wait_for_selector('#archives strong:text("Paper 002 · Practice set")')
        for count in [1,0]:
            page.once('dialog',lambda dialog:dialog.accept())
            page.locator('#archives article').first.get_by_text('Delete').click()
            page.wait_for_function("n=>document.querySelectorAll('#archives article').length===n",arg=count)
            self.assertEqual(page.inner_text('#pool-used'),'2' if count else '0')
        self.preview_and_save(1)
        self.assertIn('Paper 003',page.inner_text('#archives'))

    def test_bronze_practice_reason_and_preview(self):
        page=self.page
        q='practice/maths-a-level/maths-pure-year-1/ch1/problem-b/qbronze'
        page.evaluate("""q=>{let k='luisa-papers-v1',s=JSON.parse(sessionStorage.getItem(k));s.selected=s.selectionOrder=[q];sessionStorage.setItem(k,JSON.stringify(s))}""",q)
        page.reload()
        page.wait_for_selector('.selected-item .exam-no-scheme')
        self.assertEqual(page.inner_text('.exam-no-scheme'),'Solutions only')
        self.assertEqual(page.locator('.exam-move + .exam-no-scheme').count(),1)
        self.assertEqual(self.paper(),[[q,4]])
        self.assertEqual(page.locator('#archives article').count(),0)
        self.preview_and_save(1)

    def test_numbered_history_reset_filters_and_reselection(self):
        page=self.page
        self.only({'past-papers'})
        select_levels(page,'easy','medium')
        page.fill('#papers-count','4')
        page.click('#papers-generate')
        page.wait_for_selector('.selected-item:nth-child(4)')
        self.assertEqual(page.inner_text('#pool-used'),'0')
        self.preview_and_save(1)
        self.assertIn('Paper 001',page.inner_text('#archives'))
        self.assertEqual(page.inner_text('#pool-used'),'4')
        self.assertEqual(page.locator('.selected-item .paper-ref').count(),4)
        first=self.paper()
        page.locator('#archives button',has_text='Open copy').first.click()
        page.wait_for_selector('.selected-item .paper-ref')
        self.assertEqual(page.locator('.selected-item .paper-ref').first.inner_text(),'Paper 001')
        page.locator('[data-exam-move="1"]').first.click()
        self.assertEqual(page.locator('#archives article').count(),1)
        self.preview_and_save(2)
        self.assertEqual(page.inner_text('#pool-used'),'4')
        page.reload()
        page.wait_for_selector('.selected-item .reset-history')
        self.assertEqual(page.locator('.selected-item').first.locator('.paper-ref').all_inner_texts(),['Paper 001','Paper 002'])
        page.check('#skip-used')
        before=int(page.inner_text('#pool-new').replace(',',''))
        page.locator('.selected-item .reset-history').first.click()
        page.wait_for_function("document.getElementById('pool-used').textContent==='3'")
        self.assertEqual(int(page.inner_text('#pool-new').replace(',','')),before+1)
        page.reload()
        page.wait_for_selector('.selected-item')
        self.assertEqual(page.inner_text('#pool-used'),'3')
        self.assertEqual(page.locator('.selected-item.has-history').count(),3)
        page.locator('.selected-item .paper-ref').first.click()
        page.wait_for_selector('.selected-item')
        self.assertEqual(self.paper(),first)
        page.locator('#archives button',has_text='Reuse filters').first.click()
        page.wait_for_selector('#papers-reset:enabled')
        self.assertEqual(self.paper(),[])
        self.assertEqual(page.input_value('#papers-count'),'4')
        self.assertEqual(page.locator('#levels input:checked').evaluate_all('ns=>ns.map(n=>n.value)'),['easy','medium'])
        self.assertEqual(page.locator('#archives article').count(),2)
        self.assertEqual(page.inner_text('#pool-used'),'3')
        page.check('#skip-used')
        page.click('#papers-generate')
        page.wait_for_selector('.selected-item:nth-child(4)')
        self.preview_and_save(3)
        self.assertEqual(page.inner_text('#pool-used'),'7')
        self.assertIn('Paper 003',page.inner_text('#archives'))

    def test_teacher_count_generation_and_restoration(self):
        page=self.page
        self.only({'past-papers'})
        page.click('#papers-exam summary')
        page.wait_for_selector('#exam-history-slot #skip-used')
        page.check('[name=exam-mode][value=count]')
        page.fill('#exam-count','6')
        select_levels(page,'easy','medium')
        page.check('#skip-used')
        page.click('#papers-exam-generate')
        page.wait_for_selector('.selected-item:nth-child(6)')
        self.assertEqual(page.locator('#archives article').count(),0)
        self.preview_and_save(1,exam=True)
        self.assertEqual(page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.difficulty)'),['easy']*3+['medium']*3)
        self.assertEqual(page.inner_text('#pool-used'),'6')
        page.click('#papers-exam-generate')
        page.wait_for_selector('#papers-exam-print:enabled')
        self.assertEqual(page.inner_text('#pool-used'),'6')
        self.preview_and_save(2,exam=True)
        self.assertEqual(page.inner_text('#pool-used'),'12')
        page.locator('#archives button',has_text='Reuse filters').first.click()
        page.wait_for_selector('#exam-count:visible')
        self.assertEqual(self.paper(),[])
        self.assertEqual(page.input_value('#exam-count'),'6')
        self.assertTrue(page.is_checked('#skip-used'))
        self.assertEqual(page.inner_text('#pool-used'),'12')


    def test_student_edition_legacy_history_and_reset(self):
        from scripts import luisa
        from urllib.parse import parse_qs
        source = (ROOT / 'papers.html').read_bytes()
        pupil = luisa.student_content('papers.html', source, set(), set(), ROOT).decode()
        p = self.page
        p.route('**/papers.html',lambda r:r.fulfill(content_type='text/html', body=pupil))
        p.route('**/preferences',lambda r:r.fulfill(status=204))
        qid=p.evaluate("LUISA_PAPERS_BUILDER.pool().find(q=>q.bank==='past-papers').id")
        item=dict(number=1,id='pupil-01',date='2026-12-01',label='LUISA TEST',used=[qid],
                  state=dict(version=4,draft='practice',selected=[qid],selectionOrder=[qid],order='selection',
                             sources={'past-papers':True},difficulty='standard',count='1'))
        resets=[]
        def archive(route):
            if route.request.method=='GET':
                return route.fulfill(json={'papers':[item]})
            resets.extend(parse_qs(route.request.post_data)['reset'])
            item['used']=[]
            route.fulfill(status=204)
        p.route('**/question-history',lambda r:r.fulfill(json=dict(classes=[],personal={},coverage={},positions={})))
        p.route('**/paper-history',archive)
        p.evaluate('sessionStorage.clear()')
        self.open_papers()
        self.assertEqual(p.locator('#papers-exam, [name=exam-mode], #pupil-mode').count(),0)
        self.assertEqual(p.inner_text('#pool-used'),'1')
        p.locator('#archives button',has_text='Open copy').click()
        p.wait_for_selector('.selected-item .reset-history')
        self.assertEqual(p.input_value('#levels input:checked'),'medium')
        for width in (320,768,1280):
            p.set_viewport_size({'width':width,'height':800})
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        p.click('.selected-item .reset-history')
        p.wait_for_function("document.querySelector('#papers-status').textContent.includes('history reset')")
        self.assertIn(qid,resets)
        self.assertEqual(self.paper()[0][0],qid)
        self.assertEqual(p.locator('.has-history').count(),0)
        self.assertIn('Paper 001',p.inner_text('#archives'))


if __name__ == '__main__':
    unittest.main()
