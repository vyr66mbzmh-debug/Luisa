#!/usr/bin/env python3
"""Portable static packaging and evidence gates. Python stdlib only."""
import argparse
import hashlib
import http.server
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import threading
import tarfile
import urllib.parse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from student_server import banner, igcse
PUBLIC_DIRS = {'courses', 'assets', 'content', 'printouts', 'resources', 'vendor'}
PUBLIC_SUFFIXES = {'.html', '.js', '.css', '.svg', '.webmanifest'}
PUBLIC_JSON = {'im-catalogue.json', 'exam-catalogue.json', 'pmt-catalogue.json', 'madas-catalogue.json', 'old-spec-catalogue.json', 'practice-catalogue.json', 'textbook-catalogue.json', 'version-history.json', 'release.json'}


def emit(event, **data):
    print(json.dumps({'event': event, **data}, ensure_ascii=False), flush=True)


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def catalogue(root=ROOT):
    text = (root / 'teaching-catalogue.js').read_text()
    return json.loads(text.split('=', 1)[1].strip().rstrip(';'))


def resolve_local(root, url):
    parts = urllib.parse.urlsplit(url)
    if parts.scheme or parts.netloc or not parts.path:
        return None
    decoded = urllib.parse.unquote(parts.path)
    path = (root / decoded.lstrip('/')).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError('Path escapes website root')
    if path.is_dir():
        path = path / 'index.html'
    if not path.exists() and not path.suffix:
        path = path.with_suffix('.html')
    return path


def public_files(root=ROOT):
    for p in sorted(root.iterdir()):
        if p.is_symlink():
            raise ValueError('Symlink in website root: ' + p.name)
        if p.is_file() and (p.suffix in PUBLIC_SUFFIXES or p.name in PUBLIC_JSON or p.name in {'_headers', '_redirects'}):
            yield p
        elif p.is_dir() and p.name in PUBLIC_DIRS:
            for f in sorted(p.rglob('*')):
                if f.is_symlink():
                    raise ValueError('Symlink in public input: ' + str(f.relative_to(root)))
                if f.is_file() and not any(x.startswith('.') for x in f.relative_to(root).parts):
                    yield f


TEXT_SUFFIXES = {'.py', '.md', '.txt', '.json', '.js', '.css', '.html', '.svg', '.yml', '.yaml', '.webmanifest', '.toml'}


def source_files(root=ROOT, text_only=False):
    """Read committed blobs without hydrating cloud placeholders, then overlay edits."""
    changed = set(filter(None, subprocess.check_output(['git', '-C', str(root), 'diff', '--name-only', 'HEAD', '-z']).decode().split('\0')))
    changed.update(filter(None, subprocess.check_output(['git', '-C', str(root), 'ls-files', '--others', '--exclude-standard', '-z']).decode().split('\0')))
    proc = subprocess.Popen(['git', '-C', str(root), 'archive', '--format=tar', 'HEAD'], stdout=subprocess.PIPE)
    try:
        with tarfile.open(fileobj=proc.stdout, mode='r|') as archive:
            for member in archive:
                name = member.name
                if name in changed or not member.isfile() or (text_only and Path(name).suffix not in TEXT_SUFFIXES and not Path(name).name.startswith('.env') and Path(name).suffix not in {'.key', '.pem'}):
                    continue
                if Path(name).is_absolute() or '..' in Path(name).parts:
                    raise ValueError('Unsafe Git archive path')
                with archive.extractfile(member) as f:
                    yield name, f.read()
        if proc.wait() != 0:
            raise ValueError('Git archive failed')
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait()
        proc.stdout.close()
    for name in sorted(changed):
        path = root / name
        if not path.exists():
            continue
        if path.is_symlink():
            raise ValueError('Symlink in changed input: ' + name)
        if path.is_file() and (not text_only or path.suffix in TEXT_SUFFIXES or path.name.startswith('.env') or path.suffix in {'.key', '.pem'}):
            yield name, path.read_bytes()


def reject_private_course(name, content):
    # Static editions can link to the sign-in route, never to private files.
    if ({'quant-finance', 'quant-finance-intro', 'quant-finance-fingerprint.json'} & set(Path(name).parts)
            or (name == 'quantitative-finance.html' and
                (b'qf-entry' in content or b'/quant-finance/index.html' in content))):
        raise ValueError('Private school course in static inputs')


def is_public(name):
    # Diagram sources belong in Git. The website and its offline packs use SVG.
    if re.fullmatch(r'resources/im/[^/]+\.tex', name):
        return False
    if name == 'ukmt-preparation.html':
        return False
    p = Path(name)
    return not any(x.startswith('.') for x in p.parts) and ((len(p.parts) == 1 and (p.suffix in PUBLIC_SUFFIXES or p.name in PUBLIC_JSON or p.name in {'_headers', '_redirects'})) or (len(p.parts) > 1 and p.parts[0] in PUBLIC_DIRS))


def render_requirements(root=ROOT):
    data = json.loads((root / 'docs/requirements/register.json').read_text())
    lines = ['# Luisa requirements and acceptance', '', 'Generated from register.json; edit the register, then run `python3 scripts/luisa.py requirements`.', '', 'Historical assertions are not current verification. See README.md in this folder for status definitions.', '', '| ID | Requirement | Scope | Implementation | Verification |', '|---|---|---|---|---|']
    for r in data['requirements']:
        def cell(v):
            return (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)).replace('|', '\\|').replace('\n', ' ')
        lines.append('| ' + ' | '.join((f"<a name='req-{r[k].lower()}'></a>" if k == 'id' else '') + cell(r[k]) for k in ('id', 'requirement', 'scope', 'implementation', 'verification')) + ' |')
    return '\n'.join(lines) + '\n'


def check(root=ROOT):
    from scripts import ratings
    errors = ratings.check(root)
    data = json.loads((root / 'docs/requirements/register.json').read_text())
    seen = set()
    for r in data['requirements']:
        if r['id'] in seen:
            errors.append('Duplicate requirement: ' + r['id'])
        seen.add(r['id'])
        for k in ('id', 'requirement', 'scope', 'implementation', 'verification', 'acceptance', 'origin', 'evidence'):
            if k not in r:
                errors.append('Missing requirement field: ' + r['id'] + ':' + k)
        if r.get('verification') == 'verified' and not r.get('evidence'):
            errors.append('Verified requirement lacks evidence: ' + r['id'])
    if (root / 'docs/requirements/REQUIREMENTS.md').read_text() != render_requirements(root):
        errors.append('Generated requirements table is stale')
    destinations = []
    for book in catalogue(root).values():
        for chapter in book['chapters']:
            for kind in ('slides', 'booklet', 'solutions', 'pdf'):
                if chapter.get(kind):
                    destinations.append(chapter[kind])
    for book in json.loads((root / 'textbook-catalogue.json').read_text())['books']:
        for chapter in book['chapters']:
            for resource in chapter.get('resources', []):
                if resource.get('access') == 'available' and resource.get('url'):
                    destinations.append(resource['url'])
    for url in sorted(set(destinations)):
        try:
            p = resolve_local(root, url)
            if p is None:
                continue
            if not p.is_file():
                errors.append('Missing catalogue destination: ' + url)
            elif p.suffix.lower() == '.pdf':
                with p.open('rb') as f:
                    if f.read(5) != b'%PDF-':
                        errors.append('PDF destination is not PDF: ' + url)
        except ValueError:
            errors.append('Unsafe catalogue destination: ' + url)
    # PAP-074-1: every question's mark-scheme flag equals its derivation from the payloads.
    sys.path.insert(0, str(root / 'scripts'))
    import mark_schemes
    errors.extend(mark_schemes.errors(root))
    # PAP-077-2 (standing): no question exists twice in the bank; every candidate pair is decided.
    import duplicates
    errors.extend(duplicates.errors(root))
    for drawing in (root / 'resources/im').glob('*.tex'):
        rendered = drawing.with_suffix('.svg')
        if not rendered.is_file() or not rendered.stat().st_size:
            errors.append('Missing compiled diagram: ' + str(rendered.relative_to(root)))
    for path in public_files(root):
        if path.stat().st_size > 25 * 1024 * 1024:
            errors.append('Cloudflare file exceeds 25MiB: ' + str(path.relative_to(root)))
    if errors:
        for error in errors:
            emit('check_failure', message=error)
        raise SystemExit(1)
    emit('check_pass', requirements=len(seen), catalogue_destinations=len(set(destinations)))


