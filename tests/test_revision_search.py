"""Hundred viewer links, worked rows, skill coverage and session-only ink."""
import os
from pathlib import Path
import unittest

from scripts import revision_search

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class Catalogue(unittest.TestCase):
    def test_all_questions_indexed_in_printed_order(self):
        self.assertEqual(revision_search.SCRIPT.read_text(), revision_search.refresh())


@unittest.skipUnless(sync_playwright, 'Playwright is required for browser tests')
class RevisionViewer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL') or None)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.page = self.browser.new_page(has_touch=True)
        self.addCleanup(self.page.close)
        self.load(13)

    def load(self, book, question=None):
        path = Path(__file__).resolve().parents[1] / 'igcse' / f'rev-{book:02}' / 'index.html'
        self.page.goto(path.as_uri() + ('#question=' + question if question else ''))
        self.page.wait_for_selector('body[data-ready=true]')

    def test_flexible_skill_search(self):
        p = self.page
        p.click('#book')
        for term in ('parabola', 'parabloa', 'quadratic graphs', 'sketching quadratics'):
            p.fill('#search', term)
            self.assertCountEqual(p.locator('.book-link b').all_text_contents(), ['04', '08', '10', '13'])
            self.assertCountEqual(p.locator('[data-question]').evaluate_all('a=>a.map(x=>x.dataset.question)'), [
                'B04-2-19', 'B08-2-02', 'B08-2-03', 'B08-2-04', 'B08-2-05', 'B08-2-13', 'B08-2-14',
                'B08-2-16', 'B10-3-01', 'B10-3-02', 'B13-1-09', 'B13-1-20', 'B13-1-27', 'B13-3-06', 'B13-3-07',
                'B13-3-08', 'B13-3-10'])
        p.fill('#search', 'right angle')
        self.assertEqual(p.locator('.suggestions button').all_text_contents()[:2],
                         ['Right-angled trigonometry', 'Pythagoras'])
        for term in ('08', '8', 'Coordinates and graphs'):
            p.fill('#search', term)
            self.assertEqual(p.locator('.book-link b').all_text_contents(), ['08'])
        p.fill('#search', '')
        self.assertEqual(p.locator('.book-link').count(), 13)

    def test_jump_uses_id_and_clears_previous_reveals(self):
        p = self.page
        for key in ('B13-1-27', 'B13-3-07', 'B08-2-16'):
            p.click('#toggle')
            p.click('#book')
            p.fill('#search', 'parabola')
            link = p.locator(f'[data-question="{key}"]')
            if key == 'B08-2-16':
                self.assertEqual(link.inner_text(), 'Q15')
            link.press('Enter')
            p.wait_for_selector('body[data-id="' + key + '"]')
            self.assertEqual(p.input_value('#question'), key)
            self.assertEqual(p.locator('#working>*, #pane>*').count(), 0)
        self.assertIn('Coordinates and graphs · Q15', p.inner_text('#heading'))
        self.assertIn('rev-08.pdf#page=29', p.get_attribute('#pupil', 'href'))
        p.click('#next')
        self.assertEqual(p.input_value('#question'), 'B08-2-17')

    def test_separate_rows_and_attachments(self):
        p = self.page
        for key in ('B13-1-20', 'B07-1-34', 'B04-2-10', 'B12-1-15'):
            self.load(int(key[1:3]), key)
            p.locator('.part').last.tap()
            p.click('#scheme')
            self.assertEqual(p.locator('#pane img').count(), 1)
            self.assertEqual(p.locator('.working-row').count(), 1)
            p.click('#method')
            p.locator('.part').first.tap()
            p.click('#scheme')
            self.assertEqual(p.locator('#pane img').count(), 2 if key.startswith(('B07', 'B13')) else 1)

    def test_pen_close_preserves_ink_and_reveals(self):
        p = self.page
        p.locator('.part').first.click()
        p.click('#slide-pen')
        self.assertTrue(p.locator('.ink-tools').is_visible())
        box = p.locator('#prompt').bounding_box()
        p.mouse.move(box['x'] + 50, box['y'] + 30)
        p.mouse.down()
        p.mouse.move(box['x'] + 125, box['y'] + 30)
        p.mouse.up()
        p.click('#slide-pen')
        self.assertFalse(p.locator('.ink-tools').is_visible())
        self.assertEqual(p.locator('.working-row').count(), 1)
        painted = """() => {
            const c=document.querySelector('.slide-ink');
            return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)
        }"""
        self.assertTrue(p.evaluate(painted))
        p.click('#next')
        self.assertFalse(p.evaluate(painted))
        p.click('#previous')
        p.wait_for_function(painted)
        p.click('#method')
        self.assertFalse(p.evaluate(painted))

    def test_plot_and_blanks_follow_independent_reveals(self):
        self.load(8, 'B08-2-05')
        p = self.page
        prompt = p.locator('#prompt img')
        original = prompt.get_attribute('src')
        self.assertEqual(p.locator('#prompt .answers').count(), 0)
        p.locator('.part').nth(1).tap()
        paths = p.locator('#prompt .answers path')
        labels = p.locator('#prompt .answers text')
        self.assertGreater(paths.count(), 1)
        self.assertEqual(labels.count(), 0)
        before = paths.count()
        p.locator('.part').first.tap()
        self.assertEqual(labels.all_text_contents(), ['2', '6'])
        self.assertEqual(paths.count(), before)
        p.click('#toggle')
        self.assertEqual(paths.count(), before + 1)
        self.assertEqual(prompt.get_attribute('src'), original)
        p.click('#zoomQ')
        self.assertEqual(p.locator('#large .answers path').count(), before + 1)
        p.click('#close')
        p.click('#method')
        self.assertEqual(p.locator('#prompt .answers').count(), 0)
        self.assertEqual(prompt.get_attribute('src'), original)

    def test_shared_figures_wait_for_both_answers(self):
        self.load(9, 'B09-2-02')
        p = self.page
        p.locator('.part').last.tap()
        self.assertEqual(p.locator('#prompt .answers text').all_text_contents(), ['C'])
        work = p.locator('[data-ink-anchor="work-1"] img')
        single = work.get_attribute('src')
        p.locator('.part').first.tap()
        self.assertEqual(p.locator('#prompt .answers text').all_text_contents(), ['B', 'C'])
        self.assertNotEqual(single, work.get_attribute('src'))
        p.click('#next')
        self.assertEqual(p.locator('#prompt .answers').count(), 0)

    def test_three_lines_before_shading(self):
        self.load(12, 'B12-1-17')
        p = self.page
        for index, part in enumerate([1, 0, 2], 1):
            p.locator('.part').nth(part).tap()
            self.assertEqual(p.locator('#prompt .answers > path').count(), index)
            self.assertEqual(p.locator('#prompt .answers > .shade').count(), 0)
        p.click('#scheme')
        for src in p.locator('#pane img').evaluate_all('imgs=>imgs.map(x=>decodeURIComponent(x.src))'):
            self.assertIn('<rect x="179"', src)
        p.locator('.part').nth(3).tap()
        self.assertEqual(p.locator('#prompt .answers > .shade').count(), 1)
        self.assertTrue(all('<rect x="179"' not in src for src in p.locator('#pane img').evaluate_all(
            'imgs=>imgs.map(x=>decodeURIComponent(x.src))')))

    def test_radicals_in_answer_fields(self):
        self.load(13, 'B13-1-21')
        p = self.page
        p.locator('.part').last.tap()
        radical = p.locator('#prompt .answers foreignObject svg path').first
        self.assertNotEqual(radical.evaluate('n=>getComputedStyle(n).fill'), 'none')

    def test_repeat_mark_scheme_tables_follow_each_part(self):
        p = self.page
        for key, alternatives in [
                ('B06-1-50', {2: [0, 425, 705]}),
                ('B07-1-41', {1: [0, 128, 426, 849]}),
                ('B13-1-21', {1: [0, 62, 474], 2: [0, 62, 532]})]:
            self.load(int(key[1:3]), key)
            for i in reversed(range(p.locator('.part').count())):
                p.locator('.part').nth(i).tap()
                p.click('#scheme')
                for index, cuts in alternatives.items():
                    row = p.locator(f'[data-ink-anchor^="grid-{i}-{index}-"] img')
                    viewbox = row.evaluate("""img=>new DOMParser().parseFromString(
                        decodeURIComponent(img.src.split(',').slice(1).join(',')), 'image/svg+xml'
                    ).documentElement.getAttribute('viewBox').split(' ').map(Number)""")
                    self.assertEqual((viewbox[1], viewbox[3]), (cuts[i], cuts[i+1] - cuts[i]))
                p.click('#method')

    def test_original_credit_and_shared_working(self):
        self.load(7, 'B07-1-08')
        p = self.page
        p.locator('.part').last.tap()
        self.assertEqual(p.locator('.criterion > span').text_content(), 'Booklet 2 marks · Paper 3 marks')
        self.load(7, 'B07-1-41')
        p.locator('.part').last.tap()
        image = p.locator('[data-ink-anchor="work-2"] img')
        def decoded():
            return image.evaluate('img=>decodeURIComponent(img.src)')
        self.assertIn('width="35" height="19" fill="white"', decoded())
        p.locator('.part').nth(1).tap()
        self.assertNotIn('width="35" height="19" fill="white"', decoded())
