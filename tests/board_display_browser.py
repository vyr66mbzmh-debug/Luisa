"""BOARD-04/05/06. Local Chrome, real default zoom, simulated standalone launch.

Run python -m unittest tests.board_display_browser. All profiles are disposable.
Neither the window sizes nor the launch mode are physical device checks.
"""
import json
import math
import os
from pathlib import Path
import tempfile
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect
from student_server import banner
from tests import test_student_auth as fixtures

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://ada.test/'
# Window sizes before browser zoom. Rotate the same page, with a game in progress.
SIZES = [(1920, 1080), (1280, 720), (1440, 900), (1366, 768),
         (1024, 768), (768, 1024), (600, 800), (1024, 500)]
GEOMETRY = """async () => {
    // Let Chrome deliver its resize and visualViewport events before sampling.
    await new Promise(resolve => requestAnimationFrame(resolve));
    const issues = [];
    const view = visualViewport;
    const home = !!document.querySelector('.entrance');
    const elements = [...document.querySelectorAll(home ?
        '.entrance-banner,.quadrants a,.footer-trace,.entrance-more,aside[role=status]' :
        'header>a,h1,#reset,#undo,.pirate-next,.luisa-session,.axis,.square,.last-call,#random-location,#open-rules,aside[role=status]'
    )];
    const rects = elements.map(e => e.getBoundingClientRect());
    for (const [i,r] of rects.entries()) {
        const el = elements[i];
        if (r.left<view.offsetLeft-.5 || r.top<view.offsetTop-.5 ||
            r.right>view.offsetLeft+view.width+1 || r.bottom>view.offsetTop+view.height+1 ||
            !r.width || !r.height || el.scrollHeight>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1)
            issues.push('bounds '+(el.id || el.className));
        for (const s of rects.slice(0,i)) {
            if (Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)+.5 &&
                Math.min(r.right,s.right)>Math.max(r.left,s.left)+.5)
                issues.push('overlap '+(el.id || el.className));
        }
    }
    const root = document.documentElement;
    if(root.scrollHeight>innerHeight || root.scrollWidth>innerWidth)issues.push('scroll');
    if(home) {
        const grid = document.querySelector('.quadrants').getBoundingClientRect();
        const font = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
        return {issues, width:grid.width, heading:font('.quadrants strong'), year:font('.quadrants span')};
    }
    const grid = document.getElementById('pirate-grid').getBoundingClientRect();
    const cell = document.querySelector('.square');
    const size = cell.getBoundingClientRect();
    return {issues,grid:[grid.width,grid.height].map(Math.round),
        cell:[size.width,size.height].map(Math.round), font:parseFloat(getComputedStyle(cell).fontSize)};
}"""


