"""Stage the online teaching activity for a separate Cloudflare Pages site."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit

from challenge_pack import EVIDENCE, ROOT, fingerprint, inventory
from student_server import banner, maths_challenges


def stage(source, destination, site):
    source, destination = source.resolve(), destination.resolve()
    if destination.exists() or destination.is_relative_to(ROOT) or destination.is_relative_to(source):
        raise ValueError('Choose a new private staging directory outside the source and Git checkout.')
    if urlsplit(site).scheme != 'https' or urlsplit(site).path.strip('/'):
        raise ValueError('The Luisa site must be an HTTPS origin.')
    expected = json.loads(EVIDENCE.read_text())
    if fingerprint(inventory(source)) != expected:
        raise ValueError('The activity differs from its verified inventory.')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        staged = Path(tmp) / 'site'
        pack = staged / 'maths-challenges'
        shutil.copytree(source, pack)
        if fingerprint(inventory(pack)) != expected:
            raise ValueError('The activity changed during staging.')
        for name in maths_challenges.PAGES:
            page = pack / name
            page.write_text(banner.challenge_page(page.read_text(), name))
        assets = ('assets/luisa/banner.css', 'assets/luisa/banner.js', 'assets/luisa/logo.png', 'extensions.css', 'pirate-game.css',
                  'courses/assets/KaTeX_Main-Regular.woff2', 'vendor/LICENSE-katex.txt',
                  'vendor/katex.min.css', 'vendor/katex.min.js')
        tracked = subprocess.check_output(['git', 'ls-tree', '-r', '-z', 'HEAD', '--', *assets, 'vendor/fonts'], cwd=ROOT)
        copied = set()
        for entry in tracked.rstrip(b'\0').split(b'\0'):
            metadata, path = entry.decode().split('\t', 1)
            mode, kind, oid = metadata.split()
            if mode != '100644' or kind != 'blob':
                raise ValueError('Expected a regular tracked teaching asset: ' + path)
            target = staged / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(subprocess.check_output(['git', 'cat-file', 'blob', oid], cwd=ROOT))
            copied.add(path)
        if not set(assets) <= copied or not any(name.startswith('vendor/fonts/') for name in copied):
            raise ValueError('Missing tracked teaching asset or fonts')
        # The source pages link one level up to the main site's course and Extensions navigation.
        origin = site.rstrip('/')
        (staged / '_redirects').write_text(''.join(f'{path} {origin}{path} 302\n' for path in
                                                 ('/', '/extensions', '/extensions.html', '/teaching-chapters', '/teaching-chapters.html')))
        (staged / '_headers').write_text('/*\n  Cache-Control: private, no-store\n  X-Content-Type-Options: nosniff\n')
        (staged / '404.html').write_text('<!doctype html><title>Luisa</title><p>Page unavailable.</p>')
        files = [p for p in staged.rglob('*') if p.is_file()]
        if len(files) > 20000 or any(p.stat().st_size > 25 * 1024 * 1024 for p in files):
            raise ValueError('Staged files exceed Cloudflare Pages upload limits.')
        staged.rename(destination)
    return len(files)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    site = json.loads((ROOT / 'release.json').read_text())['publicBaseUrl']
    print(f'Staged {stage(args.source, args.destination, site)} files.')
