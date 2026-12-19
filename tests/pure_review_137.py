"""Check the Pure teaching files at the v1.37 review point, before merging evidence."""
import hashlib
import json
from pathlib import Path
import unittest

import pymupdf as pdf


ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = json.loads((ROOT / 'teaching-catalogue.js').read_text().split('=', 1)[1].strip().rstrip(';'))
REVIEW = json.loads((ROOT / 'docs/evidence/v137-pure.json').read_text())


REPRINT = json.loads((ROOT / 'docs/evidence/v143-teaching-pdfs.json').read_text())
REPLACED = {r['path']: r for group in ('decks', 'pdfs') for r in REPRINT[group]}


def current(path, original):
    if path not in REPLACED:
        return original
    replacement = REPLACED[path]
    if replacement['before'] != original:
        raise AssertionError(f'Unexpected predecessor for {path}')
    return replacement['after']


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


class PureReview(unittest.TestCase):
    def test_catalogue_targets(self):
        accepted, held = REVIEW['reviews'], REVIEW['pending']
        self.assertTrue(accepted.keys().isdisjoint(held))
        records = {**accepted, **held}
        targets = set()
        for entry in REVIEW['chapters']:
            year, number = entry['year'], entry['number']
            chapters = CATALOGUE[f'maths-pure-year-{year}']['chapters']
            chapter = next(c for c in chapters if c['number'] == number)
            with self.subTest(year=year, chapter=number):
                self.assertEqual(entry['title'], chapter['title'])
                self.assertEqual(entry['textbookSha256'], digest(chapter['pdf']))
                pupil = Path(chapter['booklet'])
                deck_path = pupil.parent.parent / f'chapter-{number:02}.json'
                deck = json.loads((ROOT / deck_path).read_bytes())
                slides = deck['slides']
                self.assertEqual(len(slides), entry['panels'])
                self.assertEqual(sum(len(s['covers']) for s in slides), entry['individualReveals'])
                self.assertEqual(
                    {str(n): shape['media']['id']
                     for n, slide in enumerate(slides, 1) for shape in slide['shapes']
                     if shape.get('media', {}).get('type') == 'geogebra'},
                    entry['geogebraPositions'],
                )
                targets.update(chapter[k] for k in ('slides', 'booklet', 'solutions'))
                self.assertEqual(accepted[chapter['slides']]['path'], str(deck_path))
                self.assertEqual(accepted[chapter['solutions']]['path'], chapter['solutions'])
                self.assertEqual(digest(pupil), digest(pupil.with_name(f'chapter-{number:02}.pdf')))
                if chapter['booklet'] in held:
                    note = held[chapter['booklet']]
                    self.assertEqual(note['panels'], entry['pupilCorrectionPanels'])
                    self.assertTrue(note['defect'] and note['pupilNote'] and note['remaining'])
        self.assertEqual(len(targets), 66)
        self.assertEqual(records.keys(), targets)
        for href, rec in records.items():
            self.assertEqual(current(rec['path'], rec['sha256']), digest(rec['path']), href)

    def test_printed_answer_labels(self):
        for entry in REVIEW['chapters']:
            year, number = entry['year'], entry['number']
            chapters = CATALOGUE[f'maths-pure-year-{year}']['chapters']
            chapter = next(c for c in chapters if c['number'] == number)
            deck = json.loads((ROOT / REVIEW['reviews'][chapter['slides']]['path']).read_bytes())
            with pdf.open(ROOT / chapter['solutions']) as doc:
                for n in entry['updatedWorkedPanels']:
                    with self.subTest(year=year, chapter=number, panel=n):
                        shapes = deck['slides'][n - 1]['shapes']
                        slots = {s.get('answerFor') for s in shapes if not s.get('theoryReveal')}
                        expected = [s['coverLabel'].rstrip('?') for s in shapes
                                    if s['id'] in slots and s.get('coverLabel')]
                        top = 413.25 * ((n - 1) % 2)
                        panel = pdf.Rect(14, top + 34, 581, top + 415)
                        blocks = doc[(n - 1) // 2].get_text('dict', clip=panel, flags=0)['blocks']
                        actual = [s['text'].strip() for b in blocks for line in b['lines']
                                  for s in line['spans'] if s['color'] == 0x425B70]
                        self.assertCountEqual(actual, expected)

    def test_worked_pdfs(self):
        for record in REVIEW['pdfs']:
            with self.subTest(file=record['path']):
                self.assertEqual(current(record['path'], record['after']), digest(record['path']))
                self.assertNotEqual(record['before'], record['after'])
                with pdf.open(ROOT / record['path']) as doc:
                    self.assertEqual(len(doc), record['pages'])
                    jumps = []
                    for page in doc:
                        for link in page.get_links():
                            self.assertNotRegex(link.get('uri', ''), r'localhost|127\.0\.0\.1|^file:')
                            if link['kind'] == pdf.LINK_GOTO:
                                jumps.append((page.number + 1, link['page'] + 1))
                    if 'Pure1_Ch12_' in record['path']:
                        self.assertEqual(jumps, [(30, 40), (32, 40), (34, 43)])
                        self.assertIn('512', doc[39].get_text())
                        self.assertIn('12J', doc[42].get_text())


if __name__ == '__main__':
    unittest.main()
