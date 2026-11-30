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
