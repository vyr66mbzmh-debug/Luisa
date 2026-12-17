"""Papers UI regressions. Run with a Python environment containing Playwright.

Uses one Chromium worker and a local static server. Printing is stubbed here so
selection invariants are independent from the measured PDF pagination tests.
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
OFFICIAL_PAPERS = json.loads((ROOT / 'content/exams/pilot-metadata.json').read_text())['papers']
OFFICIAL_QUESTIONS = sum(p['questionCount'] for p in OFFICIAL_PAPERS)
PAPER_OPTIONS = 1 + len(OFFICIAL_PAPERS)


class BrowserTestServer(ThreadingHTTPServer):
    # Browser asset bursts plus Playwright routing can exceed Python's default
    # five-connection backlog and reset otherwise valid local requests on macOS.
    request_queue_size = 128


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


@unittest.skipUnless(sync_playwright, 'Playwright is required for Papers UI checks')
class PapersSelection(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = BrowserTestServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL') or None)
        cls.url = f'http://127.0.0.1:{cls.server.server_port}/papers.html'

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(service_workers='block')
        self.page = self.context.new_page()
        self.page.route('**/papers-print.js', lambda route: route.fulfill(content_type='text/javascript', body='window.LUISA_PAPERS_PRINT={create:async (rows,opts)=>{window.testPaperSnapshot=rows;window.testPrintOptions=opts;return {warnings:[]}}};'))
        self.page.route('**/im-catalogue.json', lambda route: route.fulfill(json={'version': 1, 'questions': []}))
        self.page.route('**/practice-catalogue.json', lambda route: route.fulfill(content_type='application/json', body=json.dumps({'version':1,'questions':[]})))
        self.page.route('**/exam-catalogue.json', lambda route: route.fulfill(content_type='application/json', body=json.dumps({'version':1,'questions':[]})))
        self.page.route('**/madas-catalogue.json', lambda route: route.fulfill(content_type='application/json', body=json.dumps({'version': 1, 'questions': []})))
        self.page.route('**/old-spec-catalogue.json', lambda route: route.fulfill(json={'version': 1, 'group': 'old spec revision questions', 'questions': []}))
        self.page.route('**/pmt-catalogue.json', lambda route: route.fulfill(content_type='application/json', body=json.dumps({'version':1,'questions':[]})))
        self.page.goto(self.url)
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('6,146')")
        for source in ('im', 'madas', 'old-spec'):
            self.page.locator('#papers-source-' + source).uncheck()

    def tearDown(self):
        self.context.close()

    def test_ratings_and_legacy_search_P133(self):
        for source in ('practice', 'im', 'old-spec', 'pmt', 'exam', 'madas'):
            self.page.unroute('**/' + source + '-catalogue.json')
        self.page.evaluate("""() => {
          const saved=JSON.parse(sessionStorage['luisa-papers-v1']);
          saved.levels=['unclassified'];
          saved.difficulty='unclassified';
          sessionStorage['luisa-papers-v1']=JSON.stringify(saved);
        }""")
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-course').disabled")
        self.assertEqual(self.page.locator('#levels input').count(), 4)
        self.assertTrue(self.page.locator('#legacy-levels').is_visible())
        self.assertEqual(self.page.evaluate("LUISA_PAPERS_BUILDER.pool().length"), 8355)
        self.assertTrue(self.page.evaluate("LUISA_PAPERS_BUILDER.pool().every(q=>q.newlyRated && LuisaDifficulty.levels.includes(q.difficulty))"))
        select_levels(self.page, 'medium')
        self.assertFalse(self.page.locator('#legacy-levels').is_visible())
        self.assertTrue(self.page.evaluate("LUISA_PAPERS_BUILDER.pool().every(q=>q.difficulty==='medium')"))
        self.page.goto(self.url.replace('papers.html','index.html#skill=smq-1.22&question=1'))
        badge = self.page.locator('#qtitle .lu-chillies')
        badge.wait_for()
        self.assertEqual(badge.get_attribute('aria-label'), 'Difficulty: Easy (1 of 4)')
        self.assertEqual(badge.locator('svg').count(), 4)
        self.assertNotIn('Easy', self.page.locator('#qtitle').inner_text())

    def test_teacher_timed_exam_accepts_each_single_difficulty(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-past-papers:enabled')
        for source in ('practice', 'exam-style', 'im', 'madas', 'old-spec'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-past-papers').check()
        self.page.locator('#papers-exam > summary').click()
        for difficulty in ('easy', 'medium', 'difficult'):
            select_levels(self.page, difficulty)
            self.page.locator('#papers-exam-minutes').fill('32')
            self.page.locator('#papers-exam-generate').click()
            self.page.wait_for_function("document.querySelector('#papers-exam-target-report').textContent.includes('Target 32 minutes met')", timeout=120000)
            rows = self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(row => row.difficulty)')
            self.assertTrue(rows)
            self.assertTrue(all(row == difficulty for row in rows), (difficulty, rows))
            self.assertTrue(self.page.locator('#papers-source-exam-style').is_disabled())
            self.assertFalse(self.page.locator('#papers-source-exam-style').is_checked())
            self.assertTrue(self.page.locator('#papers-exam-order-warning').is_hidden())
            self.assertTrue(self.page.locator('#papers-exam-print').is_enabled())
            self.page.locator('#papers-clear').click()

    def test_source_defaults_and_exam_availability_restore(self):
        self.page.unroute('**/papers-print.js')
        self.page.evaluate("sessionStorage.clear(); localStorage.clear()")
        for name in ('im', 'practice', 'exam', 'madas', 'old-spec', 'pmt'):
            self.page.unroute('**/' + name + '-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        boxes = self.page.locator('.source-grid input')
        self.assertEqual(boxes.count(), 6)
        self.assertTrue(all(boxes.evaluate_all('(xs) => xs.map(x => x.checked)')))
        self.assertEqual(self.page.locator('.source-grid label').all_text_contents(),
                         [' Practice questions', ' Exam style', ' Madas', ' Integral', ' Past Papers', ' Old Spec'])
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('#papers-source-practice').disabled")
        self.assertFalse(self.page.locator('#papers-source-practice').is_checked())
        self.assertTrue(self.page.locator('#papers-source-exam-style').is_disabled())
        self.assertFalse(self.page.locator('#papers-source-exam-style').is_checked())
        for source in ('madas', 'im', 'past-papers', 'old-spec'):
            self.assertTrue(self.page.locator('#papers-source-' + source).is_enabled())
            self.assertTrue(self.page.locator('#papers-source-' + source).is_checked())
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-exam').open && document.querySelector('#papers-source-practice').disabled")
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("!document.querySelector('#papers-source-practice').disabled")
        self.assertTrue(self.page.locator('#papers-source-practice').is_checked())

    def test_old_spec_aliases_in_mixed_student_and_teacher_papers(self):
        for name in ('exam-catalogue.json', 'pmt-catalogue.json', 'old-spec-catalogue.json', 'papers-print.js'):
            self.page.unroute('**/' + name)
        self.page.reload()
        self.page.wait_for_selector('#papers-source-old-spec:enabled')
        self.page.locator('#papers-source-past-papers').check()
        self.page.locator('#papers-source-exam-style').check()
        self.page.locator('#papers-past-paper').select_option('')
        self.page.locator('#papers-source-old-spec').check()
        pairs = self.page.evaluate("""async () => {
          const builder = LUISA_PAPERS_BUILDER;
          const old = builder.pool().filter(q => q.bank === 'old-spec' && q.canonicalId);
          const included = new Set(builder.pool().map(q => q.id));
          if (old.some(q => included.has(q.canonicalId))) throw Error('Student pool contains both copies');
          document.querySelector('#papers-source-old-spec').click();
          const originals = new Map(builder.pool().map(q => [q.id, q]));
          const names = old.map(q => [q.id, originals.get(q.canonicalId)?.id]);
          const editedEdition = old.find(q => q.id === 'old-spec/rev07-06');
          if (editedEdition.marks !== 11 || originals.get(editedEdition.canonicalId).marks !== 10)
            throw Error('Each source must retain its own allocations');
          const integral = old.find(q => q.id === 'old-spec/rev11-01');
          const rows = await builder.load([originals.get(integral.canonicalId), integral]);
          builder.arrange(rows);
          if (builder.snapshot().length !== 1 || builder.snapshot()[0].marks !== 7)
            throw Error('Teacher selection doubled the seven-mark integral');
          try { await LUISA_PAPERS_EXAM.create(rows); }
          catch (err) { if (err.message.includes('duplicate')) return names; throw err; }
          throw Error('Exam export accepted duplicate mathematical tasks');
        }""")
        self.assertEqual(len(pairs), 30)
        self.assertTrue(all(original for _, original in pairs))
        self.assertIn(['old-spec/rev11-01', 'exam/edexcel-9fm0-01-2019-june/q2'], pairs)
        self.assertIn(['old-spec/rev10-04', 'pmt/pure-core-2/ch3/q3'], pairs)

    def test_madas_source_controls_both_practice_and_exam(self):
        self.page.unroute('**/madas-catalogue.json')
        self.page.unroute('**/papers-print.js')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-madas:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-exam > summary').click()
        self.assertTrue(self.page.locator('#papers-exam-generate').is_disabled())
        self.page.locator('#papers-source-madas').check()
        self.assertEqual(self.page.evaluate('LUISA_PAPERS_BUILDER.pool().length'), 1018)
        self.assertTrue(self.page.locator('#papers-exam-generate').is_enabled())
        self.assertEqual(self.page.locator('#papers-exam-madas').count(), 0)
        self.page.reload()
        self.page.wait_for_selector('#papers-source-madas:enabled')
        self.assertTrue(self.page.locator('#papers-source-madas').is_checked())
        self.page.locator('#papers-source-madas').uncheck()
        self.assertTrue(self.page.locator('#papers-exam-generate').is_disabled())

    def test_im_hierarchy_filter_and_restore(self):
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        self.assertTrue(self.page.locator('#papers-im-section-field').is_hidden())
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        section = 'Surds and indices · surds · Level 1'
        self.page.locator('#papers-im-section').select_option(label='Year 1 Pure · ' + section)
        saved_section = self.page.locator('#papers-im-section').input_value()
        rows = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => [q.sourceKind, q.topicSummary])')
        self.assertTrue(rows)
        self.assertTrue(all(row == ['im', section] for row in rows))
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        self.assertEqual(self.page.locator('#papers-im-section').input_value(), saved_section)
        self.page.locator('#papers-source-im').uncheck()
        self.assertTrue(self.page.locator('#papers-im-section-field').is_hidden())

    def test_im_exercises_are_excluded_from_teacher_exam(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        self.assertGreater(self.page.evaluate('LUISA_PAPERS_BUILDER.pool().length'), 4)
        self.page.locator('#papers-exam > summary').click()
        self.page.locator('#papers-browse').click()
        self.page.wait_for_selector('.question-card')
        self.assertGreater(self.page.locator('.question-card').count(), 0)
        self.assertTrue(all('topic assessment' in text for text in self.page.locator('.question-card .source-label').all_text_contents()))
        self.page.locator('.question-card button[data-add]').first.click()
        self.assertIn('10 marks', self.page.locator('#papers-exam-summary').inner_text())

    def test_im_assessment_difficulty_and_exam_mode_controls(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('.generate-panel').inert")
        self.assertTrue(self.page.locator('.generate-panel').evaluate('(panel) => panel.inert'))
        self.assertTrue(self.page.locator('#papers-generate').is_disabled())
        self.page.locator('#papers-browse').click()
        for difficulty in ('easy', 'medium', 'difficult'):
            select_levels(self.page, difficulty)
            self.page.wait_for_selector('.question-card details summary')
            self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
            self.assertGreater(self.page.locator('.question-card').count(), 0)
            self.assertTrue(all('topic assessment' in text for text in self.page.locator('.question-card .source-label').all_text_contents()))
            cards = self.page.locator('.question-card')
            self.assertGreater(cards.count(), 0)
            self.assertEqual(cards.locator(f'.question-meta [aria-label^="Difficulty: {difficulty.title()} ("]').count(), cards.count())
            self.assertNotIn(difficulty.title(), self.page.locator('#papers-questions .question-meta').first.inner_text())
        summaries = self.page.locator('.question-card').first.locator('details summary').all_text_contents()
        self.assertEqual(summaries, ['Worked solution / Mark scheme'])
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("!document.querySelector('.generate-panel').inert")
        self.assertFalse(self.page.locator('.generate-panel').evaluate('(panel) => panel.inert'))
        self.assertTrue(self.page.locator('#papers-generate').is_enabled())

    def test_corrected_im_proof_assessment_is_available_in_teacher_papers(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        self.page.locator('#papers-im-section').select_option(label='Year 2 Pure · Proof · Topic assessment')
        self.page.locator('#papers-exam > summary').click()
        self.page.locator('#papers-browse').click()
        self.page.wait_for_selector('.question-card')
        labels = self.page.locator('.question-card .source-label').all_text_contents()
        self.assertTrue(any('IM Proof topic assessment Q1' in label for label in labels))
        self.assertTrue(any('IM Proof topic assessment Q4' in label for label in labels))

    def check_integral_mechanics_book(self, book, sections, assessments, level3_section, exam_topic, exam_label, question_count, third_marks):
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())['questions']
        mechanics = [q for q in catalogue if q['imBook'] == book]
        label = lambda q: book + ' · ' + (q['topicSummary'] + ' · Topic assessment' if q['kind'] == 'assessment' else q['topicSummary'])
        practice_labels = {label(q) for q in mechanics}
        exam_labels = {label(q) for q in mechanics if q['kind'] == 'assessment'}
        self.assertEqual((len(practice_labels), len(exam_labels)), (sections, assessments))
        self.assertTrue(all(q['markScheme'] == 'editorial' for q in mechanics if q['kind'] == 'assessment'))
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        options = lambda: self.page.locator('#papers-im-section option').all_text_contents()
        self.assertEqual(self.page.locator('#papers-source-im').locator('xpath=..').inner_text().strip(), 'Integral')
        self.assertEqual({o for o in options() if o.startswith(book)}, practice_labels)
        self.page.locator('#papers-im-section').select_option(label=level3_section)
        rows = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => [q.sourceKind, q.imBook, q.difficulty])')
        self.assertTrue(rows)
        self.assertTrue(all(row == ['im', book, 'difficult'] for row in rows))
        self.page.locator('#papers-im-section').select_option('')
        # Teacher Exam mode lists only the marked topic assessments.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('.generate-panel').inert")
        self.assertEqual({o for o in options() if o.startswith(book)}, exam_labels)
        self.page.locator('#papers-im-section').select_option(label=exam_topic)
        self.page.locator('#papers-browse').click()
        self.page.wait_for_selector('.question-card details summary')
        self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
        cards = self.page.locator('.question-card')
        self.assertEqual(cards.count(), question_count)
        self.assertTrue(all(exam_label in text for text in cards.locator('.source-label').all_text_contents()))
        for index in range(question_count):
            # The solution and its mark scheme are one combined disclosure, not two.
            self.assertEqual(cards.nth(index).locator('details summary').all_text_contents()[:1], ['Worked solution / Mark scheme'])
            self.assertEqual(cards.nth(index).locator('details').count(), 1 + cards.nth(index).locator('details details').count())
        cards.filter(has_text='Q3').locator('button[data-add]').click()
        self.assertIn(third_marks, self.page.locator('#papers-exam-summary').inner_text())

    def test_integral_year_1_mechanics_sections_and_teacher_exam_assessments(self):
        self.check_integral_mechanics_book(
            'Year 1 Mechanics', 24, 3,
            'Year 1 Mechanics · Kinematics · displacement and distance · Level 3',
            'Year 1 Mechanics · Variable acceleration · Topic assessment',
            'Variable acceleration topic assessment', 5, '7 marks')

    def test_integral_year_2_mechanics_sections_and_teacher_exam_assessments(self):
        self.check_integral_mechanics_book(
            'Year 2 Mechanics', 29, 5,
            'Year 2 Mechanics · Kinematics · motion in two dimensions · Level 3',
            'Year 2 Mechanics · Projectiles · Topic assessment',
            'Projectiles topic assessment', 5, '9 marks')

    def test_integral_fm_core_pure_1_sections_and_teacher_exam_assessments(self):
        book = 'FM Core Pure 1'
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())['questions']
        fm = [q for q in catalogue if q['imBook'] == book]
        label = lambda q: book + ' · ' + (q['topicSummary'] + ' · Topic assessment' if q['kind'] == 'assessment' else q['topicSummary'])
        practice_labels = {label(q) for q in fm}
        exam_labels = {label(q) for q in fm if q['kind'] == 'assessment'}
        self.assertEqual((len(fm), len(practice_labels), len(exam_labels)), (323, 62, 8))
        unmarked = [q['id'] for q in fm if q['kind'] == 'assessment' and q['markScheme'] == 'none']
        self.assertEqual(unmarked, ['im/fcp1-complex-numbers/assessment/q5'])
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        options = lambda: self.page.locator('#papers-im-section option').all_text_contents()
        # The A Level course never lists the Further Maths book.
        self.page.locator('#papers-course').select_option(label='Maths A Level')
        self.assertFalse([o for o in options() if o.startswith(book)])
        self.assertFalse(self.page.evaluate('LUISA_PAPERS_BUILDER.pool().some(q => q.imBook === "FM Core Pure 1")'))
        # Further Maths A Level, Pure Core 1 lists every chapter and every Integral section.
        self.page.locator('#papers-course').select_option(label='Further Maths A Level')
        self.page.locator('#papers-book').select_option(label='Pure Core 1')
        self.assertEqual({o for o in options() if o.startswith(book)}, practice_labels)
        self.assertEqual(self.page.evaluate('LUISA_PAPERS_BUILDER.pool().length'), 323)
        self.page.locator('#papers-im-section').select_option(label=book + ' · Further calculus · volumes of revolution · Level 3')
        rows = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => [q.sourceKind, q.imBook, q.difficulty])')
        self.assertTrue(rows)
        self.assertTrue(all(row == ['im', book, 'difficult'] for row in rows))
        self.page.locator('#papers-im-section').select_option('')
        # Teacher Exam mode lists only the marked topic assessments; the unmarked question is not offered.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('.generate-panel').inert")
        self.assertEqual({o for o in options() if o.startswith(book)}, exam_labels)
        self.assertIn('50 of 323 questions', self.page.locator('#papers-exam-eligible').inner_text())
        self.page.locator('#papers-im-section').select_option(label=book + ' · Complex numbers · Topic assessment')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_selector('.question-card details summary')
        self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
        cards = self.page.locator('.question-card')
        self.assertEqual(cards.count(), 5)
        labels = cards.locator('.source-label').all_text_contents()
        self.assertTrue(all('Complex numbers topic assessment' in text for text in labels))
        self.assertFalse(any('Q5' in text for text in labels))
        for index in range(5):
            self.assertEqual(cards.nth(index).locator('details summary').all_text_contents()[:1], ['Worked solution / Mark scheme'])
            self.assertEqual(cards.nth(index).locator('details').count(), 1 + cards.nth(index).locator('details details').count())
        cards.filter(has_text='Q3').locator('button[data-add]').click()
        self.assertIn('4 marks', self.page.locator('#papers-exam-summary').inner_text())

    def test_integral_fm_core_pure_2_chapters_sections_and_teacher_exam_assessments(self):
        book = 'FM Core Pure 2'
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())['questions']
        fm = [q for q in catalogue if q['imBook'] == book]
        label = lambda q: q['imBook'] + ' · ' + (q['topicSummary'] + ' · Topic assessment' if q['kind'] == 'assessment' else q['topicSummary'])
        practice_labels = {label(q) for q in fm}
        exam_labels = {label(q) for q in fm if q['kind'] == 'assessment'}
        self.assertEqual((len(fm), len(practice_labels), len(exam_labels)), (225, 54, 9))
        self.assertTrue(all(q['markScheme'] == 'editorial' for q in fm if q['kind'] == 'assessment'))
        self.assertEqual(len({q['sourceLabel'] for q in fm}), 225)
        first = [q for q in catalogue if q['imBook'] == 'FM Core Pure 1']
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        options = lambda: self.page.locator('#papers-im-section option').all_text_contents()
        pool = lambda: self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => q.id)')
        # The A Level course never lists either Further Maths book.
        self.page.locator('#papers-course').select_option(label='Maths A Level')
        self.assertFalse([o for o in options() if o.startswith('FM Core Pure')])
        self.assertFalse(self.page.evaluate('LUISA_PAPERS_BUILDER.pool().some(q => /^FM Core Pure/.test(q.imBook || ""))'))
        self.page.locator('#papers-course').select_option(label='Further Maths A Level')
        # Pure Core 1 still lists FM Core Pure 1 only.
        self.page.locator('#papers-book').select_option('further-maths-a-level/pure-core-1')
        self.assertEqual(set(options()[1:]), {label(q) for q in first})
        self.assertCountEqual(pool(), [q['id'] for q in first])
        self.page.locator('#papers-book').select_option('further-maths-a-level/pure-core-2')
        self.assertEqual(set(options()[1:]), practice_labels)
        self.assertCountEqual(pool(), [q['id'] for q in fm])
        # Each Pearson chapter filter returns exactly its mapped questions.
        counts = []
        for number in range(1, 9):
            key = f'further-maths-a-level/pure-core-2/{number}'
            box = self.page.locator(f'#papers-topics input[value="{key}"]')
            box.check()
            mapped = [q for q in fm if key in q['chapterKeys']]
            self.assertCountEqual(pool(), [q['id'] for q in mapped])
            self.assertEqual(set(options()[1:]), {label(q) for q in mapped})
            counts.append(len(mapped))
            box.uncheck()
        self.assertEqual(counts, [43, 28, 46, 4, 31, 30, 35, 8])
        # The exercise without a level is its own section, classed Medium.
        self.page.locator('#papers-im-section').select_option(
            label=book + ' · Applications of integration · further volumes of revolution · Exercise')
        rows = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => [q.sourceKind, q.imBook, q.difficulty])')
        self.assertEqual(rows, [['im', book, 'medium']] * 4)
        self.page.locator('#papers-im-section').select_option('')
        # Teacher Exam mode lists only the topic assessments, all of them marked.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('.generate-panel').inert")
        self.assertEqual(set(options()[1:]), exam_labels)
        self.assertIn('35 of 225 questions', self.page.locator('#papers-exam-eligible').inner_text())
        self.page.locator('#papers-im-section').select_option(label=book + ' · Second order differential equations · Topic assessment')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_selector('.question-card details summary')
        self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
        cards = self.page.locator('.question-card')
        self.assertEqual(cards.count(), 5)
        self.assertTrue(all('Second order differential equations Core Pure 2 topic assessment' in text
                            for text in cards.locator('.source-label').all_text_contents()))
        for index in range(5):
            self.assertEqual(cards.nth(index).locator('details summary').all_text_contents()[:1], ['Worked solution / Mark scheme'])
            self.assertEqual(cards.nth(index).locator('details').count(), 1 + cards.nth(index).locator('details details').count())
        cards.filter(has_text='Q3').locator('button[data-add]').click()
        self.assertIn('14 marks', self.page.locator('#papers-exam-summary').inner_text())

    def test_integral_statistics_course_chapters_sections_resume_and_teacher_exam_assessments(self):
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())['questions']
        books = {
            'Year 1 Statistics': dict(key='maths-a-level/maths-statistics-year-1', total=107, assessments=21, marks=147,
                                      sections=(23, 4), chapters=[12, 5, 10, 8, 24, 34, 14],
                                      section='Year 1 Statistics · Probability · working with probability · Level 3',
                                      level='difficult', topic='Year 1 Statistics · Probability · Topic assessment'),
            'Year 2 Statistics': dict(key='maths-a-level/maths-statistics-year-2', total=61, assessments=18, marks=133,
                                      sections=(12, 3), chapters=[19, 15, 27],
                                      section='Year 2 Statistics · Statistical hypothesis testing · testing for correlation · Level 3',
                                      level='difficult', topic='Year 2 Statistics · Probability · Topic assessment'),
        }
        label = lambda q: q['imBook'] + ' · ' + (q['topicSummary'] + ' · Topic assessment' if q['kind'] == 'assessment' else q['topicSummary'])
        statistics = [q for q in catalogue if q['imBook'] in books]
        self.assertEqual(len(statistics), 168)
        self.assertTrue(all(q['markScheme'] == 'editorial' for q in statistics if q['kind'] == 'assessment'))
        self.assertEqual(len({q['sourceLabel'] for q in statistics}), 168)
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        options = lambda: self.page.locator('#papers-im-section option').all_text_contents()
        pool = lambda: self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => q.id)')
        # Further Maths never lists the Statistics books.
        self.page.locator('#papers-course').select_option(label='Further Maths A Level')
        self.assertFalse([o for o in options() if o.split(' · ')[0] in books])
        self.page.locator('#papers-course').select_option(label='Maths A Level')
        # The Pure and Mechanics books still list their own material only.
        for key, title in (('maths-a-level/maths-pure-year-1', 'Year 1 Pure'), ('maths-a-level/maths-pure-year-2', 'Year 2 Pure'),
                           ('maths-a-level/maths-mechanics-year-1', 'Year 1 Mechanics'),
                           ('maths-a-level/maths-mechanics-year-2', 'Year 2 Mechanics')):
            self.page.locator('#papers-book').select_option(key)
            expected = [q for q in catalogue if any(k.startswith(key + '/') for k in q['chapterKeys'])]
            self.assertCountEqual(pool(), [q['id'] for q in expected])
            self.assertEqual({q['imBook'] for q in expected}, {title})
        for book, spec in books.items():
            with self.subTest(book=book):
                own = [q for q in statistics if q['imBook'] == book]
                practice_labels = {label(q) for q in own}
                exam_labels = {label(q) for q in own if q['kind'] == 'assessment'}
                self.assertEqual((len(own), len(practice_labels), len(exam_labels)), (spec['total'], *spec['sections']))
                self.page.locator('#papers-book').select_option(spec['key'])
                self.assertEqual(set(options()[1:]), practice_labels)
                self.assertCountEqual(pool(), [q['id'] for q in own])
                # Each textbook chapter filter returns exactly its mapped questions.
                counts = []
                for number in range(1, len(spec['chapters']) + 1):
                    key = f"{spec['key']}/{number}"
                    box = self.page.locator(f'#papers-topics input[value="{key}"]')
                    box.check()
                    mapped = [q for q in own if key in q['chapterKeys']]
                    self.assertCountEqual(pool(), [q['id'] for q in mapped])
                    self.assertEqual(set(options()[1:]), {label(q) for q in mapped})
                    counts.append(len(mapped))
                    box.uncheck()
                self.assertEqual(counts, spec['chapters'])
                self.page.locator('#papers-im-section').select_option(label=spec['section'])
                rows = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().map(q => [q.sourceKind, q.imBook, q.difficulty])')
                self.assertTrue(rows)
                self.assertTrue(all(row == ['im', book, spec['level']] for row in rows))
                # The Integral checkbox hides and restores the book's material.
                self.page.locator('#papers-im-section').select_option('')
                self.page.locator('#papers-source-im').uncheck()
                self.assertEqual(pool(), [])
                self.assertTrue(self.page.locator('#papers-im-section-field').is_hidden())
                self.page.locator('#papers-source-im').check()
                self.assertCountEqual(pool(), [q['id'] for q in own])
                # Last-visited course, book, chapter and section reopen after leaving the page.
                number = len(spec['chapters'])
                self.page.locator(f'#papers-topics input[value="{spec["key"]}/{number}"]').check()
                section = self.page.locator('#papers-im-section option').nth(1).get_attribute('value')
                self.page.locator('#papers-im-section').select_option(section)
                remembered = pool()
                self.page.goto(self.url)
                self.page.wait_for_selector('#papers-source-im:enabled')
                self.page.wait_for_function('LUISA_PAPERS_BUILDER.pool().length > 0')
                self.assertEqual(self.page.locator('#papers-course').input_value(), 'maths-a-level')
                self.assertEqual(self.page.locator('#papers-book').input_value(), spec['key'])
                self.assertEqual(self.page.locator('#papers-im-section').input_value(), section)
                self.assertTrue(self.page.locator(f'#papers-topics input[value="{spec["key"]}/{number}"]').is_checked())
                self.assertEqual(pool(), remembered)
                self.page.locator(f'#papers-topics input[value="{spec["key"]}/{number}"]').uncheck()
                self.page.locator('#papers-im-section').select_option('')
        # Teacher Exam mode lists only the topic assessments, all of them marked.
        self.page.locator('#papers-exam > summary').click()
        self.page.wait_for_function("document.querySelector('.generate-panel').inert")
        self.assertTrue(self.page.locator('#papers-source-practice').is_disabled())
        self.assertTrue(self.page.locator('#papers-source-exam-style').is_disabled())
        for book, spec in books.items():
            with self.subTest(teacher_exam=book):
                own = [q for q in statistics if q['imBook'] == book]
                marked = [q for q in own if q['kind'] == 'assessment']
                self.assertEqual((len(marked), sum(q['marks'] for q in marked)), (spec['assessments'], spec['marks']))
                self.page.locator('#papers-book').select_option(spec['key'])
                self.assertEqual(set(options()[1:]), {label(q) for q in marked})
                self.assertIn(f"{len(marked)} of {len(own)} questions", self.page.locator('#papers-exam-eligible').inner_text())
                self.page.locator('#papers-im-section').select_option(label=spec['topic'])
                chosen = sorted((q for q in marked if label(q) == spec['topic']), key=lambda q: q['questionNumber'])
                self.page.locator('#papers-browse').click()
                self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
                self.page.wait_for_selector('.question-card details summary')
                cards = self.page.locator('.question-card')
                self.assertEqual(cards.count(), len(chosen))
                self.assertTrue(all(f'Probability {book} topic assessment' in text for text in cards.locator('.source-label').all_text_contents()))
                for index in range(len(chosen)):
                    self.assertEqual(cards.nth(index).locator('details summary').all_text_contents()[:1], ['Worked solution / Mark scheme'])
                    self.assertEqual(cards.nth(index).locator('details').count(), 1 + cards.nth(index).locator('details details').count())
                cards.filter(has_text='Q3').locator('button[data-add]').click()
                self.assertIn(f"{chosen[2]['marks']} marks", self.page.locator('#papers-exam-summary').inner_text())
                cards.filter(has_text='Q3').locator('button[data-add]').click()
                self.page.locator('#papers-im-section').select_option('')

    def test_integral_solution_tables_are_bordered_and_scroll_on_a_phone(self):
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/im-catalogue.json')
        self.page.reload()
        self.page.wait_for_selector('#papers-source-im:enabled')
        for source in ('practice', 'exam-style', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        self.page.locator('#papers-source-im').check()
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('#papers-book').select_option('maths-a-level/maths-statistics-year-1')
        self.page.locator('#papers-im-section').select_option(
            label='Year 1 Statistics · Collecting and interpreting data · single variable data · Level 1')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelector('#papers-questions').getAttribute('aria-busy') === 'false'")
        card = self.page.locator('.question-card').filter(has=self.page.locator('button[data-add="im/year1-stats-single-variable-data/level-1/q5"]'))
        card.locator('details > summary').first.click()
        tables = card.locator('details table')
        tables.first.wait_for()
        self.assertTrue(tables.evaluate_all("ns => ns.every(n => n.closest('.math-table') && parseFloat(getComputedStyle(n.querySelector('td')).paddingLeft) > 0)"))
        lists = self.page.locator('.question-card').filter(has=self.page.locator('button[data-add="im/year1-stats-single-variable-data/level-1/q1"]'))
        self.assertTrue(lists.evaluate("c => [...c.querySelectorAll('.katex-html')].every(n => n.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1)"))
        self.assertTrue(card.evaluate("c => [...c.querySelectorAll('table')].every(t => t.closest('.math-table').getBoundingClientRect().right <= c.getBoundingClientRect().right + 1)"))

    def test_pupil_difficulty_order_P135(self):
        self.generate(9)
        original = self.selection_ids()
        # Exercise equal and unknown marks independently of changes in the bank.
        self.page.evaluate("""() => {
          const b=LUISA_PAPERS_BUILDER, marks=[7,5,null,6,1,3,5,8,1], levels=[3,1,0,2,0,1,1,3,1];
          b.arrange(b.snapshot().map((q,i)=>({...q,marks:marks[i],difficulty:LuisaDifficulty.levels[levels[i]]})));
        }""")
        order = self.page.get_by_role('group', name='Question order')
        self.assertEqual(order.get_by_role('radio').count(), 3)
        self.assertEqual(self.page.locator('select#papers-order, #papers-exam-order').count(), 0)
        order.locator('input[value=topic]').click()
        order.get_by_role('radio', name='By difficulty').click()
        expected = [original[i] for i in [4,2,8,5,1,6,3,0,7]]
        self.assertEqual(self.selection_ids(), expected)
        self.page.locator('#papers-print').click()
        self.page.wait_for_function("window.testPaperSnapshot?.length === 9")
        self.assertEqual(self.page.evaluate('testPaperSnapshot.map(q=>q.id)'), expected)
        order.locator('input[value=selection]').click()
        self.assertEqual(self.selection_ids(), original)
        # Persist real data across reload, preserving the underlying manual order.
        self.page.reload()
        self.page.wait_for_function("document.querySelectorAll('[data-remove]').length===9")
        order.locator('input[value=difficulty]').click()
        real_order = self.selection_ids()
        self.page.reload()
        self.page.wait_for_function("document.querySelectorAll('[data-remove]').length===9")
        self.assertEqual(order.locator('input:checked').input_value(), 'difficulty')
        self.assertEqual(self.selection_ids(), real_order)
        order.locator('input[value=selection]').click()
        self.assertEqual(self.selection_ids(), original)

    def test_topic_order_follows_book_in_both_previews_P135(self):
        for url in ('**/exam-catalogue.json', '**/papers-print.js'):
            self.page.unroute(url)
        self.page.reload()
        self.page.wait_for_selector('#papers-source-madas:enabled')
        ids = ['exam/edexcel-9ma0-01-2025-june/q' + n for n in ('1', '5')]
        for mode in ('practice', 'exam'):
            if mode == 'exam':
                self.page.locator('#papers-exam > summary').click()
                self.page.wait_for_function("LUISA_PAPERS_BUILDER.mode()==='exam' && !LUISA_PAPERS_BUILDER.busy()")
            self.page.evaluate('''async ids => {
                const b = LUISA_PAPERS_BUILDER;
                b.arrange(await b.load(ids.map(id => b.pool().find(q => q.id === id))));
            }''', ids)
            self.page.locator('#papers-order input[value=topic]').click()
            for book, expected in [('', ids), ('maths-a-level/maths-pure-year-2', ids[::-1]), ('', ids)]:
                self.page.locator('#papers-book').select_option(book)
                self.assertEqual(self.selection_ids(), expected)
                self.assertEqual(self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q => q.id)'), expected)

    def test_inline_rating_P134(self):
        self.page.unroute('**/madas-catalogue.json')
        self.page.evaluate("""() => sessionStorage.setItem('luisa-papers-v1',
            JSON.stringify({version:3,selected:['madas/alevel-pure-z/q3'],order:'selection'}))""")
        self.page.reload()
        line = self.page.locator('#papers-selected summary').first
        line.wait_for()
        self.assertIn('MADAS A-level Pure Paper Z Q3', line.inner_text())
        self.assertEqual(line.locator('.question-meta').inner_text().strip(), '[7 marks]')
        self.assertEqual(line.locator('.lu-chillies').get_attribute('aria-label'), 'Difficulty: Very difficult (4 of 4)')
        self.assertNotIn('Very difficult', line.inner_text())
        self.assertNotIn('difficulty guide', line.inner_text())
        self.assertEqual(self.page.locator('#levels input[aria-label]').count(), 4)
        self.assertEqual(self.page.locator('#levels').inner_text().strip(), '')
        for width in (1512, 1440, 1280, 1024, 390):
            self.page.set_viewport_size({'width':width, 'height':900})
            self.assertTrue(line.evaluate("""(s, width) => {
                const r=document.createRange();
                r.selectNodeContents(s.firstChild);
                const first=r.getBoundingClientRect(), meta=s.querySelector('.question-meta').getBoundingClientRect();
                const badge=s.querySelector('.lu-chillies').getBoundingClientRect();
                return s.scrollWidth<=s.clientWidth+1 && badge.right<=s.getBoundingClientRect().right+1 &&
                    badge.left>meta.left+20 && (width<1280 || (first.right<=meta.left+1 && first.bottom>meta.top && first.top<meta.bottom));
            }""",width), width)

    def test_old_madas_copies_and_difficulty_restore_to_their_survivors(self):
        self.page.unroute('**/madas-catalogue.json')
        self.page.unroute('**/papers-print.js')
        moves = json.loads((ROOT / 'madas-catalogue.json').read_text())['migrations']
        ids = [*moves, *moves.values()]
        for old, new in [('standard', 'medium'), ('hard', 'difficult'), ('very-hard', 'very-difficult')]:
            self.page.evaluate("""([ids, difficulty]) => sessionStorage.setItem('luisa-papers-v1',
                JSON.stringify({version:3, selected:ids, selectionOrder:ids, difficulty, order:'selection'}))""", [ids, old])
            self.page.reload()
            self.page.wait_for_selector('#papers-source-madas:enabled')
            # The saved paper loads asynchronously after the controls are enabled.
            self.page.wait_for_function("/restored/.test(document.querySelector('#papers-status').textContent)")
            self.assertEqual(self.page.locator('#levels input:checked').input_value(), new)
            self.assertEqual(self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(q=>q.id)'), list(moves.values()))
            self.assertNotIn('skips', self.page.locator('#filter-title').inner_text())

    def test_exam_order_includes_selected_madas(self):
        for url in ('**/madas-catalogue.json', '**/exam-catalogue.json', '**/papers-print.js'):
            self.page.unroute(url)
        self.page.reload()
        self.page.wait_for_selector('#papers-source-madas:enabled')
        self.page.locator('#papers-source-madas').check()
        self.page.locator('#papers-exam > summary').click()
        ids = ['exam/edexcel-9ma0-02-2021-october/q7', 'exam/edexcel-9ma0-01-2018-june/q1',
               'exam/edexcel-9fm0-01-2021-november/q6', 'exam/edexcel-9fm0-01-2024-june/q8',
               'madas/as-pure-x/q2']
        self.page.evaluate("""async ids => {
            const builder = LUISA_PAPERS_BUILDER;
            builder.arrange(await builder.load(ids.map(id => builder.pool().find(row => row.id === id))));
        }""", ids)
        self.page.locator('#papers-order input[value=difficulty]').click()
        order = self.page.get_by_role('group', name='Question order')
        self.assertEqual(order.get_by_role('radio').count(), 3)
        self.assertEqual(order.locator('input:checked').input_value(), 'difficulty')
        self.assertTrue(self.page.locator('#papers-exam-print').is_visible())
        self.assertTrue(self.page.locator('#papers-print').is_hidden())
        self.assertEqual(self.page.locator('select#papers-order, #papers-exam-order').count(), 0)
        self.assertCountEqual(self.selection_ids(), ids)
        self.assertEqual(self.selection_ids(), self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(row => row.id)'))
        order.get_by_role('radio', name='Group by topic').click()
        order.get_by_role('radio', name='As selected').click()
        self.assertEqual(self.selection_ids(), ids)
        order.get_by_role('radio', name='By difficulty').click()
        self.assertTrue(self.page.locator('#papers-exam-order-warning').is_hidden())

    def generate(self, count):
        self.page.locator('#papers-count').fill(str(count))
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function(f"document.querySelector('#papers-selected-count').textContent === '{count}' && document.querySelector('#papers-cancel').hidden")

    def selection_ids(self):
        return self.page.locator('[data-remove]').evaluate_all('(nodes)=>nodes.map(node=>node.dataset.remove)')

    def practice_fixture(self, incomplete=False):
        descriptor = dict(id='practice/maths-a-level/maths-pure-year-1/ch1/1.1/q1', markScheme='worked',
                          courseId='maths-a-level', bookId='maths-pure-year-1',
                          chapterId='ch1', chapterNumber=1, chapterTitle='Algebraic expressions',
                          subchapterId='1.1', subchapterTitle='1.1 Index laws', questionLabel='1',
                          board='Edexcel', bank='exam', examType='bronze', difficulty='easy', skillIds=['smq-1.01', 'smq-1.02'],
                          dataPath='content/practice/pure-year-1/chapter-01.json')
        question = dict(id=descriptor['id'], question='<p>Simplify the expression.</p>', contextHtml='<aside>Referenced model: x squared.</aside>',
                        steps=[] if incomplete else ['<p>Apply the index law.</p>'],
                        hints=['<p>Remember that powers add.</p>'])
        self.page.route('**/practice-catalogue.json', lambda route: route.fulfill(
            content_type='application/json', body=json.dumps({'version': 1, 'questions': [descriptor]})))
        self.page.route('**/content/practice/pure-year-1/chapter-01.json', lambda route: route.fulfill(
            content_type='application/json', body=json.dumps({'schemaVersion':1,'questions':[question]})))
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-source-practice').disabled")
        return descriptor, question

    def test_practice_source_union_hints_and_restore(self):
        descriptor, question = self.practice_fixture()
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '1 questions in the selection')
        self.page.locator('#papers-topics input[value="maths-a-level/maths-pure-year-1/1"]').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '1 questions in the selection')
        self.generate(1)
        self.page.locator('#papers-selected summary').click()
        self.assertNotIn('powers add', self.page.locator('#papers-selected').inner_text())
        self.assertIn('Practice Booklet · Chapter 1 · 1.1 Index laws · Q1', self.page.locator('#papers-selected').inner_text())
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        row = self.page.evaluate('testPaperSnapshot[0]')
        self.assertEqual(row['question'], question['question'])
        self.assertEqual(row['contextHtml'], question['contextHtml'])
        self.assertIn('Referenced model',self.page.locator('#papers-selected').inner_text())
        self.assertEqual(row['hints'], question['hints'])
        self.assertEqual(row['steps'], question['steps'])
        self.assertEqual(row['source']['practiceBookletQuestionId'], descriptor['id'])
        self.page.locator('#papers-source-practice').check()
        self.page.locator('#papers-source-exam-style').uncheck()
        self.assertEqual(self.selection_ids(), [descriptor['id']])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertTrue(self.page.locator('#papers-source-practice').is_checked())
        self.assertFalse(self.page.locator('#papers-source-exam-style').is_checked())
        self.assertEqual(self.selection_ids(), [descriptor['id']])

    def test_incomplete_practice_solution_keeps_previous_paper(self):
        self.generate(1)
        previous = self.selection_ids()
        self.practice_fixture(incomplete=True)
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').check()
        self.page.locator('#papers-count').fill('1')
        self.page.locator('#papers-generate').click()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('incomplete content')")
        self.assertEqual(self.selection_ids(), previous)

    def test_wide_practice_table_scrolls_inside_mobile_preview(self):
        descriptor, question = self.practice_fixture()
        question['question'] = '<table class="practice-table"><tr>' + ''.join(
            f'<td>{100000 + n}</td>' for n in range(12)) + '</tr></table>'
        self.page.route('**/content/practice/pure-year-1/chapter-01.json', lambda route: route.fulfill(
            content_type='application/json', body=json.dumps({'schemaVersion': 1, 'questions': [question]})))
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').check()
        self.generate(1)
        self.page.locator('#papers-selected summary').click()
        table = self.page.locator('#papers-selected .math-table')
        table.wait_for(state='visible')
        self.assertEqual(table.locator('td').count(), 12)
        self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        self.assertTrue(table.evaluate('n=>n.scrollWidth>n.clientWidth'))
        table.focus()
        table.press('ArrowRight')
        self.page.wait_for_function("document.querySelector('#papers-selected .math-table').scrollLeft > 0")

    def test_source_checkboxes_difficulty_and_empty_pool(self):
        descriptor, _ = self.practice_fixture()
        self.page.locator('#papers-source-practice').uncheck()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '1 questions in the selection')
        # An Easy-only source hides Difficult. Clearing all visible levels still exercises the empty pool.
        self.assertFalse(self.page.locator('#levels input[value=difficult]').is_visible())
        self.assertTrue(self.page.locator('#levels input[value=easy]').is_visible())
        self.page.locator('#toggle-levels').click()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '0 questions in the selection')
        self.assertTrue(self.page.locator('#papers-generate').is_disabled())
        select_levels(self.page, 'easy')
        self.generate(1)
        self.assertEqual(self.selection_ids(), [descriptor['id']])
        self.page.locator('#papers-source-exam-style').uncheck()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '0 questions in the selection')
        self.assertEqual(self.selection_ids(), [descriptor['id']])
        self.assertTrue(self.page.locator('#papers-generate').is_disabled())
        self.assertFalse(self.page.locator('#papers-print').is_disabled())

    def test_full_pool_regeneration_uses_new_order(self):
        self.page.locator('#papers-course').select_option('further-maths-a-level')
        self.page.locator('#papers-topics input[value="further-maths-a-level/pure-core-1/1"]').check()
        self.page.locator('#papers-order input[value=selection]').click()
        self.page.evaluate('Math.random=()=>0')
        count = int(self.page.locator('#papers-count').get_attribute('max'))
        self.generate(count)
        first = self.selection_ids()
        self.page.evaluate('Math.random=()=>0.999999')
        self.page.locator('#papers-regenerate').click()
        self.page.wait_for_function("document.querySelector('#papers-cancel').hidden")
        self.assertEqual(set(self.selection_ids()),set(first))
        self.assertNotEqual(self.selection_ids(),first)

    def test_print_options_persist_and_reach_snapshot(self):
        self.generate(2)
        self.page.locator('#papers-condensed').check()
        self.page.locator('#papers-answers').uncheck()
        self.page.locator('#papers-order input[value=selection]').click()
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertTrue(self.page.locator('#papers-condensed').is_checked())
        self.assertFalse(self.page.locator('#papers-answers').is_checked())
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'selection')
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPrintOptions)')
        self.assertEqual(self.page.evaluate('testPrintOptions'), {'layout':'condensed','includeAnswers':False})

    def test_default_and_migrated_two_per_page_use_one_question_per_page(self):
        self.assertFalse(self.page.get_by_role('checkbox', name='Condensed').is_checked())
        self.assertTrue(self.page.get_by_role('checkbox', name='Include solutions/mark scheme at the back').is_checked())
        self.generate(1)
        ids = self.selection_ids()
        self.page.evaluate('''() => {
          const key = 'luisa-papers-v1';
          const saved = JSON.parse(sessionStorage.getItem(key));
          saved.layout = 'two';
          sessionStorage.setItem(key, JSON.stringify(saved));
        }''')
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.selection_ids(), ids)
        self.assertFalse(self.page.get_by_role('checkbox', name='Condensed').is_checked())
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPrintOptions)')
        self.assertEqual(self.page.evaluate('testPrintOptions'), {'layout':'one','includeAnswers':True})
        self.assertEqual(self.page.locator('#papers-answers').evaluate("node=>node.parentElement.nextElementSibling.querySelector('input').id"),
                         'papers-condensed')

    def test_past_exam_loader_marks_timing_and_mixed_selection(self):
        q = dict(id='exam/test-paper/q1', markScheme='official', sourceLabel='Source: Test paper · Q1',
                 board='Edexcel', status='checked', marks=7, difficulty='easy',
                 dataPath='content/exams/test-paper.json', paperId='test-paper', paperCode='9MA0/01', session='June 2025',
                 chapterKeys=['maths-a-level/maths-pure-year-1/1'],
                 skillMappings=[dict(courseId='maths-a-level',bookId='maths-pure-year-1',skillId='smq-1.01')])
        self.page.route('**/exam-catalogue.json', lambda route: route.fulfill(
            content_type='application/json',body=json.dumps({'version':1,'questions':[q]})))
        self.page.route('**/content/exams/test-paper.json', lambda route: route.fulfill(
            content_type='application/json',body=json.dumps({'schemaVersion':1,'questions':[
                dict(id=q['id'],question='<p>Evaluate 2 + 3.</p>',steps=['<p>5.</p>'])]})))
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-source-past-papers').disabled")
        self.page.locator('#papers-source-practice').uncheck()
        self.generate(1)
        self.assertEqual(self.selection_ids(), [q['id']])
        self.assertEqual(self.page.locator('#papers-summary').inner_text(), '1 questions · 7 marks · Time: 8 minutes')
        self.page.locator('#papers-source-past-papers').uncheck()
        self.page.locator('#papers-source-practice').check()
        self.page.locator('#papers-browse').click()
        self.page.locator('[data-add]').first.click()
        self.assertIn('7 known marks (1 of 2 questions)',self.page.locator('#papers-summary').inner_text())
        self.assertNotIn('time',self.page.locator('#papers-summary').inner_text())

    def test_all_actual_questions_reference_exclusion_and_qualified_ids(self):
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '6,146 questions in the selection')
        ids=self.page.evaluate("LUISA_PAPERS_BUILDER.pool().map(row=>row.id)")
        self.assertIn('further-maths-a-level/pure-core-2/hyperbolic-functions/2.20/q13',ids)
        self.assertNotIn('further-maths-a-level/pure-core-2/further-calculus/2.30/q4',ids)
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '3,353 questions in the selection')
        self.assertEqual(self.page.locator('#papers-skills').count(), 0)
        self.page.locator('#papers-course').select_option('further-maths-a-level')
        self.page.locator('#papers-book').select_option('further-maths-a-level/pure-core-2')
        self.page.locator('#papers-topics input[value="further-maths-a-level/pure-core-2/6"]').check()
        self.page.locator('#papers-browse').click()
        self.page.locator('[data-add]').first.wait_for()
        self.assertTrue(self.page.locator('[data-add]').evaluate_all(
            'nodes=>nodes.some(n=>n.dataset.add.includes("/pure-core-1/") && n.dataset.add.includes("/1.30/"))'))

    def test_live_catalogues_source_split_paper_filter_and_legacy_restore(self):
        self.page.unroute('**/practice-catalogue.json')
        self.page.unroute('**/exam-catalogue.json')
        gold = 'practice/maths-a-level/maths-mechanics-year-2/ch7/problem-b/qgold'
        self.page.evaluate('''id => sessionStorage.setItem('luisa-papers-v1', JSON.stringify({
          version:2, sources:{practice:false, exam:true}, selected:[id], order:'selection',
          layout:'condensed', includeAnswers:false, topics:['old-topic'], skills:['old-skill']
        }))''', gold)
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.selection_ids(), [gold])
        self.assertIn('reset', self.page.locator('#papers-selection-note').inner_text())
        self.assertIn('15 marks', self.page.locator('#papers-summary').inner_text())
        self.assertFalse(self.page.locator('#papers-source-practice').is_checked())
        self.assertTrue(self.page.locator('#papers-source-exam-style').is_checked())
        self.assertTrue(self.page.locator('#papers-source-past-papers').is_checked())
        self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{554 + OFFICIAL_QUESTIONS:,} questions in the selection')
        self.page.locator('#papers-source-past-papers').uncheck()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '554 questions in the selection')
        self.assertTrue(self.page.locator('#papers-past-paper').is_disabled())
        self.page.locator('#papers-source-exam-style').uncheck()
        self.page.locator('#papers-source-past-papers').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{OFFICIAL_QUESTIONS:,} questions in the selection')
        options = self.page.locator('#papers-past-paper option').evaluate_all('nodes=>nodes.map(n=>[n.value,n.textContent])')
        self.assertEqual(len(options), PAPER_OPTIONS)
        as_options = [paper_id for paper_id, _ in options if paper_id.startswith('edexcel-8')]
        self.assertEqual(set(as_options), {p['id'] for p in OFFICIAL_PAPERS if p.get('qualification') == 'AS'})
        options = [entry for entry in options if entry[0] not in as_options]
        self.assertIn(['edexcel-9ma0-02-2025-june', 'June 2025 Paper 2 (Maths · 9MA0/02)'], options)
        self.assertEqual(options[7:13], [
            ['edexcel-9ma0-31-2024-june', 'June 2024 Paper 3 Statistics (Maths · 9MA0/31)'],
            ['edexcel-9ma0-32-2024-june', 'June 2024 Paper 3 Mechanics (Maths · 9MA0/32)'],
            ['edexcel-9ma0-02-2024-june', 'June 2024 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-01-2024-june', 'June 2024 Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9fm0-02-2024-june', 'June 2024 Paper 2 (Further Maths · 9FM0/02)'],
            ['edexcel-9fm0-01-2024-june', 'June 2024 Paper 1 (Further Maths · 9FM0/01)']])
        self.assertEqual(options[13:], [
            ['edexcel-9ma0-31-2023-june', 'June 2023 Paper 3 Statistics (Maths · 9MA0/31)'],
            ['edexcel-9ma0-32-2023-june', 'June 2023 Paper 3 Mechanics (Maths · 9MA0/32)'],
            ['edexcel-9ma0-02-2023-june', 'June 2023 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-01-2023-june', 'June 2023 Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9fm0-02-2023-june', 'June 2023 Paper 2 (Further Maths · 9FM0/02)'],
            ['edexcel-9fm0-01-2023-june', 'June 2023 Paper 1 (Further Maths · 9FM0/01)'],
            # PAP-071: papers with no printed exam date sort by their series (November 2021, October 2020), then by code.
            ['edexcel-9fm0-01-2021-november', 'November 2021 Paper 1 (Further Maths · 9FM0/01)'],
            ['edexcel-9fm0-02-2021-november', 'November 2021 Paper 2 (Further Maths · 9FM0/02)'],
            ['edexcel-9ma0-31-2021-october', 'October 2021 Paper 3 Statistics (Maths · 9MA0/31)'],
            ['edexcel-9ma0-32-2021-october', 'October 2021 Paper 3 Mechanics (Maths · 9MA0/32)'],
            ['edexcel-9ma0-02-2021-october', 'October 2021 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-01-2021-october', 'October 2021 Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9ma0-31-2020-october', 'October 2020 Paper 3 Statistics (Maths · 9MA0/31)'],
            ['edexcel-9ma0-32-2020-october', 'October 2020 Paper 3 Mechanics (Maths · 9MA0/32)'],
            ['edexcel-9ma0-02-2020-october', 'October 2020 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-01-2020-october', 'October 2020 Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9fm0-01-2020-october', 'October 2020 Paper 1 (Further Maths · 9FM0/01)'],
            ['edexcel-9fm0-02-2020-october', 'October 2020 Paper 2 (Further Maths · 9FM0/02)'],
            # PAP-070: newest exam date first, so the June 2019 Further Maths papers sit between Maths papers.
            ['edexcel-9ma0-31-2019-june', 'June 2019 Paper 3 Statistics (Maths · 9MA0/31)'],
            ['edexcel-9ma0-32-2019-june', 'June 2019 Paper 3 Mechanics (Maths · 9MA0/32)'],
            ['edexcel-9ma0-02-2019-june', 'June 2019 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9fm0-02-2019-june', 'June 2019 Paper 2 (Further Maths · 9FM0/02)'],
            ['edexcel-9ma0-01-2019-june', 'June 2019 Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9fm0-01-2019-june', 'June 2019 Paper 1 (Further Maths · 9FM0/01)'],
            ['edexcel-9ma0-03-2018-june', 'June 2018 Paper 3 (Maths · 9MA0/03)'],
            ['edexcel-9ma0-02-2018-june', 'June 2018 Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-01-2018-june', 'June 2018 Paper 1 (Maths · 9MA0/01)'],
            # PAP-072: Sample Assessment Materials have no date, so they follow every dated paper, ordered by code.
            ['edexcel-9fm0-01-sample', 'Sample Paper 1 (Further Maths · 9FM0/01)'],
            ['edexcel-9fm0-02-sample', 'Sample Paper 2 (Further Maths · 9FM0/02)'],
            ['edexcel-9ma0-01-sample', 'Sample Paper 1 (Maths · 9MA0/01)'],
            ['edexcel-9ma0-02-sample', 'Sample Paper 2 (Maths · 9MA0/02)'],
            ['edexcel-9ma0-03-sample', 'Sample Paper 3 (Maths · 9MA0/03)']])
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '15 questions in the selection')
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('#papers-book').select_option('maths-a-level/maths-pure-year-2')
        self.page.locator('#papers-topics input[value="maths-a-level/maths-pure-year-2/11"]').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '2 questions in the selection')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelectorAll('[data-add]').length === 2")
        self.assertEqual(self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)'),
                         ['exam/edexcel-9ma0-02-2025-june/q10', 'exam/edexcel-9ma0-02-2025-june/q15'])
        self.page.locator('#papers-topics input[value="maths-a-level/maths-pure-year-2/11"]').uncheck()
        self.page.locator('#papers-course').select_option('')
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-01-2025-june')
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '16 questions in the selection')
        self.page.locator('#papers-source-practice').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '16 questions in the selection')
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('#papers-book').select_option('maths-a-level/maths-pure-year-1')
        for number in (2, 7):
            self.page.locator(f'#papers-topics input[value="maths-a-level/maths-pure-year-1/{number}"]').check()
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '3 questions in the selection')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelectorAll('[data-add]').length === 3")
        browsed = self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)')
        self.assertEqual(self.selection_ids(), [gold])
        self.generate(3)
        self.assertCountEqual(self.selection_ids(), browsed)
        self.page.locator('#papers-order input[value=topic]').click()
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['printChapter']['id'] for q in snapshot], ['2', '7', '7'])
        question = next(q for q in snapshot if q['id'].endswith('/q4'))
        path = ROOT / 'content/exams/edexcel-9ma0-01-2025-june.json'
        source = next(q for q in json.loads(path.read_text())['questions'] if q['id'] == question['id'])
        self.assertEqual(question['question'], source['question'])

    def test_whole_pure_mathematics_2_paper_in_source_order_survives_reload(self):
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '15 questions in the selection')
        expected = [f'exam/edexcel-9ma0-02-2025-june/q{n}' for n in range(1, 16)]
        self.page.locator('#papers-browse').click()
        for first, count in ((1, 8), (9, 7)):
            self.page.wait_for_function(f"document.querySelectorAll('[data-add]').length === {count} && "
                                        f"document.querySelector('[data-add]').dataset.add.endsWith('/q{first}')")
            for ident in self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)'):
                self.page.locator(f'[data-add="{ident}"]').click()
            if count == 8:
                self.page.locator('#papers-next').click()
        self.page.locator('#papers-order input[value=selection]').click()
        self.assertEqual(self.selection_ids(), expected)
        summary = self.page.locator('#papers-summary').inner_text()
        self.assertIn('100 marks', summary)
        self.assertIn('Time: 120 minutes', summary)
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['id'] for q in snapshot], expected)
        self.assertEqual([q['marks'] for q in snapshot], [3, 4, 2, 5, 7, 6, 4, 9, 8, 9, 11, 8, 3, 8, 13])
        payload = {q['id']: q for q in json.loads((ROOT / 'content/exams/edexcel-9ma0-02-2025-june.json').read_text())['questions']}
        for item in snapshot:
            self.assertEqual(item['question'], payload[item['id']]['question'])
            self.assertEqual(item['steps'], payload[item['id']]['steps'])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.selection_ids(), expected)
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), 'edexcel-9ma0-02-2025-june')
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'selection')

    def test_june_2018_and_2019_papers_select_only_their_own_questions_PAP_070(self):
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        papers = {'edexcel-9ma0-31-2019-june': 5, 'edexcel-9ma0-32-2019-june': 5, 'edexcel-9ma0-02-2019-june': 14,
                  'edexcel-9fm0-02-2019-june': 8, 'edexcel-9ma0-01-2019-june': 14, 'edexcel-9fm0-01-2019-june': 8,
                  'edexcel-9ma0-03-2018-june': 10, 'edexcel-9ma0-02-2018-june': 14, 'edexcel-9ma0-01-2018-june': 14}
        for paper, count in papers.items():
            self.page.locator('#papers-past-paper').select_option(paper)
            self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{count} questions in the selection')
            self.page.locator('#papers-browse').click()
            self.page.wait_for_function(f"document.querySelectorAll('[data-add]').length === {min(count, 8)} && "
                                        f"document.querySelector('[data-add]').dataset.add === 'exam/{paper}/q1'")
            shown = self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)')
            self.assertEqual(shown, [f'exam/{paper}/q{n}' for n in range(1, min(count, 8) + 1)])
        # A whole combined Statistics and Mechanics paper keeps its original numbering and source order.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-03-2018-june')
        self.generate(10)
        expected = [f'exam/edexcel-9ma0-03-2018-june/q{n}' for n in range(1, 11)]
        self.assertCountEqual(self.selection_ids(), expected)
        self.page.locator('#papers-order input[value=paper]').click()
        self.assertIn('100 marks', self.page.locator('#papers-summary').inner_text())
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['id'] for q in snapshot], expected)
        self.assertEqual([q['marks'] for q in snapshot], [5, 7, 11, 13, 14, 6, 8, 8, 13, 15])
        payload = {q['id']: q for q in json.loads((ROOT / 'content/exams/edexcel-9ma0-03-2018-june.json').read_text())['questions']}
        for item in snapshot:
            self.assertEqual(item['question'], payload[item['id']]['question'])
            self.assertEqual(item['steps'], payload[item['id']]['steps'])
        # A mixed selection adds a June 2019 Further Maths question and keeps both after reload.
        self.page.locator('#papers-past-paper').select_option('edexcel-9fm0-01-2019-june')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelector('[data-add]')?.dataset.add === 'exam/edexcel-9fm0-01-2019-june/q1'")
        self.page.locator('[data-add="exam/edexcel-9fm0-01-2019-june/q1"]').click()
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9fm0-01-2019-june/q1'])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9fm0-01-2019-june/q1'])
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), 'edexcel-9fm0-01-2019-june')

    def test_october_2020_and_2021_and_november_2021_papers_select_only_their_own_questions_PAP_071(self):
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        papers = {'edexcel-9fm0-01-2021-november': 9, 'edexcel-9fm0-02-2021-november': 9, 'edexcel-9ma0-31-2021-october': 6,
                  'edexcel-9ma0-32-2021-october': 5, 'edexcel-9ma0-02-2021-october': 15, 'edexcel-9ma0-01-2021-october': 15,
                  'edexcel-9ma0-31-2020-october': 5, 'edexcel-9ma0-32-2020-october': 5, 'edexcel-9ma0-02-2020-october': 16,
                  'edexcel-9ma0-01-2020-october': 16, 'edexcel-9fm0-01-2020-october': 7, 'edexcel-9fm0-02-2020-october': 7}
        for paper, count in papers.items():
            self.page.locator('#papers-past-paper').select_option(paper)
            self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{count} questions in the selection')
            self.page.locator('#papers-browse').click()
            self.page.wait_for_function(f"document.querySelectorAll('[data-add]').length === {min(count, 8)} && "
                                        f"document.querySelector('[data-add]').dataset.add === 'exam/{paper}/q1'")
            shown = self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)')
            self.assertEqual(shown, [f'exam/{paper}/q{n}' for n in range(1, min(count, 8) + 1)])
        # A whole undated November 2021 Core Pure paper keeps its source order and its own schemes.
        self.page.locator('#papers-past-paper').select_option('edexcel-9fm0-02-2021-november')
        self.generate(9)
        expected = [f'exam/edexcel-9fm0-02-2021-november/q{n}' for n in range(1, 10)]
        self.assertCountEqual(self.selection_ids(), expected)
        self.page.locator('#papers-order input[value=paper]').click()
        self.assertIn('75 marks', self.page.locator('#papers-summary').inner_text())
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['id'] for q in snapshot], expected)
        self.assertEqual([q['marks'] for q in snapshot], [5, 5, 6, 9, 8, 14, 9, 11, 8])
        payload = {q['id']: q for q in json.loads((ROOT / 'content/exams/edexcel-9fm0-02-2021-november.json').read_text())['questions']}
        for item in snapshot:
            self.assertEqual(item['question'], payload[item['id']]['question'])
            self.assertEqual(item['steps'], payload[item['id']]['steps'])
        # A mixed selection adds an October 2020 Mechanics question and keeps both after reload.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-32-2020-october')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelector('[data-add]')?.dataset.add === 'exam/edexcel-9ma0-32-2020-october/q1'")
        self.page.locator('[data-add="exam/edexcel-9ma0-32-2020-october/q1"]').click()
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9ma0-32-2020-october/q1'])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9ma0-32-2020-october/q1'])
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), 'edexcel-9ma0-32-2020-october')

    def test_sample_assessment_material_papers_select_only_their_own_questions_PAP_072(self):
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        papers = {'edexcel-9fm0-01-sample': 9, 'edexcel-9fm0-02-sample': 7, 'edexcel-9ma0-01-sample': 15,
                  'edexcel-9ma0-02-sample': 16, 'edexcel-9ma0-03-sample': 10}
        for paper, count in papers.items():
            self.page.locator('#papers-past-paper').select_option(paper)
            self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{count} questions in the selection')
            self.page.locator('#papers-browse').click()
            self.page.wait_for_function(f"document.querySelectorAll('[data-add]').length === {min(count, 8)} && "
                                        f"document.querySelector('[data-add]').dataset.add === 'exam/{paper}/q1'")
            shown = self.page.locator('[data-add]').evaluate_all('nodes=>nodes.map(n=>n.dataset.add)')
            self.assertEqual(shown, [f'exam/{paper}/q{n}' for n in range(1, min(count, 8) + 1)])
        # The combined sample Statistics and Mechanics paper stays one paper in its original order with its own schemes.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-03-sample')
        self.generate(10)
        expected = [f'exam/edexcel-9ma0-03-sample/q{n}' for n in range(1, 11)]
        self.assertCountEqual(self.selection_ids(), expected)
        self.page.locator('#papers-order input[value=paper]').click()
        self.assertIn('100 marks', self.page.locator('#papers-summary').inner_text())
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['id'] for q in snapshot], expected)
        self.assertEqual([q['marks'] for q in snapshot], [13, 6, 12, 10, 9, 6, 8, 10, 13, 13])
        payload = {q['id']: q for q in json.loads((ROOT / 'content/exams/edexcel-9ma0-03-sample.json').read_text())['questions']}
        for item in snapshot:
            self.assertEqual(item['question'], payload[item['id']]['question'])
            self.assertEqual(item['steps'], payload[item['id']]['steps'])
        # A mixed selection adds a sample Core Pure question and keeps both after reload.
        self.page.locator('#papers-past-paper').select_option('edexcel-9fm0-02-sample')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelector('[data-add]')?.dataset.add === 'exam/edexcel-9fm0-02-sample/q1'")
        self.page.locator('[data-add="exam/edexcel-9fm0-02-sample/q1"]').click()
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9fm0-02-sample/q1'])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertCountEqual(self.selection_ids(), expected + ['exam/edexcel-9fm0-02-sample/q1'])
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), 'edexcel-9fm0-02-sample')

    def test_teacher_exam_paper_uses_builder_selection_and_defaults_PAP_065C(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        panel = self.page.locator('#papers-exam')
        self.assertIn('Teachers only', panel.locator('summary').inner_text())
        panel.locator('summary').click()
        self.page.wait_for_function("/Exam draft/.test(document.querySelector('#papers-status').textContent)")
        self.assertEqual(self.page.locator('#papers-exam-title').input_value(), 'Maths Assessment')
        self.assertRegex(self.page.locator('#papers-exam-month').input_value(), r'^[A-Z][a-z]+ \d{4}$')
        # PAP-067-3: three default paragraphs separated by blank lines, still editable.
        self.assertEqual(self.page.locator('#papers-exam-instructions').input_value(), '\n\n'.join(['Calculators may be used and a formulae booklet is provided. Where specified, answers relying solely on technology will not receive credit.', 'Give exact answers where requested and approximate numerical answers to three significant figures unless otherwise stated.', 'Clearly label all answers, including those on additional paper, with the question number and part.']))
        # PAP-067-8: Date defaults to today (Europe/London) in the template style.
        from datetime import datetime
        from zoneinfo import ZoneInfo
        now = datetime.now(ZoneInfo('Europe/London'))
        suffix = 'th' if 11 <= now.day <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(now.day % 10, 'th')
        self.assertEqual(self.page.locator('#papers-exam-date').input_value(), f"{now:%A} {now.day}{suffix} {now:%B}")
        # A stored automatic date (or a v0.66 session's empty date) never goes stale: only a typed or cleared value is kept.
        self.page.evaluate("sessionStorage.setItem('luisa-papers-exam-v1', JSON.stringify({title: 'Maths Assessment', date: 'Friday 20th November'}))")
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.assertEqual(self.page.locator('#papers-exam-date').input_value(), f"{now:%A} {now.day}{suffix} {now:%B}")
        self.page.evaluate("sessionStorage.removeItem('luisa-papers-exam-v1')")
        # NAV-091: the teacher's active exam mode is restored after a reload, with its own draft.
        self.page.wait_for_function("document.querySelector('#papers-exam').open")
        # PAP-067-2: one print choice, Questions only by default.
        radios = self.page.locator('input[name="papers-exam-content"]')
        self.assertEqual(radios.evaluate_all('ns=>ns.map(n=>[n.value,n.parentElement.textContent.trim(),n.checked,n.type])'),
                         [['questions', 'Questions only', True, 'radio'], ['scheme', 'Mark scheme only', False, 'radio'], ['both', 'Questions and mark scheme', False, 'radio']])
        # PAP-067-4/5: helper texts removed.
        text = panel.inner_text()
        for gone in ('Prints the paper above as a lined exam paper', 'no solutions', 'is added automatically when any question comes from Mechanics', 'g = 9.8'):
            self.assertNotIn(gone, text)
        self.assertTrue(self.page.locator('#papers-exam-print').is_disabled())
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        # PAP-067-7: no g status text without a mechanics question.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-31-2024-june')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function("document.querySelectorAll('[data-add]').length >= 1")
        self.page.locator('[data-add="exam/edexcel-9ma0-31-2024-june/q1"]').click()
        self.assertNotIn('g = 9.8', self.page.locator('#papers-exam-summary').inner_text())
        self.assertNotIn('g = 9.8', panel.inner_text())
        self.page.locator('[data-remove]').first.click()
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-32-2024-june')
        self.page.wait_for_function("document.querySelectorAll('[data-add]').length === 6")
        for n in (1, 2):
            self.page.locator(f'[data-add="exam/edexcel-9ma0-32-2024-june/q{n}"]').click()
        self.page.locator('#papers-past-paper').select_option('edexcel-9fm0-01-2024-june')
        self.page.wait_for_function("document.querySelectorAll('[data-add]').length === 8")
        self.page.locator('[data-add="exam/edexcel-9fm0-01-2024-june/q1"]').click()
        self.page.locator('#papers-order input[value=selection]').click()
        self.assertEqual(self.page.locator('#papers-summary').inner_text(), '3 questions · 20 marks · Time: 24 minutes')
        # PAP-067-7: with a mechanics question the status still has no g text.
        self.assertRegex(self.page.locator('#papers-exam-summary').inner_text(),r'^3 questions · 20 marks · Time: 24 minutes \(\+6 minutes extra time\) · [4-7] pages per paper including cover \(estimated\)$')
        self.assertNotIn('g = 9.8', panel.inner_text())
        # PAP-066-2/3: no course map field and no Regenerate control.
        self.assertEqual(self.page.locator('#papers-exam-map, #papers-exam-map-reset').count(), 0)
        self.assertNotIn('course map', panel.inner_text().lower())
        self.page.locator('#papers-exam-year').fill('L6')
        self.page.locator('#papers-exam-date').fill('Friday 20th November P4 & P5')
        self.page.locator('input[name="papers-exam-content"][value="both"]').check()
        self.assertTrue(self.page.locator('#papers-exam-print').is_enabled())
        with self.page.expect_popup() as event:
            self.page.locator('#papers-exam-print').click()
        preview = event.value
        preview.wait_for_function("document.querySelector('.print-status')?.textContent.includes('A4 pages')", timeout=60000)
        # The chosen print option reaches the paper: the scheme follows the questions.
        self.assertEqual(preview.locator('.exam-scheme').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]'),
                         ['exam/edexcel-9ma0-32-2024-june/q1', 'exam/edexcel-9ma0-32-2024-june/q2', 'exam/edexcel-9fm0-01-2024-june/q1'])
        self.assertEqual(preview.locator('.exam-date sup').all_inner_texts(), ['th'])
        self.assertEqual(preview.locator('.exam-title').inner_text(), 'L6 Maths Assessment')
        self.assertEqual(preview.locator('.exam-page .exam-question').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]'),
                         ['exam/edexcel-9ma0-32-2024-june/q1', 'exam/edexcel-9ma0-32-2024-june/q2', 'exam/edexcel-9fm0-01-2024-june/q1'])
        self.assertEqual(preview.locator('.paper-total').inner_text(), 'TOTAL FOR PAPER IS 20 MARKS')
        self.assertEqual(preview.locator('.exam-gravity').count(), 1)
        preview.close()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('Exam paper and mark scheme ready')")
        # Front-page fields, the print option and the selection are kept for the session.
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-exam-year').input_value(), 'L6')
        self.assertEqual(self.page.locator('#papers-exam-date').input_value(), 'Friday 20th November P4 & P5')
        self.assertTrue(self.page.locator('input[name="papers-exam-content"][value="both"]').is_checked())
        # The Date field can be cleared; it stays empty and prints no date line. Exam mode reopens with its draft (NAV-091).
        self.page.wait_for_function("document.querySelector('#papers-exam').open")
        self.page.locator('#papers-exam-date').fill('')
        self.page.locator('input[name="papers-exam-content"][value="scheme"]').check()
        with self.page.expect_popup() as event:
            self.page.locator('#papers-exam-print').click()
        preview = event.value
        preview.wait_for_function("document.querySelector('.print-status')?.textContent.includes('A4 pages')", timeout=60000)
        self.assertEqual(preview.locator('.exam-front-page, .exam-page, .exam-date').count(), 0)
        self.assertGreater(preview.locator('.exam-scheme-page').count(), 0)
        preview.close()
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-exam-date').input_value(), '')
        self.assertEqual(self.selection_ids(), ['exam/edexcel-9ma0-32-2024-june/q1', 'exam/edexcel-9ma0-32-2024-june/q2', 'exam/edexcel-9fm0-01-2024-june/q1'])

    def exam_summary_minutes(self):
        import re
        text = self.page.locator('#papers-exam-summary').inner_text()
        match = re.search(r'(\d+) marks · Time: (\d+) minutes \(\+(\d+) minutes extra time\)', text)
        self.assertTrue(match, text)
        return tuple(map(int, match.groups()))

    def timed(self, preset=None, minutes=None):
        if preset: self.page.locator(f'[data-exam-preset="{preset}"]').click()
        else: self.page.locator('#papers-exam-minutes').fill(str(minutes))
        self.page.locator('#papers-exam-generate').click()
        self.page.wait_for_function("(() => { const r = document.querySelector('#papers-exam-target-report'); return !r.hidden && !r.textContent.startsWith('Loading'); })()", timeout=60000)
        return self.page.locator('#papers-exam-target-report').inner_text()

    def test_timed_exam_paper_from_chosen_topics_PAP_066(self):
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/exam-catalogue.json')
        self.page.unroute('**/practice-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        self.page.locator('#papers-exam summary').click()
        self.assertEqual(self.page.locator('[data-exam-preset]').all_inner_texts(), ['1 period · 32 minutes (+8)', '2 periods · 60 minutes (+15)', '15 min', '30 min', '45 min', '90 min', '120 min'])
        for preset in (32, 60):
            with self.subTest(preset=preset):
                report = self.timed(preset)
                self.assertEqual(self.page.locator('#papers-exam-minutes').input_value(), str(preset))
                self.assertIn(f'Target {preset} minutes met', report)
                marks, minutes, extra = self.exam_summary_minutes()
                self.assertLessEqual(abs(minutes - preset), 2)  # PAP-067-1
                # PAP-067-6/7: no "without marks" note and no g status text after generating.
                self.assertNotIn('without marks', report)
                self.assertNotIn('left out', report)
                self.assertNotIn('g = 9.8', self.page.locator('#papers-exam').inner_text())
                # Questions without marks are still excluded from timed generation.
                kinds = self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r => [r.markScheme, Number.isInteger(r.marks) && r.marks > 0])')
                self.assertTrue(all(scheme == 'official' and marked for scheme, marked in kinds), kinds)  # PAP-074-2
                self.assertEqual((minutes, extra), (marks * 6 // 5, int(minutes * 0.25 + 0.5)))
                self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'selection')
                self.assertTrue(self.page.locator('#papers-exam-order-warning').is_hidden())
                snapshot = self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r => r.difficulty)')
                self.assertEqual((snapshot[0], snapshot[-1]), ('easy', 'difficult'))
                self.assertIn(f'{marks} marks · Time: {minutes} minutes', self.page.locator('#papers-summary').inner_text())
        # Manual edits: reorder and remove update the time live; a rule-breaking order is flagged.
        ids = self.selection_ids()
        self.page.locator('#papers-selected > li').last.locator('[data-exam-move="-1"]').click()
        self.assertEqual(self.selection_ids(), ids[:-2] + [ids[-1], ids[-2]])
        problems = self.page.evaluate('LUISA_PAPERS_EXAM.orderProblems(LUISA_PAPERS_BUILDER.snapshot())')
        self.assertEqual(self.page.locator('#papers-exam-order-warning').is_visible(), bool(problems))
        self.page.locator('#papers-selected > li').first.locator('[data-exam-move="1"]').click()
        self.page.locator('#papers-selected > li').first.locator('[data-exam-move="1"]').click()
        self.page.locator('#papers-selected > li').first.locator('[data-exam-move="1"]').click()
        if self.page.evaluate('LUISA_PAPERS_EXAM.orderProblems(LUISA_PAPERS_BUILDER.snapshot()).length'):
            self.assertIn('does not follow the exam difficulty order', self.page.locator('#papers-exam-order-warning').inner_text())
        self.page.locator('#papers-order input[value=difficulty]').click()
        self.assertTrue(self.page.locator('#papers-exam-order-warning').is_hidden())
        before = self.exam_summary_minutes()
        self.page.locator('[data-remove]').first.click()
        self.assertLess(self.exam_summary_minutes()[0], before[0])
        # While a timed paper loads, the builder is locked; a busy builder is reported, never silently ignored.
        locked = self.page.evaluate("""async () => { let during; const r = await LUISA_PAPERS_BUILDER.exclusive(async () => { during = [LUISA_PAPERS_BUILDER.busy(), document.querySelector('#papers-generate').disabled, document.querySelector('[data-remove]').disabled, await LUISA_PAPERS_BUILDER.exclusive(async () => 'nested')]; return 'done'; }); return [r, during, LUISA_PAPERS_BUILDER.busy()]; }""")
        self.assertEqual(locked, ['done', [True, True, True, None], False])
        # A target the chosen topics cannot reach is reported with the closest paper, which the teacher may accept.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-31-2024-june')
        report = self.timed(minutes=120)
        self.assertIn('Target 120 minutes cannot be met exactly', report)
        self.assertIn('which is only 60 minutes', report)
        self.assertTrue(self.page.locator('#papers-exam-accept').is_visible())
        self.page.locator('#papers-exam-accept').click()
        self.assertEqual(self.exam_summary_minutes()[:2], (50, 60))
        self.assertTrue(self.page.locator('#papers-exam-accept').is_hidden())
        # PAP-074-2: exam-style and practice questions have worked solutions only, so none can enter an exam paper.
        self.page.locator('#papers-past-paper').select_option('')
        self.page.locator('#papers-source-past-papers').uncheck()
        self.assertTrue(self.page.locator('#papers-source-exam-style').is_disabled())
        eligible = self.page.locator('#papers-exam-eligible').inner_text()
        pool = self.page.evaluate('LUISA_PAPERS_BUILDER.pool().length')
        self.assertEqual(pool, 0)
        self.assertEqual(eligible, f'0 of {pool:,} questions in the chosen sources and topics have an eligible mark scheme and can go in an exam paper.')
        self.assertTrue(self.page.locator('#papers-exam-generate').is_disabled())
        self.assertTrue(self.page.locator('#papers-source-practice').is_disabled())
        self.assertTrue(self.page.locator('#papers-exam-generate').is_disabled())
        self.page.locator('#papers-browse').click()
        self.assertEqual(self.page.locator('#papers-questions [data-add]').count(), 0)
        self.assertTrue(self.page.locator('#papers-generate').is_disabled())
        # Mixed sources: the count is exact and timed generation draws only flagged (past-paper) questions.
        self.page.locator('#papers-source-past-papers').check()
        counts = self.page.evaluate("[LUISA_PAPERS_BUILDER.pool().length, LUISA_PAPERS_BUILDER.pool().filter(r => r.markScheme === 'official').length, LUISA_PAPERS_BUILDER.pool().filter(r => r.sourceKind === 'past-exam').length]")
        self.assertEqual(counts[1], counts[2])
        self.assertEqual(self.page.locator('#papers-exam-eligible').inner_text(), f'{counts[1]:,} of {counts[0]:,} questions in the chosen sources and topics have an eligible mark scheme and can go in an exam paper.')
        for seed in range(3):
            with self.subTest(mixed_seed=seed):
                report = self.timed(32)
                self.assertIn('Target 32 minutes met', report)
                kinds = self.page.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r => [r.sourceKind, r.markScheme, Number.isInteger(r.marks) && r.marks > 0])')
                self.assertTrue(kinds and all(k == ['past-exam', 'official', True] for k in kinds), kinds)
        selected = self.selection_ids()
        self.page.locator('input[name="papers-exam-content"][value="both"]').check()
        with self.page.expect_popup() as event:
            self.page.locator('#papers-exam-print').click()
        preview = event.value
        preview.wait_for_function("document.querySelector('.print-status')?.textContent.includes('A4 pages')", timeout=60000)
        for selector in ('.exam-page .exam-question', '.exam-scheme'):
            self.assertEqual(preview.locator(selector).evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]'), selected)
        preview.close()
        self.assertEqual(self.selection_ids(), selected)
        self.assertEqual(self.page.locator('#papers-selected .exam-no-scheme').count(), 0)
        self.assertTrue(self.page.locator('#papers-exam-print').is_enabled())
        # The target survives a reload with the other exam fields.
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-exam-minutes').input_value(), '32')

    def test_pmt_questions_are_exam_style_with_no_tickbox_PAP_077(self):
        # PMT remains in Exam style for practice, while the whole source is excluded from teacher Exam mode.
        pmt = json.loads((ROOT / 'pmt-catalogue.json').read_text())
        rows, migrations = pmt['questions'], pmt['migrations']
        self.assertEqual(len(rows) + len(migrations), 134)
        self.assertFalse([r for r in rows if r.get('duplicateOf')])
        self.page.unroute('**/pmt-catalogue.json')
        self.page.unroute('**/papers-print.js')
        self.page.unroute('**/exam-catalogue.json')
        self.page.unroute('**/practice-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        self.assertEqual(self.page.locator('#papers-source-pmt').count(), 0)
        self.assertNotIn('PMT', self.page.locator('.source-fieldset').inner_text())
        self.assertEqual(self.page.locator('.source-fieldset input[type=checkbox]').evaluate_all('n => n.map(x => x.id)'),
                         ['papers-source-practice', 'papers-source-exam-style', 'papers-source-madas', 'papers-source-im', 'papers-source-past-papers', 'papers-source-old-spec'])
        for source in ('practice', 'past-papers'):
            self.page.locator('#papers-source-' + source).uncheck()
        pool = self.page.evaluate("(() => { const p = LUISA_PAPERS_BUILDER.pool(); return [p.length, p.filter(r => r.sourceKind === 'pmt').length, p.filter(r => r.sourceKind === 'pmt' && r.bank !== 'exam-style').length]; })()")
        self.assertEqual(pool[1:], [len(rows), 0])
        self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{pool[0]:,} questions in the selection')
        self.assertEqual(self.page.locator('#papers-count').get_attribute('max'), str(pool[0]))
        retained = self.page.evaluate("""async () => {
          const b = LUISA_PAPERS_BUILDER;
          const [q] = await b.load(b.pool().filter(row => row.sourceKind === 'pmt').slice(0, 1));
          b.arrange([q]); return q.id;
        }""")
        self.page.locator('#papers-exam summary').click()
        self.page.wait_for_function("document.querySelector('#papers-source-exam-style').disabled")
        self.page.wait_for_function("LUISA_PAPERS_BUILDER.mode() === 'exam'")
        self.assertNotIn(retained, self.selection_ids())
        self.assertFalse(self.page.locator('#papers-source-exam-style').is_checked())
        self.assertEqual(self.page.evaluate("LUISA_PAPERS_BUILDER.pool().filter(r => r.sourceKind === 'pmt').length"), 0)
        self.page.locator('#papers-exam summary').click()
        self.page.wait_for_function("!document.querySelector('#papers-source-exam-style').disabled && LUISA_PAPERS_BUILDER.mode() === 'practice'")
        self.assertTrue(self.page.locator('#papers-source-exam-style').is_checked())
        self.assertEqual(self.selection_ids(), [retained])
        # PAP-077-1: a saved selection holding removed copies is migrated once (positions kept, a question chosen twice
        # kept once), and an old saved 'pmt' source box is ignored without error.
        official = 'exam/edexcel-9fm0-01-2019-june/q1'
        copy_of_official = next(k for k, v in migrations.items() if v == official)
        copy_of_pmt = next(k for k, v in migrations.items() if v == 'exam/edexcel-8fm0-01-2021-november/q8')
        saved = [copy_of_official, 'pmt/pure-core-1/ch1/q1', official, copy_of_pmt]
        self.page.evaluate("""ids => sessionStorage.setItem('luisa-papers-v1', JSON.stringify({version:3, sources:{practice:false, 'exam-style':true, 'past-papers':true, pmt:true}, selected:ids, selectionOrder:ids, order:'selection', layout:'condensed', includeAnswers:false}))""", saved)
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertIn('2 duplicate questions were replaced by the same question from its original source.', self.page.locator('#papers-status').inner_text())
        self.assertEqual(self.selection_ids(), [official, 'pmt/pure-core-1/ch1/q1', 'exam/edexcel-8fm0-01-2021-november/q8'])
        self.assertEqual([self.page.locator(f'#papers-source-{s}').is_checked() for s in ('practice', 'exam-style', 'past-papers')], [False, True, True])
        stored = self.page.evaluate("JSON.parse(sessionStorage.getItem('luisa-papers-v1'))")
        self.assertEqual(stored['selected'], [official, 'pmt/pure-core-1/ch1/q1', 'exam/edexcel-8fm0-01-2021-november/q8'])
        self.assertNotIn('pmt', stored['sources'])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertNotIn('replaced', self.page.locator('#papers-status').inner_text())
        self.assertEqual(self.selection_ids(), [official, 'pmt/pure-core-1/ch1/q1', 'exam/edexcel-8fm0-01-2021-november/q8'])
        # A version-2 session's single 'exam' box still maps to exam-style and past papers.
        self.page.evaluate('''() => sessionStorage.setItem('luisa-papers-v1', JSON.stringify({version:2, sources:{practice:false, exam:true}, selected:[], order:'selection', layout:'condensed', includeAnswers:false}))''')
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-source-exam-style').disabled")
        self.assertEqual([self.page.locator(f'#papers-source-{s}').is_checked() for s in ('practice', 'exam-style', 'past-papers')],
                         [False, True, True])

    def test_in_paper_order_only_for_one_past_paper_and_survives_reload(self):
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        order_options = lambda: self.page.locator('#papers-order label:not([hidden]) input').evaluate_all('nodes=>nodes.map(n=>[n.value,n.parentElement.textContent])')
        self.assertEqual(order_options(), [['selection', 'As selected'], ['topic', 'Group by topic'], ['difficulty', 'By difficulty']])
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-source-exam-style').uncheck()
        p1, p2 = 'exam/edexcel-9ma0-01-2025-june/', 'exam/edexcel-9ma0-02-2025-june/'
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
        self.assertEqual(order_options(), [['selection', 'As selected'], ['topic', 'Group by topic'], ['difficulty', 'By difficulty'], ['paper', 'In paper order']])
        self.page.locator('#papers-order input[value=selection]').click()
        self.generate(15)
        shuffled = self.selection_ids()
        expected = [f'{p2}q{n}' for n in range(1, 16)]
        self.assertCountEqual(shuffled, expected)
        # Add one Paper 1 question after a randomly ordered Paper 2.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-01-2025-june')
        self.page.locator('#papers-browse').click()
        self.page.wait_for_function(f"document.querySelector('[data-add=\"{p1}q3\"]')")
        self.page.locator(f'[data-add="{p1}q3"]').click()
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
        self.assertEqual(self.selection_ids(), shuffled + [f'{p1}q3'])
        self.page.locator('#papers-order input[value=paper]').click()
        self.assertEqual(self.selection_ids(), expected + [f'{p1}q3'])
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('testPaperSnapshot')
        self.assertEqual([q['id'] for q in snapshot], expected + [f'{p1}q3'])
        self.assertEqual([q['marks'] for q in snapshot][:15], [3, 4, 2, 5, 7, 6, 4, 9, 8, 9, 11, 8, 3, 8, 13])
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'paper')
        self.assertEqual(self.selection_ids(), expected + [f'{p1}q3'])
        # Another single paper puts its own questions first; the rest keep the order they were added.
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-01-2025-june')
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'paper')
        self.assertEqual(self.selection_ids(), [f'{p1}q3'] + shuffled)
        self.page.locator('#papers-order input[value=selection]').click()
        self.assertEqual(self.selection_ids(), shuffled + [f'{p1}q3'])
        self.page.locator('#papers-order input[value=paper]').click()
        # All past papers removes the option and returns to the default order.
        self.page.locator('#papers-past-paper').select_option('')
        self.assertEqual(order_options(), [['selection', 'As selected'], ['topic', 'Group by topic'], ['difficulty', 'By difficulty']])
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'topic')
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'topic')
        self.assertEqual(len(order_options()), 3)

    def paper_options(self):
        return self.page.locator('#papers-past-paper option').evaluate_all('nodes=>nodes.map(n=>n.value)')

    def select_style(self, ident):
        return self.page.locator(ident).evaluate("""node => { const s = getComputedStyle(node);
          return {active: node.classList.contains('filter-active'), disabled: node.disabled, border: s.borderTopColor,
                  background: s.backgroundColor, color: s.color, weight: s.fontWeight, shadow: s.boxShadow}; }""")

    @staticmethod
    def contrast(a, b):
        def luminance(css):
            channels = [int(v) / 255 for v in css[css.index('(') + 1:css.index(')')].split(',')[:3]]
            lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
            return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
        hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
        return (hi + 0.05) / (lo + 0.05)

    def test_paper_dropdown_follows_course_book_tickbox_and_active_style_PAP_068(self):
        self.page.unroute('**/practice-catalogue.json')
        self.page.unroute('**/exam-catalogue.json')
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS}")
        filters = ['#papers-past-paper', '#papers-course', '#papers-book']
        everything = self.paper_options()
        self.assertEqual(len(everything), PAPER_OPTIONS)
        plain = {ident: self.select_style(ident) for ident in filters}
        for ident in filters:
            self.assertFalse(plain[ident]['active'], ident)
            self.assertFalse(plain[ident]['disabled'], ident)
            self.assertEqual(plain[ident]['background'], 'rgb(255, 255, 255)', ident)
        # PAP-068-1: Maths A level hides every Further Maths paper; All shows all papers again.
        self.page.locator('#papers-course').select_option('maths-a-level')
        maths = self.paper_options()
        self.assertEqual(len(maths), 1 + sum("MA0/" in p["paperCode"] for p in OFFICIAL_PAPERS))
        self.assertFalse([value for value in maths if '9fm0' in value])
        self.assertIn('edexcel-9ma0-31-2024-june', maths)
        # PAP-068-2: the active style is clearly different, readable and not the disabled look.
        active = self.select_style('#papers-course')
        self.assertTrue(active['active'])
        self.assertEqual(active['border'], 'rgb(21, 59, 87)')
        self.assertEqual(active['background'], 'rgb(237, 243, 247)')
        self.assertNotEqual(active['background'], plain['#papers-course']['background'])
        self.assertGreaterEqual(self.contrast(active['color'], active['background']), 4.5)
        self.assertGreaterEqual(self.contrast(active['border'], 'rgb(255, 255, 255)'), 3)
        self.assertFalse(self.select_style('#papers-book')['active'])
        self.page.locator('#papers-book').select_option('maths-a-level/maths-mechanics-year-2')
        self.assertEqual(self.paper_options(), ['', 'edexcel-9ma0-32-2025-june', 'edexcel-9ma0-32-2024-june', 'edexcel-9ma0-32-2023-june',
                                                'edexcel-9ma0-32-2021-october', 'edexcel-9ma0-32-2020-october',
                                                'edexcel-9ma0-32-2019-june', 'edexcel-9ma0-03-2018-june', 'edexcel-9ma0-03-sample'])
        self.assertTrue(self.select_style('#papers-book')['active'])
        self.page.locator('#papers-past-paper').select_option('edexcel-9ma0-32-2024-june')
        self.assertTrue(self.select_style('#papers-past-paper')['active'])
        self.assertIn(['paper', 'In paper order'], self.page.locator('#papers-order label:not([hidden]) input').evaluate_all('n=>n.map(o=>[o.value,o.parentElement.textContent])'))
        # A chosen paper with no question in the new book is reset to All.
        self.page.locator('#papers-book').select_option('maths-a-level/maths-pure-year-2')
        self.assertEqual(self.paper_options(), ['', 'edexcel-9ma0-31-2025-june', 'edexcel-9ma0-02-2025-june', 'edexcel-9ma0-01-2025-june',
                                                'edexcel-9ma0-02-2024-june', 'edexcel-9ma0-01-2024-june',
                                                'edexcel-9ma0-31-2023-june', 'edexcel-9ma0-02-2023-june', 'edexcel-9ma0-01-2023-june',
                                                'edexcel-9ma0-02-2021-october', 'edexcel-9ma0-01-2021-october',
                                                'edexcel-9ma0-02-2020-october', 'edexcel-9ma0-01-2020-october',
                                                'edexcel-9ma0-02-2019-june', 'edexcel-9ma0-01-2019-june', 'edexcel-9ma0-02-2018-june', 'edexcel-9ma0-01-2018-june',
                                                'edexcel-9ma0-01-sample', 'edexcel-9ma0-02-sample'])
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), '')
        self.assertFalse(self.select_style('#papers-past-paper')['active'])
        self.assertNotIn('paper', self.page.locator('#papers-order label:not([hidden]) input').evaluate_all('n=>n.map(o=>o.value)'))
        self.page.locator('#papers-book').select_option('')
        self.assertFalse(self.select_style('#papers-book')['active'])
        self.assertEqual(len(self.paper_options()), 1 + sum("MA0/" in p["paperCode"] for p in OFFICIAL_PAPERS))
        self.page.locator('#papers-course').select_option('further-maths-a-level')
        self.assertEqual({v for v in self.paper_options() if v.startswith('edexcel-8')}, {p['id'] for p in OFFICIAL_PAPERS if p['paperCode'].startswith('8FM')})
        self.assertEqual([v for v in self.paper_options() if not v.startswith('edexcel-8')], ['', 'edexcel-9fm0-02-2025-june', 'edexcel-9fm0-01-2025-june',
                                                'edexcel-9fm0-02-2024-june', 'edexcel-9fm0-01-2024-june',
                                                'edexcel-9fm0-02-2023-june', 'edexcel-9fm0-01-2023-june',
                                                'edexcel-9fm0-01-2021-november', 'edexcel-9fm0-02-2021-november',
                                                'edexcel-9fm0-01-2020-october', 'edexcel-9fm0-02-2020-october',
                                                'edexcel-9fm0-02-2019-june', 'edexcel-9fm0-01-2019-june',
                                                'edexcel-9fm0-01-sample', 'edexcel-9fm0-02-sample'])
        select_levels(self.page, 'medium')
        self.assertTrue(self.select_style('#papers-difficulty')['active'])
        select_levels(self.page, '')
        self.assertFalse(self.select_style('#papers-difficulty')['active'])
        self.page.locator('#papers-course').select_option('')
        self.assertEqual(self.paper_options(), everything)
        for ident in filters:
            self.assertEqual(self.select_style(ident), plain[ident], ident)
        # PAP-068-3: unticking resets a chosen paper, disables and greys the dropdown, and it filters nothing.
        self.page.locator('#papers-source-practice').uncheck()
        self.page.locator('#papers-past-paper').select_option('edexcel-9fm0-01-2024-june')
        self.page.locator('#papers-source-past-papers').uncheck()
        grey = self.select_style('#papers-past-paper')
        self.assertTrue(grey['disabled'])
        self.assertFalse(grey['active'])
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), '')
        self.assertEqual(grey['background'], 'rgb(236, 238, 239)')
        self.assertEqual(grey['color'], 'rgb(95, 107, 117)')
        self.assertNotEqual(grey['background'], active['background'])
        self.assertNotEqual(grey['border'], active['border'])
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '554 questions in the selection')
        self.page.evaluate("""() => { const s = document.querySelector('#papers-past-paper');
          s.append(new Option('x', 'edexcel-9ma0-01-2025-june')); s.value = 'edexcel-9ma0-01-2025-june'; }""")
        select_levels(self.page, 'medium')
        select_levels(self.page, '')
        self.assertEqual(self.page.locator('#filter-title').inner_text(), '554 questions in the selection')
        self.assertNotIn('paper', self.page.locator('#papers-order label:not([hidden]) input').evaluate_all('n=>n.map(o=>o.value)'))
        self.page.locator('#papers-source-past-papers').check()
        self.assertFalse(self.page.locator('#papers-past-paper').is_disabled())
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), '')
        self.assertEqual(self.paper_options(), everything)
        self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{554 + OFFICIAL_QUESTIONS:,} questions in the selection')
        # Restore: a paper saved with the tickbox unticked comes back on All and disabled.
        saved = {'version': 3, 'sources': {'practice': False, 'exam-style': True, 'past-papers': False},
                 'pastPaper': 'edexcel-9fm0-01-2024-june', 'selected': [], 'selectionOrder': [], 'course': '', 'book': '', 'chapters': []}
        self.page.evaluate("s => sessionStorage.setItem('luisa-papers-v1', JSON.stringify(s))", saved)
        self.page.reload()
        self.page.wait_for_function(f"document.querySelectorAll('#papers-past-paper option').length === {PAPER_OPTIONS} && !document.querySelector('#papers-course').disabled")
        restored = self.select_style('#papers-past-paper')
        self.assertTrue(restored['disabled'])
        self.assertFalse(restored['active'])
        self.assertEqual(restored['background'], 'rgb(236, 238, 239)')
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), '')
        # A ticked saved paper inside the saved course is restored with the active style on every chosen filter.
        saved.update(sources={'practice': False, 'exam-style': False, 'past-papers': True}, course='maths-a-level',
                     difficulty='easy', pastPaper='edexcel-9ma0-01-2025-june', order='paper')
        self.page.evaluate("s => sessionStorage.setItem('luisa-papers-v1', JSON.stringify(s))", saved)
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-course').disabled")
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), 'edexcel-9ma0-01-2025-june')
        self.assertEqual(self.page.locator('#papers-order input:checked').input_value(), 'paper')
        self.assertEqual(len(self.paper_options()), 1 + sum("MA0/" in p["paperCode"] for p in OFFICIAL_PAPERS))
        for ident in ('#papers-past-paper', '#papers-difficulty', '#papers-course'):
            self.assertTrue(self.select_style(ident)['active'], ident)
        self.assertFalse(self.select_style('#papers-book')['active'])
        # A saved paper outside the saved course is reset to All.
        saved.update(pastPaper='edexcel-9fm0-01-2024-june', order='topic')
        self.page.evaluate("s => sessionStorage.setItem('luisa-papers-v1', JSON.stringify(s))", saved)
        self.page.reload()
        self.page.wait_for_function("!document.querySelector('#papers-course').disabled")
        self.assertEqual(self.page.locator('#papers-past-paper').input_value(), '')
        self.assertFalse(self.select_style('#papers-past-paper')['active'])

    def test_practice_marks_include_all_labelled_table_parts(self):
        self.page.unroute('**/practice-catalogue.json')
        ident = 'practice/maths-a-level/maths-pure-year-1/ch11/11.3/q7'
        self.page.evaluate('''id => sessionStorage.setItem('luisa-papers-v1',
            JSON.stringify({version:3, selected:[id]}))''', ident)
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.selection_ids(), [ident])
        self.assertIn('6 marks', self.page.locator('#papers-summary').inner_text())
        payload_path = 'content/practice/pure-year-1/chapter-11.json'
        payload = json.loads((ROOT / payload_path).read_text())
        question = next(q for q in payload['questions'] if q['id'] == ident)
        question['question'] = question['question'].replace('<span class="marks">(1 mark)</span>', '')
        self.page.route('**/' + payload_path, lambda route: route.fulfill(json=payload))
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-summary').inner_text(), '1 questions')

    def test_edexcel_filter_excludes_ineligible_saved_questions(self):
        self.page.evaluate("""() => sessionStorage.setItem('luisa-papers-v1', JSON.stringify({
            version:1, selected:[
                'further-maths-a-level/pure-core-1/further-algebra/1.16/q1',
                'maths-a-level/maths-statistics-year-1/sampling-and-data/smq-1.51/q3',
                'further-maths-a-level/pure-core-1/complex-numbers/1.01/q1'
            ]
        }))""")
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-selected-count').textContent==='1'")
        self.assertEqual(self.selection_ids(), ['further-maths-a-level/pure-core-1/complex-numbers/1.01/q1'])
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        self.assertEqual(self.page.evaluate('testPaperSnapshot.length'), 1)

    def test_catalogue_failure_keeps_generation_disabled(self):
        self.page.route('**/textbook-catalogue.json', lambda route: route.fulfill(status=503, body='Unavailable'))
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('could not be loaded')")
        for ident in ['papers-generate', 'papers-browse', 'papers-course', 'papers-book', 'papers-print']:
            self.assertTrue(self.page.locator('#' + ident).is_disabled())
        self.assertEqual(self.selection_ids(), [])

    def test_random_without_replacement_and_regeneration(self):
        self.generate(12)
        first = self.selection_ids()
        self.assertEqual(len(set(first)), 12)
        self.page.locator('#papers-regenerate').click()
        self.page.wait_for_function("document.querySelector('#papers-cancel').hidden")
        second = self.selection_ids()
        self.assertEqual(len(set(second)), 12)
        self.assertNotEqual(set(first), set(second))

    def test_manual_mixed_books_filter_retention_and_immutable_print(self):
        self.page.locator('#papers-order input[value=selection]').click()
        self.page.locator('#papers-browse').click()
        self.page.locator('[data-add]').first.wait_for()
        self.page.locator('[data-add]').first.click()
        first = self.selection_ids()[0]
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('[data-add]').first.wait_for()
        self.page.locator('[data-add]').first.click()
        chosen = self.selection_ids()
        self.assertEqual(len(chosen), 2)
        self.assertEqual(chosen[0], first)
        self.assertTrue(chosen[1].startswith('maths-a-level/'))
        self.page.locator('#papers-print').click()
        self.page.wait_for_function('Boolean(window.testPaperSnapshot)')
        snapshot = self.page.evaluate('''() => ({
          frozen: Object.isFrozen(testPaperSnapshot) && testPaperSnapshot.every(row => Object.isFrozen(row) && Object.isFrozen(row.steps) && Object.isFrozen(row.source)),
          rows: testPaperSnapshot
        })''')
        self.assertTrue(snapshot['frozen'])
        self.assertEqual([r['id'] for r in snapshot['rows']], chosen)
        for row in snapshot['rows']:
            content = json.loads((ROOT / 'content' / f"{row['skillId']}.json").read_text())
            original = next(q for q in content if q['number'] == row['number'])
            self.assertEqual(row['question'], original['question'])
            self.assertEqual(row['steps'], original['steps'])
            self.assertEqual(row['source']['questionId'], original['id'])
        self.page.locator('#papers-selected summary').first.click()
        self.page.locator('#papers-selected .katex').first.wait_for()
        self.page.set_viewport_size({'width': 1440, 'height': 1100})
        screenshot_dir = os.environ.get('LUISA_SCREENSHOT_DIR')
        if screenshot_dir:
            Path(screenshot_dir).mkdir(parents=True, exist_ok=True)
            self.page.evaluate('scrollTo(0, 0)')
            self.page.screenshot(path=str(Path(screenshot_dir) / 'papers-desktop.png'))
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        if screenshot_dir:
            self.page.evaluate('scrollTo(0, 0)')
            self.page.screenshot(path=str(Path(screenshot_dir) / 'papers-mobile-top.png'))
            self.page.locator('#selection-title').scroll_into_view_if_needed()
            self.page.screenshot(path=str(Path(screenshot_dir) / 'papers-mobile-selection.png'))
        self.page.locator('[data-remove]').first.click()
        self.assertEqual(len(self.selection_ids()), 1)
        self.assertEqual(self.page.evaluate('testPaperSnapshot.length'), 2)
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.selection_ids(), chosen[1:])

    def test_multiple_topics_form_one_random_pool(self):
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.locator('#papers-book').select_option('maths-a-level/maths-pure-year-1')
        topics = self.page.locator('#papers-topics input').evaluate_all('(nodes) => nodes.slice(0, 2).map(node => node.value)')
        for topic in topics:
            self.page.locator(f'#papers-topics input[value="{topic}"]').check()
        book = 'maths-pure-year-1'
        canonical = json.loads((ROOT / 'textbook-catalogue.json').read_text())
        labels = [f"{c['id']}. {c['title']}" for b in canonical['books'] if b['id'] == book for c in b['chapters']]
        self.assertEqual(len(labels), 14)
        self.assertEqual(self.page.locator('#papers-topics label > span').evaluate_all(
            'nodes=>nodes.map(n=>n.firstChild.textContent)'), labels)
        expected = {(q['skill'], q['question']) for q in canonical['questions']
                    if any('maths-a-level/' + t['book'] + '/' + t['chapter'] in topics for t in q['targets'])}
        self.assertEqual(self.page.locator('#filter-title').inner_text(), f'{len(expected):,} questions in the selection')
        self.assertEqual(self.page.locator('#papers-topics input:checked').count(), 2)
        self.generate(12)
        self.assertTrue(all((key.split('/')[-2], int(key.split('/')[-1][1:])) in expected for key in self.selection_ids()))
        self.page.reload()
        self.page.wait_for_function("document.querySelector('#papers-status').textContent.includes('restored')")
        self.assertEqual(self.page.locator('#papers-topics input:checked').count(), 2)

    def test_invalid_counts_keep_previous_paper(self):
        self.generate(2)
        before = self.selection_ids()
        for value in ['0', '-1', '2.5', '99999']:
            self.page.locator('#papers-count').fill(value)
            self.page.locator('#papers-regenerate').click()
            self.assertIn('Choose a whole number', self.page.locator('#papers-status').inner_text())
            self.assertEqual(self.selection_ids(), before)

    def test_loading_failure_and_cancellation_keep_previous_selection(self):
        self.page.locator('#papers-course').select_option('further-maths-a-level')
        self.page.locator('#papers-topics input[value="further-maths-a-level/pure-core-1/1"]').check()
        self.generate(1)
        before = self.selection_ids()
        self.page.locator('#papers-course').select_option('maths-a-level')
        self.page.route('**/content/*.json', lambda route: route.abort())
        self.page.locator('#papers-count').fill('1')
        self.page.locator('#papers-regenerate').click()
        self.page.wait_for_function("document.querySelector('#papers-status').classList.contains('error')")
        self.assertEqual(self.selection_ids(), before)
        self.page.unroute('**/content/*.json')
        self.page.evaluate("() => { window.fetch = (_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))); }")
        self.page.locator('#papers-regenerate').click()
        self.page.locator('#papers-cancel').click()
        self.assertIn('cancelled', self.page.locator('#papers-status').inner_text())
        self.assertEqual(self.selection_ids(), before)


if __name__ == '__main__':
    unittest.main()
