#!/usr/bin/env python3
"""Live verification of the Papers page and print on a deployed edition (owner, ADA staff, ADA pupil).

Usage (from the main checkout at the merged revision, after the editions are built):
  python3 scripts/release/qa_live.py owner [--url URL] [--papers id,id]
  python3 scripts/release/qa_live.py ada   [--papers id,id]
  python3 scripts/release/qa_live.py ada-cleanup              # remove temporary accounts left by an interrupted run

Expectations are derived, not hard-coded: question totals are read from the locally built owner
artifact (dist/); the past-paper dropdown order, labels and course/book lists come from
content/exams/pilot-metadata.json and exam-catalogue.json. The papers exercised in depth default to
those in the newest docs/evidence/v*-import-*.json. The ADA run creates one temporary staff and one
temporary pupil account through the server's own database (removed afterwards) and never prints
credentials. Results and printed PDFs go to the private release work folder; a results file
qa-<target>.json lists every passed check, and finish.py requires it.
Waits use Playwright locators only (no string-evaluated waits), so ADA's CSP is respected.
"""
import argparse
import functools
import glob
import hashlib
import http.server
import json
import os
import re
import secrets
import subprocess
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paper_controls import select_levels  # noqa: E402
import private  # noqa: E402
import ada as ada_tool  # noqa: E402
from artifacts import checked_artifact_bytes  # noqa: E402
from playwright.sync_api import sync_playwright, expect  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
expect.set_options(timeout=45000)
PASSED = []
DRY_RUN = False


def ok(message):
    PASSED.append(message)
    print(message, flush=True)


def metadata():
    meta = json.loads((ROOT / 'content/exams/pilot-metadata.json').read_text())['papers']
    cat = json.loads((ROOT / 'exam-catalogue.json').read_text())['questions']
    return meta, cat


def dropdown_order(meta):
    """Newest first by exam or series date, then by paper code; undated papers last (papers.js)."""
    by_code = sorted(meta, key=lambda p: p['paperCode'])
    return sorted(by_code, key=lambda p: p.get('examDate') or p.get('seriesDate') or '', reverse=True)


def default_qa_papers():
    files = sorted(glob.glob(str(ROOT / 'docs/evidence/v*-import-*.json')), key=lambda f: [int(x) for x in re.findall(r'v(\d+)', Path(f).name)[:1]])
    # The newest past-paper import (PMT topic-sheet evidence lists questions, not papers).
    papers = [json.loads(Path(f).read_text()).get('papers') for f in files]
    return [p['paperId'] for p in [x for x in papers if x][-1]]


def local_totals(browser):
    """Read the question totals the built owner artifact shows (all sources, and without past papers)."""
    handler = functools.partial(type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=str(ROOT / 'dist'))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        context = browser.new_context(service_workers='block')
        page = context.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/papers.html')
        expect(page.locator('#papers-generate')).to_be_enabled(timeout=90000)
        total = page.locator('#filter-title').inner_text()
        page.locator('#papers-source-past-papers').uncheck()
        expect(page.locator('#filter-title')).not_to_have_text(total)
        no_past = page.locator('#filter-title').inner_text()
        context.close()
        return total, no_past
    finally:
        server.shutdown()


def live_get(p, url, **options):
    for attempt in range(4):
        try:
            return p.request.get(url, timeout=9000, max_retries=1, **options)
        except Exception:
            if attempt == 3:
                raise


def old_spec(p, role, out):
    opt = p.locator('#papers-source-old-spec')
    expect(opt).to_be_enabled()
    expect(opt).to_be_checked()
    opt.uncheck()
    expect(p.locator('#papers-past-paper option[value="old-spec-revision"]')).to_have_count(0)
    # Keep the normal sources ticked. Naming this group must isolate its graded exercises.
    opt.check()
    select = p.locator('#papers-past-paper')
    expect(select.locator('option[value="old-spec-revision"]')).to_have_text('old spec revision questions')
    select.select_option('old-spec-revision')
    expect(p.locator('#filter-title')).to_have_text('244 questions in the selection')
    for difficulty, count in [('easy', 33), ('medium', 129), ('difficult', 82)]:
        select_levels(p, difficulty)
        expect(p.locator('#filter-title')).to_have_text(f'{count} questions in the selection')
    select_levels(p, 'easy')
    p.locator('#papers-course').select_option('further-maths-a-level')
    p.locator('#papers-book').select_option('further-maths-a-level/pure-core-1')
    p.locator('#papers-topics input[value="further-maths-a-level/pure-core-1/2"]').check()
    p.locator('#papers-browse').click()
    card = p.locator('.question-card').filter(has=p.locator('[data-add="old-spec/rev01-01"]'))
    card.get_by_text('Worked solution', exact=True).click()
    expect(card.get_by_text('Think of', exact=False).first).to_be_visible()
    card.get_by_text('Mark scheme', exact=True).click()
    image = card.locator('img[src*="-ms-"]').first
    expect(image).to_be_visible()
    image.evaluate('img => img.decode()')
    card.locator('[data-add]').click()
    expect(p.locator('#papers-selected-count')).to_have_text('1')
    expect(card.locator('.question-meta .lu-chillies')).to_have_attribute('aria-label','Difficulty: Easy (1 of 4)')
    selected = p.locator('#papers-selected summary .question-meta')
    expect(selected.locator('.lu-chillies')).to_have_attribute('aria-label','Difficulty: Easy (1 of 4)')
    expect(selected).to_have_text(re.compile(r'^\[\d+ marks?\]$'))
    with p.expect_popup() as event:
        p.locator('#papers-print').click()
    preview = event.value
    try:
        expect(preview.get_by_role('button', name='Print / Save PDF')).to_be_enabled(timeout=120000)
        expect(preview.locator('.solutions-page').first).to_contain_text('Think of')
        scheme = preview.locator('.solutions-page [data-question-id="old-spec/rev01-01"]:has(.print-mark-scheme)')
        expect(scheme.first.locator('.lu-chillies')).to_have_attribute('aria-label','Difficulty: Easy (1 of 4)')
        scheme.locator('.print-mark-scheme img').first.evaluate('img => img.decode()')
        import pymupdf
        pdf_path = out / f'old-spec-{role}-worked-paper.pdf'
        preview.pdf(path=str(pdf_path), prefer_css_page_size=True, print_background=True)
        with pymupdf.open(pdf_path) as pdf:
            texts = [page.get_text() for page in pdf]
            assert 'Difficulty: Easy' not in texts[0] and preview.locator('.print-question .lu-chillies svg').first.evaluate('s=>s.getBBox().width>0')
            assert any('Worked solution' in text for text in texts)
            assert 'Solution/Mark Scheme' in texts[-1] and 'Mark scheme' in texts[-1] and pdf[-1].get_images()
    finally:
        preview.close()
    if role != 'student':
        expect(p.locator('#papers-exam-print')).to_be_enabled()
    p.reload(wait_until='domcontentloaded')
    expect(opt).to_be_checked()
    expect(select).to_have_value('old-spec-revision')
    expect(p.locator('#papers-selected-count')).to_have_text('1')
    # NAV-091: without the tab copy, the paper and its filters come back from the account (or, for the owner, this browser).
    p.evaluate("sessionStorage.removeItem('luisa-papers-v1')")
    p.reload(wait_until='domcontentloaded')
    expect(opt).to_be_checked()
    expect(p.locator('#papers-selected-count')).to_have_text('1')
    # Reset selects all sources and keeps the paper.
    expect(p.locator('#papers-reset')).to_be_enabled()
    p.get_by_role('button', name='Reset question filters').click()
    expect(opt).to_be_enabled()
    expect(opt).to_be_checked()
    expect(p.locator('#papers-selected-count')).to_have_text('1')
    expect(p.locator('#levels input:checked')).to_have_count(4)
    assert p.locator('#levels input').evaluate_all('xs => xs.map(x => x.value)') == ['easy', 'medium', 'difficult', 'very-difficult']
    if role != 'student':
        expect(p.locator('#papers-course')).to_have_value('further-maths-a-level')  # teachers and the owner keep their course
    # Return to the unfiltered start for the checks that follow.
    p.locator('#papers-course').select_option('')
    opt.uncheck()
    p.locator('#papers-clear').click()
    expect(p.locator('#papers-selected-count')).to_have_text('0')
    ok(f'{role} Old Spec chapters, three difficulty bands, distinct worked solution and source mark scheme, selection and restore passed')


def scheme_reader(page, link):
    """Exercise the real A Level reader and return through its visible logo."""
    before = page.url
    target = link.evaluate('a=>a.href')
    link.click()
    frame = page.frame_locator('iframe[role=dialog]')
    expect(frame.locator('#return')).to_be_visible()
    expect(frame.locator('#page')).to_be_enabled(timeout=25000)
    number = int(urlsplit(target).fragment.removeprefix('page=') or 1)
    expect(frame.locator('#page')).to_have_value(str(number))
    expect(frame.locator(f'#paper [data-page="{number}"] canvas').first).to_be_visible()
    assert frame.locator('#original').evaluate('a=>a.href') == target
    frame.locator('#return').click()
    expect(page.locator('iframe[role=dialog]')).to_have_count(0)
    assert page.url == before


def check_worksheet(page):
    """Read and close the embedded original-scale sheet without losing a teaching reveal."""
    before = page.url
    state = page.locator('main').inner_html()
    page.locator('#more').click()
    page.locator('[data-bank="0"]').click()
    page.locator('.printlink').first.click()
    reader = page.frame_locator('iframe[role=dialog]')
    expect(reader.locator('#paper canvas').first).to_be_visible(timeout=25000)
    assert reader.locator('#save').evaluate("a=>a.href.startsWith('blob:')&&a.download==='Worksheet.pdf'")
    reader.locator('#return').click()
    expect(page.locator('iframe[role=dialog]')).to_have_count(0)
    assert page.url == before and page.locator('main').inner_html() == state


def check_revision_and_level_two(page, url, solutions):
    """Exercise both new resource types through the scheme, including reader return."""
    page.goto(url + '#year11')
    page.locator('#further').check()
    for key in ('fm-11-13', 'rev-01'):
        entry = page.locator(f'[data-start="{key}"]')
        expect(entry).to_have_attribute('href', f'igcse/{key}/index.html')
        entry.click()
        if key.startswith('rev-'):
            expect(page.locator('#toggle')).to_have_text('Reveal all')
            page.locator('#toggle').click()
            expect(page.locator('#credit')).to_be_visible()
            page.locator('#scheme').click()
            expect(page.locator('#guide')).to_be_visible()
            page.locator('#next').click()
            expect(page.locator('#pane')).to_be_empty()
            expect(page.locator('#toggle')).to_have_text('Reveal all')
        else:
            expect(page.locator('#slide-select option').first).to_be_attached()
            before = page.locator('main').inner_html()
            page.locator('#next-step').click()
            assert page.locator('main').inner_html() != before
        scheme_reader(page, page.locator('#pupil'))
        if solutions:
            scheme_reader(page, page.locator('#worked'))
        else:
            expect(page.locator('a#worked, a[href*="worked.pdf"]')).to_have_count(0)
            assert live_get(page, url + f'igcse/{key}/worked.pdf').status == 404
        page.locator('#home' if key.startswith('rev-') else '#library').click()
        expect(entry).to_be_visible()
    page.locator('#further').uncheck()


