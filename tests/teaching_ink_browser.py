"""Real input and print acceptance for the pen and classroom calling grid."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
import unittest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

class TeachingInkBrowser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(ROOT)))
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
        cls.base=f'http://127.0.0.1:{cls.server.server_port}/'
        cls.pw=sync_playwright().start();cls.browser=cls.pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.pw.stop();cls.server.shutdown();cls.server.server_close();cls.thread.join()

    def test_grid_full_manual_undo_reset_and_rules(self):
        page=self.browser.new_page(reduced_motion='reduce')
        try:
            page.goto(self.base+'extensions.html');page.get_by_role('link',name='The Pirate Game').click()
            page.locator('[data-cell="0"]').click();self.assertEqual(page.locator('#last-location').inner_text(),'A1')
            for _ in range(48):page.locator('#random-location').click()
            self.assertEqual(sorted(map(int,page.locator('.square').all_text_contents())),list(range(1,50)))
            self.assertTrue(page.locator('#random-location').is_disabled())
            page.locator('#undo').click();self.assertEqual(page.locator('[data-called=true]').count(),48)
            page.locator('#reset').click();page.locator('#cancel-reset').click();self.assertEqual(page.locator('[data-called=true]').count(),48)
            page.locator('#reset').click();page.locator('#confirm-reset').click();self.assertEqual(page.locator('[data-called=true]').count(),0)
            self.assertEqual(page.locator('.declare>div').count(),6)
            self.assertEqual(page.locator('.rule-grid:not(.declare)>div').count(),5)
            page.locator('.extension-header a').click();self.assertTrue(page.url.endswith('extensions.html'))
        finally:page.close()

    def test_pen_never_reveals_until_toggle_and_stays_out_of_print(self):
        page=self.browser.new_page(viewport={'width':1440,'height':900})
        try:
            page.goto(self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24')
            page.locator('#slide-content .source-slide').wait_for()
            before=page.locator('[aria-expanded=true]').count()
            page.locator('#slide-pen').click();page.get_by_label('Pen colour',exact=True).select_option('#b5272d')
            c=page.locator('.slide-ink');r=c.bounding_box();x,y=r['x']+200,r['y']+300
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+200,y+30,steps=20);page.mouse.up()
            alpha=c.evaluate('(e)=>{const d=e.getContext("2d").getImageData(0,0,e.width,e.height).data;return d.some((v,i)=>i%4===3&&v>0)}')
            self.assertTrue(alpha);self.assertEqual(page.locator('[aria-expanded=true]').count(),before)
            selected=page.locator('#slide-select').input_value()
            c.dispatch_event('wheel',{'deltaX':150,'deltaY':0,'bubbles':True,'cancelable':True})
            self.assertEqual(page.locator('#slide-select').input_value(),selected)
            page.locator('#slide-region').focus();page.keyboard.press('Space');self.assertEqual(page.locator('[aria-expanded=true]').count(),before)
            page.emulate_media(media='print');self.assertFalse(c.is_visible());page.emulate_media(media='screen')
            page.locator('#slide-pen').focus();page.keyboard.press('Space');self.assertTrue(page.locator('.ink-tools').is_hidden())
            self.assertGreater(page.locator('[aria-expanded=true]').count(),before)
            self.assertFalse(c.evaluate('(e)=>{const d=e.getContext("2d").getImageData(0,0,e.width,e.height).data;return d.some((v,i)=>i%4===3&&v>0)}'))
        finally:page.close()

    def test_moments_preambles_and_other_viewers(self):
        page=self.browser.new_page()
        try:
            for n in [24,27,28,34,35,42,44]:
                page.goto(self.base+f'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide={n}')
                page.locator('#slide-content .source-slide').wait_for()
                self.assertGreater(page.locator('.luisa-part-preamble').count(),0,n)
                self.assertNotIn('noindent',page.locator('#slide-content').inner_text())
                for p in page.locator('.luisa-part-preamble').all():
                    self.assertEqual(p.evaluate('(e)=>getComputedStyle(e).marginLeft'),'0px')
            for name in ['pure1-native-viewer.html','pure2-lesson-viewer.html','v025-lesson-viewer.html','v026-lesson-viewer.html','v027-lesson-viewer.html','lesson-viewer.html']:
                page.goto(self.base+name)
                page.locator('#slide-pen').wait_for()
                self.assertEqual(page.locator('#slide-pen').count(),1,name)
        finally:page.close()

if __name__=='__main__':unittest.main()
