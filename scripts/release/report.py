#!/usr/bin/env python3
"""Build and check the Luisa release report (OPS-069, OPS-070).

The report exists in three forms: the website page (development-progress.html, copied to
release-report-<version>.html), a plain-text body and an HTML email body. Every form carries
exactly one handoff: the whole of HANDOFF.md, under the heading "Luisa v<version> handoff",
where <version> comes from release.json. HANDOFF.md must start its release block with the marker
<!-- LUISA-REPORT-HANDOFF v<version> --> for the same version.

Usage:
  python3 scripts/release/report.py build            # rewrite development-progress.html and release-report-<v>.html
  python3 scripts/release/report.py check            # check both pages (also run by the gate)
  python3 scripts/release/report.py email --revision <sha> --out <dir>   # write report.txt and report.html for SMTP
"""
import argparse
import hashlib
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parents[2]
REPOSITORY = 'https://github.com/vyr66mbzmh-debug/Luisa'
MARKER = re.compile(r'<!-- LUISA-REPORT-HANDOFF v(\d+\.\d+) -->')
SECTION = re.compile(r'<!-- LUISA-FULL-HANDOFF v[^>]*-->\s*<section id="release-handoff">.*?</section>', re.S)
LEGACY_SECTION = re.compile(r'<!-- LUISA-FULL-HANDOFF v[^>]*-->\s*<section id="release-handoff">.*</pre>', re.S)
STATUS_STYLE = [('status-complete', '#dff2df'), ('status-progress', '#fff0c2'), ('status-not-started', '#f8dddd')]


def version(root=ROOT):
    return json.loads((root / 'release.json').read_text())['version']


def handoff_markdown(root=ROOT):
    return (root / 'HANDOFF.md').read_text()


def heading(v):
    return f'Luisa v{v} handoff'


def handoff_section(v, markdown):
    return (f'<!-- LUISA-FULL-HANDOFF v{v} --><section id="release-handoff"><h2>{heading(v)}</h2>'
            f'<pre style="white-space:pre-wrap">{html.escape(markdown.rstrip(chr(10)), quote=False)}</pre></section>')


def intro(root, v):
    history = json.loads((root / 'version-history.json').read_text())
    entry = next(r for r in history['releases'] if r['version'] == v)
    paragraphs = entry.get('reportIntro') or entry['changes'][:2]
    out = [f'<p>{html.escape(p, quote=False)}</p>' for p in paragraphs]
    links = ['<a href="./version-history.html">version history</a>']
    if entry.get('issue'):
        links.append(f'<a href="{REPOSITORY}/issues/{entry["issue"]}">implementation and release evidence</a>')
    reqs = entry.get('requirements') or []
    named = ('Requirements ' + ', '.join(f'<strong>{html.escape(r)}</strong>' for r in reqs) + '. ') if reqs else ''
    out.append(f'<p>{named}See {" and ".join(links)}.</p>')
    return out


def viewer_dependencies(root, viewer):
    """Include locally served fonts, character maps and worker code with the renderer."""
    paths = ['app-navigation.js', 'courses/course-header.css', 'courses/access.js', 'courses/index.html',
             'courses/app.js', 'courses/style.css', 'courses/schemes.js', 'courses/igcse-topics.js',
             'student_server/igcse.py', 'student_server/app.py', 'scripts/luisa.py']
    if viewer == 'pdf':
        paths += ['document-viewer.js', 'document-viewer.css', 'document-viewer.html',
                  'offline-register.js', 'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js']
        folders = ['vendor/pdfjs/cmaps', 'vendor/pdfjs/standard_fonts', 'vendor/pdfjs/wasm']
    else:
        paths += ['scripts/owner-wheel.js', 'student_server/randomiser-client.js',
                  'slide-ink.js', 'slide-ink-geometry.js', 'slide-ink.css', 'slide-toolbar.css']
        folders = ['vendor/fonts', 'resources/models']
        paths += ['vendor/katex.min.js', 'vendor/katex.min.css']
        if viewer == 'revision':
            paths += ['igcse/rev-01/viewer.js', 'igcse/rev-01/viewer.css', 'igcse/rev-01/search.js']
        if viewer == 'line':
            paths += [str(x.relative_to(root)) for x in sorted((root/'igcse/9-28').glob('*'))
                      if x.suffix in ('.js', '.css', '.png', '.svg')]
        if viewer == 'studio':
            paths += ['courses/studio.js', 'courses/studio.css']
    for folder in folders:
        assets = [str(x.relative_to(root)) for x in sorted((root/folder).rglob('*'))
                  if x.is_file() and not x.name.startswith('.') and not x.name.startswith('LICENSE')]
        if not assets:
            return None
        paths += assets
    digest = hashlib.sha256()
    for name in paths:
        file = root / name
        if not file.is_file() or not file.stat().st_size:
            return None
        digest.update(name.encode() + b'\x00' + hashlib.sha256(file.read_bytes()).digest())
    return digest.digest()