def check_schemes(page, url, role):
    solutions = role in ('staff','owner')
    catalogue = page.evaluate("Object.keys(window.IGCSE_TOPICS)")
    assert len(catalogue) == len(set(catalogue)) == 98
    for year, expected in ((9, 22), (10, 20), (11, 32)):
        page.goto(url + '#year' + str(year))
        if year > 9:
            toggle = page.locator('#further')
            initial = toggle.is_checked()
            toggle.uncheck()
        expect(page.locator('.scheme [data-start]')).to_have_count(expected)
        expect(page.locator('td a[href^="courses/pupils/"]')).to_have_count(expected)
        expect(page.locator('td a[href$="/worked.pdf"]')).to_have_count(expected if solutions else 0)
        expect(page.locator('td a[href^="igcse/"][href$="/index.html"]')).to_have_count(expected)
        expect(page.locator('header .view-tabs a')).to_have_text(['Shell', 'Remove', 'Hundred'])
        expect(page.locator('header .view-tabs [aria-current=page]')).to_have_attribute('href', '#year' + str(year))
        expect(page.locator('main select,.teacher-login')).to_have_count(0)
        expect(page.locator('th').filter(has_text='Teaching slides').first).to_be_visible()
        if solutions:
            expect(page.locator('header #luisa-picker-toggle')).to_be_visible()
        elif role == 'room':
            expect(page.locator('#luisa-picker-toggle')).to_be_hidden()
        else:
            expect(page.locator('#luisa-picker-toggle')).to_have_count(0)
        if role == 'owner':
            expect(page.locator('.year-head h1')).to_have_text({9:'Shell SX1',10:'Remove R9',11:'Hundred'}[year])
        if year > 9:
            toggle = page.locator('#further')
            toggle.check()
            count = 9 if year == 10 else 15
            expect(page.locator('td.further [data-start]')).to_have_count(count)
            expect(page.locator('td.further a[href$="/index.html"]')).to_have_count(count)
            expect(page.locator('td.further a[href$="/worked.pdf"]')).to_have_count(count if solutions else 0)
            expect(page.locator('td.further .fm-links a[href^="courses/pupils/"]')).to_have_count(count)
            toggle.uncheck()
            expect(page.locator('td.further')).to_have_count(0)
            if initial:
                toggle.check()
        box = page.locator('input[data-topic]').first
        row = page.locator('td.maths').filter(has=page.locator('input[data-topic]')).first
        before = row.evaluate('el=>getComputedStyle(el).backgroundColor')
        box.click()
        assert row.evaluate('el=>getComputedStyle(el).backgroundColor') != before
        box.click()
        key = {9:'9-28',10:'10-7',11:'11-9'}[year]
        topic = page.locator(f'[data-start="{key}"]')
        books = topic.locator('xpath=ancestor::tr').locator('td.booklet a')
        expect(books).to_have_text(['Student booklet','Solutions'] if solutions else ['Student booklet'])
        scheme_reader(page, books.first)
        response = live_get(page, url + f'courses/pupils/{key}.pdf')
        assert response.status == 200 and response.body().startswith(b'%PDF-')
        lesson = url + 'igcse/' + key + '/'
        response = live_get(page, lesson+'worked.pdf?download=1')
        if not solutions:
            assert response.status == 404
            response = live_get(page, lesson+'index.html')
            assert response.status == 200 and b'href="worked.pdf"' not in response.body()
            assert 'no-store' in response.headers['cache-control']
        else:
            assert response.status == 200 and response.body().startswith(b'%PDF-')
            if role == 'staff':
                assert 'no-store' in response.headers['cache-control']
            scheme_reader(page, books.last)
        topic.click()
        expect(page.locator('#slide-select option').first).to_be_attached()
        if solutions:
            expect(page.locator('header #luisa-picker-toggle')).to_be_visible()
        else:
            expect(page.locator('a#worked, a[href*="worked.pdf"], #luisa-picker-toggle')).to_have_count(0)
        expect(page.locator('header')).to_have_count(1)
        if year == 10 and solutions:
            wheel = page.locator('#luisa-picker-toggle')
            wheel.click()
            expect(page.locator('#luisa-picker')).to_be_visible()
            if role == 'owner':
                expect(page.locator('#luisa-picker select')).to_have_value('R9')
                expect(page.locator('#luisa-picker .picker-wheel')).to_have_attribute(
                    'style', re.compile(r'transform:\s*rotate'), timeout=15000)
                expect(page.locator('#luisa-picker .picker-spin')).to_be_enabled(timeout=15000)
            wheel.click()
            expect(page.locator('#luisa-picker')).not_to_be_visible()
        page.locator('#next').click()
        expect(page.locator('#slide-select')).to_have_js_property('selectedIndex', 1)
        old = page.locator('main').inner_html()
        page.locator('#next-step').click()
        revealed = page.locator('main').inner_html()
        assert revealed != old
        if year == 9:
            page.locator('details.resources summary').click()
            expect(page.locator('button#plan')).to_have_count(1 if solutions else 0)
        student_link = '#booklet' if year == 9 else '#pupil'
        scheme_reader(page, page.locator('#worked' if solutions else student_link))
        assert page.locator('main').inner_html() == revealed
        if year == 10:
            check_worksheet(page)
        page.locator('#library').click()
        topic.click()
        expect(page.locator('#slide-select')).to_have_js_property('selectedIndex', 1)
        page.locator('#previous').click()
        page.locator('#library').click()
        expect(page.locator('.scheme')).to_be_visible()
    check_revision_and_level_two(page, url, solutions)
    if initial:
        page.locator('#further').check()
    ok(role + ' IGCSE topics, reader return, roles, wheel eligibility, progress and Further Maths visibility passed')


def course_entrance(page, url):
    page.goto(url)
    courses = page.get_by_role('navigation', name='Choose a course')
    expect(courses.get_by_role('link')).to_have_count(4)
    expect(page.locator('footer canvas.footer-trace')).to_have_count(1)
    expect(page.locator('footer button, footer select, footer figcaption')).to_have_count(0)
    check_schemes(page, url, 'owner')
    page.locator('#up').click()
    expect(courses).to_be_visible()
    for pathway in ('Core', 'Higher', 'Advanced'):
        page.goto(url + '#teach/' + pathway)
        expect(page).to_have_url(re.compile(r'/igcse/9-28/(?:index\.html)?$'))
        expect(page.locator('#slide-select option').first).to_be_attached()
        page.goto(url+'#home')
    courses.get_by_role('link', name='A Level').click()
    expect(page.get_by_role('heading', name='Teaching Resources', exact=True)).to_be_visible()
    page.get_by_role('link', name='Home', exact=True).click()
    expect(courses).to_be_visible()
    page.goto(url + '#course=maths-a-level&book=maths-pure-year-1&skill=smq-1.01&question=1')
    expect(page.locator('#textbook-view-link')).to_be_visible()
    ok('Owner course home, year schemes, three Shell Graphs routes, worksheets and A Level navigation passed')