def student_restricted_pdfs(root):
    """Return every textbook extract and byte-identical alias in the student edition."""
    urls = set()
    teaching = json.loads((root / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    for book in teaching.values():
        for chapter in book['chapters']:
            if chapter.get('pdf'):
                urls.add(urllib.parse.urlsplit(chapter['pdf']).path.lstrip('/'))
    textbook = json.loads((root / 'textbook-catalogue.json').read_text())
    for book in textbook['books']:
        for chapter in book['chapters']:
            for item in chapter.get('resources', []):
                if item.get('type') == 'pdf' and item.get('url'):
                    urls.add(urllib.parse.urlsplit(item['url']).path.lstrip('/'))
    data_text = (root / 'lesson-resources-data.js').read_text()
    # These paths are embedded in the generated skill toolbar catalogue.
    for path in re.findall(r"['\"]((?:resources/)[^'\"]+\.pdf)['\"]", data_text):
        if '/chapters/' in path or '/textbook/' in path:
            urls.add(path)
    hashes = set()
    for name in urls:
        path = root / name
        if path.is_file():
            hashes.add(digest(path))
    return urls, hashes


LIBRARY_PAGES = {'index.html', 'textbook-view.html', 'teaching-chapters.html', 'papers.html'}
# PAP-065C: the exam paper is a teacher-only feature; pupil builds omit its files and controls.
TEACHER_ONLY_FILES = {'class-activity.js', 'papers-exam.js', 'papers-exam.css', 'papers-exam-class.js', 'papers-exam-export.js'}
PREFERENCES_META = ('<meta name="luisa-preferences" content="ada" data-csrf="__LUISA_SESSION_CSRF__" '
                    'data-scope="__LUISA_TAB_SCOPE__" data-default-course="__LUISA_DEFAULT_COURSE__" '
                    'data-modules="__LUISA_PREFERENCE_MODULES__" data-state="__LUISA_PREFERENCES__">')
TEACHER_ONLY_BLOCK = re.compile(r'<!--luisa-teacher-exam-->.*?<!--/luisa-teacher-exam-->\n?', re.S)

TEACHING_VIEWERS = {
    'lesson-viewer.html',
    'pure1-native-viewer.html',
    'pure2-lesson-viewer.html',
    'teaching-lesson-viewer.html',
    'v025-lesson-viewer.html',
    'v026-lesson-viewer.html',
    'v027-lesson-viewer.html',
}


def standalone_account_menu(name):
    # Embedded lesson demonstrations use the toolbar on their containing teaching page.
    return name not in {
        'resources/quiet-job/index.html',
        'resources/models/index.html',
        'resources/teaching/v003/encryption/lesson.html',
        'resources/teaching/v003/core-pure-2/assets/cardioid.html',
    } and not name.startswith('resources/teaching/v003/core-pure-1/animations/')


def student_content(name, content, restricted_urls, restricted_hashes, root, *, staff=False):
    """Apply student-only interface and catalogue changes to a copied source blob."""
    path = Path(name)
    if not staff:
        if path.name in {'teaching-catalogue.js', 'lesson-resources-data.js'}:
            text = content.decode('utf-8')
            if path.name == 'teaching-catalogue.js':
                data = json.loads(text.split('=', 1)[1].strip().rstrip(';'))
                for book in data.values():
                    for chapter in book['chapters']:
                        chapter.pop('pdf', None)
                text = 'window.LUISA_TEACHING=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
            else:
                # Remove source PDF destinations from the toolbar mapping while preserving skill/chapter mappings.
                text = re.sub(r"pdf\s*:\s*(['\"])[^'\"]+\1\s*,?", '', text)
                text = re.sub(r"['\"]pdf['\"]\s*:\s*(['\"])[^'\"]+\1\s*,?", '', text)
            return text.encode('utf-8')
        if path.name == 'textbook-catalogue.json':
            data = json.loads(content)
            for book in data['books']:
                for chapter in book['chapters']:
                    chapter['resources'] = [r for r in chapter.get('resources', []) if r.get('type') != 'pdf']
            return (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
        if path.name == 'teaching-chapters.html':
            text = content.decode('utf-8').replace(",['Book chapter','pdf']", '')
            content = text.encode('utf-8')
        if path.name == 'textbook-view.js':
            text = content.decode('utf-8').replace('Available teaching slides, book chapters and handouts remain accessible above.', 'Available teaching slides and handouts remain accessible above.')
            content = text.encode('utf-8')
        if path.name == 'index.html':
            text = content.decode('utf-8')
            text = re.sub(r'<a\b(?=[^>]*id=["\']book-chapter["\'])[^>]*>.*?</a\s*>', '', text, flags=re.I|re.S)
            content = text.encode('utf-8')
        if path.name == 'lesson-resources.js':
            text = content.decode('utf-8')
            text = text.replace("book.onclick=e=>choose(e,bookKey);", "if(book)book.onclick=e=>choose(e,bookKey);")
            text = text.replace("setLink(book,bookKey);", "if(book)setLink(book,bookKey);")
            return text.encode('utf-8')
    if path.name == 'release.json':
        data = json.loads(content)
        data['edition'] = 'staff' if staff else 'student'
        data['publicBaseUrl'] = ''
        data.pop('repository', None)
        data.pop('challengesOrigin', None)
        data['note'] = 'Online student edition; content requires authenticated server delivery.'
        return (json.dumps(data, indent=2) + '\n').encode()
    if not staff and path.suffix == '.json':
        try:
            data = json.loads(content)
        except (UnicodeError, json.JSONDecodeError):
            return content
        def restricted(value):
            url = urllib.parse.urlsplit(value)
            target = root / url.path.lstrip('/')
            return url.path.lstrip('/') in restricted_urls or (target.is_file() and digest(target) in restricted_hashes)
        def scrub(value):
            if isinstance(value, dict):
                for key in list(value):
                    item = value[key]
                    if isinstance(item, str) and (item.startswith('https://github.com/vyr66mbzmh-debug/Luisa') or
                                                  item.startswith('https://fmq-6d9.pages.dev') or
                                                  item.startswith('https://adazmq.marlboroughcollege.org')):
                        del value[key]
                    elif isinstance(item, str) and item.lower().split('?', 1)[0].split('#', 1)[0].endswith('.pdf') and restricted(item):
                        del value[key]
                    else:
                        scrub(item)
            elif isinstance(value, list):
                for i in range(len(value) - 1, -1, -1):
                    item = value[i]
                    if isinstance(item, str) and (item.startswith('https://github.com/vyr66mbzmh-debug/Luisa') or
                                                  item.startswith('https://fmq-6d9.pages.dev') or
                                                  item.startswith('https://adazmq.marlboroughcollege.org')):
                        del value[i]
                    elif isinstance(item, str) and item.lower().split('?', 1)[0].split('#', 1)[0].endswith('.pdf') and restricted(item):
                        del value[i]
                    else:
                        scrub(item)
        scrub(data)
        return (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    if path.name == 'sw.js':
        # One-time migration worker: remove old Luisa offline packs then unregister itself.
        return ("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));\n"
                "self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('luisa-offline-v1-'+encodeURIComponent(new URL(self.registration.scope).pathname)+'-'))await caches.delete(k);await self.clients.claim();await self.registration.unregister();})()));\n").encode()
    if path.suffix in {'.html', '.js', '.json', '.webmanifest'}:
        try:
            text = content.decode('utf-8')
        except UnicodeError:
            return content
        if path.suffix == '.html':
            if not staff and 'data-resource="' in text:
                text = igcse.reader_report(text)
            text = re.sub(r'<!--school-resources-->.*?<!--/school-resources-->', '', text, flags=re.S)
            text = text.replace('<meta name="recent-chapters" content="owner">',
                                '<meta name="recent-chapters" content="teacher" data-csrf="__LUISA_SESSION_CSRF__">' if staff else '')
            # NAV-091: ADA pages carry the account's current preferences and post changes to private storage.
            text = text.replace('<meta name="luisa-preferences" content="local">', PREFERENCES_META)
            text = re.sub(r'<script\b[^>]*offline-register\.js[^>]*>\s*</script\s*>', '<script defer src="app-navigation.js"></script>', text, flags=re.I)
            text = banner.strip_install_links(text)
            if staff:
                owner_url = json.loads((root / 'release.json').read_text())['publicBaseUrl'].rstrip('/')
                text = text.replace('href="offline.html"', f'href="{owner_url}/offline.html#ada-staff=__LUISA_OFFLINE_LOGOUT__" target="_blank" rel="noopener noreferrer"')
            else:
                text = TEACHER_ONLY_BLOCK.sub('', text)
                # The full owner handoff includes historical release and deployment routes.
                text = re.sub(r'<section id="release-handoff">.*?</section>', '', text, flags=re.S)
                text = re.sub(r'<a\b(?=[^>]*href=["\'][^"\']*offline\.html[^"\']*["\'])[^>]*>.*?</a\s*>', '', text, flags=re.I|re.S)
                text = re.sub(r'<a\b(?=[^>]*href=["\']https://(?:fmq-6d9\.pages\.dev|adazmq\.marlboroughcollege\.org)[^"\']*["\'])[^>]*>.*?</a\s*>', '', text, flags=re.I|re.S)
                text = re.sub(r'<a\b(?=[^>]*href=["\']https://github\.com/vyr66mbzmh-debug/Luisa[^"\']*["\'])[^>]*>.*?</a\s*>', '', text, flags=re.I|re.S)
                text = re.sub(r'<a\b(?=[^>]*href=["\']https://classpad\.net/note/[^"\']*["\'])[^>]*>.*?</a\s*>', '', text, flags=re.I|re.S)
                def remove_restricted_anchor(match):
                    href = re.search(r'href=["\']([^"\']+)', match.group(0), flags=re.I)
                    if not href:
                        return match.group(0)
                    value = href.group(1)
                    url = urllib.parse.urlsplit(value)
                    target_name = url.path.lstrip('/')
                    target = root / target_name
                    if target_name in restricted_urls or (target.is_file() and digest(target) in restricted_hashes):
                        return ''
                    return match.group(0)
                text = re.sub(r'<a\b[^>]*>.*?</a\s*>', remove_restricted_anchor, text, flags=re.I|re.S)
                text = re.sub(r'(<html\b[^>]*)(>)', r'\1 data-luisa-edition="student"\2', text, count=1, flags=re.I)
                text = re.sub(r"""<a\b[^>]*href=["'][^"']*development-progress\.html(?:[?#][^"']*)?["'][^>]*>.*?</a>""", '', text, flags=re.I|re.S)
            if standalone_account_menu(name):
                logout = 'logout' if name == 'courses/index.html' else '../' * (len(path.parts) - 1) + 'logout'
                teacher_toolbar = staff and name in LIBRARY_PAGES | EXTENSIONS
                account_link = banner.account_link(logout, teacher_toolbar)
                if name in LIBRARY_PAGES | EXTENSIONS:
                    # Keep sign-out outside the horizontally scrollable library actions.
                    text = text.replace('</header>', account_link + '</header>', 1)
                elif '<!--edition-account-->' in text:
                    text = text.replace('<!--edition-account-->', account_link, 1)
                elif '</header>' in text:
                    end = text.index('</header>')
                    text = text[:end] + account_link + text[end:]
                else:
                    nav = '<nav style="text-align:right;padding:.5rem 1rem">' + account_link + '</nav>'
                    text, count = re.subn(r'<body\b[^>]*>', lambda m: m[0] + nav, text, count=1, flags=re.I)
                    if not count:
                        text = text.replace('</head>', '</head>' + nav, 1) if '</head>' in text else nav + text
        if path.name == 'app.js':
            registration = "if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});"
            cleanup = """if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const scope = new URL('./', location.href);
  const cachePrefix = 'luisa-offline-v1-' + encodeURIComponent(scope.pathname) + '-';
  navigator.serviceWorker.getRegistrations().then(registrations => {
    for (const registration of registrations) {
      const worker = registration.active || registration.waiting || registration.installing;
      if (registration.scope === scope.href && worker?.scriptURL === new URL('sw.js', scope).href) registration.unregister();
    }
  }).catch(() => {});
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(cachePrefix)).map(key => caches.delete(key)))).catch(() => {});
}"""
            text = text.replace(registration, cleanup)
        if path.name == 'manifest.webmanifest':
            return b'{}\n'
        return text.encode('utf-8')
    return content


EXTENSIONS = {'extensions.html', 'number-theory.html', 'matrices-and-vectors.html',
              'quantitative-finance.html', 'finance-course.html'}


def extension_header(root, name, content):
    # Copy the canonical source before applying edition restrictions and stamping.
    library = (root / 'teaching-chapters.html').read_bytes()
    header = re.search(rb'<header class="top library-header".*?</header>', library, re.S)[0]
    home = b'<a href="./" aria-label="Home">'
    if name == 'finance-course.html':
        home = b'<a href="quantitative-finance.html" aria-label="Back to Quantitative Finance">'
    elif name != 'extensions.html':
        home = b'<a href="extensions.html" aria-label="Back to Extensions">'
    header = re.sub(rb'<img class="luisa-logo"[^>]+>', lambda m: home + m[0] + b'</a>', header, count=1)
    # Preserve the Resources chrome and role-specific tools, but show the course
    # destinations on every extension, including the online Finance shell.
    courses = (root / 'courses/index.html').read_bytes()
    tabs = re.search(rb'<nav class="view-tabs" aria-label="Courses" hidden>.*?</nav>', courses, re.S)[0]
    # IGCSE subject pages now have three tabs. Extensions retains the fourth.
    tabs = tabs.replace(b'</nav>', b'<a href="teaching-chapters.html">A Level</a></nav>')
    tabs = tabs.replace(b' hidden>', b'>').replace(b'href="', b'href="./')
    header = re.sub(rb'<nav class="view-tabs".*?</nav>', lambda _: tabs, header, count=1, flags=re.S)
    if name == 'finance-course.html':
        return content.replace(b'<body>', b'<body>' + header, 1)
    content = content.replace(b'</head>', b'<link rel="stylesheet" href="luisa.css"></head>', 1)
    return re.sub(rb'<header class="extension-header">.*?</header>', lambda _: header, content, count=1, flags=re.S)


def owner_challenges_entry(content, origin):
    if not re.fullmatch(r'https://[a-z0-9-]+(?:\.[a-z0-9-]+)+', origin):
        raise ValueError('Expected an HTTPS host for the Maths Challenges activity')
    start = b'<!--maths-challenges-entry--><div class="entry">'
    end = b'</div><!--/maths-challenges-entry-->'
    if content.count(start) != 1 or content.count(end) != 1:
        raise ValueError('Maths Challenges activity card missing or ambiguous')
    href = origin + '/maths-challenges/index.html'
    return content.replace(start, f'<a class="entry" href="{href}">'.encode()).replace(end, b'</a>')


def write_packaged_file(target, content, pdf_index):
    """Reuse identical, final PDFs within one immutable edition only."""
    info = {'sha256': hashlib.sha256(content).hexdigest(), 'bytes': len(content)}
    if target.suffix.lower() == '.pdf':
        previous = pdf_index.get(info['sha256'])
        if previous is not None:
            try:
                os.link(previous, target)
            except OSError:
                # A filesystem or its hard-link count limit can prevent sharing.
                # Never overwrite an existing link or a colliding destination.
                if target.exists() or target.is_symlink():
                    raise
            else:
                return info
        else:
            pdf_index[info['sha256']] = target
        with target.open('xb') as stream:
            stream.write(content)
    else:
        target.write_bytes(content)
    return info


def build(root=ROOT, output=None, profile='owner'):
    if profile not in {'owner', 'student', 'staff'}:
        raise ValueError('Unknown Luisa build profile')
    output = Path(output or os.environ.get('LUISA_BUILD_DIR', root / ('dist' if profile == 'owner' else f'dist-{profile}'))).resolve()
    # Only rebuild a marked dedicated output; never recursively remove an arbitrary path.
    if output == root.resolve() or root.resolve().is_relative_to(output) or output.is_symlink():
        raise ValueError('Unsafe build output')
    if output.exists() and any(output.iterdir()):
        if not (output / '.luisa-build').is_file():
            raise ValueError('Refusing to replace an unmarked output directory')
        shutil.rmtree(output)
    output.mkdir(parents=True, exist_ok=True)
    (output / '.luisa-build').write_text('Generated static artifact; safe to rebuild.\n')
    entries = {}
    pdf_index = {}
    restricted_urls, restricted_hashes = student_restricted_pdfs(root) if profile == 'student' else (set(), set())
    release = json.loads((root / 'release.json').read_text())
    version = release['version']
    classroom = json.loads((root / 'docs/evidence/igcse-147.json').read_bytes())['files']
    if profile == 'owner':
        from wheel_snapshot import install as install_wheel_snapshot, ASSET
        (output / ASSET).parent.mkdir(parents=True, exist_ok=True)
        install_wheel_snapshot(output, entries)
        # Reuse only the year labels from the approved display snapshot.
        groups = sorted({igcse.class_code(label) for label in json.loads((output / ASSET).read_bytes())} - {''})
        owner_meta = f'<meta name="igcse-access" content="owner" data-classes="{",".join(groups)}" data-scope="public">'
    # Validate filesystem symlinks, but retrieve unchanged bytes from the Git object store.
    list(public_files(root))
    for name, content in source_files(root):
        if name.startswith('igcse/'):
            # Only reviewed, finished web assets. The ADA server controls its own pack.
            if profile != 'owner':
                continue
            path = name.removeprefix('igcse/')
            if not igcse.FILE.fullmatch(path) or classroom.get(path) != hashlib.sha256(content).hexdigest():
                raise ValueError('Unapproved IGCSE web asset: ' + name)
        elif not is_public(name):
            continue
        if profile == 'owner' and (name == 'courses/index.html' or
                                   (name.startswith('igcse/') and name.endswith('/index.html'))):
            content = content.replace(b'</head>', owner_meta.encode() + b'</head>', 1)
        # Superseded classroom demonstration. Never ship its answer key or worked steps.
        if name in {'courses/board-data.js', 'courses/booklets.js', 'courses/booklets/Teacher-answer-key.pdf'}:
            continue
        reject_private_course(name, content)
        if name in EXTENSIONS:
            content = extension_header(root, name, content)
        if name == 'quantitative-finance.html' and profile == 'owner':
            content = content.replace(b'href="finance-course.html"', b'href="resources/teaching/v003/quant-finance/"')
        if name == 'extensions.html' and profile == 'owner' and release.get('challengesOrigin'):
            content = owner_challenges_entry(content, release['challengesOrigin'])
        if name in LIBRARY_PAGES | EXTENSIONS:
            # Keep standalone source pages usable and stamp both labels from release metadata.
            content, count = re.subn(rb'(class="version" href="./development-progress.html" aria-label="Development progress, version )[^"]+(">v)[^<]+',
                                     lambda match: match[1] + version.encode() + match[2] + version.encode(), content)
            if count != 1:
                raise ValueError('Missing or ambiguous library version link: ' + name)
        if profile != 'owner':
            path = Path(name)
            if name == 'automatic-downloads.js':
                continue
            if name in restricted_urls or (path.suffix.lower() == '.pdf' and hashlib.sha256(content).hexdigest() in restricted_hashes):
                continue
            if path.name == 'offline.html' or path.name.startswith('offline') or path.name == 'manifest.webmanifest':
                continue
            if profile == 'student' and name in TEACHER_ONLY_FILES:
                continue
            content = student_content(name, content, restricted_urls, restricted_hashes, root, staff=profile == 'staff')
        from course_entrance import owner_page
        name, content = owner_page(name, content)
        if profile == 'owner' and name.endswith('.html') and standalone_account_menu(name):
            prefix = '../' * (len(Path(name).parts) - 1)
            content = banner.install_links(content.decode(), prefix).encode()
        if profile == 'owner' and Path(name).suffix == '.html' and len(Path(name).parts) == 1:
            content = content.replace(b'</head>', b'<script defer src="automatic-downloads.js"></script></head>', 1)
        if name == 'OPEN_FMQ.html':
            content = content.replace(b'<header class="top">', b'<header class="top legacy-fmq">'
                b'<a href="./"><img src="assets/luisa/logo.png" alt="Luisa" width="84" height="42"></a>', 1)
        if name in {'version-history.html', 'release-report-0.24.html'}:
            content = re.sub(rb'<header><a href="./">[^<]*Luisa library</a>',
                b'<header class="legacy-report"><a href="./"><img src="assets/luisa/logo.png" alt="Luisa"></a>',
                content, count=1)
        if name.endswith('.html') and b'<header' in content:
            content = banner.add_assets(content.decode(), '../' * (len(Path(name).parts)-1)).encode()
        if profile == 'owner' and name != 'pirate-game.html' and name.endswith('.html') and re.search(rb'<header\b|role=["\']banner["\']', content, re.I):
            prefix = '../' * (len(Path(name).parts) - 1)
            tag = f'<script defer src="{prefix}assets/luisa/name-wheel.js" data-roster="{prefix}assets/luisa/al-wheel.json"></script>'
            content = content.replace(b'</head>', tag.encode() + b'</head>', 1)
        target = output / name
        target.parent.mkdir(parents=True, exist_ok=True)
        entries[name] = write_packaged_file(target, content, pdf_index)
    from print_downloads import prepare_print_downloads
    prepare_print_downloads(output, entries)
    if profile == 'owner':
        if {p.removeprefix('igcse/') for p in entries if p.startswith('igcse/')} != set(classroom):
            raise ValueError('Incomplete IGCSE teaching edition')
        wheel = (root / 'scripts/owner-wheel.js').read_bytes() + b'\n' + (root / 'student_server/randomiser-client.js').read_bytes()
        wheel_path = 'assets/luisa/name-wheel.js'
        (output / wheel_path).write_bytes(wheel)
        entries[wheel_path] = {'sha256': hashlib.sha256(wheel).hexdigest(), 'bytes': len(wheel)}
        for alias in ('apple-touch-icon.png', 'apple-touch-icon-precomposed.png'):
            logo = (output / 'assets/luisa/icon-192.png').read_bytes()
            entries[alias] = write_packaged_file(output / alias, logo, pdf_index)
        from offline_manifest import generate
        generate(output, entries, version)
    revision = subprocess.check_output(['git', '-C', str(root), 'rev-parse', 'HEAD'], text=True).strip()
    dirty = bool(subprocess.check_output(['git', '-C', str(root), 'status', '--porcelain'], text=True).strip())
    release_file = output / 'release.json'
    manifest = {'schemaVersion': 1, 'revision': revision, 'dirty': dirty, 'edition': profile, 'version': json.loads(release_file.read_text())['version'], 'files': entries}
    (output / 'build-manifest.json').write_text(json.dumps(manifest, sort_keys=True, separators=(',', ':')) + '\n')
    emit('build_pass', files=len(entries), revision=revision, dirty=dirty, edition=profile)
    return output


def compact_pages_upload(directory, file_limit=20000):
    """Preserve public URLs and manifest hashes with same-origin Pages rewrites."""
    manifest = json.loads((directory / 'build-manifest.json').read_text())
    if manifest['edition'] != 'owner':
        raise ValueError('Pages packaging requires the owner edition')
    canonical = {}
    aliases = {}
    for name, metadata in sorted(manifest['files'].items()):
        if re.fullmatch(r'assets/[a-zA-Z0-9_./-]+\.png', name):
            original = canonical.setdefault(metadata['sha256'], name)
            if name != original:
                aliases[name] = original
    redirects = directory / '_redirects'
    if redirects.exists():
        raise ValueError('Existing Pages routing rules must be preserved before adding image aliases')
    image_count = len(aliases)
    physical_count = sum(p.is_file() for p in directory.rglob('*'))
    if physical_count - image_count + bool(aliases) > file_limit:
        files = manifest['files']
        library = json.loads((directory / 'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        downloads = library['printDownloads']
        for source in sorted(downloads, key=lambda path: (files[path]['bytes'], path)):
            target = downloads[source]
            if (not re.fullmatch(r'printouts/[a-zA-Z0-9_./-]+\.pdf', source)
                    or source.startswith('printouts/named/')
                    or not re.fullmatch(r'printouts/named/[a-zA-Z0-9_. -]+\.pdf', target)):
                continue
            if files[source] != files[target]:
                raise ValueError('Named PDF differs from its source: ' + source)
            aliases[source] = target
            if physical_count - len(aliases) + 1 <= file_limit:
                break
    if physical_count - len(aliases) + bool(aliases) > file_limit:
        # Each teaching pack may retain an older numbered URL for its named student PDF.
        # Restrict rewrites to identical files in the very same public booklet directory.
        named_booklets = {}
        numbered = []
        for name, metadata in sorted(manifest['files'].items()):
            match = re.fullmatch(r'(resources/teaching/[^/]+/[^/]+/booklets/)([A-Za-z0-9_. -]+)\.pdf', name)
            if not match:
                continue
            key = (match[1], metadata['sha256'])
            if re.fullmatch(r'chapter-\d+', match[2]):
                numbered.append((name, key))
            else:
                named_booklets.setdefault(key, name)
        for name, key in numbered:
            if key in named_booklets:
                aliases[name] = named_booklets[key]
                if physical_count - len(aliases) + 1 <= file_limit:
                    break
    # Keep headroom for subsequent releases. The named printout remains
    # a physical file, so these extra aliases never form a redirect chain.
    if file_limit == 20000 and physical_count - len(aliases) + 1 > 19900:
        originals = {info['sha256']: path for path, info in manifest['files'].items()
                     if re.fullmatch(r'printouts/named/[a-zA-Z0-9_. -]+\.pdf', path)}
        for name, info in sorted(manifest['files'].items()):
            if not re.fullmatch(r'resources/skill-solutions/[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+\.pdf', name):
                continue
            target = originals.get(info['sha256'])
            if target and info == manifest['files'][target]:
                aliases[name] = target
            if physical_count - len(aliases) + 1 <= 19900:
                break
    pdf_count = len(aliases) - image_count
    if physical_count - len(aliases) + bool(aliases) > file_limit:
        # A diagram can contain relative links. Only share identical SVGs in the same directory.
        siblings = {}
        for name, metadata in sorted(manifest['files'].items()):
            if not re.fullmatch(r'resources/(?:[A-Za-z0-9_-]+/)+[A-Za-z0-9_.-]+\.svg', name):
                continue
            key = (name.rsplit('/', 1)[0], metadata['sha256'])
            target = siblings.setdefault(key, name)
            if name != target:
                aliases[name] = target
                if physical_count - len(aliases) + 1 <= file_limit:
                    break
    count = physical_count - len(aliases) + bool(aliases)
    if count > file_limit or len(aliases) > 2000:
        raise ValueError(f'Pages upload requires {count} files and {len(aliases)} rewrite rules')
    if aliases:
        redirects.write_text(''.join(
            f'/{alias} /{urllib.parse.quote(original)} 200\n' for alias, original in aliases.items()))
        for alias in aliases:
            (directory / alias).unlink()
    emit('pages_upload_ready', files=count, image_aliases=len(aliases) - pdf_count, pdf_aliases=pdf_count)


def check_artifact(directory, profile, root=ROOT):
    directory = Path(directory).resolve()
    manifest_path = directory / 'build-manifest.json'
    if not manifest_path.is_file():
        raise ValueError('Artifact is missing build-manifest.json')
    manifest = json.loads(manifest_path.read_text())
    if manifest.get('edition') != profile:
        raise ValueError(f'Expected {profile} artifact, got {manifest.get("edition")}')
    files = set(manifest.get('files', {}))
    if any(n.startswith(('maths-challenges/', 'ukmt-local/')) or n == 'ukmt-preparation.html' for n in files):
        raise ValueError('Private Maths Challenges content in static edition')
    for name in files:
        reject_private_course(name, (directory / name).read_bytes() if name == 'quantitative-finance.html' else b'')
    wheel_files = {'assets/luisa/al-wheel.json', 'assets/luisa/name-wheel.js'}
    expected_wheel_files = wheel_files if profile == 'owner' else set()
    if files.intersection(wheel_files) != expected_wheel_files:
        raise ValueError('Incorrect wheel assets for this edition')
    skill_page = 'by-skill.html'
    library_pages = (LIBRARY_PAGES - {'index.html'}) | {skill_page}
    has_entrance = 'courses/logo-formation.js' in files and 'by-skill.html' in files
    if not has_entrance:
        raise ValueError('Course entrance packaged for the wrong edition')
    if 'courses/course-header.css' not in files:
        raise ValueError('Missing classroom banner stylesheet')
    for name in EXTENSIONS:
        page = (directory / name).read_text()
        if page.count('<header class="top library-header">') != 1:
            raise ValueError('Shared banner missing on ' + name)
        navigation = re.search(r'<nav class="view-tabs" aria-label="Courses">(.*?)</nav>', page, re.S)
        links = re.findall(r'<a href="([^"]+)">([^<]+)</a>', navigation[1]) if navigation else []
        if links != [('./#year9', 'Shell'), ('./#year10', 'Remove'), ('./#year11', 'Hundred'),
                     ('./teaching-chapters.html', 'A Level')] or 'aria-label="Library view"' in page:
            raise ValueError('Incorrect extension course navigation: ' + name)
    if profile == 'owner':
        for name in files:
            if name.endswith('.html') and standalone_account_menu(name):
                page = (directory / name).read_text()
                if any(page.count(f'rel="{rel}"') != 1 for rel in ('apple-touch-icon', 'manifest')):
                    raise ValueError('Missing or duplicate installation links on ' + name)
        for name in ('apple-touch-icon.png', 'apple-touch-icon-precomposed.png'):
            if (directory / name).read_bytes() != (directory / 'assets/luisa/icon-192.png').read_bytes():
                raise ValueError('Incorrect installation icon')
    for name in library_pages | TEACHING_VIEWERS:
        page = (directory / name).read_text()
        if page.count('href="https://www.geogebra.org/classic?lang=en"') != 1:
            raise ValueError('Missing GeoGebra Classic navigation: ' + name)
    for name in library_pages:
        page = (directory / name).read_text()
        navigation = re.search(r'<nav\b[^>]*aria-label="Library view"[^>]*>(.*?)</nav>', page, re.S)
        labels = re.findall(r'<a\b[^>]*>(.*?)</a>', navigation[1], re.S) if navigation else []
        if labels != ['Questions', 'Resources', 'Papers']:
            raise ValueError('Incorrect library navigation order: ' + name)
    modules = {skill_page: 'skill', 'textbook-view.html': 'textbook', 'teaching-chapters.html': 'resources', 'papers.html': 'papers'}
    for name, module in modules.items():
        page = (directory / name).read_text()
        wanted = '<meta name="luisa-preferences" content="local">' if profile == 'owner' else PREFERENCES_META
        if page.count(f'<script src="luisa-resume.js" data-module="{module}"></script>') != 1 or page.count(wanted) != 1:
            raise ValueError('Missing return-to-last-page support: ' + name)
    if has_entrance:
        classroom = json.loads((root / 'docs/evidence/igcse-147.json').read_bytes())['files']
        if not {'courses/studio.js', 'courses/studio.css', 'courses/access.js'} <= files:
            raise ValueError('Incomplete IGCSE slide viewer for ' + profile)
        published = {p.removeprefix('igcse/') for p in files if p.startswith('igcse/')}
        if published != (set(classroom) if profile == 'owner' else set()):
            raise ValueError('Incorrect IGCSE delivery for ' + profile)
        for path in published:
            lesson = directory / 'igcse' / path
            if path.endswith('/index.html'):
                text = lesson.read_text()
                for marker in ('../../app-navigation.js', 'content="owner" data-classes=', '../../assets/luisa/name-wheel.js',
                               'Student booklet</a>', 'Solutions</a>'):
                    if text.count(marker) != 1:
                        raise ValueError('IGCSE classroom control missing or repeated: ' + path + ' ' + marker)
            elif digest(lesson) != classroom[path]:
                raise ValueError('IGCSE asset changed: ' + path)
        page = (directory / 'index.html').read_text()
        wanted = '<meta name="luisa-preferences" content="local">' if profile == 'owner' else PREFERENCES_META
        if page.count('<script src="luisa-resume.js" data-module="courses"></script>') != 1 or page.count(wanted) != 1:
            raise ValueError('Missing return-to-course-page support')
    if not {'luisa-resume.js', 'papers-timing.js'} <= files:
        raise ValueError('Artifact lacks the shared resume or timing script')
    papers_page = (directory / 'papers.html').read_text()
    teacher_exam = TEACHER_ONLY_FILES & files or 'papers-exam' in papers_page or 'luisa-teacher-exam' in papers_page
    if profile == 'student' and teacher_exam:
        raise ValueError('Student artifact exposes the teacher-only exam paper')
    if profile != 'student' and not (TEACHER_ONLY_FILES <= files and papers_page.count('<script defer src="papers-exam.js"></script>') == 1 and 'id="papers-exam"' in papers_page):
        raise ValueError(profile + ' artifact lacks the teacher exam paper')
    for name in TEACHING_VIEWERS:
        page = (directory / name).read_text()
        if ('id="library" href="teaching-chapters.html"' not in page or
                page.count('class="luisa-signout"') != int(profile != 'owner') or
                page.count('class="luisa-account"') != int(profile != 'owner') or
                ('id="slide-calculator"' in page) != (profile != 'student')):
            raise ValueError('Incorrect teaching slide toolbar for ' + profile + ': ' + name)
    library = json.loads((directory / 'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    downloads = library['printDownloads']
    if not downloads or len(downloads) != len(set(downloads.values())):
        raise ValueError('Missing or ambiguous named print downloads')
    for source, alias in downloads.items():
        if source not in files or alias not in files or manifest['files'][source] != manifest['files'][alias]:
            raise ValueError('Named PDF differs from its original: ' + alias)
    if profile != 'owner' and 'challengesOrigin' in json.loads((directory / 'release.json').read_text()):
        raise ValueError('ADA release metadata contains the public teaching activity URL')
    if profile == 'staff':
        chapter_urls, _ = student_restricted_pdfs(root)
        if not chapter_urls <= files:
            raise ValueError('ADA staff artifact lacks licensed textbook chapters')
        for name in ('textbook-catalogue.json', 'teaching-catalogue.js', 'lesson-resources-data.js'):
            if (directory / name).read_bytes() != (root / name).read_bytes():
                raise ValueError('Staff chapter catalogue differs from the source: ' + name)
        if 'offline.html' in files or "navigator.serviceWorker.register(" in (directory / 'app.js').read_text():
            raise ValueError('ADA staff must use the owner-hosted offline facility')
    if profile == 'student':
        restricted_urls, restricted_hashes = student_restricted_pdfs(root)
        forbidden_names = [n for n in files if n in restricted_urls]
        forbidden_hashes = [n for n in files if Path(n).suffix.lower() == '.pdf' and (directory / n).is_file() and digest(directory / n) in restricted_hashes]
        if forbidden_names or forbidden_hashes:
            raise ValueError('Student artifact contains textbook chapter PDF files')
        if any(Path(n).name == 'offline.html' or Path(n).name.startswith('offline') or Path(n).name == 'manifest.webmanifest' for n in files):
            raise ValueError('Student artifact contains offline pack files')
        student_release = json.loads((directory / 'release.json').read_text())
        if student_release.get('edition') != 'student' or student_release.get('version') != json.loads((root / 'release.json').read_text())['version'] or student_release.get('publicBaseUrl') or 'repository' in student_release:
            raise ValueError('Student release metadata exposes an owner edition route or incorrect profile version')
        for name in files:
            path = directory / name
            if path.suffix.lower() in {'.html', '.json', '.js'}:
                text = path.read_text(errors='ignore')
                if path.suffix == '.html' and (text.count('class="luisa-signout"') != int(standalone_account_menu(name)) or
                        re.search(r'''href=["'][^"']*development-progress\.html''', text, re.I)):
                    raise ValueError('Student navigation is missing sign-out or exposes the development report: ' + name)
                if re.search(r'(?:fmq-6d9\.pages\.dev|adazmq\.marlboroughcollege\.org|github\.com/vyr66mbzmh-debug/Luisa|classpad\.net/note/)', text, re.I):
                    raise ValueError('Student artifact contains a direct owner/CG100 link: ' + name)
                if re.search(r'href=["\'][^"\']*offline\.html', text, re.I):
                    raise ValueError('Student artifact contains an offline page link: ' + name)
                for match in re.finditer(r'(?:(?:resources|printouts)/)[A-Za-z0-9._/-]+\.pdf', text, re.I):
                    source = root / match.group(0)
                    if source.is_file() and digest(source) in restricted_hashes:
                        raise ValueError('Student artifact references a textbook chapter PDF: ' + name)
                if re.search(r'navigator\.serviceWorker\.register\s*\(', text):
                    raise ValueError('Student artifact registers an offline service worker: ' + name)
        for name in ('index.html', 'teaching-chapters.html'):
            text = (directory / name).read_text()
            if 'id="book-chapter"' in text or "['Book chapter','pdf']" in text:
                raise ValueError('Student interface exposes a textbook chapter control: ' + name)
        index = (directory / 'by-skill.html').read_text()
        for control in ('id="textbook-view-link"', 'id="print-topic"', 'id="print-skill"', 'id="skill-solutions"'):
            if control not in index:
                raise ValueError('Student interface is missing a retained control: ' + control)
        source_textbook = json.loads((root / 'textbook-catalogue.json').read_text())
        expected_textbook = json.loads(json.dumps(source_textbook))
        for book in expected_textbook['books']:
            for chapter in book['chapters']:
                chapter['resources'] = [r for r in chapter.get('resources', []) if r.get('type') != 'pdf']
        student_textbook = json.loads((directory / 'textbook-catalogue.json').read_text())
        if student_textbook != expected_textbook:
            raise ValueError('Student textbook profile changed retained exercise or Luisa resource catalogue data')
        source_teaching = json.loads((root / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        expected_teaching = json.loads(json.dumps(source_teaching))
        for book in expected_teaching.values():
            for chapter in book['chapters']:
                chapter.pop('pdf', None)
        student_teaching = json.loads((directory / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        if student_teaching != expected_teaching:
            raise ValueError('Student teaching catalogue changed retained Luisa resources')
        source_lesson = json.loads((root / 'lesson-resources-data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        def strip_pdf_fields(value):
            if isinstance(value, dict):
                return {k: strip_pdf_fields(v) for k, v in value.items() if k != 'pdf'}
            if isinstance(value, list):
                return [strip_pdf_fields(v) for v in value]
            return value
        student_lesson = json.loads((directory / 'lesson-resources-data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        if student_lesson != strip_pdf_fields(source_lesson):
            raise ValueError('Student skill toolbar changed retained chapter/resource mappings')
        book_data = json.loads((directory / 'textbook-catalogue.json').read_text())
        retained = {'slides': 0, 'booklet': 0, 'solutions': 0, 'practice': 0}
        for book in book_data['books']:
            for chapter in book['chapters']:
                for resource in chapter.get('resources', []):
                    if resource.get('type') in retained and resource.get('access') == 'available' and resource.get('url'):
                        target = resolve_local(directory, resource['url'])
                        if target and target.is_file():
                            retained[resource['type']] += 1
        missing = [kind for kind, count in retained.items() if not count]
        if missing:
            raise ValueError('Student artifact lacks retained teaching/practice routes: ' + ', '.join(missing))
        if not any((directory / 'printouts').rglob('*.pdf')):
            raise ValueError('Student artifact is missing Print topic/skill PDF routes')
    return manifest


def scan(root=ROOT):
    patterns = [re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'), re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}\b'), re.compile(r'\bgithub_pat_[A-Za-z0-9_]{40,}\b'), re.compile(r'\bAKIA[A-Z0-9]{16}\b')]
    errors = []
    count = 0
    for name, content in source_files(root, text_only=True):
        count += 1
        path = Path(name)
        if path.name == '.env' or (path.name.startswith('.env.') and path.name != '.env.example') or path.suffix in {'.pem', '.key'}:
            errors.append(name)
        try:
            text = content.decode('utf-8')
        except UnicodeError:
            continue
        if any(p.search(text) for p in patterns):
            errors.append(name)
    if errors:
        for name in sorted(set(errors)):
            emit('scan_failure', file=name, message='Potential credential; value withheld')
        raise SystemExit(1)
    emit('scan_pass', files=count, limitation='Pattern scan only; full-history GitHub secret scanning is separate')


PRIVATE_HASHES = 'docs/security/private-hashes.json'
EMAIL_SCOPE = re.compile(r'(?:\.md$|^scripts/|^docs/(?!evidence/)|^\.github/|^HANDOFF|^CHANGELOG|^AGENTS|^CLAUDE)')
ALLOWED_EMAIL = re.compile(r'(?:noreply@[\w.]+|[\w.+-]+@users\.noreply\.github\.com|[\w.+-]+@example\.(?:com|org)|[\w.+-]+@[\w.-]+\.test)$')
ADDRESS_PATTERN = r'(?<![\w.-])(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?![\w-])|\b(?:\d{1,3}\.){3}\d{1,3}\b'
HOST_OR_IP = re.compile(ADDRESS_PATTERN)
EMAIL_SUFFIX = re.compile(r'@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
TOKEN = re.compile(r'[A-Za-z0-9._%+-]+' + EMAIL_SUFFIX.pattern + '|' + ADDRESS_PATTERN)
PERSONAL_PATH = re.compile(r'(?:/Users|/home)/(?!runner\b|Shared\b|<|\$|\{)[A-Za-z0-9._-]+(?![A-Za-z0-9._-])|[A-Z]:\\{1,2}Users\\{1,2}[A-Za-z0-9._-]+')
BINARY_SUFFIXES = {'.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.zip', '.gz',
                   '.pptx', '.docx', '.xlsx', '.sqlite', '.mp4', '.mp3'}


def token_variants(token):
    """A host, address or email and every parent domain (sub.host.example.org -> host.example.org, example.org)."""
    token = token.lower()
    out = {token}
    host = token.rsplit('@', 1)[-1]
    parts = host.split('.')
    out.update('.'.join(parts[i:]) for i in range(len(parts) - 1))
    return out


def private_token_hashes(root=ROOT):
    data = json.loads((root / PRIVATE_HASHES).read_text())
    return set(data['sha256'])


def source_pdf_hashes(root=ROOT):
    """SHA-256 of every owner source PDF recorded in the past-paper metadata (they must never be committed)."""
    meta = json.loads((root / 'content/exams/pilot-metadata.json').read_text())
    keys = ('questionPaperSha256', 'markSchemeSha256', 'indexedQuestionPaperSha256', 'indexedMarkSchemeSha256')
    return {p['source'][k] for p in meta['papers'] for k in keys if p['source'].get(k)}


def privacy(root=ROOT, workspace_values=None):
    """OPS-065: fail on personal paths, private hosts/addresses, stray email addresses and owner source PDFs.

    Works without private configuration (CI): private hosts and addresses are matched by committed SHA-256
    hashes. When WORKSPACE.json is available locally, its exact values are checked as well (never printed).
    """
    errors = []
    hashes = private_token_hashes(root)
    if workspace_values is None:
        sys.path.insert(0, str(root / 'scripts' / 'release'))
        import private as private_config
        try:
            workspace_values = private_config.private_values()
        except private_config.MissingPrivateConfig:
            workspace_values = set()  # no private state here (CI): hash checks only
        except Exception as error:  # private state present but unreadable: never pass silently
            emit('privacy_failure', file='WORKSPACE.json', kind='private configuration unreadable', message=type(error).__name__)
            raise SystemExit(1)
    count = 0
    for name, content in source_files(root):
        if Path(name).suffix.lower() in BINARY_SUFFIXES:
            continue
        try:
            text = content.decode('utf-8')
        except UnicodeError:
            continue  # binary file of another type
        count += 1
        if PERSONAL_PATH.search(text):
            errors.append((name, 'personal absolute path'))
        # @media also occurs alongside long embedded image data. Match the
        # required suffix first to avoid quadratic searches for a local part.
        # The token expression is unchanged and host/IP checks always run.
        addresses = TOKEN if EMAIL_SUFFIX.search(text) else HOST_OR_IP
        for token in set(addresses.findall(text)):
            if any(hashlib.sha256(v.encode()).hexdigest() in hashes for v in token_variants(token)):
                errors.append((name, 'private host or address'))
                break
        if EMAIL_SCOPE.search(name):
            for email in set(re.findall(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', text)):
                if not ALLOWED_EMAIL.fullmatch(email):
                    errors.append((name, 'email address'))
                    break
        if any(v in text for v in workspace_values):
            errors.append((name, 'value from the private configuration'))
    tracked = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], text=True).split('\0')
    pdfs = source_pdf_hashes(root)
    for name in tracked:
        if name.lower().endswith('.pdf') and (root / name).is_file():
            if digest(root / name) in pdfs:
                errors.append((name, 'owner source PDF'))
            elif re.match(r'(?:content|resources)/exams/', name):
                errors.append((name, 'PDF in past-paper content'))
    if errors:
        for name, kind in sorted(set(errors)):
            emit('privacy_failure', file=name, kind=kind, message='value withheld')
        raise SystemExit(1)
    emit('privacy_pass', files=count, private_hashes=len(hashes), source_pdf_hashes=len(pdfs), local_values=bool(workspace_values))


def release_report_check(root=ROOT):
    sys.path.insert(0, str(root / 'scripts' / 'release'))
    import report as report_tool
    errors = report_tool.check(root)
    if errors:
        for error in errors:
            emit('report_failure', message=error)
        raise SystemExit(1)
    emit('report_pass', version=report_tool.version(root))


def serve(directory, port):
    directory = Path(directory).resolve()
    if not directory.is_dir():
        raise ValueError('Build or choose a valid static directory first')
    # SimpleHTTPRequestHandler follows symlinks; reject them before exposing files.
    if any(p.is_symlink() for p in directory.rglob('*')):
        raise ValueError('Refusing to serve a directory containing symlinks')
    import functools
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as server:
        signal.signal(signal.SIGTERM, lambda *_: threading.Thread(target=server.shutdown, daemon=True).start())
        emit('serving', host='127.0.0.1', port=port)
        server.serve_forever()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('command', choices=['requirements', 'check', 'build', 'check-artifact', 'test', 'scan', 'privacy', 'report', 'gate', 'serve', 'doctor'])
    parser.add_argument('--output')
    parser.add_argument('--profile', choices=['owner', 'student', 'staff'], default='owner')
    parser.add_argument('--directory', default='dist')
    parser.add_argument('--host-profile', choices=['owner', 'student', 'staff'])
    parser.add_argument('--port', type=int, default=int(os.environ.get('PORT', '8778')))
    args = parser.parse_args()
    if args.command == 'requirements':
        (ROOT / 'docs/requirements/REQUIREMENTS.md').write_text(render_requirements())
        emit('requirements_generated')
    if args.command in ('check', 'gate'):
        check()
    if args.command in ('report', 'gate'):
        release_report_check()
    if args.command in ('test', 'gate'):
        subprocess.run([sys.executable, '-m', 'unittest', 'discover', '-s', 'tests', '-v'], cwd=ROOT, check=True)
    if args.command in ('scan', 'gate'):
        scan()
    if args.command in ('privacy', 'gate'):
        privacy()
    if args.command == 'doctor':
        sys.path.insert(0, str(ROOT / 'scripts' / 'release'))
        import doctor
        raise SystemExit(doctor.main())
    if args.command in ('build', 'gate'):
        directory = build(output=args.output, profile=args.profile)
        if os.environ.get('CF_PAGES') == '1' and args.profile == 'owner':
            compact_pages_upload(directory)
    if args.command == 'serve':
        serve(args.directory, args.port)
    if args.command == 'check-artifact':
        manifest = check_artifact(args.directory, args.host_profile or args.profile)
        emit('artifact_check_pass', edition=manifest['edition'], version=manifest['version'], revision=manifest['revision'])


if __name__ == '__main__':
    main()
