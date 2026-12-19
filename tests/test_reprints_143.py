"""Keep the reprints, their alternate download routes and embedded activities in sync."""
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'docs/evidence'


def read(name):
    return json.loads((EVIDENCE / name).read_bytes())


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


class Reprints(unittest.TestCase):
    def test_all_held_editions_replaced(self):
        old = {r['path']: r['sha256'] for group in ('pure', 'applied')
               for r in read(f'v137-{group}.json')['pending'].values()}
        proof = read('v143-teaching-pdfs.json')
        approved = read('teaching-resource-reviews.json')
        self.assertEqual(len(old), 18)
        self.assertEqual(len(proof['pdfs']), 36)
        self.assertEqual({r['path']: r['before'] for r in proof['pdfs'] if 'alias' in r}, old)
        for r in proof['pdfs'] + proof['decks']:
            path = r['path']
            with self.subTest(path=path):
                self.assertNotEqual(r['before'], r['after'])
                self.assertEqual(r['after'], digest(path))
                self.assertEqual(approved[r.get('viewer', path)]['sha256'], r['after'])
                if 'alias' in r:
                    self.assertEqual(digest(r['alias']), r['after'])
                if 'textbook' in r:
                    self.assertEqual(digest(r['textbook']), r['textbookSha256'])

    def test_pearson_models_use_lesson_dock(self):
        proof = read('v143-teaching-pdfs.json')
        decks = {r['viewer']: r['path'] for r in proof['decks']}
        self.assertEqual(len({x['worksheet'] for x in proof['pearson']}), 7)
        for row in proof['pearson']:
            slides = json.loads((ROOT / decks[row['viewer']]).read_bytes())['slides']
            models = [s for s in slides[row['slide'] - 1]['shapes']
                      if (s.get('media') or {}).get('type') == 'geogebra']
            self.assertEqual(len(models), 1)
            self.assertTrue(models[0]['screenOnly'])
            media = models[0]['media']
            self.assertTrue(media['docked'])
            self.assertEqual(media['worksheet'], row['worksheet'])
            self.assertEqual(media['id'], row['material'])
            self.assertNotIn(media['worksheet'], proof['exceptions'])

    def test_questions_on_adjoining_panels_survive_export(self):
        import pymupdf as pdf

        proof = read('v143-teaching-pdfs.json')
        cases = {
            'Statistics2_Ch03_': (22, ('binomial probability functions',)),
            'Pure1_Ch09_': (21, ('10 cm', '8 cm', '40°')),
        }
        for prefix, (page_number, terms) in cases.items():
            paths = [r['path'] for r in proof['pdfs'] if Path(r['path']).name.startswith(prefix)]
            self.assertEqual(len(paths), 2)
            for path in paths:
                with self.subTest(path=path), pdf.open(ROOT / path) as document:
                    page = document[page_number - 1]
                    upper = pdf.Rect(0, 0, page.rect.width, page.rect.height / 2)
                    text = ' '.join(page.get_text(clip=upper).split())
                    for term in terms:
                        self.assertIn(term, text)