def resource_digest(root, resource, kind, dependencies=None):
    """Share dependency hashes within one report build only."""
    name = resource[kind]
    viewer = 'pdf'
    if kind == 'slides':
        viewer = ('line' if name.startswith('igcse/9-28/') else
                  'revision' if name.startswith('igcse/rev-') else 'studio')
    if dependencies is None:
        dependencies = {}
    if viewer not in dependencies:
        dependencies[viewer] = viewer_dependencies(root, viewer)
    file = root / name
    if not dependencies[viewer] or not file.is_file() or not file.stat().st_size:
        return None
    return hashlib.sha256(dependencies[viewer] + name.encode() + b'\x00' +
                          hashlib.sha256(file.read_bytes()).digest()).hexdigest()


def resource_status(digest, record):
    if not digest or record.get('defect'):
        return 'Incomplete', '#f8dddd'
    if (record.get('sha256') == digest and re.fullmatch(r'\d{4}-\d\d-\d\d', record.get('date', ''))
            and all(record.get('checks', {}).get(c) is True for c in
                    ('content', 'maths', 'rendering', 'interaction', 'access', 'print'))
            and record.get('evidence')):
        return 'Complete and audited', '#d6efdf'
    return 'Complete, unchecked', '#ffeab5'


def course_tables(root):
    def data(name):
        return json.loads((root/'courses'/name).read_text().split('=', 1)[1].strip().removesuffix(';'))
    courses = data('schemes.js')
    topics = data('igcse-topics.js')
    records = json.loads((root/'docs/evidence/igcse-audits.json').read_text())
    dependencies = {}
    chunks = ['<h2>IGCSE resources</h2>',
              '<p>Red · Incomplete &nbsp; Amber · Complete, unchecked &nbsp; Green · Complete and audited</p>']
    for year, title in [('9','Shell'), ('10','Remove'), ('11','Hundred')]:
        rows = [r for term in courses[year]['terms'] for r in term['rows']]
        groups = [('IGCSE', [(year+'-'+str(r['row']), r['main']) for r in rows if r.get('main')])]
        if year != '9':
            groups.append(('Level 2 Further Mathematics', [('fm-'+year+'-'+str(r['row']),r['fm'])
                          for r in rows if r.get('fm')]))
        if year == '11':
            groups.append(('Revision', [(f'rev-{n:02}',f'Revision booklet {n:02}') for n in range(1,14)]))
        for group, entries in groups:
            chunks.append(f'<h2>{title} · {group}</h2><table><thead><tr><th>Resource</th>'
                          '<th>Slides</th><th>Booklet</th><th>Solutions</th></tr></thead><tbody>')
            for key, fallback in entries:
                item = topics.get(key, {})
                name = html.escape(item.get('title') or fallback.splitlines()[0])
                chunks.append(f'<tr data-resource="{key}"><th scope="row">{name}</th>')
                for kind in ('slides', 'pupil', 'solutions'):
                    record = records.get(key, {}).get(kind, {})
                    link = item.get(kind)
                    if not link and record.get('notApplicable'):
                        chunks.append('<td>Not applicable</td>')
                        continue
                    expected = {'slides':f'igcse/{key}/index.html','pupil':f'courses/pupils/{key}.pdf',
                                'solutions':f'igcse/{key}/worked.pdf'}[kind]
                    digest = resource_digest(root,item,kind,dependencies) if link == expected else None
                    label, colour = resource_status(digest, record)
                    if key.startswith('rev-') and kind == 'slides':
                        label = 'Interactive view · '+label
                    cell = f'<a href="{link}">{label}</a>' if digest else label
                    chunks.append(f'<td style="background:{colour};color:#142f46;padding:8px">{cell}</td>')
                chunks.append('</tr>')
            chunks.append('</tbody></table>')
    return '\n'.join(chunks)+'\n'



