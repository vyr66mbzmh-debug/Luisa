"""Require explicit coverage of all sources, including the older skill links."""
from collections import Counter
from pathlib import Path
import unittest

from scripts import ratings
from scripts import difficulty_draft as rubric


class Difficulty(unittest.TestCase):
    def test_production_data(self):
        table = ratings.compile_ratings()
        self.assertEqual(ratings.render(table), Path(ratings.ROOT, 'difficulty-data.js').read_text())
        self.assertEqual([], ratings.check(ratings.ROOT))
        self.assertEqual(len(table), 8355 + 820 + 220)
        self.assertEqual(sum(level == 4 for level in table.values()), 4)
        for item in rubric.read('practice-catalogue.json')['questions']:
            if item['difficulty']:
                self.assertNotIn(item['id'], table)
        self.assertEqual(table['smq-1.22:1'], 1)
        self.assertEqual(table['smq-1.22:40'], 3)
        self.assertEqual(table['smq-2.08:7'], 2)
        self.assertEqual(table['smq-2.44:9'], 3)

    def test_practice_rubric(self):
        six = Counter()
        for row in rubric.practice():
            level, marks, reason = row[5:8]
            if reason == 'No E or E/P flag':
                self.assertEqual(level, 'Easy')
            elif marks == 6:
                six[level] += 1
            else:
                self.assertEqual(level, 'Medium' if marks < 6 else 'Difficult')
        self.assertEqual(six, {'Medium': 137, 'Difficult': 77})
