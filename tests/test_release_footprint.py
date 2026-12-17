import hashlib
import json
import os
from pathlib import Path
import tempfile
import unittest
from scripts.release.footprint import footprint


class Footprint(unittest.TestCase):
    def test_separate_logical_files_shared_content_and_physical_links(self):
        with tempfile.TemporaryDirectory() as d:
            dirs = [Path(d) / name for name in ('owner', 'staff')]
            for folder in dirs:
                folder.mkdir()
                item = dict(sha256=hashlib.sha256(b'example').hexdigest(), bytes=7)
                (folder / 'build-manifest.json').write_text(json.dumps(dict(
                    edition=folder.name, revision='same', dirty=False, files={'x.pdf': item})))
            original = dirs[0] / 'x.pdf'
            original.write_bytes(b'example')
            os.link(original, dirs[1] / 'x.pdf')
            report = footprint(dirs)
            self.assertEqual(report['logicalBytes'], 14)
            self.assertEqual(report['distinctBytes'], 7)
            self.assertEqual(report['allocatedBytesByInode'], original.stat().st_blocks * 512)
            self.assertNotIn('x.pdf', json.dumps(report))
            with self.assertRaisesRegex(ValueError, 'distinct'):
                footprint([dirs[0], dirs[0]])
            manifest = dirs[1] / 'build-manifest.json'
            manifest.write_text(manifest.read_text().replace('same', 'other'))
            with self.assertRaisesRegex(ValueError, 'different revisions'):
                footprint(dirs)

    def test_pdf_links_are_scoped_to_each_edition_and_fall_back_to_copy(self):
        from unittest.mock import patch
        from scripts.luisa import write_packaged_file
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            index = {}
            first = root / 'one.pdf'
            second = root / 'two.pdf'
            data = b'%PDF-example'
            original = write_packaged_file(first, data, index)
            self.assertEqual(write_packaged_file(second, data, index), original)
            self.assertTrue(first.samefile(second))
            for name, content, seen in [('new-edition.pdf', data, {}), ('different.pdf', b'other', index), ('entry.html', data, index)]:
                path = root / name
                write_packaged_file(path, content, seen)
                self.assertFalse(first.samefile(path))
            with patch('os.link', side_effect=OSError('unsupported')):
                copy = root / 'fallback.pdf'
                self.assertEqual(write_packaged_file(copy, data, index), original)
                self.assertEqual(copy.read_bytes(), data)
                self.assertFalse(first.samefile(copy))
            with self.assertRaises(FileExistsError):
                write_packaged_file(first, b'unexpected replacement', index)
            self.assertEqual(second.read_bytes(), data)

    def test_brief_returns_only_requested_requirements(self):
        from scripts.release.brief import brief
        rows = brief(['EFF-04', 'EFF-03', 'EFF-04'])
        self.assertEqual([r['id'] for r in rows], ['EFF-04', 'EFF-03'])
        self.assertTrue(all(row['acceptance'] for row in rows))
        with self.assertRaisesRegex(ValueError, 'Unknown'):
            brief(['EFF-03', 'UNKNOWN'])
