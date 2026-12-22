import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]

def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

app = load('luisa')
usage = load('usage')

class ToolingAcceptance(unittest.TestCase):
    def test_publish_compiled_diagrams_and_retain_the_sources_in_git(self):
        drawings = list((ROOT / 'resources/im').glob('*.tex'))
        self.assertGreaterEqual(len(drawings), 1043)
        for source in drawings:
            svg = source.with_suffix('.svg')
            self.assertFalse(app.is_public(source.relative_to(ROOT).as_posix()))
            self.assertTrue(app.is_public(svg.relative_to(ROOT).as_posix()))
            self.assertIn(b'<svg', svg.read_bytes()[:2048])

    def test_ada_editions_remove_public_challenges_destination(self):
        metadata = b'{"challengesOrigin":"https://teacher.example.org"}'
        for staff in (False, True):
            with self.subTest(staff=staff):
                output = app.student_content('release.json', metadata, set(), set(), ROOT, staff=staff)
                self.assertNotIn('challengesOrigin', json.loads(output))

    def test_ada_lesson_account_belongs_to_the_viewer_only(self):
        for staff in (False, True):
            for name in app.TEACHING_VIEWERS | {'resources/quiet-job/index.html', 'resources/models/index.html'}:
                with self.subTest(staff=staff, name=name):
                    source = (ROOT / name).read_bytes()
                    page = app.student_content(name, source, set(), set(), ROOT, staff=staff)
                    if name.startswith('resources/'):
                        self.assertNotIn(b'luisa-session', page)
                        self.assertNotIn(b'luisa-signout', page)
                        continue
                    self.assertEqual(page.count(b'luisa-signout'), 1)
                    self.assertEqual(page.count(b'<!--luisa-account-name-->'), 1)
                    toolbar = page.split(b'<header class="slide-toolbar">')[1].split(b'</header>')[0]
                    self.assertIn(b'<!--luisa-account-name-->', toolbar)
                    self.assertIn(b'class="luisa-signout"', toolbar)
                    self.assertEqual(b'id="slide-calculator"' in toolbar, staff)

    def test_pages_keeps_headroom_with_identical_skill_pdfs(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            target = 'printouts/named/Topic answers.pdf'
            alias = 'resources/skill-solutions/pure/answers.pdf'
            distinct = 'resources/skill-solutions/pure/other.pdf'
            files = {}
            for path, body in [(target, b'answers'), (alias, b'answers'), (distinct, b'other')]:
                (root / path).parent.mkdir(parents=True, exist_ok=True)
                (root / path).write_bytes(body)
                files[path] = dict(sha256=hashlib.sha256(body).hexdigest(), bytes=len(body))
            manifest = root / 'build-manifest.json'
            manifest.write_text(json.dumps(dict(edition='owner', files=files)))
            with patch.object(Path, 'rglob', return_value=[manifest] * 19901):
                app.compact_pages_upload(root)
            self.assertEqual((root / '_redirects').read_text(),
                             f'/{alias} /printouts/named/Topic%20answers.pdf 200\n')
            self.assertFalse((root / alias).exists())
            self.assertEqual((root / target).read_bytes(), b'answers')
            self.assertEqual((root / distinct).read_bytes(), b'other')

    def test_pages_reuses_identical_numbered_booklets_in_the_same_directory(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            folder = 'resources/teaching/v003/core-pure-1/booklets/'
            target = folder + 'Core Pure Matrices.pdf'
            alias = folder + 'chapter-06.pdf'
            other = folder + 'chapter-07.pdf'
            second = folder + 'Core Pure Algebra.pdf'
            second_alias = folder + 'chapter-02.pdf'
            files = {}
            for path, content in [(target, b'matrices'), (alias, b'matrices'), (other, b'different'),
                                  (second, b'algebra'), (second_alias, b'algebra'),
                                  ('data.js', b'window.data={"printDownloads":{}};')]:
                (root / path).parent.mkdir(parents=True, exist_ok=True)
                (root / path).write_bytes(content)
                files[path] = {'sha256': app.digest(root / path), 'bytes': len(content)}
            (root / 'build-manifest.json').write_text(json.dumps({'edition': 'owner', 'files': files}))
            app.compact_pages_upload(root, file_limit=6)
            rules = (root / '_redirects').read_text().splitlines()
            self.assertIn('/' + alias + ' /' + target.replace(' ', '%20') + ' 200', rules)
            self.assertFalse((root / alias).exists())
            self.assertTrue((root / other).exists())
            self.assertEqual(app.digest(root / target), files[alias]['sha256'])

    def test_pages_reuses_identical_sibling_diagrams_only_when_needed(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            files = {}
            for name, data in [('one/a.svg', b'a'), ('two/b.svg', b'a'), ('two/c.svg', b'a'),
                               ('two/d.svg', b'b'), ('two/e.svg', b'b')]:
                key = 'resources/' + name
                (root / key).parent.mkdir(parents=True, exist_ok=True)
                (root / key).write_bytes(data)
                files[key] = {'sha256': app.digest(root / key), 'bytes': len(data)}
            (root / 'data.js').write_text('window.data={"printDownloads":{}};')
            manifest = json.dumps({'edition': 'owner', 'files': files})
            (root / 'build-manifest.json').write_text(manifest)
            app.compact_pages_upload(root, file_limit=7)
            self.assertFalse((root / '_redirects').exists())
            app.compact_pages_upload(root, file_limit=6)
            self.assertEqual((root / '_redirects').read_text().splitlines(), [
                '/resources/two/c.svg /resources/two/b.svg 200',
                '/resources/two/e.svg /resources/two/d.svg 200'])
            self.assertEqual((root / 'build-manifest.json').read_text(), manifest)
            self.assertEqual(sum(p.is_file() for p in root.rglob('*')), 6)
            self.assertEqual(app.digest(root / 'resources/two/b.svg'), files['resources/two/c.svg']['sha256'])

    def test_pages_upload_preserves_duplicate_image_urls_and_manifest(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'assets').mkdir()
            files = {}
            for name, data in [('a.png', b'one'), ('b.png', b'one'), ('c.png', b'two')]:
                key = 'assets/' + name
                (root / key).write_bytes(data)
                files[key] = {'sha256': app.digest(root / key)}
            manifest = json.dumps({'edition': 'owner', 'files': files})
            (root / 'build-manifest.json').write_text(manifest)
            app.compact_pages_upload(root)
            self.assertEqual((root / '_redirects').read_text(), '/assets/b.png /assets/a.png 200\n')
            self.assertFalse((root / 'assets/b.png').exists())
            self.assertEqual(app.digest(root / 'assets/a.png'), files['assets/b.png']['sha256'])
            self.assertEqual((root / 'assets/c.png').read_bytes(), b'two')
            self.assertEqual((root / 'build-manifest.json').read_text(), manifest)

    def test_pages_upload_serves_original_pdf_from_its_named_download(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source = 'printouts/q1.pdf'
            named = 'printouts/named/Core Pure Q1.pdf'
            (root / named).parent.mkdir(parents=True)
            files = {}
            for path in (source, named):
                (root / path).write_bytes(b'%PDF-test')
                files[path] = {'sha256': app.digest(root / path), 'bytes': 9}
            (root / 'data.js').write_text('window.library=' + json.dumps({'printDownloads': {source: named}}))
            (root / 'assets').mkdir()
            for name in ('a.png', 'b.png'):
                path = 'assets/' + name
                (root / path).write_bytes(b'img')
                files[path] = {'sha256': app.digest(root / path), 'bytes': 3}
            manifest = json.dumps({'edition': 'owner', 'files': files})
            (root / 'build-manifest.json').write_text(manifest)
            app.compact_pages_upload(root, file_limit=5)
            self.assertIn('/printouts/q1.pdf /printouts/named/Core%20Pure%20Q1.pdf 200',
                          (root / '_redirects').read_text().splitlines())
            self.assertFalse((root / source).exists())
            self.assertEqual(app.digest(root / named), files[source]['sha256'])
            self.assertEqual((root / 'build-manifest.json').read_text(), manifest)

    def test_public_boundary_excludes_docs_secrets_and_private_materials_DEV_006(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            for name in ['index.html', '.env', 'AGENTS.md', 'README.md', 'release.json']:
                (root / name).write_text('x')
            (root / 'materials').mkdir()
            (root / 'materials/source.pdf').write_bytes(b'%PDF-')
            (root / 'assets').mkdir()
            (root / 'assets/logo.svg').write_text('<svg/>')
            names = {p.relative_to(root).as_posix() for p in app.public_files(root)}
            self.assertEqual(names, {'index.html', 'release.json', 'assets/logo.svg'})

    def test_symlink_input_is_rejected_OPS_007(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root / 'index.html').symlink_to('/etc/hosts')
            with self.assertRaises(ValueError):
                list(app.public_files(root))

    def test_path_escape_and_fallback_destinations_FR_006(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            ((root / 'teaching-chapters.html').resolve()).write_text('hello')
            self.assertEqual(app.resolve_local(root, 'teaching-chapters#x'), (root / 'teaching-chapters.html').resolve())
            self.assertIsNone(app.resolve_local(root, 'https://example.com/chapter.pdf'))
            for value in ['../private.pdf', '%2e%2e/private.pdf']:
                with self.assertRaises(ValueError):
                    app.resolve_local(root, value)

    def test_hash_detects_actual_content_change_OPS_007(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'chapter.pdf'
            p.write_bytes(b'%PDF-one')
            first = app.digest(p)
            self.assertEqual(first, hashlib.sha256(b'%PDF-one').hexdigest())
            p.write_bytes(b'%PDF-two')
            self.assertNotEqual(app.digest(p), first)

    def test_rebuild_refuses_owner_directory_OPS_007(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            output = root / 'owner'
            output.mkdir()
            (output / 'keep.txt').write_text('preserve')
            with self.assertRaises(ValueError):
                app.build(root=root, output=output)
            self.assertEqual((output / 'keep.txt').read_text(), 'preserve')

    def test_generated_requirements_are_deterministic_DEV_001(self):
        self.assertEqual(app.render_requirements(), (ROOT / 'docs/requirements/REQUIREMENTS.md').read_text())
        data = json.loads((ROOT / 'docs/requirements/register.json').read_text())
        ids = [r['id'] for r in data['requirements']]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertIn('B03', ids)
        self.assertIn('FR-012', ids)

    def test_git_source_overlay_preserves_edits_and_deletions_OPS_007(self):
        import subprocess
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            subprocess.run(['git', 'init', '-q', str(root)], check=True)
            (root / 'index.html').write_text('old')
            (root / 'gone.css').write_text('old')
            subprocess.run(['git', '-C', str(root), 'add', '.'], check=True)
            subprocess.run(['git', '-C', str(root), '-c', 'user.name=Tooling', '-c', 'user.email=tooling@users.noreply.github.com', 'commit', '-qm', 'fixture'], check=True)
            (root / 'index.html').write_text('new')
            (root / 'gone.css').unlink()
            (root / 'release.json').write_text('{}')
            values = dict(app.source_files(root))
            self.assertEqual(values['index.html'], b'new')
            self.assertNotIn('gone.css', values)
            self.assertIn('release.json', values)

    def test_usage_does_not_invent_task_cost_DEV_005(self):
        with tempfile.TemporaryDirectory() as d:
            state = Path(d)
            args = dict(task='test-task', provider='example', model='unknown', remaining=80.0, reset_at='window1', tokens=None, artifacts=None, rework=None)
            usage.record(argparse.Namespace(action='start', **args), state)
            args.update(remaining=95.0, reset_at='window2')
            row = usage.record(argparse.Namespace(action='end', **args), state)
            self.assertIsNone(row['accountObservedDeltaPP'])
            self.assertIsNone(row['reportedTaskTokens'])
            self.assertGreaterEqual(row['elapsedSeconds'], 0)
            self.assertEqual(len((state / 'usage.jsonl').read_text().splitlines()), 2)

    def test_usage_preserves_same_window_observation_DEV_005(self):
        with tempfile.TemporaryDirectory() as d:
            args = dict(task='test-task', provider='example', model='unknown', remaining=80.0, reset_at='window1', tokens=None, artifacts=None, rework=None)
            usage.record(argparse.Namespace(action='start', **args), Path(d))
            args['remaining'] = 79
            row = usage.record(argparse.Namespace(action='end', **args), Path(d))
            self.assertEqual(row['accountObservedDeltaPP'], 1.0)
            self.assertIn('not exact', row['attribution'])

if __name__ == '__main__':
    unittest.main()