def paper(p, url, role, totals, qa_papers, out, rev, version):
    meta, cat = metadata()
    marks_of = {q['id']: q['marks'] for q in cat}
    order = dropdown_order(meta)
    total_text, no_past_text = totals
    print(role, 'begin live verification', flush=True)

    def failed(request):
        path = urlsplit(request.url).path
        if path.startswith(urlsplit(url).path) and request.failure != 'net::ERR_ABORTED':
            print(role, 'request failure', path, request.failure, flush=True)
    p.context.on('requestfailed', failed)
    if role != 'owner':
        def serve_via_live_request(route):
            if route.request.method != 'GET':
                return route.continue_()
            for timeout in (9000, 12000, 16000):
                try:
                    return route.fulfill(response=route.fetch(timeout=timeout, max_redirects=0, max_retries=1))
                except Exception:
                    continue
            print(role, 'authenticated endpoint timed out', urlsplit(route.request.url).path, flush=True)
            route.abort('timedout')
        p.context.route(url + '**', serve_via_live_request)
    if role == 'owner':
        course_entrance(p, url)
        for name in ('by-skill.html', 'textbook-view.html', 'teaching-chapters.html'):
            p.goto(url + name, wait_until='domcontentloaded', timeout=90000)
            expect(p.locator('a[href$="papers.html"]')).to_have_count(1)
    p.goto(url + 'papers.html', wait_until='commit', timeout=90000)
    expect(p.locator('a[href$="papers.html"]')).to_have_count(1)
    if role == 'student':
        # A new pupil starts in their class's course; compare like for like with
        # the owner total, which is calculated with All courses selected.
        expect(p.locator('#papers-generate')).to_be_enabled(timeout=90000)
        expect(p.locator('#papers-course')).to_have_value('maths-a-level')
        p.locator('#papers-course').select_option('')
    try:
        expect(p.locator('#filter-title')).to_have_text(total_text, timeout=25000)
    except AssertionError:
        print(role, 'retrying Papers startup', flush=True)
        p.reload(wait_until='commit', timeout=90000)
        expect(p.locator('#filter-title')).to_have_text(total_text, timeout=70000)
    if role == 'student':
        assert not p.locator('a[href$="offline.html"],a[href$="development-progress.html"],a[href*="classpad.net"]').count()
    if role != 'owner':
        expect(p.locator('.luisa-signout')).to_have_count(1)
    old_spec(p, role, out)
    # PAP-068: the paper dropdown follows Course/Book; active and disabled styles.
    panel = p.locator('.filter-panel')
    shot = lambda name: panel.screenshot(path=str(out / f'shot-{role}-{name}.png'))
    opts = lambda: p.locator('#papers-past-paper option').evaluate_all('ns=>ns.map(n=>n.value)')
    look = lambda i: p.locator(i).evaluate('n=>[n.classList.contains("filter-active"),n.disabled,getComputedStyle(n).backgroundColor,getComputedStyle(n).borderTopColor]')
    white = [False, False, 'rgb(255, 255, 255)', 'rgb(170, 185, 196)']
    assert opts() == [''] + [x['id'] for x in order], opts()
    for i in ('#papers-past-paper', '#papers-course', '#papers-book'):
        assert look(i) == white, (i, look(i))
    shot('all')
    maths = [x['id'] for x in order if x['paperCode'].startswith(('8MA', '9MA'))]
    p.locator('#papers-course').select_option('maths-a-level')
    assert opts() == [''] + maths, opts()
    assert look('#papers-course') == [True, False, 'rgb(237, 243, 247)', 'rgb(21, 59, 87)'], look('#papers-course')
    mech = [x['id'] for x in order if any(k.startswith('maths-a-level/maths-mechanics-year-2/') for q in cat if q['paperId'] == x['id'] for k in q['chapterKeys'])]
    p.locator('#papers-book').select_option('maths-a-level/maths-mechanics-year-2')
    assert opts() == [''] + mech, opts()
    p.locator('#papers-past-paper').select_option(mech[1])
    assert look('#papers-past-paper')[0]
    select_levels(p, 'medium')
    assert look('#papers-difficulty')[0]
    shot('active')
    select_levels(p, '')
    assert not look('#papers-difficulty')[0] and p.locator('#levels input:checked').count() == 4
    p.locator('#papers-book').select_option('maths-a-level/maths-pure-year-2')
    assert p.locator('#papers-past-paper').input_value() == '' and look('#papers-past-paper') == white
    p.locator('#papers-book').select_option('')
    p.locator('#papers-course').select_option('')
    assert len(opts()) == len(order) + 1 and look('#papers-course') == white and look('#papers-book') == white
    p.locator('#papers-past-paper').select_option('edexcel-9fm0-01-2024-june')
    p.locator('#papers-source-past-papers').uncheck()
    g = look('#papers-past-paper')
    assert g[:3] == [False, True, 'rgb(236, 238, 239)'] and p.locator('#papers-past-paper').input_value() == '', g
    without_past = len(p.evaluate('LUISA_PAPERS_BUILDER.pool()'))
    expect(p.locator('#filter-title')).to_have_text(f'{without_past:,} questions in the selection')
    shot('disabled')
    p.locator('#papers-source-past-papers').check()
    assert look('#papers-past-paper') == white
    with_past = len(p.evaluate('LUISA_PAPERS_BUILDER.pool()'))
    expect(p.locator('#filter-title')).to_have_text(f'{with_past:,} questions in the selection')
    ok(f'{role} PAP-068 dropdown order, Course/Book filtering, active, disabled and reset passed')
    p.locator('#papers-course').select_option('maths-a-level')
    p.locator('#papers-book').select_option('maths-a-level/maths-pure-year-1')
    expect(p.locator('#papers-topics input')).to_have_count(14)
    topics = p.locator('#papers-topics label > span').evaluate_all('ns=>ns.map(n=>n.firstChild.textContent)')
    assert (topics[0], topics[-1]) == ('1. Algebraic expressions', '14. Exponentials and logarithms')

    def print_paper(label, layout, answers, marks, expected_order=None):
        p.locator('#papers-condensed').set_checked(layout == 'condensed')
        p.locator('#papers-answers').set_checked(answers)
        with p.expect_popup() as event:
            p.locator('#papers-print').click()
        preview = event.value
        preview.locator('body.not-ready, .print-toolbar button:enabled:text-is("Print / Save PDF")').wait_for(state='attached', timeout=140000)
        if preview.locator('body.not-ready').count():
            raise AssertionError(preview.locator('.print-status').inner_text() + ' ' + ' '.join(preview.locator('.print-errors li').all_text_contents()))
        expect(preview.get_by_role('button', name='Print / Save PDF')).to_be_enabled()
        assert not preview.locator('.print-errors').count()
        assert bool(preview.locator('.solutions-page').count()) == answers
        assert preview.locator('img').evaluate_all('ns=>ns.every(n=>n.complete&&n.naturalWidth>0)')
        expect(preview.locator('.questions-page .question-marks').first).to_have_text(marks)
        assert preview.locator('.print-question .marks').evaluate_all("ns=>ns.every(n=>getComputedStyle(n).fontWeight==='700'&&/^\\(\\d+\\)$/.test(n.textContent)&&getComputedStyle(n).position==='absolute')")
        expect(preview.locator('.questions-page .page-banner').first).to_have_text('Question paper')
        assert not preview.locator('.print-question .exam-instructions').count()
        assert 'Original paper instructions' not in preview.locator('.print-pages').inner_text()
        stamps = preview.locator('.page-footer time').all_text_contents()
        assert len(set(stamps)) == 1 and re.fullmatch(r'\d{2}/\d{2}/\d{2} \d{1,2}:\d{2}[ap]m', stamps[0])
        if expected_order:
            assert preview.locator('.questions-page .print-question').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]') == expected_order
        if answers:
            assert preview.locator('.solutions-page img').count() > 0
            for qid in preview.locator('.print-solution').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]'):
                if qid.startswith('exam/'):
                    pid, number = qid.split('/')[1], int(qid.rsplit('/q', 1)[1])
                    srcs = preview.locator(f'.print-solution[data-question-id="{qid}"] img').evaluate_all('ns=>ns.map(n=>n.getAttribute("src"))')
                    assert srcs and all(re.search(rf'{re.escape(pid)}/q0?{number}-ms-', x) for x in srcs), (qid, srcs)  # older papers: q6-ms-, newer: q06-ms-
        if layout == 'condensed':
            assert preview.locator('.working-space').count() == 0
            if label == 'gold':
                assert preview.locator('.print-question img').evaluate("img=>getComputedStyle(img).filter === 'grayscale(1)'")
        preview.pdf(path=str(out / f'live-{role}-{label}.pdf'), prefer_css_page_size=True)
        preview.close()
        print(role, label, 'print passed', flush=True)

    def select_whole(pid):
        n = sum(1 for q in cat if q['paperId'] == pid)
        marks = sum(q['marks'] for q in cat if q['paperId'] == pid)
        if p.locator('#papers-clear').is_enabled():
            p.locator('#papers-clear').click()
        p.locator('#papers-past-paper').select_option(pid)
        expect(p.locator('#filter-title')).to_have_text(f'{n} questions in the selection')
        p.locator('#papers-count').fill(str(n))
        p.locator('#papers-generate').click()
        expect(p.locator('#papers-cancel')).to_be_hidden(timeout=90000)
        expect(p.locator('#papers-selected-count')).to_have_text(str(n))
        expect(p.locator('#papers-summary')).to_contain_text(f'{marks} marks')
        p.locator('#papers-order input[value=paper]').click()
        exp = [f'exam/{pid}/q{i}' for i in range(1, n + 1)]
        assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == exp
        return exp

    p.locator('#papers-course').select_option('')
    for source in ('practice', 'exam-style', 'madas', 'im', 'old-spec'):
        p.locator('#papers-source-' + source).uncheck()
    expect(p.locator('#filter-title')).to_have_text(f'{len(cat):,} questions in the selection')
    options = p.locator('#papers-past-paper option').evaluate_all('ns=>ns.map(n=>[n.value,n.textContent])')
    for (value, label), x in zip(options[1:], order):
        assert value == x['id'] and x['paperCode'] in label and x['session'] in label, (value, label)
    ok(f'{role} every past paper listed in date order with its session and code ({len(order)} papers)')
    # PAP-077-3/4: no PMT tickbox in any edition; the PMT questions are exam-style questions and no copies remain.
    pmt_count = len(json.loads((ROOT / 'pmt-catalogue.json').read_text())['questions'])
    assert p.locator('#papers-source-pmt').count() == 0
    p.locator('#papers-source-exam-style').check()
    got = p.evaluate("[LUISA_PAPERS_BUILDER.pool().filter(r=>r.sourceKind==='pmt'&&r.bank==='exam-style'&&!r.duplicateOf).length, LUISA_PAPERS_BUILDER.pool().filter(r=>r.sourceKind==='pmt').length]")
    assert got == [pmt_count, pmt_count], (got, pmt_count)
    assert 'skips' not in p.locator('#filter-title').inner_text()
    p.locator('#papers-source-exam-style').uncheck()
    expect(p.locator('#filter-title')).to_have_text(f'{len(cat):,} questions in the selection')
    ok(f'{role} no PMT tickbox; {pmt_count} PMT questions in Exam style, no duplicates')
    p.locator('#papers-source-past-papers').uncheck()
    p.locator('#papers-source-madas').check()
    madas = p.evaluate("LUISA_PAPERS_BUILDER.pool().map(r=>[r.id,r.sourceLabel,r.difficulty,r.markScheme])")
    assert len(madas) == 1018 and all(row[3] == 'worked' for row in madas)
    assert {row[1].split(' Paper ')[0] for row in madas} == {'MADAS AS Pure', 'MADAS A-level Pure', 'MADAS A-level Applied'}
    select_levels(p, 'very-difficult')
    assert p.evaluate("LUISA_PAPERS_BUILDER.pool().every(r=>r.difficulty==='very-difficult')") and len(p.evaluate("LUISA_PAPERS_BUILDER.pool()")) == 289
    select_levels(p, '')
    if p.locator('#papers-exam').count():
        exam_open = p.locator('#papers-exam').evaluate('node => node.open')
        if not exam_open:
            p.locator('#papers-exam > summary').click()
        assert p.locator('#papers-exam-madas').count() == 0
        expect(p.locator('#papers-exam-eligible')).to_contain_text('eligible mark scheme')
        if not exam_open:
            p.locator('#papers-exam > summary').click()
    p.locator('#papers-source-madas').uncheck()
    p.locator('#papers-source-past-papers').check()
    ok(f'{role} MADAS collections, adapted marking and Very difficult filter')
    # Stable regression: a whole June 2025 paper selected by browsing, then generated in paper order.
    p.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
    expect(p.locator('#filter-title')).to_have_text('15 questions in the selection')
    p.locator('#papers-browse').click()
    for first, count in ((1, 8), (9, 7)):
        expect(p.locator('[data-add]')).to_have_count(count, timeout=90000)
        expect(p.locator('[data-add]').first).to_have_attribute('data-add', re.compile(f'/q{first}$'), timeout=90000)
        for ident in p.locator('[data-add]').evaluate_all('ns=>ns.map(n=>n.dataset.add)'):
            p.locator(f'[data-add="{ident}"]').click()
        if count == 8:
            p.locator('#papers-next').click()
    p.locator('#papers-order input[value=selection]').click()
    expect(p.locator('#papers-selected-count')).to_have_text('15')
    expect(p.locator('#papers-summary')).to_contain_text('100 marks')
    expected = [f'exam/edexcel-9ma0-02-2025-june/q{n}' for n in range(1, 16)]
    assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == expected
    print_paper('pure2-whole', 'one', True, '[3 Marks]', expected)
    order_opts = lambda: p.locator('#papers-order label:not([hidden]) input').evaluate_all('ns=>ns.map(n=>[n.value,n.parentElement.textContent])')
    assert order_opts() == [['selection', 'As selected'], ['topic', 'Group by topic'], ['difficulty', 'By difficulty'], ['paper', 'In paper order']], order_opts()
    assert not p.locator('select#papers-order, #papers-exam-order').count()
    p.locator('#papers-count').fill('15')
    p.locator('#papers-generate').click()
    expect(p.locator('#papers-cancel')).to_be_hidden(timeout=90000)
    expect(p.locator('#papers-selected-count')).to_have_text('15')
    p.locator('#papers-order input[value=difficulty]').click()
    assert p.locator('#papers-order input:checked').input_value() == 'difficulty'
    p.locator('#papers-order input[value=paper]').click()
    assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == expected
    print_paper('pure2-paper-order', 'condensed', False, '[3 Marks]', expected)
    p.reload(wait_until='commit', timeout=90000)
    expect(p.locator('#papers-status')).to_contain_text('restored', timeout=90000)
    assert p.locator('#papers-order input:checked').input_value() == 'paper'
    assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == expected
    ok(f'{role} In paper order option, order and reload passed')
    # The release's papers: selectable by name, own questions only, paper order, prints with own schemes, reload.
    modes = [('one', True), ('condensed', True), ('condensed', False)]
    for i, pid in enumerate(qa_papers):
        exp = select_whole(pid)
        if i < len(modes):
            layout, answers = modes[i]
            print_paper(f'{pid}-{layout}-{int(answers)}', layout, answers, f'[{marks_of[exp[0]]} Marks]', exp)
    p.reload(wait_until='commit', timeout=90000)
    expect(p.locator('#papers-status')).to_contain_text('restored', timeout=90000)
    last = qa_papers[-1]
    assert p.locator('#papers-past-paper').input_value() == last and p.locator('#papers-order input:checked').input_value() == 'paper'
    assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == [q['id'] for q in cat if q['paperId'] == last]
    # Mixed selection: add another paper's last question; both keep their own schemes.
    other = next(x['id'] for x in order if x['id'] != last)
    other_last = [q['id'] for q in cat if q['paperId'] == other][-1]
    p.locator('#papers-past-paper').select_option(other)
    p.locator('#papers-browse').click()
    first_add = p.locator('[data-add]').first
    expect(first_add).to_have_attribute('data-add', re.compile(f'^exam/{re.escape(other)}/q'))
    while not p.locator(f'[data-add="{other_last}"]').count():
        shown = first_add.get_attribute('data-add')
        expect(p.locator('#papers-next')).to_be_enabled()
        p.locator('#papers-next').click()
        expect(first_add).not_to_have_attribute('data-add', shown)
    p.locator(f'[data-add="{other_last}"]').click()
    p.locator('#papers-order input[value=selection]').click()
    mixed = p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)')
    assert sorted(mixed) == sorted([q['id'] for q in cat if q['paperId'] == last] + [other_last]), mixed
    print_paper('release-mixed', 'one', True, f'[{marks_of[mixed[0]]} Marks]', mixed)
    ok(f'{role} release papers selectable by name, own questions, paper order, reload, mixed and scheme print passed ({", ".join(qa_papers)})')
    # Stable regression: June 2024 Core Pure 2 in paper order, then the teacher exam paper (owner, staff) or its absence (pupil).
    expected24 = select_whole('edexcel-9fm0-02-2024-june')
    print_paper('june2024-cp2-paper-order', 'condensed', True, '[7 Marks]', expected24)
    expect(p.locator('#papers-summary')).to_contain_text('75 marks · Time: 90 minutes')
    if role == 'student':
        assert p.locator('#papers-exam, #papers-exam-print, #papers-exam-minutes, #papers-exam-generate, [data-exam-preset], script[src$="papers-exam.js"]').count() == 0
        assert p.evaluate('typeof window.LUISA_PAPERS_EXAM') == 'undefined'
        assert live_get(p, url+'class-activity').status == 403
        for name in ('class-activity.js', 'papers-exam.js', 'papers-exam.css', 'papers-exam-class.js', 'papers-exam-export.js'):
            assert live_get(p, url + name, max_redirects=0).status == 404, name
        ok(f'{role} exam paper absent and directly denied')
    else:
        if role == 'staff':
            activity = live_get(p, url+'class-activity')
            assert activity.ok and activity.json()['classes']==[]  # Unassigned LUISA TEST.
            assert 'no-store' in activity.headers.get('cache-control','')
        exam_checks(p, role, out, expected24)
    p.locator('#papers-clear').click()
    p.locator('#papers-order input[value=topic]').click()
    p.locator('#papers-past-paper').select_option('edexcel-9ma0-01-2025-june')
    expect(p.locator('#filter-title')).to_have_text('16 questions in the selection')
    p.locator('#papers-browse').click()
    p.locator('[data-add$="/q7"]').click()
    p.locator('#papers-past-paper').select_option('edexcel-9ma0-02-2025-june')
    p.locator('#papers-browse').click()
    p.locator('[data-add="exam/edexcel-9ma0-02-2025-june/q7"]').click()
    expect(p.locator('#papers-selected-count')).to_have_text('2')
    print_paper('mixed', 'one', True, '[7 Marks]')
    p.locator('#papers-clear').click()
    p.locator('#papers-past-paper').select_option('')
    assert len(order_opts()) == 3 and p.locator('#papers-order input:checked').input_value() == 'topic'
    p.locator('#papers-source-past-papers').uncheck()
    p.locator('#papers-source-exam-style').check()
    select_levels(p, 'difficult')
    p.locator('#papers-course').select_option('maths-a-level')
    p.locator('#papers-book').select_option('maths-a-level/maths-mechanics-year-2')
    p.locator('#papers-topics input[value="maths-a-level/maths-mechanics-year-2/7"]').check()
    p.locator('[data-add$="/problem-b/qgold"]').click()
    expect(p.locator('#papers-summary')).to_contain_text('15 marks')
    p.set_viewport_size({'width': 390, 'height': 844})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print_paper('gold', 'condensed', False, '[15 Marks]')
    assert p.evaluate("JSON.parse(sessionStorage.getItem('luisa-papers-v1')).selected.length") == 1
    p.reload(wait_until='commit', timeout=90000)
    expect(p.locator('#papers-status')).to_contain_text('restored')
    expect(p.locator('#papers-selected-count')).to_have_text('1')
    assert p.locator('#papers-condensed').is_checked() and not p.locator('#papers-answers').is_checked()
    p.evaluate('''() => {
     const key='luisa-papers-v1';
     const saved=JSON.parse(sessionStorage.getItem(key));
     saved.selected=['practice/maths-a-level/maths-pure-year-1/ch11/11.3/q7'];
     sessionStorage.setItem(key,JSON.stringify(saved));
    }''')
    p.reload(wait_until='commit', timeout=90000)
    expect(p.locator('#papers-summary')).to_contain_text('6 marks')
    print_paper('labelled-table', 'one', False, '[6 Marks]')
    if version in ('1.26','1.27','1.29','1.30'):
        expect(p.locator('#archives article').first).to_be_visible()
        if role != 'owner':
            history = live_get(p, url+'paper-history')
            assert history.ok and history.json()['papers']
            if role == 'student':
                assert live_get(p, url+'exam-classes').status == 403
                assert all(row['state']['draft']=='practice' for row in history.json()['papers'])
            else:
                assert live_get(p, url+'exam-classes').status == 200
                assert p.locator('meta[name="exam-teacher"]').count()==1
        if not DRY_RUN:
            tab=p.context.new_page()
            try:
                tab.goto(url+'number-theory.html',wait_until='domcontentloaded')
                expect(tab.locator('iframe[title="Srinivasa Ramanujan"][src$="/fHRS_NOs24w"]')).to_have_count(1, timeout=25000)
            finally:
                tab.close()
        ok(f'{role} previously created papers and v1.26 access checks passed')
    if version in ('1.33', '1.34'):
        tab = p.context.new_page()
        try:
            tab.goto(url + 'by-skill.html#course=maths-a-level&book=maths-pure-year-1&topic=exponentials-and-logarithms&skill=smq-1.22&question=1',
                     wait_until='domcontentloaded', timeout=90000)
            badge = tab.locator('#qtitle .lu-chillies')
            expect(badge).to_be_visible(timeout=45000)
            expect(badge).to_have_attribute('aria-label', 'Difficulty: Easy (1 of 4)')
            expect(badge.locator('svg')).to_have_count(4)
            expect(badge.locator('use[href="#lu-glazed"]')).to_have_count(1)
            if role != 'student':
                tab.goto(url + 'v026-lesson-viewer.html?book=maths-applied-year-2&chapter=6&slide=29',
                         wait_until='domcontentloaded', timeout=90000)
                intro = tab.locator('[data-shape="native-1"] .luisa-part-preamble').filter(has_text='Given that')
                expect(intro).to_contain_text('Given that', timeout=45000)
                expect(intro.locator('[data-math*="Given"]')).to_have_count(0)
                expect(tab.locator('[data-shape="native-1"] .luisa-nested-roman')).to_have_count(2)
        finally:
            tab.close()
        ok(f'{role} four difficulty levels and Questions indicators verified' +
           (' with Projectiles slide 29' if role != 'student' else ''))
    if version == '1.30':
        # Use a fresh page so the paper draft and its print layout remain unchanged.
        q=p.context.new_page()
        try:
            q.goto(url+'by-skill.html#course=maths-a-level&book=maths-pure-year-1&topic=algebra-and-functions&skill=smq-1.01&question=1',
                   wait_until='domcontentloaded', timeout=90000)
            # The shell arrives before the two catalogues. Require the actual question
            # and bound handler before testing the visible full-solution action.
            expect(q.locator('#question .katex').first).to_be_visible(timeout=45000)
            expect(q.locator('#full')).to_be_enabled(timeout=45000)
            assert q.locator('#full').evaluate("b => typeof b.onclick === 'function'")
            expect(q.locator('nav.view-tabs a')).to_have_text(['Questions','Resources','Papers'])
            if role=='owner':
                expect(q.locator('#question-classes button[aria-pressed=true]')).to_have_text('General')
            else:
                # Never record coverage on behalf of a class during QA.
                assert not q.evaluate('LuisaHistory.currentClass()')
            q.locator('#full').click()
            expect(q.locator('#used-state .history-view')).to_contain_text('Solution viewed on',timeout=25000)
            q.reload(wait_until='domcontentloaded')
            expect(q.locator('#used-state .history-view')).to_be_visible(timeout=45000)
            q.locator('.reset-history').click()
            expect(q.locator('#used-state .history-view')).to_have_count(0,timeout=25000)
            ok(role+' Questions navigation, reveal, persistence and reset passed')
        finally:
            q.close()
    manifest_checks(p, url, role, rev, version)
    check_classroom_updates(p, url, role)
    from compatibility import compare
    local = urlsplit(url).hostname in ('127.0.0.1', 'localhost', '::1')
    visual = p.context.new_page()
    try:
        visual.set_viewport_size({'width':1280,'height':960})
        compare(visual, url, role, course=not local)
        ok(role + ' rendered banner comparisons and installation links passed')
    finally:
        visual.close()
    if not local:
        check_finance_readings(p, url, role)
    if role == 'owner':
        check_further_mechanics(p, url, role)
        check_maths_challenges(p, url, role)
    ok(f'{role} live manifest, assets, textbook topics, mobile, marks, mixed and condensed print, restore passed')


