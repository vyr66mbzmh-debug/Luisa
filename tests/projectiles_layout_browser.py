"""Check the actual catalogue viewer and printed preambles for RES-273."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
BOOK = json.loads((ROOT / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
CHAPTER = next(c for c in BOOK['maths-applied-year-2']['chapters'] if c['number'] == 6)
# First words of the paragraphs between (a) and (b), including repeated prompts.
PREAMBLES = {14: ['Given'], 24: ['A', 'The'], 25: ['A', 'The'], 27: ['A', 'By'],
             28: ['Given'], 29: ['Given']}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class ProjectilesLayout(unittest.TestCase):
    def test_worked_panels(self):
        with pymupdf.open(ROOT / CHAPTER['solutions']) as doc:
            self.assertEqual(len(doc), 15)
            for n, starts in PREAMBLES.items():
                with self.subTest(slide=n):
                    page = doc[(n - 1) // 2]
                    y = 413.25 * ((n - 1) % 2)
                    words = page.get_text('words', clip=pymupdf.Rect(15, y + 34, 291, y + 240))
                    a, b = [min((w for w in words if w[4] == label), key=lambda w: w[1])
                            for label in ('(a)', '(b)')]
                    self.assertAlmostEqual(a[0], b[0], delta=0.5)
                    # Do not count an incidental word in the middle of a line.
                    found = [w[4] for w in sorted(words, key=lambda w: w[1])
                             if a[1] < w[1] < b[1] and abs(w[0] - b[0]) < 0.5 and w[4] in starts]
                    self.assertEqual(found, starts)
            blocks = doc[14].get_text('dict', clip=pymupdf.Rect(15, 35, 291, 230))['blocks']
            spans = [s for b in blocks for line in b.get('lines', []) for s in line['spans']]
            self.assertTrue(any(s['text'].strip() == 'Given that' and 'Italic' not in s['font']
                                for s in spans))
            for symbol in ('R', 'H'):
                index = next(i for i, s in enumerate(spans) if s['text'].strip() == symbol)
                self.assertIn('Italic', spans[index]['font'])
                self.assertEqual(spans[index + 1]['text'].strip(), 'm')
                self.assertNotIn('Italic', spans[index + 1]['font'])

    def test_label_edges(self):
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as pw:
                    browser = pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'))
                    page = browser.new_page()
                    page.goto(f'http://127.0.0.1:{server.server_port}/' + CHAPTER['slides'])
                    page.wait_for_selector('#slide-content .source-slide')
                    for w, h in [(1024, 768), (1366, 768), (1920, 1080)]:
                        page.set_viewport_size({'width': w, 'height': h})
                        for n, starts in PREAMBLES.items():
                            page.evaluate('n => FMQ_TEST.show(n - 1)', n)
                            for action in ('reset', 'revealAll'):
                                with self.subTest(slide=n, width=w, state=action):
                                    page.evaluate('action => FMQ_TEST[action]()', action)
                                    page.evaluate('document.fonts.ready')
                                    offsets = page.locator('[data-shape="native-1"]').evaluate("""
                                        root => {
                                          const b = [...root.querySelectorAll('.luisa-part-label')]
                                            .find(label => label.textContent === '(b)');
                                          const paragraphs = root.querySelectorAll(
                                            '.luisa-lettered-part ~ .luisa-part-preamble');
                                          return [...paragraphs].map(p => {
                                            const r = document.createRange();
                                            r.selectNodeContents(p);
                                            return r.getBoundingClientRect().left - b.getBoundingClientRect().left;
                                          });
                                        }""")
                                    self.assertEqual(len(offsets), len(starts))
                                    for dx in offsets:
                                        self.assertAlmostEqual(dx, 0, delta=0.5)
                    browser.close()
            finally:
                server.shutdown()
