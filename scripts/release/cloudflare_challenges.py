"""Stage the online teaching activity for a separate Cloudflare Pages site."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from urllib.parse import urlsplit

from challenge_pack import EVIDENCE, ROOT, fingerprint, inventory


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
        for name in ('assets/luisa/logo.png', 'extensions.css', 'pirate-game.css',
                     'courses/assets/KaTeX_Main-Regular.woff2', 'vendor/LICENSE-katex.txt',
                     'vendor/katex.min.css', 'vendor/katex.min.js'):
            (staged / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, staged / name)
        shutil.copytree(ROOT / 'vendor/fonts', staged / 'vendor/fonts')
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
