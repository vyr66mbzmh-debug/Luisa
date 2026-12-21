"""UI-142, PWA-142 and QA-142. No user profile, saved credentials or real pupil data."""
import argparse
from io import BytesIO
from urllib.parse import urljoin, urlsplit

from PIL import Image, ImageChops, ImageFilter
from playwright.sync_api import expect, sync_playwright


COURSE_LINKS = [('Shell', '#year9'), ('Remove', '#year10'), ('Hundred', '#year11'),
                ('A Level', 'teaching-chapters.html')]


def capture(page, role, base, *, reference=False):
    header = page.locator('body > header.library-header')
    expect(header).to_have_count(1)
    expect(header.locator('.luisa-chevron')).to_be_visible()
    tabs = header.locator('.view-tabs')
    if reference:
        # Check the original A Level tabs, then render the four course labels
        # in this reference toolbar to compare the entire banner pixel for pixel.
        expect(tabs.locator('a')).to_have_text(['Questions', 'Resources', 'Papers'])
        tabs.evaluate("nav => nav.setAttribute('aria-label', 'Courses')")
        tabs.evaluate('''(nav, links) => nav.replaceChildren(...links.map(([label, href]) =>
            Object.assign(document.createElement('a'), {textContent:label, href})))''',
            [(label, urljoin(base, path)) for label, path in COURSE_LINKS])
    else:
        expect(tabs).to_have_attribute('aria-label', 'Courses')
    expect(tabs.locator('a')).to_have_text([label for label, path in COURSE_LINKS])
    assert tabs.locator('a').evaluate_all('a=>a.map(x=>x.href)') == [urljoin(base, path) for _, path in COURSE_LINKS]
    expect(header.locator('.luisa-signout')).to_have_count(int(role != 'owner'))
    expect(header.locator('.version')).to_have_count(int(role != 'student'))
    expect(header.locator('a[href*="classpad.net"]')).to_have_count(int(role != 'student'))
    expect(header.locator('a[href*="geogebra.org"]')).to_have_count(1)
    if role == 'owner':
        expect(header.locator('#luisa-picker-toggle')).to_be_visible()
    expect(page.locator('link[rel=manifest]')).to_have_count(1)
    expect(page.locator('link[rel=apple-touch-icon]')).to_have_count(1)
    # DOMContentLoaded can precede the logo, tool PNGs and external SVG
    # symbols on a cold connection. Wait for assets, not a fixed delay.
    page.wait_for_load_state('load', timeout=45000)
    header.evaluate('h=>Promise.all([...h.querySelectorAll("img")].map(i=>i.decode()))')
    assert header.evaluate("""h => {
      const style = getComputedStyle(h);
      return style.backgroundColor === 'rgb(16, 43, 67)' && style.borderBottomColor === 'rgb(189, 148, 80)'
        && h.scrollWidth <= h.clientWidth + 1 && h.querySelector('img').naturalWidth > 0;
    }""")
    page.evaluate('document.fonts.ready')
    logo = header.locator('img.luisa-logo')
    assert logo.evaluate('e=>new URL(e.src).pathname.endsWith("/assets/luisa/logo.png")')
    bounds = logo.bounding_box()
    image = Image.open(BytesIO(header.screenshot(animations='disabled', scale='css'))).convert('RGB')
    # WebKit can resample the same high-resolution wordmark differently at
    # identical bounds. Normalise only the logo's subpixel detail.
    left, top = round(bounds['x']), round(bounds['y'])
    box = (left,top,left+round(bounds['width']),top+round(bounds['height']))
    image.paste(image.crop(box).filter(ImageFilter.GaussianBlur(1)),box)
    return image, box


def compare(page, base, role='owner', course=True):
    page.goto(base+'teaching-chapters.html', wait_until='domcontentloaded')
    expected, logo = capture(page, role, base, reference=True)
    heading = page.locator('main > h1').evaluate('e=>getComputedStyle(e).font')
    for name in ['extensions', 'number-theory', 'matrices-and-vectors', 'quantitative-finance', 'course']:
        if name == 'course':
            if not course:
                break
            page.locator('a.finance-course').click()
            expect(page.locator('.lesson')).to_have_count(61, timeout=30000)
            assert page.url.startswith(base+'resources/teaching/v003/quant-finance/')
            assert page.locator('main > h1').evaluate('e=>getComputedStyle(e).font') == heading
            expect(page.locator('a[data-resource=practice]')).to_have_count(61)
            if role != 'owner':
                assert page.locator('.luisa-session form').evaluate('form=>form.action') == base+'logout'
            assert page.locator('.luisa-parent').evaluate('a=>a.href') == base+'quantitative-finance.html'
        else:
            page.goto(base+name+'.html',wait_until='domcontentloaded')
        actual, actual_logo = capture(page, role, base)
        assert actual_logo == logo, (name,actual_logo,logo)
        assert expected.size == actual.size, (role,name,expected.size,actual.size)
        # Permit minor font rasterisation and anti-aliasing noise.
        delta = ImageChops.difference(expected,actual).convert('L')
        changed = sum(delta.histogram()[25:])
        assert changed <= max(16,actual.width*actual.height//1000), (role,name,changed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('--browsers',nargs='+',default=['chrome','brave','webkit'])
    args = parser.parse_args()
    base = args.base.rstrip('/')+'/'
    with sync_playwright() as pw:
        for name in args.browsers:
            if name == 'brave':
                browser = pw.chromium.launch(executable_path='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser')
            elif name == 'webkit':
                browser = pw.webkit.launch()
            else:
                browser = pw.chromium.launch(channel=name)
            try:
                for w,h,touch in [(820,1180,True),(1280,960,True),(1440,900,False),
                                  (1920,1080,False),(1920,1080,True)]:
                    ctx = browser.new_context(viewport=dict(width=w,height=h),has_touch=touch,
                                              is_mobile=touch and w<1500,service_workers='block')
                    page = ctx.new_page()
                    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
                    page.goto(base,wait_until='domcontentloaded')
                    for rel in ('manifest','apple-touch-icon'):
                        href = page.locator(f'link[rel="{rel}"]').evaluate('l=>l.href')
                        assert href.startswith(base)
                        response = ctx.request.get(href)
                        assert response.ok
                        if rel == 'manifest':
                            app = response.json()
                            assert app['display']=='standalone' and urljoin(href,app['start_url'])==base
                        else:
                            assert response.body().startswith(b'\x89PNG')
                    compare(page,base)
                    logo = page.locator('.luisa-parent')
                    logo.tap() if touch else logo.click()
                    expect(page.locator('a.finance-course')).to_be_visible()
                    assert urlsplit(page.url).netloc == urlsplit(base).netloc
                    ctx.close()
                    print(name,w,h,'touch' if touch else 'mouse','passed',flush=True)
            finally:
                browser.close()


if __name__ == '__main__':
    main()
