"""GeoGebra must honour the first click while the chapter is still loading."""
import os
import threading
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from tests.quiet_job_browser import Handler


class LessonMenu(unittest.TestCase):
    def test_click_before_chapter_arrives(self):
        requested, release = threading.Event(), threading.Event()

        class SlowChapter(Handler):
            def do_GET(self):
                if '/chapter-02.json' in self.path:
                    requested.set()
                    release.wait(15)
                super().do_GET()

        root = Path(__file__).resolve().parents[1]
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(SlowChapter, directory=str(root))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as pw:
                    browser = pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'))
                    page = browser.new_page(service_workers='block')
                    page.goto(f'http://127.0.0.1:{server.server_port}/pure1-native-viewer.html?chapter=2&slide=8',
                              wait_until='domcontentloaded')
                    tool = page.locator('a[href*="geogebra.org/classic"]').first
                    expect(tool).to_have_attribute('aria-expanded', 'false')
                    self.assertTrue(requested.wait(5))
                    tool.click()
                    expect(tool).to_have_attribute('aria-expanded', 'true')
                    expect(page.locator('.luisa-model-menu')).to_contain_text('Loading lesson')
                    page.keyboard.press('Escape')
                    expect(tool).to_have_attribute('aria-expanded', 'false')
                    tool.click()
                    release.set()
                    expect(page.locator('#compact-slide')).to_have_text('8 / 50')
                    choices = page.locator('.luisa-model-menu button')
                    expect(choices).to_have_count(4)
                    self.assertEqual(choices.evaluate_all('bs=>bs.map(b=>b.firstChild.textContent)'),
                                     ['Question 3i', 'Question 3h', 'Question 4', 'Question 5'])
                    page.set_viewport_size({'width': 820, 'height': 1180})
                    expect(choices).to_have_count(4)
                    page.keyboard.press('Escape')
                    expect(tool).to_have_attribute('aria-expanded', 'false')
                    tool.click()
                    expect(choices).to_have_count(4)
                    page.locator('#slide-select').select_option('8')
                    expect(page.locator('#compact-slide')).to_have_text('9 / 50')
                    expect(choices).to_have_count(0)
                    browser.close()
            finally:
                release.set()
                server.shutdown()