def build(root=ROOT):
    """Rewrite development-progress.html and release-report-<version>.html from current sources."""
    v = version(root)
    markdown = handoff_markdown(root)
    errors = handoff_errors(markdown, v)
    if errors:
        raise SystemExit('HANDOFF.md is not ready for the report: ' + '; '.join(errors))
    page = (root / 'development-progress.html').read_text()
    head, rest = page.split('\n', 1)
    head = re.sub(r'Luisa v\d+\.\d+ (release report|development progress)', lambda m: f'Luisa v{v} {m[1]}', head)
    start = rest.index('<h2>')
    tables = rest[start:]
    tables = SECTION.sub('', tables)
    tables = LEGACY_SECTION.sub('', tables)
    tables = re.sub(r'<!-- LUISA-FULL-HANDOFF[^>]*-->', '', tables).rstrip('\n')
    if 'release-handoff' in tables or re.search(r'<h[1-6][^>]*>[^<]*handoff', tables, re.I):
        raise SystemExit('development-progress.html has an unexpected handoff fragment; fix the page source')
    if (root/'courses/igcse-topics.js').is_file():
        tables = course_tables(root)
    text = '\n'.join([head] + intro(root, v) + [tables + handoff_section(v, markdown)]) + '\n'
    errs = page_errors(text, v, markdown)
    if errs:
        raise SystemExit('Built report failed its own check: ' + '; '.join(errs))
    (root / 'development-progress.html').write_text(text)
    (root / f'release-report-{v}.html').write_text(text)
    return text


def handoff_errors(markdown, v):
    errors = []
    markers = MARKER.findall(markdown)
    if markers != [v]:
        errors.append(f'HANDOFF.md must contain exactly one release marker for v{v} (found {markers or "none"})')
    if '[LUISA-HANDOFF' in markdown:
        errors.append('HANDOFF.md contains a separate [LUISA-HANDOFF ...] paragraph')
    if not markdown.startswith('# Current Luisa handoff'):
        errors.append('HANDOFF.md must start with "# Current Luisa handoff"')
    return errors


def page_errors(text, v, markdown):
    """Errors for one report page (website or email HTML). Empty list means exactly one correct handoff."""
    errors = []
    markers = re.findall(r'<!-- LUISA-FULL-HANDOFF v([^ ]+) -->', text)
    if markers != [v]:
        errors.append(f'expected one LUISA-FULL-HANDOFF marker for v{v}, found {markers}')
    if text.count('<section id="release-handoff">') != 1:
        errors.append('expected exactly one release-handoff section')
    heads = [re.sub(r'<[^>]+>', '', h).strip() for h in re.findall(r'<h[1-6][^>]*>(.*?)</h[1-6]>', text, re.S)]
    handoff_heads = [h for h in heads if 'handoff' in h.lower()]
    if handoff_heads != [heading(v)]:
        errors.append(f'expected the single heading "{heading(v)}", found {handoff_heads}')
    if '[LUISA-HANDOFF' in text:
        errors.append('report contains a separate [LUISA-HANDOFF ...] paragraph')
    body = html.escape(markdown.rstrip('\n'), quote=False)
    if text.count(body) != 1:
        errors.append('report must contain the whole of HANDOFF.md exactly once')
    inner = re.findall(r'&lt;!-- LUISA-REPORT-HANDOFF v([\d.]+) --&gt;', text)
    if inner != [v]:
        errors.append(f'handoff marker comment must show v{v}, found {inner}')
    if f'<title>Luisa v{v} release report</title>' not in text:
        errors.append(f'title must name v{v}')
    errors += [f'private-looking value in report: {kind}' for kind in private_patterns(text)]
    return errors


