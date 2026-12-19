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