def exam_checks(p, role, out, expected24):
    """Teacher-only exam paper (owner and staff): defaults, questions only, scheme only, timed paper."""
    import datetime
    import zoneinfo
    p.locator('#papers-exam summary').click()
    expect(p.locator('#class-open')).to_be_visible()
    expect(p.locator('#class-print')).to_contain_text('school-number barcode')
    expect(p.locator('#pupil-mode')).to_have_attribute('aria-pressed','false')
    if role == 'staff':
        p.locator('#class-open').click()
        expect(p.locator('#class-controls')).to_be_visible()
        assert p.locator('#exam-class option').evaluate_all(
            "options=>options.some(o=>o.value)&&options.every(o=>!o.value||/^(L6|U6)/i.test(o.value))")
        expect(p.locator('#class-note')).to_have_text('One unnamed paper.')
        year = p.locator('#papers-exam-year')
        for prefix in ('L6', 'U6', 'L6'):
            year.fill('Manual')
            option = p.locator('#exam-class option').evaluate_all(
                "(options,prefix)=>options.find(o=>o.value.toUpperCase().startsWith(prefix))?.value", prefix)
            assert option
            p.select_option('#exam-class', option)
            expect(year).to_have_value(prefix)
        p.click('#class-clear')
        p.locator('#class-open').click()
    if role == 'owner':
        year = p.locator('#papers-exam-year')
        bar = p.locator('#paper-classes')
        for prefix,index in [('L6',0),('L6',1),('U6',0),('L6',0)]:
            year.fill('Manual' if not index else '')
            bar.get_by_role('button',name=re.compile('^'+prefix,re.I)).nth(index).click()
            expect(year).to_have_value(prefix)
        bar.get_by_role('button',name='General',exact=True).click()
    # NAV-091: the exam draft is kept apart from the practice paper (it was first opened for the MADAS note above).
    expect(p.locator('#papers-status')).to_contain_text('Exam draft:')
    # Exam mode intentionally disables the ordinary practice generator. Select the
    # known marked paper via the question browser instead of bypassing that rule.
    expect(p.locator('#papers-generate')).to_be_disabled()
    if p.locator('#papers-clear').is_enabled():
        p.locator('#papers-clear').click()
    p.locator('#papers-browse').click()
    # Browsing loads asynchronously; do not mistake the loading state for
    # an absent question and skip the first page.
    expect(p.locator('[data-add]').first).to_be_visible(timeout=90000)
    for ident in expected24:
        while not p.locator(f'[data-add="{ident}"]').count():
            first = p.locator('[data-add]').first
            shown = first.get_attribute('data-add')
            expect(p.locator('#papers-next')).to_be_enabled()
            p.locator('#papers-next').click()
            expect(first).not_to_have_attribute('data-add', shown, timeout=90000)
        p.locator(f'[data-add="{ident}"]').click(timeout=90000)
    expect(p.locator('#papers-selected-count')).to_have_text(str(len(expected24)))
    p.locator('#papers-order input[value=paper]').click()
    assert p.locator('[data-remove]').evaluate_all('ns=>ns.map(n=>n.dataset.remove)') == expected24
    assert p.locator('input[name="papers-exam-content"]').evaluate_all('ns=>ns.map(n=>[n.value,n.checked])') == [['questions', True], ['scheme', False], ['both', False]]
    panel = p.locator('#papers-exam').inner_text()
    for gone in ('no solutions', 'is added automatically when any question comes from Mechanics', 'g = 9.8', 'Prints the paper above'):
        assert gone not in panel, gone
    assert p.locator('#papers-exam-instructions').input_value() == (
        'Calculators may be used and a formulae booklet is provided. Where specified, answers relying solely on technology will not receive credit.\n\n'
        'Give exact answers where requested and approximate numerical answers to three significant figures unless otherwise stated.\n\n'
        'Clearly label all answers, including those on additional paper, with the question number and part.')
    now = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/London'))
    suffix = 'th' if 11 <= now.day <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(now.day % 10, 'th')
    assert p.locator('#papers-exam-date').input_value() == f'{now:%A} {now.day}{suffix} {now:%B}'
    ok(f'{role} exam defaults and removed texts passed')
    p.locator('#papers-exam-year').fill('L6')
    p.locator('#papers-exam-title').fill('Further Maths Assessment 1')
    expect(p.locator('#papers-exam-summary')).to_have_text(re.compile(r'^9 questions · 75 marks · Time: 90 minutes \(\+23 minutes extra time\) · 1[0-9] pages per paper including cover \(estimated\)$'))
    controls=p.locator('.exam-move select')
    assert controls.count()==9 and all(value=='' for value in controls.evaluate_all('els=>els.map(e=>e.value)'))
    for i in range(9):
        controls.nth(i).select_option('2')
    expect(p.locator('#papers-exam-summary')).to_contain_text('19 pages per paper')

    def popup():
        with p.expect_popup() as event:
            p.locator('#papers-exam-print').click()
        ex = event.value
        ex.locator('body.not-ready, .print-toolbar button:enabled:text-is("Print / Save PDF")').wait_for(state='attached', timeout=140000)
        assert not ex.locator('body.not-ready, .print-errors').count(), ex.locator('.print-status').inner_text()
        return ex
    ex = popup()
    expect(ex.locator('.exam-title')).to_have_text('L6 Further Maths Assessment 1')
    expect(ex.locator('.exam-time')).to_have_text('Time: 90 minutes (+23 minutes extra time)')
    expect(ex.locator('.exam-marks-available')).to_have_text('Total marks available: 75')
    n = ex.locator('.exam-page').count()
    assert n >= 18 and n % 2 == 0, n
    assert ex.locator('.exam-page .page-footer').all_text_contents() == [f'Page {i} of {n}' for i in range(1, n + 1)]
    assert ex.locator('.exam-front-page .page-footer, .page-banner, .solutions-page, .print-solution').count() == 0
    assert ex.locator('.exam-page .exam-question').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]') == expected24
    assert ex.locator('.question-total').all_text_contents() == [f'(Total for Question {i} is {m} marks)' for i, m in enumerate([7, 8, 5, 6, 9, 14, 9, 7, 10], 1)]
    expect(ex.locator('.paper-total')).to_have_text('TOTAL FOR PAPER IS 75 MARKS')
    ys = ex.locator('.answer-rules').first.locator('.answer-line').evaluate_all('ns=>ns.map(n=>n.y1.baseVal.value)')
    assert all(abs(b - a - 8 / 25.4 * 96) < .01 for a, b in zip(ys, ys[1:])), ys
    assert ex.locator('.exam-course-map').count() == 0
    assert ex.locator('.exam-heading h2').first.inner_text() == 'Question 1'
    assert ex.locator('.exam-date sup').count() == 1 and ex.locator('.exam-scheme-page').count() == 0
    # PAP-074-3: no source, paper, series or ID anywhere on the front page or question pages.
    shown = ' '.join(ex.locator('.exam-front-page, .exam-page').all_inner_texts())
    for leak in ('Source', 'Edexcel', '9FM0', 'June 2024', 'exam/'):
        assert leak not in shown, leak
    ex.pdf(path=str(out / f'live-{role}-exam.pdf'), prefer_css_page_size=True)
    ex.close()
    ok(f'{role} teacher exam paper passed')
    p.locator('input[name="papers-exam-content"][value="scheme"]').check()
    ex = popup()
    assert ex.locator('.exam-front-page, .exam-page, .answer-lines').count() == 0
    s = ex.locator('.exam-scheme-page').count()
    assert s > 0
    assert ex.locator('.exam-scheme-page .page-footer').all_text_contents() == [f'Mark scheme page {i} of {s}' for i in range(1, s + 1)]
    assert ex.locator('.exam-scheme').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]') == expected24
    srcs = ex.locator('.exam-scheme img').evaluate_all('ns=>ns.map(n=>n.getAttribute("src"))')
    assert srcs and all('/edexcel-9fm0-02-2024-june/' in x and '-ms-' in x for x in srcs)
    # PAP-074-3: each scheme names its exact source and bank ID.
    sources = ex.locator('.exam-scheme-source').all_inner_texts()
    assert sources == [f'Source: Edexcel June 2024 9FM0/02 Q{q.rsplit("/q", 1)[1]} · ID {q}' for q in expected24], sources
    ex.pdf(path=str(out / f'live-{role}-scheme.pdf'), prefer_css_page_size=True)
    ex.close()
    ok(f'{role} mark scheme only passed')
    p.locator('input[name="papers-exam-content"][value="both"]').check()
    p.locator('#papers-past-paper').select_option('')
    p.locator('[data-exam-preset="60"]').click()
    p.locator('#papers-exam-generate').click()
    expect(p.locator('#papers-exam-target-report')).to_contain_text('Target 60 minutes met:', timeout=120000)
    m = re.search(r'(\d+) marks · Time: (\d+) minutes \(\+(\d+) minutes extra time\)', p.locator('#papers-exam-summary').inner_text())
    marks, minutes, extra = map(int, m.groups())
    assert abs(minutes - 60) <= 2 and minutes == marks * 6 // 5 and extra == int(minutes * .25 + .5), m.groups()
    diffs = p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r=>r.difficulty)')
    assert diffs[0] == 'easy' and diffs[-1] == 'difficult', diffs
    # PAP-074-2: timed generation uses only questions with an official mark scheme; the count is shown.
    assert set(p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r=>r.markScheme)')) == {'official'}
    pool = p.evaluate("[LUISA_PAPERS_BUILDER.pool().filter(r=>r.markScheme==='official'||r.markScheme==='source').length, LUISA_PAPERS_BUILDER.pool().length]")
    expect(p.locator('#papers-exam-eligible')).to_have_text(f'{pool[0]:,} of {pool[1]:,} questions in the chosen sources and topics have an eligible mark scheme and can go in an exam paper.')
    ex = popup()
    expect(ex.locator('.exam-time')).to_have_text(f'Time: {minutes} minutes (+{extra} minutes extra time)')
    expect(ex.locator('.paper-total')).to_have_text(f'TOTAL FOR PAPER IS {marks} MARKS')
    pages = ''.join(ex.locator('.print-page').evaluate_all('ns=>ns.map(n=>n.classList.contains("exam-scheme-page")?"s":n.classList.contains("exam-page")?"q":"f")'))
    assert re.fullmatch(r'fq+s+', pages), pages
    ids = p.evaluate('LUISA_PAPERS_BUILDER.snapshot().map(r=>r.id)')
    assert ex.locator('.exam-scheme').evaluate_all('ns=>[...new Set(ns.map(n=>n.dataset.questionId))]') == ids
    ex.pdf(path=str(out / f'live-{role}-timed.pdf'), prefer_css_page_size=True)
    ex.close()
    ok(f'{role} timed exam paper with mark scheme passed ({len(diffs)} questions, {marks} marks, {minutes} minutes)')
    # Exam style and practice are excluded from the teacher's exam sources.
    for source in ('practice', 'exam-style'):
        expect(p.locator('#papers-source-' + source)).to_be_disabled()
        expect(p.locator('#papers-source-' + source)).not_to_be_checked()
    assert not p.evaluate("LUISA_PAPERS_BUILDER.pool().some(r => ['practice','exam-style'].includes(r.bank))")
    p.locator('#papers-exam summary').click()
    ok(f'{role} practice and exam-style sources excluded from teacher exam mode')