def text_errors(text, v, markdown):
    errors = []
    if text.count(heading(v)) != 1:
        errors.append(f'text report must contain the heading "{heading(v)}" exactly once')
    if text.count(markdown.rstrip('\n')) != 1:
        errors.append('text report must contain the whole of HANDOFF.md exactly once')
    if '[LUISA-HANDOFF' in text:
        errors.append('text report contains a separate [LUISA-HANDOFF ...] paragraph')
    if re.findall(r'<!-- LUISA-REPORT-HANDOFF v([\d.]+) -->', text) != [v]:
        errors.append(f'text report handoff marker must show v{v}')
    errors += [f'private-looking value in text report: {kind}' for kind in private_patterns(text)]
    return errors


def private_patterns(text):
    """Generic private-data patterns usable without the private config (CI-safe)."""
    found = []
    if re.search(r'(?:/Users|/home)/[A-Za-z0-9._-]+/', text):
        found.append('personal absolute path')
    if re.search(r'\b[\w.+-]+@[\w-]+\.[\w.-]+\b', re.sub(r'noreply@[\w.]+|[\w.+-]+@users\.noreply\.github\.com', '', text)):
        found.append('email address')
    if re.search(r'-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_\w{40,}', text):
        found.append('credential')
    return found


def check(root=ROOT):
    v = version(root)
    markdown = handoff_markdown(root)
    errors = handoff_errors(markdown, v)
    table = course_tables(root) if (root/'courses/igcse-topics.js').is_file() else None
    for name in ('development-progress.html', f'release-report-{v}.html'):
        path = root / name
        if not path.is_file():
            errors.append(f'{name} is missing')
            continue
        page = path.read_text()
        errors += [f'{name}: {e}' for e in page_errors(page, v, markdown)]
        if table and table not in page:
            errors.append(f'{name} has stale IGCSE statuses. Regenerate the report.')
    return errors


