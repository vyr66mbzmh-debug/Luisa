"""IM catalogue integrity, including the teacher-paper mark totals."""
import json
from collections import defaultdict
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class IntegralCatalogue(unittest.TestCase):
    def test_assessment_difficulty_follows_question_order(self):
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())
        assessments = defaultdict(list)
        for question in catalogue['questions']:
            if question['kind'] == 'assessment':
                assessments[question['dataPath']].append(question)
        for path, questions in assessments.items():
            questions.sort(key=lambda question: question['questionNumber'])
            with self.subTest(assessment=path):
                if path == 'content/im/fs1-clt-assessment.json':
                    self.assertEqual([(q['questionNumber'], q['difficulty']) for q in questions],
                                     [(1, 'medium'), (2, 'difficult')])
                    continue
                self.assertGreaterEqual(len(questions), 3)
                self.assertEqual([q['difficulty'] for q in questions],
                                 ['easy', 'easy'] + ['medium'] * (len(questions) - 3) + ['difficult'])

    def test_further_options_by_skills_only_offer_levelled_exercises(self):
        library = json.loads((ROOT / 'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        textbook = json.loads((ROOT / 'textbook-catalogue.json').read_text())
        integral = json.loads((ROOT / 'im-catalogue.json').read_text())
        for book_id, title, total, levelled, assessments in (
            ('further-mechanics-1', 'Further Mechanics 1', 102, 86, 16),
            ('further-statistics-1', 'Further Statistics 1', 118, 93, 21),
        ):
            with self.subTest(book=title):
                book = next(b for c in library['courses'] for b in c['books'] if b['id'] == book_id)
                skills = {s['id']: s for t in book['topics'] for s in t['skills'] if s['id'].startswith('im/')}
                rows = [r for r in textbook['questions'] if r['skill'].startswith('im/') and textbook['skills'][r['skill']]['book'] == book_id]
                descriptors = {q['id']: q for q in integral['questions'] if q.get('imBook') == title}
                self.assertEqual(len(rows), total)
                self.assertEqual({r['id'] for r in rows}, set(descriptors))
                self.assertEqual(sum(s['questionCount'] for s in skills.values()), levelled)
                self.assertEqual(sum(q['kind'] == 'assessment' for q in descriptors.values()), assessments)
                for r in rows:
                    descriptor = descriptors[r['id']]
                    if r['skill'] in skills:
                        self.assertEqual(descriptor['kind'], 'exercise')
                        self.assertIn(skills[r['skill']]['questions'][r['question'] - 1]['level'], (1, 2, 3))
                    else:
                        self.assertTrue(textbook['skills'][r['skill']]['textbookOnly'])
                        self.assertEqual(library['textbookOnlySkills'][r['skill']][r['question'] - 1]['entry'], r['id'])
                        if descriptor['kind'] == 'assessment':
                            self.assertEqual(descriptor['markScheme'], 'editorial')
                            self.assertGreater(descriptor['marks'], 0)

    def test_fs1_unlevelled_exercise_difficulty(self):
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())
        questions = sorted((q['questionNumber'], q['difficulty']) for q in catalogue['questions']
                           if q['dataPath'] == 'content/im/fs1-further-hypothesis-testing.json')
        self.assertEqual(questions, [(1, 'medium'), (2, 'difficult'), (3, 'difficult'), (4, 'difficult')])

    def test_tikz_even_powers_preserve_negative_input(self):
        # PGF math treats -3^2 as -(3^2); a plotted negative input must be parenthesised.
        for path in (ROOT / 'resources' / 'im').glob('*.tex'):
            with self.subTest(path=path.name):
                self.assertIsNone(re.search(r'\\[xy]\s*\^\s*(?:2|4|6|8)(?!\d)', path.read_text()))

    def test_questions_and_mark_allocations(self):
        catalogue = json.loads((ROOT / 'im-catalogue.json').read_text())
        self.assertEqual(catalogue['version'], 1)
        self.assertEqual(len({q['id'] for q in catalogue['questions']}), len(catalogue['questions']))
        cache = {}
        for descriptor in catalogue['questions']:
            with self.subTest(question=descriptor['id']):
                path = ROOT / descriptor['dataPath']
                self.assertTrue(path.resolve().is_relative_to(ROOT / 'content' / 'im'))
                if path not in cache:
                    cache[path] = {row['id']: row for row in json.loads(path.read_text())}
                row = cache[path][descriptor['id']]
                self.assertTrue(row['question'].strip())
                self.assertTrue(row['steps'])
                self.assertTrue(all(isinstance(step, str) and step.strip() for step in row['steps']))
                for fragment in [row['question'], *row['steps'], *row.get('markSchemeSteps', [])]:
                    # A lost backslash can turn a LaTeX command such as \times into a tab.
                    self.assertFalse(re.search(r'[\x00-\x08\x0b\x0c\x0e-\x1f]|\t', fragment))
                    for src in re.findall(r'<img\s+[^>]*src=[\"\']([^\"\']+)', fragment):
                        image_path = ROOT / src
                        self.assertTrue(image_path.is_file(), src)
                        if image_path.suffix == '.svg' and src.startswith('resources/im/'):
                            svg = image_path.read_text()
                            bounds = re.search(r"width=['\"]([0-9.]+)pt['\"] height=['\"]([0-9.]+)pt", svg)
                            self.assertIsNotNone(bounds, src)
                            # Ghostscript-free DVI export previously dropped the drawn paths
                            # and left only microscopic text glyphs in the SVG viewbox.
                            self.assertGreater(float(bounds.group(1)), 35, src)
                            self.assertGreater(float(bounds.group(2)), 25, src)
                            self.assertLess(max(float(bounds.group(1)) / float(bounds.group(2)), float(bounds.group(2)) / float(bounds.group(1))), 10, src)
                if 'combinedSolutionSteps' in row:
                    self.assertEqual(descriptor['kind'], 'assessment')
                    combined = row['combinedSolutionSteps']
                    self.assertTrue(all(step in ''.join(combined) or descriptor['id'] == 'im/quadratics/assessment/q7' for step in row['workedSolutionSteps']))
                    self.assertEqual(sorted(re.findall(r'\[[MAB]\d+\]', ''.join(re.findall(r'<summary>(.*?)</summary>', ''.join(combined))))),
                                     sorted(re.findall(r'\[[MAB]\d+\]', ''.join(row['markSchemeSteps']))))
                    self.assertTrue(all(step in ''.join(combined) for step in row['markSchemeSteps'] if re.search(r'\[[MAB]\d+\]', step)))
                if descriptor['kind'] == 'exercise':
                    self.assertEqual(descriptor['markScheme'], 'none')
                    self.assertNotIn('marks', descriptor)
                elif descriptor['markScheme'] == 'none':
                    # A source assessment can contain an invalid question; retain it
                    # for practice without inventing an exam mark scheme.
                    self.assertNotIn('markSchemeSteps', row)
                else:
                    self.assertEqual(descriptor['markScheme'], 'editorial')
                    self.assertEqual(row.get('schemeNote'), 'Suggested Edexcel-style allocation')
                    awards = re.findall(r'\[[MAB](\d+)\]', ''.join(row['markSchemeSteps']))
                    self.assertTrue(awards)
                    self.assertEqual(sum(map(int, awards)), descriptor['marks'])


if __name__ == '__main__':
    unittest.main()