def manifest_checks(p, url, role, rev, version):
    local = json.loads((ROOT / {'owner': 'dist', 'staff': 'dist-staff', 'student': 'dist-student'}[role] / 'build-manifest.json').read_text())
    response = live_get(p, url + 'build-manifest.json')
    if role == 'owner':
        assert response.ok
        manifest = response.json()
    else:
        assert response.status == 404
        directory = ada_tool.folder(rev)
        assert ada_tool.live_folder() == directory
        manifest = json.loads(private.remote('cat ' + directory + '/' + {'staff': 'staff', 'student': 'content'}[role] + '/build-manifest.json'))
    if DRY_RUN:  # local build of a working tree: it must be this build, but may be uncommitted
        assert (manifest['revision'], manifest['edition'], manifest['version']) == (local['revision'], role, version)
    else:
        assert (manifest['revision'], manifest['edition'], manifest['version'], manifest['dirty']) == (rev, role, version, False)
    paths = ['release.json', 'papers.html', 'papers.js', 'papers.css', 'paper-preview.html', 'papers-print.js', 'papers-print.css',
             'exam-catalogue.json', 'practice-catalogue.json', 'textbook-catalogue.json']
    paths += [path for path in local['files'] if path.startswith('content/exams/')]
    if role == 'owner':
        paths += ['development-progress.html', f'release-report-{version}.html']
    else:
        paths = ['papers.html', 'paper-preview.html', 'papers.js', 'papers-print.js', 'papers-print.css', 'exam-catalogue.json']
    for path in paths:
        res = live_get(p, url + path)
        assert res.ok, (path, res.status)
        assert local['files'][path]['sha256'] == manifest['files'][path]['sha256'], path
        if role == 'owner' or not path.endswith('.html'):
            assert hashlib.sha256(res.body()).hexdigest() == manifest['files'][path]['sha256'], path
        else:
            assert 'text/html' in res.headers.get('content-type', '')
            marker = {'papers.html': 'id="papers-main"', 'paper-preview.html': 'name="luisa-paper-preview"'}[path]
            assert marker in res.text(), path
        if role != 'owner':
            assert 'no-store' in res.headers.get('cache-control', '')
    if role == 'owner':
        import report
        page = live_get(p, url + f'release-report-{version}.html').text()
        errors = report.page_errors(page, version, (ROOT / 'HANDOFF.md').read_text())
        assert not errors, errors
        ok('owner published release report has exactly one correctly titled handoff')


def check_banner(page, role, parent):
    expect(page.locator('header .luisa-parent')).to_have_attribute('href', parent)
    expect(page.locator('header .luisa-chevron')).to_be_visible()
    signout = page.locator('header .luisa-signout')
    expect(signout).to_have_count(int(role != 'owner'))
    if role != 'owner':
        expect(signout).to_be_visible()
        assert signout.evaluate('(b) => Math.abs(window.innerWidth-b.getBoundingClientRect().right)<65')