def add_further_tables(page, root, records):
    """Email-only rows. Each file earns its own colour from the subject audit."""
    catalogue = json.loads((root / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    tables = []
    for book, title, count in [('further-mechanics-1', 'Further Mechanics 1', 5),
                               ('further-statistics-1', 'Further Statistics 1', 8)]:
        chapters = sorted(catalogue[book]['chapters'], key=lambda ch: ch['number'])
        if [ch['number'] for ch in chapters] != list(range(1, count+1)):
            raise ValueError(f'Check the {title} chapter list')
        evidence = json.loads((root / f'docs/evidence/{book}.json').read_text())['files']
        base = f'resources/teaching/v003/{book}/'
        rows = []
        for chapter in chapters:
            number = chapter['number']
            links = []
            for key, label in [('slides','Slides'), ('booklet','Booklet'), ('solutions','Solutions'),
                               ('pdf','Textbook'), ('practice','Practice chapter')]:
                url = chapter.get(key)
                if not url:
                    if key in ('slides', 'booklet', 'solutions'):
                        raise ValueError(f'Missing {title} chapter {number} {key}')
                    continue
                if key in ('slides', 'booklet', 'solutions'):
                    path = f'{base}chapter-{number:02}.json' if key == 'slides' else url
                    if not path.startswith(base) or not (root / path).is_file():
                        raise ValueError(f'Invalid {title} chapter {number} {key}')
                    records.setdefault(url, dict(path=path, sha256=evidence.get(path[len(base):])))
                links.append(f'<a href="{html.escape(url)}">{label}</a>')
            rows.append(f'<tr><td>{number}. {html.escape(chapter["title"])}</td>'
                        f'<td><span class="chapter-links">{" · ".join(links)}</span></td></tr>')
        tables.append(f'<h2>{title}</h2><table>{"".join(rows)}</table>')
    return page.replace('<!-- LUISA-FULL-HANDOFF', ''.join(tables) + '<!-- LUISA-FULL-HANDOFF', 1)


def colour_resource_links(page, root):
    """Apply the teaching review colours only to chapter links in the HTML email."""
    if '<span class="chapter-links">' not in page:
        return page
    records = json.loads((root / 'docs/evidence/teaching-resource-reviews.json').read_text())
    page = add_further_tables(page, root, records)
    def colour(link):
        record = records.get(html.unescape(link[1]))
        reviewed = False
        if record:
            file = root / record['path']
            reviewed = file.is_file() and hashlib.sha256(file.read_bytes()).hexdigest() == record['sha256']
        background, ink, status = ('#dff2df', '#14532d', 'Reviewed') if reviewed else ('#fff0c2', '#704900', 'Awaiting review')
        return (f'<a href="{link[1]}" title="{status}" style="background-color:{background};'
                f'color:{ink};padding:2px 4px">{link[2]}</a>')
    def chapter(group):
        return re.sub(r'<a href="([^"]+)">(Slides|Booklet|Solutions)</a>', colour, group[0])
    page = re.sub(r'<span class="chapter-links">.*?</span>', chapter, page, flags=re.S)
    return page.replace('<h2>Pure 1</h2>', '<p>Green resource links are reviewed. Amber resource links await review.</p><h2>Pure 1</h2>', 1)


def email(root, revision, out_dir, owner_url, intro_text, ada_url=None):
    """Write report.txt and report.html (absolute links, inline colours) for the SMTP adapter."""
    v = version(root)
    markdown = handoff_markdown(root)
    page = (root / f'release-report-{v}.html').read_text()
    page = colour_resource_links(page, root)
    body = re.sub(r'href="([^"]+)"', lambda m: 'href="' + html.escape(urljoin(owner_url, html.unescape(m[1])), quote=True) + '"', page)
    for cls, colour in STATUS_STYLE:
        body = body.replace(f'class="{cls}"', f'class="{cls}" style="background:{colour};padding:8px;border:1px solid #ccd5df"')
    links = [('Repository', f'{REPOSITORY}/tree/{revision}'), ('Handoff', f'{REPOSITORY}/blob/{revision}/HANDOFF.md'),
             ('Requirements', f'{REPOSITORY}/blob/{revision}/docs/requirements/register.json'),
             ('Release report', f'{owner_url}release-report-{v}.html')]
    facts = (f'<p>Production revision <code>{revision}</code>. '
             + ' · '.join(f'<a href="{u}">{n}</a>' for n, u in links) + '</p>')
    body = body.replace('<!-- LUISA-FULL-HANDOFF', facts + '<!-- LUISA-FULL-HANDOFF', 1)
    sites = [('Cloudflare', owner_url)] + ([('ADA', ada_url)] if ada_url else [])
    site_links = ' · '.join(f'<a href="{html.escape(url, quote=True)}">{name}</a>' for name, url in sites)
    body = body.replace('<h1>', f'<p>{site_links}</p><p>{html.escape(intro_text, quote=False)}</p><h1>', 1)
    plain = '\n'.join([f'{name}: {url}' for name, url in sites] + ['', intro_text, '', f'Production revision {revision}.'] + [f'{n}: {u}' for n, u in links]
                      + ([] if heading(v) in markdown else ['', heading(v)]) + ['', markdown.rstrip('\n'), ''])
    errors = page_errors(body, v, markdown) + text_errors(plain, v, markdown)
    if errors:
        raise SystemExit('Email report failed the single-handoff check: ' + '; '.join(errors))
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    (out / 'report.html').write_text(body)
    (out / 'report.txt').write_text(plain)
    return out / 'report.txt', out / 'report.html'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['build', 'check', 'email'])
    parser.add_argument('--revision')
    parser.add_argument('--out')
    parser.add_argument('--intro', default='')
    args = parser.parse_args()
    if args.command == 'build':
        build()
        print(json.dumps({'event': 'report_built', 'version': version()}))
    elif args.command == 'check':
        errors = check()
        for e in errors:
            print(json.dumps({'event': 'report_failure', 'message': e}))
        if errors:
            raise SystemExit(1)
        print(json.dumps({'event': 'report_pass', 'version': version()}))
    else:
        owner = json.loads((ROOT / 'release.json').read_text())['publicBaseUrl'].rstrip('/') + '/'
        txt, page = email(ROOT, args.revision, args.out, owner, args.intro)
        print(json.dumps({'event': 'email_report_written', 'text': txt.name, 'html': page.name}))


if __name__ == '__main__':
    sys.exit(main())
