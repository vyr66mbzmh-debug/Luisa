"""Package just the isolated, stateless GeoGebra frame from a checked owner build."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from student_server.banner import strip_install_links  # noqa: E402

LESSONS = 'https://adazmq.marlboroughcollege.org'
FILES = ('index.html', 'app.css', 'app.js', 'progressions.js', 'source-panel.js',
         'construction.js', 'studies.js', 'functions.js', 'parser.js', 'plot.js')


def stage(dist, destination):
    manifest = json.loads((dist / 'build-manifest.json').read_bytes())
    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True, cwd=ROOT).strip()
    if manifest['edition'] != 'owner' or manifest['dirty'] or manifest['revision'] != revision:
        raise ValueError('Expected a clean matching owner build')
    if destination.exists() or destination.resolve().is_relative_to(ROOT):
        raise ValueError('Use a new staging directory outside the repository')
    names = ['resources/models/' + name for name in FILES]
    names.extend(['vendor/katex.min.css', 'vendor/katex.min.js'])
    names.extend(n for n in manifest['files'] if n.startswith('vendor/fonts/KaTeX_')
                 and Path(n).suffix in ('.woff2', '.woff', '.ttf') and Path(n).parent == Path('vendor/fonts'))
    destination.mkdir(parents=True)
    for name in names:
        data = (dist / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != manifest['files'][name]['sha256']:
            raise ValueError('Unexpected model frame content')
        if name.endswith('/index.html'):
            if data.count(b'<html ') != 1 or b'luisa-session' in data:
                raise ValueError('Expected the isolated viewer')
            data = strip_install_links(data.decode('utf-8')).encode('utf-8')
            data = data.replace(b'<html ', f'<html data-lesson-origin="{LESSONS}" '.encode())
        path = destination / name
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)
    (destination / '404.html').write_text('Not found')
    (destination / '_headers').write_text(
        f"/*\n  Content-Security-Policy: frame-ancestors {LESSONS}; form-action 'none'; base-uri 'none'\n"
        "  Referrer-Policy: no-referrer\n  X-Robots-Tag: noindex\n  Cache-Control: no-cache\n")
    print(f'Isolated frame from {revision}, {len(names)} assets')


if __name__ == '__main__':
    stage(ROOT / 'dist', Path(sys.argv[1]))