def check_question_model(page, url, role):
    """Accept the rendered applet, not a working menu or the offline placeholder."""
    tasks = [('pure1-native-viewer.html?chapter=2&slide=39', 'x²+3x+4=0', 'Live')]
    if role in ('staff', 'owner'):
        tasks.append(('igcse/10-14/index.html?anchor=2:band0', 'Triangular prism', '3D'))
    for route, description, mode in tasks:
        page.goto(url + route, wait_until='domcontentloaded')
        expect(page.locator('#slide-select option').first).to_be_attached()
        tool = page.locator('a[href*="geogebra.org/classic"]').first
        expect(tool).to_have_attribute('aria-expanded', 'false')
        tool.press('ArrowDown')
        choice = page.locator('.luisa-model-menu button').first
        expect(choice).to_contain_text(description)
        before = page.locator('#slide-select').input_value()
        choice.click()
        panel = page.locator('dialog.luisa-construction iframe')
        if role != 'owner':
            expect(panel).to_have_attribute('src', 'https://luisa-geometry-lab.pages.dev/resources/models/')
            expect(panel).to_have_attribute('referrerpolicy', 'no-referrer')
        model = panel.content_frame
        expect(model.locator('#connection')).to_have_text('GeoGebra · ' + mode, timeout=35000)
        expect(model.locator('#gg')).to_be_visible()
        expect(model.locator('.luisa-session')).to_have_count(0)
        model.locator('#reveal').click()
        expect(model.locator('#answer strong').first).to_be_visible()
        if mode == '3D':
            expect(model.locator('#answer')).to_contain_text('1800 cm³')
            expect(model.locator('#answer')).to_contain_text('1200 cm²')
        model.locator('#reset').click()
        expect(model.locator('#answer')).to_be_empty()
        model.locator('#close').click()
        expect(panel).to_have_count(0)
        expect(page.locator('#slide-select')).to_have_value(before)
        ok(role + ' GeoGebra question model, reveal, reset and return passed for ' + description)


def check_question_parts_and_prize(page, url, role):
    route = url + 'pure1-native-viewer.html?chapter=2&slide='
    page.goto(route + '8', wait_until='domcontentloaded')
    tool = page.locator('a[href*="geogebra.org/classic"]').first
    expect(tool).to_have_attribute('aria-expanded', 'false')
    tool.click()
    choices = page.locator('.luisa-model-menu button')
    expect(choices).to_have_count(4)
    assert choices.evaluate_all('bs=>bs.map(b=>b.firstChild.textContent)') == [
        'Question 3i', 'Question 3h', 'Question 4', 'Question 5']
    expect(choices.nth(0)).to_contain_text('6x²-7=11x')
    expect(choices.nth(1)).to_contain_text('5x²-10x²=-7+x+x²')
    page.goto(route + '50', wait_until='domcontentloaded')
    prize = page.locator('.quiet-job-prize')
    expect(prize).to_be_visible()
    expect(page.locator('header.slide-toolbar')).to_have_count(1)
    expect(page.locator('#slide-number')).to_be_hidden()
    expect(page.locator('.luisa-signout')).to_have_count(int(role != 'owner'))
    if role != 'owner':
        name = page.locator('header.slide-toolbar .luisa-account')
        expect(name).to_be_visible()
        assert name.inner_text().strip()
        expect(page.locator('header.slide-toolbar .luisa-signout')).to_be_visible()
    assert prize.evaluate('e=>getComputedStyle(e).textDecorationStyle') == 'dotted'
    prize.click()
    expect(page.locator('#quiet-job canvas')).to_be_visible(timeout=20000)
    page.keyboard.press('Space')
    expect(page.locator('#quiet-job')).to_have_attribute('data-state', 'paused')
    page.mouse.move(80, 160)
    page.mouse.down()
    try:
        expect(page.locator('#quiet-job')).to_have_count(0, timeout=2500)
    finally:
        page.mouse.up()
    expect(prize).to_be_visible()
    ok(role + ' lesson banner, printed parts, prize, pause and hold to restore passed')


