"""P152-02. Run python3 tests/quiet_job_browser.py from the checkout."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # Leaving a slide can cancel pending network requests.
            pass

    def log_message(self, *_):
        pass


# Observe the real cue, generated audio and canvas, without changing their clocks.
PROBE = """
window.AudioContext=class extends AudioContext {
  constructor(){super(); window.audio=this; window.cue=null; window.entrance=new Set()}
};
const start=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(when,offset,duration){
  if(duration===23)window.cue={when,offset,length:this.buffer.duration};
  return start.apply(this,arguments);
};
const text=CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText=function(label){
  if(window.cue && audio.currentTime-cue.when<1.14 && label.startsWith('claude-')){
    entrance.add(label);
  }
  return text.apply(this,arguments);
};
"""


class QuietJob(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.url = f'http://127.0.0.1:{server.server_port}/lesson-viewer.html?chapter=2&slide=50'
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL', 'chrome'))
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        page = self.browser.new_page(has_touch=True, service_workers='block')
        self.page = page
        self.addCleanup(page.close)
        self.errors = []
        page.on('pageerror', lambda e: self.errors.append(str(e)))
        page.add_init_script(PROBE)
        page.set_default_timeout(5000)
        page.goto(self.url)
        self.prize = page.locator('.quiet-job-prize')
        self.prize.wait_for()
        self.stage = page.locator('#quiet-job')

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def play(self, touch=False):
        self.prize.tap() if touch else self.prize.click()
        self.page.wait_for_function('window.cue && audio.state==="running" && audio.currentTime>cue.when')
        self.assertEqual(self.stage.get_attribute('data-state'), 'playing')
        self.assertEqual(self.stage.locator('button,input,footer,iframe').count(), 0)

    def restored(self):
        self.page.wait_for_function('audio.state==="closed" && !document.querySelector("#quiet-job")')
        self.assertEqual(self.page.locator('.slide-toolbar').count(), 1)
        self.assertEqual(self.prize.evaluate('el => getComputedStyle(el).opacity'), '1')
        self.assertEqual(self.prize.evaluate('el => getComputedStyle(el).textDecorationStyle'), 'dotted')
        self.assertEqual(self.page.evaluate('getComputedStyle(document.body).transform'), 'none')

    def test_hold_while_playing_or_paused(self):
        page = self.page
        cdp = page.context.new_cdp_session(page)
        for touch in (True, False):
            for pause in (True, False):
                with self.subTest(touch=touch, pause=pause):
                    # Release directly over the launcher or the previous-slide button.
                    rect = (self.prize if pause else page.locator('#previous')).bounding_box()
                    x, y = [rect[key] + rect[dim] / 2 for key, dim in [('x', 'width'), ('y', 'height')]]
                    self.play(touch)
                    if pause:
                        page.touchscreen.tap(60, 160) if touch else page.mouse.click(60, 160)
                        page.wait_for_function('audio.state==="suspended"')
                    if touch:
                        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                    else:
                        page.mouse.move(x, y)
                        page.mouse.down()
                    page.wait_for_timeout(750)
                    self.assertTrue(self.stage.is_visible())
                    self.stage.wait_for(state='detached', timeout=750)
                    self.restored()
                    if touch:
                        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                    else:
                        page.mouse.up()
                    page.wait_for_timeout(150)
                    self.restored()

    def test_keyboard_reset_and_navigation(self):
        page = self.page
        self.play()
        page.keyboard.press('Space')
        page.wait_for_function('audio.state==="suspended"')
        t = page.evaluate('audio.currentTime')
        page.set_viewport_size({'width': 1800, 'height': 1000})
        page.wait_for_timeout(180)
        self.assertEqual(page.locator('#quiet-job canvas').bounding_box()['width'], 1800)
        self.assertEqual(page.evaluate('audio.currentTime'), t)
        page.mouse.click(40, 200)
        page.wait_for_function('t=>audio.currentTime>t', arg=t)
        page.keyboard.press('Escape')
        self.restored()
        self.play()
        page.evaluate('FMQ_TEST.reset()')
        self.restored()
        self.play()
        page.keyboard.press('ArrowLeft')
        page.wait_for_function('audio.state==="closed" && FMQ_TEST.getState().slide.sourceSlide===49')
        self.assertEqual(self.prize.count(), 0)
        page.locator('#next').click()
        self.restored()

    def test_cue_peel_and_replay(self):
        page = self.page
        page.set_viewport_size({'width': 1024, 'height': 768})
        self.play(touch=True)
        self.assertAlmostEqual(page.evaluate('cue.length'), 23, delta=0.1)
        self.assertEqual(page.evaluate('cue.offset'), 0)
        page.wait_for_function('entrance.size===3')
        page.touchscreen.tap(100, 100)
        page.wait_for_function('audio.state==="suspended"')
        page.keyboard.press('Space')
        page.wait_for_function('audio.currentTime-cue.when>23', timeout=30000)
        self.assertEqual(self.stage.get_attribute('data-state'), 'playing')
        page.wait_for_function('document.querySelector("#quiet-job").dataset.state==="finished"')
        self.assertAlmostEqual(page.evaluate('audio.currentTime-cue.when'), 25.7, delta=0.5)
        page.touchscreen.tap(100, 100)
        self.restored()
        self.play(touch=True)
        self.assertLess(page.evaluate('audio.currentTime-cue.when'), 1)
        page.keyboard.press('Escape')
        self.restored()


if __name__ == '__main__':
    unittest.main()