class BoardDisplay(unittest.TestCase):
    def setUp(self):
        auth = fixtures.StudentAuthAcceptance()
        auth.setUp()
        self.addCleanup(auth.tearDown)
        self.diagnostics = auth.admin.get('/admin/display', base_url=BASE).data
        self.game = banner.add_assets((ROOT/'pirate-game.html').read_text()).replace(
            '<!--edition-account-->', banner.account_link('logout')).replace('<!--luisa-account-name-->', 'LUISA TEST')
        self.home = banner.add_assets((ROOT/'courses/index.html').read_text()).replace(
            '</header>', banner.account_link('logout', show_name=False) + '</header>')
        notice = ('<aside role="status" style="position:fixed;bottom:8px;right:12px">'
                  'Ready offline · latest version downloaded</aside></body>')
        self.game = self.game.replace('</body>', notice)
        self.home = self.home.replace('</body>', notice)

    def serve(self, route):
        url = urlsplit(route.request.url)
        if url.hostname != 'ada.test':
            return route.abort()
        path = url.path.lstrip('/')
        if path == 'course-home':
            return route.fulfill(content_type='text/html', body=self.home)
        if path in ('pirate-game.html', 'admin/display'):
            return route.fulfill(content_type='text/html', body=self.game if path=='pirate-game.html' else self.diagnostics)
        if path in ('offline-register.js', 'favicon.ico'):
            return route.fulfill(status=204)
        file = (ROOT/path.replace('admin/tools/', 'assets/luisa/').replace('admin/logo.png', 'assets/luisa/logo.png')).resolve()
        if file.is_relative_to(ROOT) and file.is_file():
            return route.fulfill(path=file)
        route.fulfill(status=404)

    def fit(self, page):
        geometry = page.evaluate(GEOMETRY)
        self.assertEqual(geometry['issues'], [])
        self.assertGreaterEqual(min(geometry['cell']), 44)
        self.assertTrue(20 <= geometry['font'] < min(geometry['cell']))
        return geometry

    def exercise(self, page, zoom, installed):
        page.route('**/*', self.serve)
        if installed:
            page.add_init_script("""
                Object.defineProperty(navigator,'standalone',{value:true});
                Object.defineProperty(navigator,'userAgent',{value:'Android'});
            """)
        mode = 'Installed app' if installed else 'Browser'
        page.goto(BASE+'admin/display')
        expect(page.locator('#mode')).to_have_text(mode)
        expect(page.locator('#touch')).to_have_text('Yes')
        expect(page.locator('#ratio')).to_have_text(f'{zoom:.3g}')
        expect(page.locator('#scale')).to_have_text('1×')
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w, height=h))
            width, height = round(w/zoom), round(h/zoom)
            expect(page.locator('#page-size')).to_have_text(f'{width} × {height}')
            expect(page.locator('#visible-size')).to_have_text(f'{width} × {height}')
            expect(page.locator('#orientation')).to_have_text('Landscape' if w>h else 'Portrait')
            bar = round(page.locator('header').bounding_box()['height'])
            expect(page.locator('#usable')).to_have_text(f'{width} × {height-bar}')
            self.assertTrue(page.evaluate('document.documentElement.scrollHeight<=innerHeight'))
            if (w,h)==SIZES[0]:
                print(f'{mode} {zoom:.0%}, page {width} × {height}, admin usable {width} × {height-bar}')
                expect(page.locator('#screen-size')).to_have_text(f'{w} × {h}')
                cdp = page.context.new_cdp_session(page)
                cdp.send('Emulation.setPageScaleFactor', {'pageScaleFactor': 1.25})
                expect(page.locator('#scale')).to_have_text('1.25×')
                expect(page.locator('#visible-size')).to_have_text(f'{round(width/1.25)} × {round(height/1.25)}')
                cdp.send('Emulation.setPageScaleFactor', {'pageScaleFactor': 1})
                expect(page.locator('#scale')).to_have_text('1×')
                cdp.detach()
        page.evaluate('document.documentElement.requestFullscreen()')
        expect(page.locator('#fullscreen')).to_have_text('Yes')
        page.evaluate('document.exitFullscreen()')
        expect(page.locator('#fullscreen')).to_have_text('No')

        page.goto(BASE+'course-home#home')
        expect(page.locator('.quadrants a:visible')).to_have_count(4)
        for w,h in SIZES + [(393,720),(844,390)]:
            page.set_viewport_size(dict(width=w,height=h))
            home = self.check_home(page)
            if (w,h) == SIZES[0]:
                print('home', home)
        self.check_insets(page, self.check_home, installed)
        page.goto(BASE+'pirate-game.html')
        page.locator('[data-cell="48"]').tap()
        page.locator('[data-cell="0"]').tap()
        self.assertEqual(page.locator('.axis').all_text_contents(),list('ABCDEFG1234567'))
        self.assertEqual(page.locator('.square').count(),49)
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w,height=h))
            geometry = self.fit(page)
            if (w,h)==SIZES[0]:
                print('game', geometry)
            expect(page.locator('#last-location')).to_have_text('A1')
            expect(page.locator('#next-number')).to_have_text('3')
        page.evaluate('document.documentElement.requestFullscreen()')
        self.fit(page)
        page.evaluate('document.exitFullscreen()')
        page.locator('header').evaluate("el=>el.style.height='74px'")
        short = self.fit(page)
        self.assertEqual(short['grid'][1], geometry['grid'][1]-20)
        self.assertLess(short['font'],geometry['font'])
        page.locator('header').evaluate("el=>el.style.height=''")
        page.locator('#open-rules').tap()
        expect(page.get_by_role('dialog')).to_be_visible()
        page.keyboard.press('Backspace')
        page.get_by_role('button', name='Close',exact=True).tap()
        expect(page.get_by_role('dialog')).to_have_count(0)
        page.locator('#undo').tap()
        expect(page.locator('#last-location')).to_have_text('G7')
        expect(page.locator('#next-number')).to_have_text('2')
        page.evaluate('document.querySelectorAll(".square:enabled").forEach(e=>e.click())')
        expect(page.locator('#next-number')).to_have_text('Full')
        self.fit(page)
        self.check_insets(page, self.fit, installed)
        expect(page.locator('#next-number')).to_have_text('Full')
        page.locator('#undo').tap()
        expect(page.locator('#next-number')).to_have_text('49')
        page.set_viewport_size(dict(width=SIZES[-1][0],height=SIZES[-1][1]))
        page.locator('aside[role=status]').evaluate('e => e.remove()')
        self.assertGreater(self.fit(page)['grid'][1],geometry['grid'][1])

    def check_home(self, page):
        result = page.evaluate(GEOMETRY)
        self.assertEqual(result['issues'], [], result)
        width = page.evaluate('visualViewport.width')
        self.assertGreaterEqual(result['width'], width-2)
        if width >= 1800 and page.evaluate('visualViewport.height') >= 900:
            self.assertGreater(result['heading'], 90)
            self.assertGreater(result['year'], 30)
        return result

    def check_insets(self, page, check, android):
        page.set_viewport_size(dict(width=1920,height=1080))
        page.evaluate("""() => {
            const view = visualViewport;
            window.setBounds = (left,top,right,bottom,event) => {
                const dims = {offsetLeft:left, offsetTop:top,
                    width:innerWidth-left-right, height:innerHeight-top-bottom};
                for(const [name,value] of Object.entries(dims))
                    Object.defineProperty(view,name,{configurable:true,value});
                (event === 'resize' || event === 'scroll' ? view : window).dispatchEvent(new Event(event));
            };
            setBounds(24,31,44,138,'resize');
        }""")
        check(page)
        page.evaluate("setBounds(33,50,35,119,'scroll')")
        check(page)
        page.evaluate("setBounds(0,0,0,160,'focus')")
        check(page)
        page.evaluate("""() => {
            for(const name of ['offsetLeft','offsetTop','width','height']) delete visualViewport[name];
            window.dispatchEvent(new Event('pageshow'));
        }""")
        check(page)
        remaining = page.evaluate("innerHeight-document.querySelector('aside[role=status]').getBoundingClientRect().bottom")
        self.assertAlmostEqual(remaining, 72/page.evaluate('devicePixelRatio') if android else 0, delta=1)

    def test_responsive_views(self):
        with sync_playwright() as pw:
            for zoom in (1, 2/3):
                with tempfile.TemporaryDirectory() as profile:
                    # Chrome's 67% preset is 2/3. No per-site zoom overrides.
                    prefs = Path(profile)/'Default'/'Preferences'
                    prefs.parent.mkdir()
                    prefs.write_text(json.dumps({'partition':{'default_zoom_level':{'x':math.log(zoom,1.2)}}}))
                    context = pw.chromium.launch_persistent_context(profile,channel=os.getenv('LUISA_BROWSER_CHANNEL','chrome'),
                        has_touch=True,device_scale_factor=1,reduced_motion='reduce',service_workers='block')
                    try:
                        for installed in (False, True):
                            with self.subTest(zoom=zoom,installed=installed):
                                page=context.new_page()
                                try:
                                    self.exercise(page,zoom,installed)
                                finally:
                                    page.close()
                    finally:
                        context.close()