def check_classroom_updates(page, url, role):
    check_question_parts_and_prize(page, url, role)
    check_question_model(page, url, role)
    catalogue = json.loads((ROOT / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    for book, number in [('maths-pure-year-1', 14), ('maths-applied-year-2', 6), ('further-core-pure-2', 1)]:
        chapter = next(c for c in catalogue[book]['chapters'] if c['number'] == number)
        booklet = Path(chapter['booklet'])
        alias = booklet.with_name(f'chapter-{number:02}.pdf')
        deck = booklet.parent.parent / f'chapter-{number:02}.json'
        for path in (str(booklet), chapter['solutions'], str(alias), str(deck)):
            response = live_get(page, url + path)
            assert response.ok and response.body() == checked_artifact_bytes(role, path), path
    slide = 'teaching-lesson-viewer.html?book=further-core-pure-2&chapter=1&slide=60'
    response = page.goto(url + slide, wait_until='domcontentloaded')
    frame_url = 'https://www.geogebra.org/material/iframe/id/njaxwn74/'
    expect(page.locator('iframe.lesson-media-frame')).to_have_attribute('src', re.compile('^' + re.escape(frame_url) + 'width/900/height/600/'))
    expect(page.locator('a.lesson-media-link')).to_have_attribute('href', 'https://www.geogebra.org/m/nyj9vsad')
    if role in ('staff', 'student'):
        assert frame_url in response.headers['content-security-policy'], 'ADA must permit the slide 60 applet'
    ok(role + ' Complex Numbers slide 60 embeds the requested GeoGebra construction')
    for route, model in (
        ('v025-lesson-viewer.html?book=pure-year-2&chapter=6&slide=10', 'fcxb5Yne'),
        ('v027-lesson-viewer.html?book=pure-year-2&chapter=9&slide=3', 'VKXP98mU'),
        ('teaching-lesson-viewer.html?book=maths-pure-year-2&chapter=8&slide=5', 'haB4G2nc'),
    ):
        response = page.goto(url + route, wait_until='domcontentloaded')
        frame = 'https://www.geogebra.org/material/iframe/id/' + model + '/'
        expect(page.locator('.lesson-worksheet-dock iframe')).to_have_attribute('src', re.compile('^' + re.escape(frame)))
        if role in ('staff', 'student'):
            assert frame in response.headers['content-security-policy'].split(';')[0].split(), route
    ok(role + ' reviewed Pearson frames on all three restricted teaching routes')
    page.goto(url + 'pirate-game.html')
    check_banner(page, role, 'extensions.html')
    expect(page.locator('#luisa-picker-toggle')).to_have_count(0)
    if role != 'owner':
        expect(page.locator('.luisa-account')).to_be_visible()
    page.keyboard.press('Space')
    expect(page.locator('#next-number')).to_have_text('2')
    page.keyboard.press('Backspace')
    expect(page.locator('#next-number')).to_have_text('1')
    expect(page.locator('header #undo')).to_be_disabled()
    page.locator('[data-cell="48"]').click()
    expect(page.locator('header #next-number')).to_have_text('2')
    page.locator('header #undo').click()
    expect(page.locator('header #next-number')).to_have_text('1')
    for path in ('slide-ink-geometry.js', 'slide-ink.js'):
        response = live_get(page, url + path)
        assert response.ok and response.body() == checked_artifact_bytes(role, path), path
    ok(role + ' Pirate Game banner, teaching ink and six booklets, three booklet aliases and three lesson decks verified')


def check_moments(page, url, role):
    evidence = json.loads((ROOT / 'docs/evidence/v108-moments.json').read_text())
    for record in evidence['pdfs']:
        response = live_get(page, url + record['path'])
        assert response.ok and hashlib.sha256(response.body()).hexdigest() == record['after'], record['path']
    deck = 'resources/teaching/v003/applied-year-2/chapter-04.json'
    response = live_get(page, url + deck)
    assert response.ok and response.body() == checked_artifact_bytes(role, deck), deck
    page.goto(url + 'teaching-lesson-viewer.html?book=maths-applied-year-2&chapter=4&slide=28')
    expect(page.locator('#slide-select option')).to_have_count(evidence['slides'])
    expect(page.locator('#lesson-title')).to_have_text('Exercise 4C · page 79')
    for number, keys in ((14, list("abcdef")), (25, list("abcd")), (28, list("abc")),
                         (35, list("abc")), (44, list("ab")), (22, list("ab")),
                         (24, list("ab")), (33, list("ab")), (42, ["ai", "aii", "b"])):
        page.locator('#slide-select').select_option(index=number - 1)
        for key in reversed(keys):
            page.locator('#reset').click()
            control = 'part-' + key
            page.locator(f'[data-shape="{control}"]').click()
            for candidate in keys:
                answer = page.locator(f'[data-answer-for="part-{candidate}"]').first
                if candidate == key:
                    expect(answer).to_be_visible()
                else:
                    expect(answer).to_be_hidden()
        page.locator('#reset').click()
        if number == 22:
            # Draw the forces before resolving and taking moments in parts (a) and (b).
            page.locator('#next-step').click()
            expect(page.locator('[data-shape="force-arrows"]')).to_be_visible()
            expect(page.locator('[data-answer-for="part-a"]').first).to_be_hidden()
        for key in keys:
            page.locator('#next-step').click()
            expect(page.locator(f'[data-answer-for="part-{key}"]').first).to_be_visible()
    for number in (8, 14, 19, 25, 26, 27, 28, 30, 34, 35, 44):
        page.locator('#slide-select').select_option(index=number - 1)
        rows = page.locator('.matched-row')
        assert rows.count() >= 2
        assert rows.evaluate_all("""rows => rows.every(row => {
          const prompt = row.querySelector('.matched-question').getBoundingClientRect();
          const answer = row.querySelector('.matched-answer').getBoundingClientRect();
          return row.closest('.matched-cards')
            ? Math.abs(prompt.left - answer.left) < 2 && prompt.bottom <= answer.top
            : Math.abs(prompt.top - answer.top) < 2;
        })"""), f"Question and answer alignment on slide {number}"
    page.locator('#slide-select').select_option(index=21)
    expect(page.locator('[data-shape="key"]')).to_contain_text('centre of mass')
    expect(page.locator('[data-shape="key"]')).to_contain_text('pivot')
    for number in (5, 21, 22, 39, 40):
        page.locator('#slide-select').select_option(index=number - 1)
        arrows = page.locator('[data-shape="force-arrows"]')
        expect(arrows).to_be_hidden()
        page.locator('[data-shape="forces"]').click()
        expect(arrows).to_be_visible()
        page.locator('#reset').click()
        expect(arrows).to_be_hidden()
    ok(f'{role} Moments lesson, multipart reveal order and both booklet fingerprints verified')


def check_maths_challenges(page, url, role):
    main_url = url
    page.goto(url + 'extensions.html')
    entry = page.locator('a[href$="maths-challenges/index.html"]')
    if role == 'owner':
        origin = json.loads((ROOT / 'release.json').read_text()).get('challengesOrigin')
        if not origin:
            assert entry.count() == 0
            ok('Owner Maths Challenges listing passed')
            return
        assert entry.get_attribute('href') == origin + '/maths-challenges/index.html'
        url = origin + '/'
        if urlsplit(main_url).hostname in ('localhost', '127.0.0.1', '::1'):
            preview = os.environ.get('LUISA_CHALLENGES_PREVIEW_URL', '').rstrip('/')
            if urlsplit(preview).hostname not in ('localhost', '127.0.0.1', '::1'):
                raise ValueError('Set LUISA_CHALLENGES_PREVIEW_URL to the local staged activity server')
            destination = 'maths-challenges/index.html'
            page.route(url + destination, lambda r: r.fulfill(status=302, headers={'Location': preview + '/' + destination}), times=1)
            url = preview + '/'
    entry.click()
    check_banner(page, role, '../extensions.html')
    expect(page.locator('a[href="practice.html"]')).to_be_visible()
    assert page.locator('a[href="training.html"]').count() == int(role in ('staff', 'owner'))
    if role in ('staff', 'owner'):
        page.locator('a[href="training.html"]').click()
        check_banner(page, role, 'index.html')
        page.locator('#sheets a.present').first.click()
        check_banner(page, role, 'training.html')
        expect(page.locator('#left')).not_to_be_empty()
        page.keyboard.press('ArrowRight')
        expect(page.locator('#right')).not_to_be_empty()
        page.goto(url + 'maths-challenges/index.html')
    page.locator('a[href="practice.html"]').click()
    check_banner(page, role, 'index.html')
    expect(page.locator('#card')).not_to_be_empty()
    page.locator('#tab-papers').click()
    table = page.locator('#grid')
    for column in ('Paper', 'Solutions'):
        index = table.locator('thead th').all_text_contents().index(column) + 1
        link = table.locator(f'tbody td:nth-child({index}) a').first.evaluate('(a) => a.href')
        pdf = live_get(page, link)
        assert pdf.status == 200 and pdf.body().startswith(b'%PDF')
        assert 'no-store' in pdf.headers['cache-control']
    table.locator('a.present').first.click()
    check_banner(page, role, 'practice.html#papers')
    expect(page.locator('#left img').first).to_be_visible()
    assert page.locator('#left img').first.evaluate('(img) => img.decode().then(() => img.naturalWidth > 0)')
    for name in ('practice.js', 'papers-data.js', 'training.js'):
        response = live_get(page, url + 'maths-challenges/' + name)
        expected = 404 if role == 'student' and name == 'training.js' else 200
        assert response.status == expected
        if expected == 200:
            assert 'javascript' in response.headers['content-type']
        assert 'no-store' in response.headers['cache-control']
    page.goto(url + 'maths-challenges/index.html')
    if role == 'owner' and urlsplit(main_url).hostname in ('localhost', '127.0.0.1', '::1'):
        public_site = json.loads((ROOT / 'release.json').read_text())['publicBaseUrl'].rstrip('/')
        def preview_return(route):
            response = route.fetch(max_redirects=0)
            assert response.status == 302
            assert response.headers['location'] in (public_site + '/extensions.html', public_site + '/extensions')
            route.fulfill(status=302, headers={'Location': main_url + 'extensions.html'})
        page.route(url + 'extensions.html', preview_return, times=1)
    page.locator('a[href="../extensions.html"]').click()
    expect(page).to_have_url(re.compile(re.escape(main_url) + r'extensions(?:\.html)?/?$'))
    expect(page.locator('a[href$="maths-challenges/index.html"]')).to_be_visible()
    ok(f'{role} Maths Challenges access passed')


def check_finance_readings(page, base, role):
    """Verify the online pack independently of the main manifest."""
    from urllib.parse import urljoin
    from ada import finance_inventory
    prefix = 'resources/teaching/v003/quant-finance/'
    files = finance_inventory(private.state_dir() / 'school-resources')['quant-finance']
    ids = ['t00-l1'] + [f't{i:02}-l{j}' for i in range(1, 21) for j in (1, 2, 3)]
    teacher = role in ('staff', 'owner')
    course = page.context.new_page()
    try:
        course.goto(base + 'quantitative-finance.html')
        course.locator('a.finance-course').click()
        expect(course.locator('.lesson')).to_have_count(len(ids))
        rows = course.locator('.lesson')
        expect(rows.locator('[data-resource=summary],[data-resource=chapter]')).to_have_count(0)
        expect(rows.locator('[data-resource=reading]')).to_have_text(['Lesson reading'] * len(ids))
        for i, lesson in enumerate(ids):
            row = rows.nth(i)
            path = f'lesson-pdf/{lesson}-reading.pdf'
            practice = f'teacher/{lesson}-practice-teacher.pdf' if teacher else f'lesson-pdf/{lesson}-practice.pdf'
            expect(row.locator('[data-resource=practice]')).to_have_attribute('href', practice)
            expect(row.locator('[data-resource=reading]')).to_have_attribute('href', path)
            resource = base + prefix + path
            response = live_get(course, resource, max_redirects=0)
            assert response.status == 200 and 'no-store' in response.headers['cache-control']
            assert response.headers['content-type'].startswith('application/pdf')
            assert hashlib.sha256(response.body()).hexdigest() == files[path]
            response.dispose()
            if i in (0, 1, 2, 59, 60):
                target = urljoin(course.url, row.locator('[data-resource=slides]').get_attribute('href'))
                assert target.startswith(base)
                slides = page.context.new_page()
                try:
                    slides.goto(target)
                    expect(slides.locator('.embedded-teaching-activity')).to_be_visible()
                    slides.locator('details.resources summary').click()
                    link = slides.locator('#book-pdf')
                    expect(link).to_be_visible()
                    expect(link).to_have_text('Lesson reading')
                    assert link.evaluate('a => a.href') == resource
                finally:
                    slides.close()
        for path in ('lesson-pdf/t00-l1-summary.pdf', 'teacher/t01-l1-chapter.pdf', 'textbook/chapter-01.pdf'):
            assert live_get(course, base + prefix + path, max_redirects=0).status == 404
        for path in ('teacher/t00-l1-practice-teacher.pdf', 'teacher/t20-l3-practice-teacher.pdf', 'resources-teacher.json'):
            assert live_get(course, base + prefix + path, max_redirects=0).status == (200 if teacher else 404)
        if role != 'owner':
            guest = page.context.browser.new_context(service_workers='block')
            try:
                assert guest.request.get(base + prefix + 'lesson-pdf/t00-l1-reading.pdf', max_redirects=0).status == 302
            finally:
                guest.close()
    finally:
        course.close()
    ok(role + ' Finance 61 reading files, slide links, retired links and practice permissions passed')



def check_further_mechanics(page, url, role):
    prefix = 'resources/teaching/v003/further-mechanics-1/'
    fingerprints = json.loads((ROOT / 'docs/evidence/further-mechanics-1.json').read_text())['files']
    page.goto(url + 'teaching-chapters.html#further-mechanics-1')
    book = page.locator('article#further-mechanics-1')
    expect(book.locator('h3')).to_have_count(5)
    for label in ('Teaching slides', 'Student booklet', 'Solutions'):
        expect(book.get_by_role('link', name=label, exact=True)).to_have_count(5)
    expect(book.get_by_role('link', name='Book chapter', exact=True)).to_have_count(5 if role == 'staff' else int(role == 'owner'))
    for n in range(1, 6):
        for category in ('booklets', 'solutions', 'textbook'):
            path = f'{category}/chapter-{n:02}.pdf'
            response = live_get(page, url + prefix + path)
            if category == 'textbook' and role != 'staff' and (role != 'owner' or n != 4):
                # Pages may serve its HTML fallback for an absent route.
                assert response.status == 404 or (role == 'owner' and not response.body().startswith(b'%PDF-'))
            else:
                assert response.ok and hashlib.sha256(response.body()).hexdigest() == fingerprints[path], path
        response = live_get(page, url + prefix + f'chapter-{n:02}.json')
        assert response.ok and hashlib.sha256(response.body()).hexdigest() == fingerprints[f'chapter-{n:02}.json']
    book.get_by_role('link', name='Teaching slides', exact=True).first.click()
    page.locator('#slide-select').select_option(index=1)
    photos = page.locator('.lesson-photo .lesson-picture-crop img')
    expect(photos).to_have_count(4)
    for photo in photos.all():
        expect(photo).to_be_visible()
        assert photo.evaluate('async image => { await image.decode(); return image.naturalWidth > 0 }')
    page.locator('#slide-select').select_option(index=8)
    expect(page.locator('#lesson-title')).to_have_text('Exercise 1A · page 4')
    prompt = page.locator('[data-shape="prompt"]')
    solution = page.locator('[data-shape="work-0"]')
    expect(prompt).to_contain_text('[3 marks]')
    expect(solution).to_be_hidden()
    page.get_by_role('button', name='Solution', exact=True).click()
    expect(solution).to_be_visible()
    expect(prompt).to_be_visible()
    expect(solution).to_contain_text('[M1]')
    expect(solution).to_contain_text('[A1]')
    expect(page.locator('[data-shape="working-next"]')).to_have_count(0)
    page.locator('#reset').click()
    expect(solution).to_be_hidden()
    page.goto(url + 'teaching-chapters.html#further-mechanics-1')
    book.get_by_role('link', name='Teaching slides', exact=True).last.click()
    expect(page.locator('#lesson-title')).to_have_text('Elastic collisions in two dimensions')
    page.locator('#next').click()
    expect(page.locator('#slide-content .source-slide[data-source-slide="2"]')).to_be_visible()
    page.goto(url + 'teaching-chapters.html')
    viewer = url + 'teaching-lesson-viewer.html?book='
    page.goto(viewer + 'further-mechanics-1&chapter=2&slide=11')
    expect(page.locator('#lesson-title')).to_have_text('Gravitational potential energy and speed')
    buttons = page.locator('#slide-content [role="button"]')
    expect(buttons.first).to_have_attribute('aria-label', 'Solution (a)')
    buttons.first.click()
    expect(page.locator('[data-shape="c1-0"]')).to_be_visible()
    expect(page.locator('[data-shape="c1-1"]')).to_be_hidden()
    for chapter, number in [(1, 25), (2, 31)]:
        page.goto(viewer + f'further-mechanics-1&chapter={chapter}&slide={number}')
        expect(page.locator('#lesson-title')).to_have_text('Exam style question')
        expect(page.locator('#lesson-exam-title')).to_have_count(0)
        page.get_by_role('button', name='Solution', exact=True).click()
        assert not re.search(r'\[\d+ marks?\]', page.locator('#slide-content').inner_text())
    page.goto(viewer + 'further-mechanics-1&chapter=2&slide=30')
    expect(page.locator('#lesson-title')).to_have_text('Power and driving force')
    expect(page.locator('[data-shape="action-0-1"]')).to_be_visible()
    for step in ['action-0-1', 'action-1-0', 'action-1-1']:
        answer = page.locator(f'[data-answer-for="{step}"]').first
        expect(answer).to_be_hidden()
        page.locator('#next-step').click()
        expect(answer).to_be_visible()
    page.locator('#reset').click()
    expect(page.locator('[data-answer-for="action-0-1"]').first).to_be_hidden()
    page.goto(viewer + 'further-mechanics-1&chapter=2&slide=39')
    prompt = page.locator('.exercise-question')
    expect(prompt.locator('[data-math="P=Fv"]')).to_be_visible()
    expect(prompt).to_contain_text('to find the driving force in terms of')
    assert not prompt.locator('[data-math*="driving force"]').count()
    for example in ('further-core-pure-1&chapter=3&slide=21', 'further-core-pure-2&chapter=1&slide=19'):
        page.goto(viewer + example)
        expect(page.locator('#lesson-title')).to_have_text('Exam style question')
        expect(page.locator('#lesson-exam-title')).to_have_count(0)
    page.goto(viewer + 'further-core-pure-2&chapter=1&slide=30')
    expansion = page.get_by_role('button', name='Expansion of (cos θ + i sin θ)⁶', exact=True)
    expect(page.locator('[data-shape="native-2"]')).to_be_hidden()
    expansion.click()
    expect(page.locator('[data-shape="native-2"]')).to_be_visible()
    page.locator('#slide-select').select_option(index=30)
    prompt = page.locator('[data-shape="native-1"]')
    expect(prompt.locator('.luisa-lettered-part')).to_have_count(2)
    for part, marks in [(2, 5), (3, 6)]:
        expect(prompt).to_contain_text(f'[{marks} marks]')
        page.locator(f'[data-shape="answer-native-{part}"]').click()
        working = page.locator(f'[data-shape="native-{part}"]')
        expect(working).to_be_visible()
        assert len(re.findall(r'\[[BMA]1\]', working.inner_text())) == marks
    page.goto(viewer + 'further-mechanics-1&chapter=4&slide=32')
    expect(page.locator('#slide-content')).to_contain_text('Diagram conventions')
    expect(page.locator('#slide-content')).not_to_contain_text('My diagram conventions')
    page.goto(viewer + 'further-mechanics-1&chapter=4&slide=41')
    video = page.locator('iframe[title="Why do colliding blocks compute pi?"]')
    expect(video).to_be_visible()
    expect(video).to_have_attribute('src', 'https://www.youtube-nocookie.com/embed/6dTyOl1fmDo')
    player = page.frame_locator('iframe[title="Why do colliding blocks compute pi?"]')
    player.get_by_role('button', name=re.compile('Play', re.I)).first.wait_for(timeout=25000)
    video.click()
    player.locator('video').first.evaluate('''media => new Promise((resolve, reject) => {
        const deadline = setTimeout(() => reject(Error('Collision video did not play')), 25000);
        function advanced() {
            if (media.currentTime <= 0 || media.paused) return;
            clearTimeout(deadline);
            media.removeEventListener('timeupdate', advanced);
            resolve();
        }
        media.addEventListener('timeupdate', advanced);
        advanced();
    })''')
    check_further_statistics(page, url, role)
    check_moments(page, url, role)
    page.goto(url + 'teaching-chapters.html')
    ok(role + ' Further Mechanics 1 slides, handouts, solutions and direct-access permissions')


def check_further_statistics(page, url, role):
    prefix = 'resources/teaching/v003/further-statistics-1/'
    manifest = json.loads((ROOT / 'docs/evidence/further-statistics-1.json').read_text())
    page.goto(url + 'teaching-chapters.html#further-statistics-1')
    course = page.locator('article#further-statistics-1')
    for label in ('Teaching slides', 'Student booklet', 'Solutions', 'Book chapter'):
        count = 0 if label == 'Book chapter' and role == 'student' else 8
        expect(course.get_by_role('link', name=label, exact=True)).to_have_count(count)
    for chapter in manifest['chapters']:
        number = chapter['number']
        for category in ('booklets', 'solutions', 'textbook'):
            name = f'{category}/chapter-{number:02}.pdf'
            response = live_get(page, url + prefix + name)
            if role == 'student' and category == 'textbook':
                assert response.status == 404, name
            else:
                assert response.ok and response.body().startswith(b'%PDF-'), name
                assert hashlib.sha256(response.body()).hexdigest() == manifest['files'][name], name
        page.goto(url + f'teaching-lesson-viewer.html?book=further-statistics-1&chapter={number}&slide={chapter["firstExercise"]}')
        controls = chapter['firstExerciseControls']
        bodies = [page.locator(f'[data-shape="{body}"]') for _, body in controls]
        for body in bodies:
            expect(body).to_be_hidden()
        # Start at the end to check that selecting a later part works from Reset.
        for index in reversed(range(len(controls))):
            control, _ = controls[index]
            page.locator(f'button[data-shape="{control}"]').click()
            expect(bodies[index]).to_be_visible()
            expect(page.locator('[data-shape="prompt"]')).to_be_visible()
            for sibling, body in enumerate(bodies):
                if sibling != index:
                    expect(body).to_be_hidden()
            page.locator('#reset').click()
            expect(bodies[index]).to_be_hidden()
    ok(role + ' Further Statistics 1 chapter files and exercise reveals')


def ada_fixture(script):
    """Run a short script against the ADA account database on the server (private paths come from WORKSPACE)."""
    db = private.layout('dataDir') + '/accounts.sqlite'
    head = f"import sqlite3\nfrom argon2 import PasswordHasher\nc=sqlite3.connect({db!r});c.execute('pragma foreign_keys=on')\n"
    return private.remote(private.layout('runtimePython') + ' -', (head + script).encode())


def remove_qa_accounts(pending):
    """Delete only the temporary QA identities this tool created (recorded privately in the work folder)."""
    if not pending.exists():
        return
    made = json.loads(pending.read_text())
    staff, pupil, proof = made['staff'], made['pupil'], made['proof']
    # Pre-commit interruption or identity reuse must never delete a real account.
    result = ada_fixture(f"""import hashlib
c.execute('begin immediate')
for table, directory, key, ident in [('accounts','student_directory','school_number',{pupil!r}),
                                    ('staff_accounts','teacher_directory','username',{staff!r})]:
    row = c.execute(f'select password_hash,first_name from {{table}} left join {{directory}} using({{key}}) where {{key}}=?',(ident,)).fetchone()
    if row is None: continue
    if row[1]!='LUISA TEST' or hashlib.sha256((row[0] or '').encode()).hexdigest()!={proof!r}:
        raise SystemExit('QA identity ownership could not be verified. Inspect privately.')
    c.execute(f'delete from {{table}} where {{key}}=?',(ident,))
    for name in (table,directory,'sessions'):
        field = 'staff_username' if name=='sessions' and key=='username' else key
        if c.execute(f'select 1 from {{name}} where {{field}}=?',(ident,)).fetchone():
            raise SystemExit('QA identity cleanup incomplete')
c.commit()
print('verified')""").strip()
    if result != b'verified':
        raise SystemExit('Could not verify fixture cleanup')
    pending.unlink()
    print('temporary QA accounts removed', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('target', choices=['owner', 'ada', 'ada-cleanup'])
    parser.add_argument('--url', help='owner edition URL (default: release.json publicBaseUrl); a local server URL for a dry run')
    parser.add_argument('--papers', help='comma-separated paper ids to exercise in depth')
    parser.add_argument('--channel', default=os.environ.get('LUISA_BROWSER_CHANNEL') or 'chromium', help='Playwright browser channel (chrome, or chromium for the bundled browser)')
    args = parser.parse_args()
    global DRY_RUN
    DRY_RUN = bool(args.url)
    release = json.loads((ROOT / 'release.json').read_text())
    version = release['version']
    rev = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    out = private.work_dir(version)
    qa_papers = args.papers.split(',') if args.papers else default_qa_papers()
    if args.target == 'ada-cleanup':  # after an interrupted ADA run
        remove_qa_accounts(out / 'ada-qa-accounts.json')
        return
    with sync_playwright() as w:
        browser = w.chromium.launch(channel=None if args.channel == 'chromium' else args.channel, args=['--disable-http2', '--disable-quic'])
        totals = local_totals(browser)
        if args.target == 'owner':
            url = (args.url or release['publicBaseUrl']).rstrip('/') + '/'
            c = browser.new_context(service_workers='block', viewport={'width': 1440, 'height': 1000})
            paper(c.new_page(), url, 'owner', totals, qa_papers, out, rev, version)
        else:
            url = private.get('ada.url').rstrip('/') + '/'
            pw = secrets.token_urlsafe(24)
            pending = out / 'ada-qa-accounts.json'
            if pending.exists():
                raise SystemExit('Temporary QA accounts from an earlier run still exist; run: qa_live.py ada-cleanup')
            for _ in range(20):  # identities that do not exist yet; created together in one transaction
                staff, pupil = 'qa' + secrets.token_hex(5), '0' + str(secrets.randbelow(10000)).zfill(4)
                from argon2 import PasswordHasher
                h = PasswordHasher().hash(pw)
                with pending.open('x') as record:
                    os.chmod(pending, 0o600)
                    json.dump(dict(staff=staff, pupil=pupil, proof=hashlib.sha256(h.encode()).hexdigest()), record)
                try:
                    created = ada_fixture(f"""c.execute('begin immediate')
staff,pupil,h={staff!r},{pupil!r},{h!r}
if (c.execute('select 1 from staff_accounts where username=? collate nocase',(staff,)).fetchone()
    or c.execute('select 1 from accounts where school_number=?',(pupil,)).fetchone()
    or c.execute('select 1 from picker_pupils where number=?',(pupil,)).fetchone()
    or c.execute('select 1 from pupil_preview_logins where username=? collate nocase',(staff,)).fetchone()
    or any(staff.casefold() in teachers.casefold() for teachers, in c.execute('select teachers from picker_classes'))):
    print('taken')
    raise SystemExit
c.execute('insert into staff_accounts(username,password_hash,force_change)values(?,?,0)',(staff,h))
c.execute('insert into accounts(school_number,password_hash)values(?,?)',(pupil,h))
c.execute('insert into teacher_directory(username,first_name)values(?,?)',(staff,'LUISA TEST'))
c.execute('insert into student_directory(school_number,first_name)values(?,?)',(pupil,'LUISA TEST'))
c.commit()
print('created')""").strip()
                except BaseException:
                    remove_qa_accounts(pending)
                    raise
                if created == b'created':
                    break
                if created != b'taken':
                    remove_qa_accounts(pending)
                    raise SystemExit('Unexpected fixture response')
                pending.unlink()
            else:
                raise SystemExit('Could not find unused temporary QA identities')
            try:
                for role, ident in [('student', pupil + '@' + private.get('ada.pupilEmailDomain')), ('staff', staff)]:
                    c = browser.new_context(service_workers='block', viewport={'width': 1440, 'height': 1000})
                    p = c.new_page()
                    p.goto(url + 'login')
                    p.locator('[name=email]').fill(ident)
                    p.locator('[name=password]').fill(pw)
                    p.locator('button[type=submit],button').first.click()
                    expect(p).not_to_have_url(re.compile(r'/login'))
                    paper(p, url, role, totals, qa_papers, out, rev, version)
                    p.goto(url + '#year9')
                    check_schemes(p, url, role)
                    check_maths_challenges(p, url, role)
                    check_further_mechanics(p, url, role)
                    p.locator('.luisa-signout').click()
                    expect(p).to_have_url(url + 'login')
                    assert live_get(p, url + 'papers.js', max_redirects=0).status == 302
                    c.close()
                guest = browser.new_context().new_page()
                for path in ['igcse/rev-01/index.html', 'igcse/rev-13/worked.pdf', 'igcse/fm-10-7/index.html', 'igcse/fm-11-36/worked.pdf', 'igcse/10-7/index.html', 'igcse/9-28/worked.pdf', 'maths-challenges/practice.html', 'maths-challenges/training.js', 'resources/teaching/v003/further-mechanics-1/textbook/chapter-01.pdf', 'resources/teaching/v003/further-mechanics-1/chapter-01.json', 'papers.html', 'papers.js', 'exam-catalogue.json', 'content/exams/edexcel-9ma0-01-2025-june.json',
                             'resources/exams/edexcel-9ma0-01-2025-june/q07-figure.svg', 'content/exams/edexcel-9fm0-02-2024-june.json']:
                    assert live_get(guest, url + path, max_redirects=0).status == 302, path
                assert live_get(guest, url + 'admin', max_redirects=0).status in (302, 403)
                ok('ada signed-out guests are redirected from Papers and exam assets')
            finally:
                remove_qa_accounts(pending)
        browser.close()
    target = 'owner' if args.target == 'owner' and not args.url else ('dry-run' if args.url else 'ada')
    (out / f'qa-{target}.json').write_text(json.dumps({'revision': rev, 'version': version, 'papers': qa_papers, 'passed': PASSED}, indent=1))
    print(json.dumps({'event': 'qa_pass', 'target': target, 'checks': len(PASSED)}))


if __name__ == '__main__':
    main()
