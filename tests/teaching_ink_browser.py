"""Real input and print acceptance for the pen and classroom calling grid."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import math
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

    def test_pearson_model_is_in_slide_on_entry_and_reset(self):
        page = self.browser.new_page()
        page.route('https://www.geogebra.org/**', lambda route: route.fulfill(
            content_type='text/html', body='<button style="position:fixed;inset:0" onclick="this.textContent=2">1</button>'))
        try:
            page.goto(self.base + 'v026-lesson-viewer.html?book=maths-applied-year-2&chapter=7&slide=26')
            for _ in range(2):
                model = page.locator('#slide-content [data-shape="pearson-construction"] iframe')
                model.wait_for()
                self.assertIn('/material/iframe/id/zvaywx4c/width/920/height/560/', model.get_attribute('src'))
                self.assertEqual(set(model.get_attribute('sandbox').split()), {'allow-scripts', 'allow-same-origin'})
                self.assertEqual(page.locator('header .pearson-launch, dialog:modal').count(), 0)
                button = model.content_frame.get_by_role('button')
                button.filter(has_text='1').wait_for()
                model.click()
                button.filter(has_text='2').wait_for()
                self.assertEqual(button.inner_text(), '2')
                page.locator('#next-step').click()
                self.assertGreater(page.locator('[aria-expanded=true]').count(), 0)
                self.assertEqual(button.inner_text(), '2')
                page.locator('#reset').click()
            page.context.set_offline(True)
            page.wait_for_selector('.lesson-media-offline:visible')
            self.assertEqual(page.locator('.lesson-media-frame').count(), 0)
            page.context.set_offline(False)
            page.locator('.lesson-media-frame').wait_for()
            page.locator('#next').click()
            page.wait_for_function("!document.querySelector('[data-shape=pearson-construction]')")
        finally:
            page.close()

    def test_cardioid_table_and_coin_share_one_construction(self):
        page = self.browser.new_page(reduced_motion='reduce')
        page.route('https://www.geogebra.org/**', lambda route: route.abort())
        try:
            page.goto(self.base + 'teaching-lesson-viewer.html?book=further-core-pure-2&chapter=5&slide=13')
            page.get_by_role('button', name='Build the cardioid').click()
            activity = page.frame_locator('iframe.cardioid-construction')
            coin = activity.get_by_label('Show rolling coin')
            self.assertFalse(coin.is_checked())
            for index in range(1, 5):
                activity.get_by_text('Next angle', exact=True).click()
                trace = activity.locator('.trail').get_attribute('d')
                coin.set_checked(index % 2 == 1)
                self.assertEqual(activity.locator('input[type=range]').input_value(), str(90 * index))
                self.assertEqual(activity.locator('.trail').get_attribute('d'), trace)
                self.assertEqual(activity.locator('.coins').get_attribute('visibility'),
                                 'visible' if index % 2 else 'hidden')
            self.assertEqual(activity.locator('td').all_inner_texts(), ['2a', 'a', '0', 'a', '2a'])
        finally:
            page.close()

    def test_transpose_progress_stays_in_working(self):
        page = self.browser.new_page()
        try:
            page.goto(self.base + 'teaching-lesson-viewer.html?book=further-core-pure-1&chapter=6&slide=48')
            activity = page.frame_locator('iframe.embedded-teaching-activity')
            for n in range(4):
                self.assertEqual(activity.locator('output').inner_text(), f'Step {n} of 3' if n else '3 steps')
                self.assertEqual(page.locator('#next-step').inner_text().strip(), '')
                if n < 3:
                    activity.get_by_role('button', name='Next ›').click()
            self.assertTrue(activity.locator('#next').is_hidden())
            page.locator('#reset').click()
            self.assertEqual(activity.locator('output').inner_text(), '3 steps')
        finally:
            page.close()

    def test_pirate_shortcuts_and_touch(self):
        page = self.browser.new_page(has_touch=True, reduced_motion='reduce')
        try:
            page.goto(self.base+'pirate-game.html')
            called = page.locator('.square[data-called=true]')
            draw = page.locator('#random-location')
            keyboard = page.keyboard
            keyboard.press('Backspace')
            self.assertEqual(called.count(), 0)
            draw.tap()
            self.assertEqual(called.count(), 1)
            first = page.locator('#last-location').inner_text()
            page.set_viewport_size({'width': 1024, 'height': 500})
            draw.focus()
            before = page.evaluate('scrollY')
            keyboard.down('Space')
            keyboard.down('Space')
            keyboard.up('Space')
            self.assertEqual(called.count(), 2)
            self.assertEqual(page.evaluate('scrollY'), before)
            keyboard.press('Backspace')
            page.evaluate('document.activeElement.blur()')
            keyboard.press('Space')
            self.assertEqual(called.count(), 2)
            keyboard.press('Backspace')
            keyboard.press('Enter')
            self.assertEqual(called.count(), 2)
            keyboard.press('Backspace')
            self.assertEqual(page.locator('#last-location').inner_text(), first)
            keyboard.press('Enter')
            page.locator('#undo').tap()
            self.assertEqual(called.count(), 1)
            for key, count in [('Enter', 2), ('Backspace', 1)]:
                keyboard.down(key)
                keyboard.down(key)
                keyboard.up(key)
                self.assertEqual(called.count(), count)
            for key in ['Control+Enter', 'Shift+Backspace']:
                keyboard.press(key)
                self.assertEqual(called.count(), 1)
            square = page.locator('.square:enabled').first
            coord = square.get_attribute('aria-label').split(',')[0]
            square.focus()
            keyboard.press('Enter')
            self.assertEqual(page.locator('#last-location').inner_text(), coord)
            keyboard.press('Backspace')
            self.assertEqual(page.locator('#last-location').inner_text(), first)
            page.locator('#reset').tap()
            page.evaluate('document.activeElement.blur()')
            for key in ['Enter', 'Backspace']:
                keyboard.press(key)
                self.assertEqual(called.count(), 1)
            page.locator('#cancel-reset').tap()
            page.evaluate("document.body.appendChild(document.createElement('textarea')).focus()")
            keyboard.press('Space')
            self.assertEqual(page.locator('textarea').input_value(), ' ')
            keyboard.press('Backspace')
            keyboard.press('Enter')
            self.assertEqual(page.locator('textarea').input_value(), '\n')
            self.assertEqual(called.count(), 1)
            draw.focus()
            page.evaluate("document.body.appendChild(document.createElement('section')).id='luisa-picker'")
            for key in ['Enter', 'Backspace']:
                keyboard.press(key)
                self.assertEqual(called.count(), 1)
            page.locator('#luisa-picker').evaluate('el=>el.remove()')
            page.emulate_media(reduced_motion='no-preference')
            keyboard.press('Enter')
            self.assertTrue(draw.is_disabled())
            keyboard.press('Enter')
            keyboard.press('Backspace')
            page.locator('#random-location:enabled').wait_for()
            self.assertEqual(called.count(), 2)
        finally:
            page.close()

    def test_grid_full_manual_undo_reset_and_rules(self):
        page=self.browser.new_page(reduced_motion='reduce')
        try:
            page.goto(self.base+'extensions.html');page.get_by_role('link',name='The Pirate Game').click()
            page.locator('[data-cell="0"]').click();self.assertEqual(page.locator('#last-location').inner_text(),'A1')
            for _ in range(48):page.locator('#random-location').click()
            self.assertEqual(sorted(map(int,page.locator('.square').all_text_contents())),list(range(1,50)))
            self.assertTrue(page.locator('#random-location').is_disabled())
            page.keyboard.press('Enter')
            self.assertEqual(page.locator('[data-called=true]').count(),49)
            page.keyboard.press('Backspace')
            self.assertEqual(page.locator('[data-called=true]').count(),48)
            page.keyboard.press('Enter')
            self.assertEqual(page.locator('[data-called=true]').count(),49)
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
            page.locator('#slide-pen').click();page.get_by_role('button',name='Red pen',exact=True).click()
            c=page.locator('.slide-ink');r=c.bounding_box();x,y=r['x']+200,r['y']+300
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+200,y+30,steps=20);page.mouse.up()
            alpha=c.evaluate('(e)=>{const d=e.getContext("2d").getImageData(0,0,e.width,e.height).data;return d.some((v,i)=>i%4===3&&v>0)}')
            self.assertTrue(alpha);self.assertEqual(page.locator('[aria-expanded=true]').count(),before)
            selected=page.locator('#slide-select').input_value()
            c.dispatch_event('wheel',{'deltaX':150,'deltaY':0,'bubbles':True,'cancelable':True})
            self.assertEqual(page.locator('#slide-select').input_value(),selected)
            page.locator('#slide-region').focus();page.keyboard.press('Space');self.assertEqual(page.locator('[aria-expanded=true]').count(),before)
            page.emulate_media(media='print');self.assertFalse(c.is_visible());self.assertTrue(page.locator('#lesson-title').is_visible());page.emulate_media(media='screen')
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

    def test_fixed_tools_shape_holds_laser_and_leaving_chapter(self):
        page=self.browser.new_page(viewport={'width':1440,'height':900})
        try:
            page.goto(self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24')
            page.locator('#slide-content .source-slide').wait_for();page.locator('#slide-pen').click()
            self.assertTrue(page.locator('#lesson-title').is_hidden())
            self.assertEqual(page.locator('[data-ink=pen]').count(),4)
            self.assertEqual(page.locator('[data-ink=highlight]').count(),3)
            self.assertEqual(page.locator('.ink-tools select').count(),0)
            self.assertEqual(page.get_by_role('button',name='Clear all slides').count(),0)
            c=page.locator('.slide-ink');r=c.bounding_box();x,y=r['x']+250,r['y']+250
            for name,points in {
                'Circle':[(x+60*math.cos(i*2*math.pi/48),y+60*math.sin(i*2*math.pi/48)) for i in range(49)],
                'Rectangle':[(x-70,y-45),(x+70,y-45),(x+70,y+45),(x-70,y+45),(x-70,y-45)],
                'Triangle':[(x,y-55),(x+70,y+45),(x-70,y+45),(x,y-55)],
                'Line':[(x-70,y),(x+70,y+40)],
            }.items():
                page.get_by_role('button',name='Clear page',exact=True).click();page.mouse.move(*points[0]);page.mouse.down()
                for p in points[1:]:page.mouse.move(*p,steps=4)
                from playwright.sync_api import expect
                expect(page.locator('.ink-notice')).to_have_text(name+' tidied',timeout=2500)
                if name=='Circle':
                    # Resizing with the same contact must replace the original circumference.
                    page.mouse.move(x+95,y,steps=5)
                    page.wait_for_timeout(80)
                    def ink_at(px,py):
                        return c.evaluate('''(canvas,[x,y])=>{
                          const r=canvas.getBoundingClientRect(),ctx=canvas.getContext('2d');
                          const dx=(x-r.left)*canvas.width/r.width,dy=(y-r.top)*canvas.height/r.height;
                          return ctx.getImageData(dx-3,dy-3,7,7).data.some((v,i)=>i%4===3 && v);
                        }''',[px,py])
                    self.assertTrue(ink_at(x-95,y))
                    self.assertFalse(ink_at(x-60,y))
                    page.mouse.move(x+40,y,steps=5)
                    page.wait_for_timeout(80)
                    self.assertTrue(ink_at(x-40,y))
                page.mouse.up()
            page.get_by_role('button',name='Clear page',exact=True).click();page.get_by_role('button',name='Laser',exact=True).click()
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+150,y+30,steps=12)
            laser=page.locator('.slide-laser');pixels='(c)=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)'
            page.wait_for_timeout(1300);self.assertTrue(laser.evaluate(pixels),'held laser must not expire')
            page.mouse.up();page.wait_for_timeout(1200);self.assertFalse(laser.evaluate(pixels),'lifted laser must expire')
            page.get_by_role('button',name='Black pen',exact=True).click();page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+130,y+20,steps=10);page.mouse.up()
            self.assertGreaterEqual(c.evaluate('(c)=>c.width/c.getBoundingClientRect().width'),1.99)
            page.locator('#library').click();page.go_back();page.locator('#slide-pen').wait_for()
            self.assertFalse(page.locator('.slide-ink').evaluate(pixels),'returning to chapter must not restore ink')
            for width in [1920,1024,768,390]:
                page.set_viewport_size({'width':width,'height':900});normal_height=page.locator('header').bounding_box()['height'];page.locator('#slide-pen').click()
                self.assertLessEqual(page.locator('header').bounding_box()['height'],normal_height,width)
                self.assertTrue(page.locator('header').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),width)
                page.locator('#slide-pen').click()
        finally:page.close()

    def test_undo_erasers_width_and_jitter_hold(self):
        page=self.browser.new_page(viewport={'width':1024,'height':900})
        try:
            page.goto(self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24')
            page.locator('#slide-content .source-slide').wait_for()
            normal=page.locator('header').bounding_box()['height'];page.locator('#slide-pen').click()
            self.assertEqual(page.locator('header').bounding_box()['height'],normal)
            undo=page.get_by_role('button',name='Undo writing',exact=True);self.assertTrue(undo.is_disabled())
            black=page.get_by_role('button',name='Black pen',exact=True);black.click()
            slider=page.get_by_role('slider',name='Stroke thickness');self.assertTrue(slider.is_visible());slider.fill('6')
            c=page.locator('.slide-ink');r=c.bounding_box();x,y=r['x']+180,r['y']+180
            pixels='(c)=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%4===3&&v>0).length'
            def count():
                page.wait_for_timeout(50);return c.evaluate(pixels)
            def stroke(y0):
                page.mouse.move(x,y0);page.mouse.down();page.mouse.move(x+140,y0,steps=12);page.mouse.up()
            stroke(y);first=count();stroke(y+60);two=count();self.assertGreater(two,first)
            eraser=page.get_by_role('button',name='Rubber',exact=True);eraser.click()
            page.mouse.move(x+70,y);page.mouse.down();page.mouse.up()
            self.assertAlmostEqual(count(),first,delta=25)
            undo.click();self.assertAlmostEqual(count(),two,delta=25)
            eraser.click();self.assertEqual(eraser.get_attribute('data-mode'),'area')
            page.mouse.move(x+70,y);page.mouse.down();page.mouse.up();self.assertLess(count(),two);self.assertGreater(count(),first)
            undo.click();self.assertAlmostEqual(count(),two,delta=25)
            page.get_by_role('button',name='Clear page',exact=True).click();self.assertEqual(count(),0)
            undo.click();self.assertAlmostEqual(count(),two,delta=25)
            black.click();page.get_by_role('button',name='Clear page',exact=True).click()
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+140,y+40,steps=20)
            # Pencil jitter below the stationary threshold must not restart the hold timer.
            for i in range(13):
                page.mouse.move(x+140+(i%2),y+40+(i%2));page.wait_for_timeout(100)
            self.assertIn('Line tidied',page.locator('.ink-notice').inner_text());page.mouse.up()
            undo.click();self.assertIn('undone',page.locator('.ink-notice').inner_text())
            undo.click();self.assertEqual(count(),0)
        finally:page.close()

    def test_held_uneven_shapes_do_not_require_precise_tracing(self):
        from playwright.sync_api import expect
        page=self.browser.new_page(viewport={'width':1024,'height':768})
        try:
            page.goto(self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24')
            page.locator('#slide-content .source-slide').wait_for();page.locator('#slide-pen').click()
            r=page.locator('.slide-ink').bounding_box();x,y=r['x']+180,r['y']+160
            def edges(corners):
                result=[]
                for a,b in zip(corners,corners[1:]):
                    dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
                    for i in range(18):
                        t=i/18;bow=6*math.sin(3*math.pi*t)*math.sin(math.pi*t)
                        result.append((a[0]+dx*t-bow*dy/length,a[1]+dy*t+bow*dx/length))
                return result+[corners[-1]]
            shapes={
              'Rectangle':edges([(20,20),(220,45),(190,170),(70,145),(27,25)]),
              'Triangle':edges([(50,12),(220,165),(5,145),(53,20)]),
              'Line':[(20+220*i/79,20+35*i/79+8*math.sin(4*math.pi*i/79)) for i in range(80)],
              'Circle':[(140+88*(1+.1*math.sin(3*a))*math.cos(a),130+71*(1+.1*math.sin(3*a))*math.sin(a)) for a in [2*math.pi*i/80 for i in range(79)]]}
            for kind,points in shapes.items():
                page.get_by_role('button',name='Clear page',exact=True).click();page.mouse.move(x+points[0][0],y+points[0][1]);page.mouse.down()
                for px,py in points[1:]:page.mouse.move(x+px,y+py)
                expect(page.locator('.ink-notice')).to_have_text(kind+' tidied',timeout=2500);page.mouse.up()
        finally:page.close()

    def test_shape_assistance_is_live_saved_and_toolbar_order_is_compact(self):
        from playwright.sync_api import expect
        page=self.browser.new_page(viewport={'width':1024,'height':900})
        try:
            url=self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24'
            page.goto(url);page.locator('#slide-content .source-slide').wait_for()
            height=page.locator('header').bounding_box()['height'];page.locator('#slide-pen').click()
            self.assertEqual(page.locator('.ink-tool').nth(0).get_attribute('aria-label'),'Undo writing')
            self.assertEqual(page.locator('.ink-tool').nth(1).get_attribute('aria-label'),'Rubber')
            black=page.get_by_role('button',name='Black pen',exact=True);black.click()
            assistance=page.get_by_role('slider',name='Shape assistance');expect(assistance).to_have_value('75')
            assistance.fill('0');self.assertEqual(page.locator('header').bounding_box()['height'],height)
            box=page.locator('.ink-width-menu').bounding_box();self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],1024)
            r=page.locator('.slide-ink').bounding_box();x,y=r['x']+260,r['y']+240
            def draw():
                page.mouse.move(x,y);page.mouse.down()
                for i in range(1,100):page.mouse.move(x+i*2,y+15*math.sin(i/99*4*math.pi))
            draw();page.wait_for_timeout(1200);expect(page.locator('.ink-notice')).not_to_contain_text('tidied');page.mouse.up()
            black.click();assistance.fill('100');draw();expect(page.locator('.ink-notice')).to_have_text('Line tidied',timeout=2500);page.mouse.up()
            page.reload();page.locator('#slide-content .source-slide').wait_for();page.locator('#slide-pen').click();black.click()
            expect(assistance).to_have_value('100')
            page.get_by_role('button',name='Yellow highlighter',exact=True).click();page.get_by_role('button',name='Yellow highlighter',exact=True).click()
            expect(assistance).to_be_hidden();expect(page.get_by_role('slider',name='Stroke thickness')).to_be_visible()
            # Storage restrictions must leave usable defaults and a working live control.
            page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})")
            page.reload();page.locator('#slide-content .source-slide').wait_for();page.locator('#slide-pen').click();black.click()
            expect(assistance).to_have_value('75');assistance.fill('100');expect(assistance).to_have_value('100')
        finally:page.close()

    def test_pirate_banner_geometry_and_resources_sticky(self):
        page=self.browser.new_page()
        try:
            for width in [1440,1024,768,390,320]:
                page.set_viewport_size({'width':width,'height':900});page.goto(self.base+'pirate-game.html')
                self.assertLessEqual(page.locator('header').bounding_box()['height'],54)
                self.assertEqual(page.locator('header nav').count(),0)
                self.assertEqual(page.locator('header h1').inner_text(),'The Pirate Game')
                self.assertLessEqual(page.locator('body').evaluate('(e)=>e.scrollWidth'),width)
                if width>=768:self.assertAlmostEqual(page.locator('#random-location').bounding_box()['height'],54.5,delta=1)
            for width in (320,375,701):
                page.set_viewport_size({'width':width,'height':800})
                page.locator('.extension-account').evaluate('''e=>e.innerHTML='<span style="display:inline-flex"><span class="luisa-account">Sample Pupil</span><button>Exit</button></span>' ''')
                title=page.locator('header h1').bounding_box()
                self.assertAlmostEqual(title['x']+title['width']/2,width/2,delta=1)
                self.assertGreaterEqual(page.locator('header #reset').bounding_box()['x'],title['x']+title['width'])
                self.assertGreater(page.locator('.pirate-next span').bounding_box()['width'],30)
            page.set_viewport_size({'width':1280,'height':720})
            game_buttons=page.locator('header #reset, header #undo, header #next-number')
            self.assertEqual(game_buttons.evaluate_all('els=>els.map(e=>e.id)'),['reset','undo','next-number'])
            board=page.locator('[data-cell="48"]').bounding_box()
            self.assertLessEqual(board['y']+board['height'],720)
            page.goto(self.base+'teaching-chapters.html');page.evaluate('scrollTo(0,1500)')
            self.assertEqual(page.locator('header').bounding_box()['y'],0)
        finally:page.close()

    def test_reported_pen_finger_and_broad_hand_inputs(self):
        page=self.browser.new_page(viewport={'width':1440,'height':900},has_touch=True)
        try:
            page.goto(self.base+'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=24')
            page.locator('#slide-content .source-slide').wait_for();page.locator('#slide-pen').click()
            c=page.locator('.slide-ink');r=c.bounding_box();x,y=r['x']+200,r['y']+260;cdp=page.context.new_cdp_session(page)
            def pen(kind,px,py):
                cdp.send('Input.dispatchMouseEvent',dict(type=kind,x=px,y=py,button='left',buttons=0 if kind=='mouseReleased' else 1,pointerType='pen',force=.5))
            def touch(kind,px,py,radius=5):
                cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind=='touchEnd' else [dict(x=px,y=py,radiusX=radius,radiusY=radius,force=1,id=7)]))
            def alpha(px,py):
                page.wait_for_timeout(40)
                return c.evaluate('(c,p)=>{const r=c.getBoundingClientRect();return c.getContext("2d").getImageData(Math.round((p.x-r.left)*c.width/r.width),Math.round((p.y-r.top)*c.height/r.height),1,1).data[3]}',dict(x=px,y=py))
            pen('mousePressed',x,y);pen('mouseMoved',x+120,y);pen('mouseReleased',x+120,y)
            self.assertGreater(alpha(x+60,y),240,'pen writes opaque ink')
            touch('touchStart',x,y+60);touch('touchMove',x+120,y+60);touch('touchEnd',x+120,y+60)
            self.assertTrue(50<alpha(x+60,y+60)<110,'finger highlights after pen recognition')
            touch('touchStart',x,y,24);touch('touchMove',x+120,y,24);touch('touchEnd',x+120,y,24)
            self.assertEqual(alpha(x+60,y),0,'reported broad hand erases')
            pen('mousePressed',x,y+100);pen('mouseMoved',x+120,y+100)
            touch('touchStart',x+60,y+100,24);touch('touchEnd',x+60,y+100,24);pen('mouseReleased',x+120,y+100)
            self.assertGreater(alpha(x+60,y+100),240,'resting palm must not erase during pen contact')
        finally:page.close()

if __name__=='__main__':unittest.main()
