import hashlib
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from luisa import catalogue
from offline_manifest import BOOK_ALIASES


class ChapterSolutions(unittest.TestCase):
    def test_issued_calculus_and_projectiles_remain_in_sync(self):
        issued = [
            ("core-pure-2", 3, 53, "CorePure2_Ch03_Methods_In_Calculus.pdf",
             "50c40acee4deab065b5f1a3f668291ec1b79058fbc7a892d1874e255c3040d41"),
            ("applied-year-2", 6, 29, "Mechanics2_Ch06_Projectiles.pdf",
             "2b4b1b1d33d4e00c964130d7b387cfe7b55a9aabe8bea859076a007ce93bb6b1"),
        ]
        for book, chapter, count, filename, digest in issued:
            with self.subTest(book=book, chapter=chapter):
                root = ROOT / 'resources/teaching/v003' / book
                slides = json.loads((root / f'chapter-{chapter:02}.json').read_bytes())['slides']
                self.assertEqual([s['sourceSlide'] for s in slides], list(range(1, count + 1)))
                for name in (filename, f'chapter-{chapter:02}.pdf'):
                    self.assertEqual(hashlib.sha256((root / 'booklets' / name).read_bytes()).hexdigest(), digest)

    def test_exponentials_matches_issued_booklet(self):
        deck = json.loads((ROOT / 'resources/pure-year-1/v11/chapter-14.json').read_text())
        self.assertEqual([s['sourceSlide'] for s in deck['slides']], list(range(1, 55)))
        for slide in deck['slides']:
            self.assertNotRegex(slide['title'], r'(?i)\bpages?\s+\d')
            ids = [shape['id'] for shape in slide['shapes']]
            self.assertEqual(len(ids), len(set(ids)), slide['id'])

    def test_chapters_use_accepted_solution_pdfs(self):
        teaching = catalogue()
        evidence = json.loads((ROOT / 'docs/evidence/v056-booklets.json').read_text())['chapters']
        # Retain the historical v0.56 acceptance record. Apply only independently
        # reviewed replacement PDFs. Check every current fingerprint, and the
        # historical fingerprint/page count for matched canonical chapter records.
        replacements = json.loads((ROOT / 'docs/evidence/v059-integration.json').read_text())['mathematics']['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v083-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v084-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v086-moments.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v087-moments.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v108-moments.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v111-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v112-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v113-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v114-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v115-exponentials.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v115-chapter-reviews.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v116-chapter-reviews.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/matrices-reviewed-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v118-teaching-pdfs.json').read_text())['pdfs']
        replacements += json.loads((ROOT / 'docs/evidence/v133-projectiles.json').read_text())['pdfs']
        replacements += json.loads((ROOT / "docs/evidence/v137-worked-pdfs.json").read_text())["pdfs"]
        replacements += json.loads((ROOT / "docs/evidence/v143-teaching-pdfs.json").read_text())["pdfs"]
        latest = {}
        for replacement in replacements:
            path = replacement['path']
            if path in latest:
                self.assertEqual(latest[path], replacement['before'])
            latest[path] = replacement['after']
            for record in evidence.values():
                for kind in ('booklet', 'solutions'):
                    if record[kind]['file'] == replacement['path']:
                        self.assertEqual(record[kind]['sha256'], replacement['before'])
                        self.assertEqual(record[kind]['pages'], replacement['pages'])
                        record[kind]['sha256'] = replacement['after']
                        record[kind]['pages'] = replacement.get('updatedPages', replacement['pages'])
        for path, digest in latest.items():
            self.assertEqual(hashlib.sha256((ROOT / path).read_bytes()).hexdigest(), digest)
        textbook = json.loads((ROOT / 'textbook-catalogue.json').read_text())
        # REP-147 moved the chapter table to the historical release only.
        # Keep every fingerprint and catalogue check against the live files.
        progress = (ROOT / 'release-report-1.46.html').read_text()
        current = (ROOT / 'development-progress.html').read_text()
        self.assertNotIn('class="chapter-links"', current)
        self.assertIn('<h2>IGCSE resources</h2>', current)
        seen = set()
        for book in textbook['books']:
            key = BOOK_ALIASES.get(book['id'], book['id'])
            if key in {'further-mechanics-1', 'further-statistics-1'}:
                # These v1.04 chapter links introduce question practice only.
                self.assertFalse(any(ch['resources'] for ch in book['chapters']))
                continue
            chapters = {c['number']: c for c in teaching[key]['chapters']}
            for topic in book['chapters']:
                chapter = chapters[int(topic['id'])]
                url = chapter['solutions']
                record = evidence[f"{key}-{chapter['number']}"]
                with self.subTest(book=key, chapter=chapter['number']):
                    self.assertEqual(url, record['solutions']['file'])
                    self.assertTrue(url.endswith(' SOLUTIONS.pdf'))
                    self.assertNotIn(url, seen)
                    seen.add(url)
                    self.assertNotEqual(url, chapter['booklet'])
                    self.assertEqual(hashlib.sha256((ROOT / url).read_bytes()).hexdigest(), record['solutions']['sha256'])
                    self.assertEqual([r['url'] for r in topic['resources'] if r['type'] == 'solutions' and r['access'] == 'available'], [url])
                    pupil = ROOT / chapter['booklet']
                    self.assertEqual(hashlib.sha256(pupil.read_bytes()).hexdigest(), record['booklet']['sha256'])
                    alias = pupil.with_name(f"chapter-{chapter['number']:02}.pdf")
                    self.assertEqual(hashlib.sha256(alias.read_bytes()).hexdigest(), record['booklet']['sha256'])
                    self.assertEqual(progress.count(f'<a href="{url}">Solutions</a>'), 1)
        self.assertEqual(len(seen), 62)
        self.assertEqual(sum(r['solutions']['pages'] for r in evidence.values()), 1520)

    def test_review_status_matches_the_shipped_file(self):
        import html
        from scripts.release.report import colour_resource_links

        report = colour_resource_links((ROOT / 'release-report-1.46.html').read_text(), ROOT)
        approvals = json.loads((ROOT / 'docs/evidence/teaching-resource-reviews.json').read_text())
        for label in ('pure', 'applied'):
            evidence = json.loads((ROOT / f'docs/evidence/v137-{label}.json').read_text())
            self.assertFalse(evidence['reviews'].keys() & evidence['pending'].keys())
            for group, status in [('reviews', 'Reviewed'), ('pending', 'Awaiting review')]:
                for href, row in evidence[group].items():
                    # Later releases may replace the reviewed file or reprint a correction.
                    live_hash = hashlib.sha256((ROOT / row['path']).read_bytes()).hexdigest()
                    if row['sha256'] != live_hash:
                        continue
                    if group == 'pending':
                        self.assertNotEqual(approvals.get(href, {}).get('sha256'), live_hash)
                    self.assertIn(f'href="{html.escape(href)}" title="{status}"', report, href)
