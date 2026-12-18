"""Run from the repository root with Python. No remote requests are required."""
import functools
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = json.loads((ROOT / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))


class QuietHandler(SimpleHTTPRequestHandler):
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # A rapid slide change can cancel an image still in transit.
            pass

    def log_message(self, *_):
        pass


class PearsonCompanions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(QuietHandler, directory=str(ROOT))
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}/'
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def test_newton_graph_has_one_set_of_axes(self):
        chapter = next(c for c in CATALOGUE['maths-pure-year-2']['chapters'] if c['number'] == 10)
        context = self.browser.new_context(service_workers='block')
        context.route('https://www.geogebra.org/**', lambda r: r.fulfill(content_type='text/html', body=''))
        page = context.new_page()
        page.goto(self.base + chapter['slides'], wait_until='domcontentloaded')
        page.wait_for_function('window.FMQ_TEST?.getState().slide')
        for index in (26, 33):
            page.evaluate('n => FMQ_TEST.show(n)', index)
            frame = page.locator('iframe[src*="/id/dke4pvg4/"]')
            frame.wait_for()
            graph = page.locator('.lesson-picture-crop img[src*="newton-geogebra"]')
            self.assertEqual(graph.count(), 1)
            self.assertFalse(graph.is_visible())
            page.emulate_media(media='print')
            self.assertTrue(graph.is_visible())
            self.assertFalse(frame.is_visible())
            page.emulate_media(media='screen')
            context.set_offline(True)
            page.evaluate('n => FMQ_TEST.show(n)', index)
            self.assertEqual(frame.count(), 0)
            self.assertTrue(graph.is_visible())
            context.set_offline(False)
        context.close()

    def test_pure_companions(self):
        # Test the actual catalogue routes, including the Pure 1 redirect.
        context = self.browser.new_context(service_workers='block', has_touch=True)
        context.route('https://www.geogebra.org/**', lambda r: r.fulfill(
            content_type='text/html', body='<button style="position:fixed;inset:0" onclick="this.textContent=2">1</button>'))
        page = context.new_page()
        seen = set()
        for year in (1, 2):
            chapters = CATALOGUE[f'maths-pure-year-{year}']['chapters']
            for chapter in chapters:
                path = ROOT / chapter['booklet']
                deck = json.loads((path.parent.parent / f"chapter-{chapter['number']:02}.json").read_bytes())
                cases = [(n, shape['media']) for n, slide in enumerate(deck['slides'])
                         for shape in slide['shapes'] if shape.get('media', {}).get('docked')]
                if not cases:
                    continue
                page.goto(self.base + chapter['slides'], wait_until='domcontentloaded')
                page.wait_for_function('window.FMQ_TEST?.getState().slide')
                for index, media in cases:
                    with self.subTest(chapter=chapter['slides'], slide=index + 1):
                        seen.add(media['id'])
                        page.evaluate('n => FMQ_TEST.show(n)', index)
                        frame = page.locator('#slide-region > .lesson-worksheet-dock iframe')
                        frame.wait_for(timeout=2500)
                        self.assertIn('/id/' + media['id'] + '/', frame.get_attribute('src'))
                        self.assertNotIn('allow-modals', frame.get_attribute('sandbox').split())
                        link = page.get_by_role('link', name='Open in GeoGebra', exact=True)
                        self.assertEqual(link.get_attribute('href'), 'https://www.geogebra.org/m/' + media['worksheet'])
                        for width, height in [(1920, 1080), (1024, 768)]:
                            page.set_viewport_size(dict(width=width, height=height))
                            page.wait_for_function("""() => {
                                const panel = document.querySelector('#slide-frame').getBoundingClientRect();
                                const frame = document.querySelector('.lesson-worksheet-dock iframe').getBoundingClientRect();
                                return frame.width > 180 && frame.height > 105 && frame.left >= 0 &&
                                    frame.right <= innerWidth+1 && frame.bottom <= innerHeight+1 &&
                                    (frame.top >= panel.bottom-1 || frame.left >= panel.right-1);
                            }""", timeout=2500)
                        button = frame.content_frame.get_by_role('button')
                        button.tap(timeout=2500)
                        self.assertEqual(button.inner_text(), '2')
                        if deck['slides'][index]['covers']:
                            # Wait through any staged premise before the first cover.
                            for _ in deck['slides'][index]['animation']['steps']:
                                page.locator('#next-step').click()
                            page.locator('.lesson-answer-cover:visible').first.click(timeout=2500)
                            self.assertTrue(page.locator('.lesson-answer-cover[aria-expanded=true]').count())
                            self.assertEqual(button.inner_text(), '2')
                        page.locator('#reset').click()
                        self.assertEqual(button.inner_text(), '1')
                        self.assertEqual(page.locator('.lesson-answer-cover[aria-expanded=true]').count(), 0)
                        page.locator('#next').click()
                        self.assertEqual(page.locator('iframe[src*="/id/' + media['id'] + '/"]').count(), 0, page.url)
                context.set_offline(True)
                page.evaluate('n => FMQ_TEST.show(n)', cases[0][0])
                self.assertFalse(page.locator('.lesson-worksheet-dock').is_visible())
                self.assertTrue(page.locator('#slide-frame').is_visible())
                context.set_offline(False)
                page.locator('.lesson-worksheet-dock iframe').wait_for(timeout=2500)
                page.goto(self.base + chapter['slides'] + '&printPanels=1', wait_until='domcontentloaded')
                page.wait_for_function('window.FMQ_TEST?.getState().slide')
                page.evaluate('n => FMQ_TEST.show(n)', cases[0][0])
                self.assertEqual(page.locator('.lesson-worksheet-dock').count(), 0, page.url)
        self.assertGreaterEqual(len(seen), 76)
        context.close()


if __name__ == '__main__':
    unittest.main()
