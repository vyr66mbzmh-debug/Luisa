"""Check the Extensions entry, its mathematical example and the lesson assets."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LESSON = ROOT / 'resources/teaching/v003/encryption'


class QuantitativeFinanceTests(unittest.TestCase):
    def test_extensions(self):
        self.assertIn('href="quantitative-finance.html"', (ROOT / 'extensions.html').read_text())
        for page in ('number-theory', 'matrices-and-vectors', 'quantitative-finance'):
            html = (ROOT / (page + '.html')).read_text()
            self.assertIn('class="series-head"', html)
            self.assertNotIn('watch on youtube', html.lower())
        self.assertIn('embed/bBC-nXj3Ng4', html)
        self.assertIn('book=quantitative-finance&amp;chapter=1', html)
        self.assertIn('src="finance-dials.js"', html)
        self.assertNotIn('3Blue1Brown', html)

    def test_lesson(self):
        slides = json.loads((LESSON / 'chapter-01.json').read_text())['slides']
        self.assertEqual([s['sourceSlide'] for s in slides], list(range(1, 20)))
        for slide in slides:
            activity = slide['matrixActivity']
            self.assertTrue(activity['wholeSlide'])
            self.assertTrue((LESSON / activity['asset']).is_file())
        chapter, = json.loads((LESSON / 'index.json').read_text())['chapters']
        for doc in (ROOT / chapter['booklet'], ROOT / chapter['solutions'], LESSON / 'textbook/chapter-01.pdf'):
            with doc.open('rb') as stream:
                self.assertEqual(stream.read(5), b'%PDF-')
        script = (LESSON / 'lesson.js').read_text()
        self.assertIn('Covered in FP2?', script)
        self.assertIn(r'Fermat’s little theorem and corollary $x^{-1}=x^{p-2}\pmod{p}$', script)
