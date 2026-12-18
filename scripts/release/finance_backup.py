"""Build the encrypted assets for the public Pages companion outside the repository.

Run from the checked owner build, with cryptography installed in the private
release environment. Deploy only the newly returned site directory. Never
deploy the parent directory or include this pack in any site manifest.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT)]
import ada
import private
from student_server import finance


def owner_secret(folder):
    file = folder / 'owner-password.txt'
    if not file.exists():
        with file.open('x') as handle:
            handle.write(secrets.token_urlsafe(32) + '\n')
    if file.is_symlink() or file.stat().st_mode & 0o077:
        raise SystemExit('Insecure password file')
    key = file.read_text().strip()
    if not re.fullmatch(r'[a-zA-Z0-9_-]{43}', key):
        raise SystemExit('Invalid backup credential')
    return key


def viewer_files(dist):
    viewer = 'teaching-lesson-viewer.html'
    page = (dist / viewer).read_text()
    page = re.sub(r'<script [^>]*src="(?:automatic-downloads|offline-register|recent-chapters|assets/luisa/name-wheel)\.js[^"]*"[^>]*></script>', '', page)
    page = page.replace('href="teaching-chapters.html"', 'href="/"')
    yield viewer, page.encode()
    yield 'teaching-catalogue.js', b'window.LUISA_TEACHING={};'
    files = {'assets/luisa/banner.png', 'assets/luisa/geogebra-gold.png',
             'assets/luisa/icon-512.png', 'assets/luisa/icon-192.png', 'manifest.webmanifest',
             'assets/luisa/slide-controls.svg', 'luisa.css', 'app-navigation.js',
             'assets/luisa/banner.js', 'assets/luisa/banner.css'}
    for name in re.findall(r'(?:src|href)="([^"?#]+)', page):
        if name.startswith('https://') or name in ('/', 'teaching-catalogue.js'):
            continue
        files.add(str(Path(name)))
    for folder in ('vendor/fonts', 'courses/assets'):
        files.update(str(p.relative_to(dist)) for p in (dist / folder).glob('*.woff2'))
    for name in sorted(files):
        path = dist / name
        if not path.resolve().is_relative_to(dist) or path.resolve() != path or not path.is_file():
            raise SystemExit('Unexpected viewer dependency')
        yield name, path.read_bytes()


def course_files(source):
    for book, entries in ada.finance_inventory(source).items():
        for name, digest in entries.items():
            data = (source / book / name).read_bytes()
            if not finance.permitted(book, name, True) or hashlib.sha256(data).hexdigest() != digest:
                raise SystemExit('Unexpected private resource')
            prefix = finance.BASE + book + '/'
            if name == 'index.html':
                library = (ROOT / 'dist/teaching-chapters.html').read_text()
                page = finance.course_header(data.decode(), library, owner=True)
                if 'luisa-signout' in page or '__LUISA_SESSION_CSRF__' in page:
                    raise SystemExit('Unexpected account controls in public course')
                # The standalone content host has no class data or offline packs.
                page = re.sub(r'<script [^>]*name-wheel\.js[^>]*></script>', '', page)
                for link in ('by-skill.html', 'papers.html', 'teaching-chapters.html',
                             'offline.html', 'development-progress.html'):
                    page = page.replace('href="../../../../' + link + '"',
                                        'href="https://fmq-6d9.pages.dev/' + link + '"')
                data = page.encode()
            if name == 'course.js':
                data = finance.course_script(data.decode(), True).encode()
            if name == 'index.json' and book == finance.BOOK:
                index = json.loads(data)
                for chapter in index['chapters']:
                    pdf = f"textbook/chapter-{chapter['number']:02}.pdf"
                    if pdf in entries:
                        chapter['pdf'] = prefix + pdf
                data = json.dumps(index).encode()
            yield prefix + name, data


def build():
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    os.umask(0o077)
    state = private.state_dir()
    folder = state / 'finance-backup'
    if folder.resolve().is_relative_to(ROOT) or folder.is_symlink():
        raise SystemExit('Private staging directory required')
    folder.mkdir(mode=0o700, exist_ok=True)
    key = owner_secret(folder)
    cipher = AESGCM(hashlib.sha256(('pack:' + key).encode()).digest())
    target = Path(tempfile.mkdtemp(prefix='site-', dir=folder))
    sealed = target / 'sealed'
    sealed.mkdir()
    expected = set()
    for files in (viewer_files(ROOT / 'dist'), course_files(state / 'school-resources')):
        for name, data in files:
            if not re.fullmatch(r'[A-Za-z0-9_./-]+', name) or name.startswith('/') or '..' in name:
                raise SystemExit('Invalid resource path')
            url = ('/' + name).encode()
            file = sealed / (hashlib.sha256(url).hexdigest() + '.bin')
            iv = secrets.token_bytes(12)
            with file.open('xb') as out:
                out.write(iv + cipher.encrypt(iv, data, url))
            blob = file.read_bytes()
            if cipher.decrypt(blob[:12], blob[12:], url) != data or len(blob) > 25_000_000:
                raise SystemExit('Invalid encrypted object')
            expected.add(file)
    worker = target / '_worker.js'
    worker.write_bytes((HERE / 'finance-worker.js').read_bytes())
    if set(target.rglob('*')) != expected | {worker, sealed} or key.encode() in worker.read_bytes():
        raise SystemExit('Unexpected output')
    print(target.name)


if __name__ == '__main__':
    build()
