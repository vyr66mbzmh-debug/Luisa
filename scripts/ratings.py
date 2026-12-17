"""Rebuild the Questions and paper-builder ratings with python3 -m scripts.ratings.

The original graded banks stay authoritative. Only copy the Integral rows also
needed in Questions. Use skill + number rather than display order or chapter.
"""
import json
from collections import Counter
from pathlib import Path
from scripts import difficulty_draft as rubric

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ('easy', 'medium', 'difficult', 'very-difficult')
PREFIX = 'window.LuisaRatings = Object.freeze('

# Decisions after inspecting flagged items. The rubric can overestimate
# long algebraic displays and underestimate proofs in a single reveal.
MODERATED = {
    ('1.09', 8): (2, 'Expand, then apply the two supplied standard sums'),
    ('1.11', 15): (2, 'Extract odd powers of the supplied exponential series'),
    ('1.11', 16): (2, 'Extract even powers of the supplied exponential series'),
    ('1.34', 20): (1, 'Read off matrix dimensions'),
    ('1.34', 21): (1, 'Read off matrix dimensions'),
    ('1.34', 22): (1, 'Read off matrix dimensions'),
    ('1.41', 8): (1, 'Apply the volume scale once'),
    ('smq-1.22', 54): (3, 'Combine log laws, solve for the intersection and check domain'),
    ('smq-2.08', 7): (2, 'Take logs then round to the first admissible integer'),
    ('smq-2.08', 34): (2, 'Use the geometric sum then solve a single inequality'),
    ('smq-2.44', 9): (3, 'Construct the product of all assumed primes plus one'),
    ('smq-2.50', 54): (2, 'Recall the approximation conditions rather than applying both models'),
}


def compile_ratings():
    result = {}
    def add(key, level):
        if key in result or level not in (1, 2, 3, 4):
            raise ValueError(f'Invalid or repeated rating for {key}')
        result[key] = level

    for row in rubric.practice():
        add(row[-1], rubric.LEVELS.index(row[5]) + 1)
    library = json.loads((ROOT / 'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    for course in library['courses']:
        for book in course['books']:
            for topic in book['topics']:
                for skill in topic['skills']:
                    key = skill['id']
                    if key.startswith('im/'):
                        continue  # Integral has source grades and a separate ID.
                    exercises = [q['number'] for q in skill['questions'] if not q.get('reference')]
                    if not exercises:
                        continue
                    content = {q['number']: q for q in rubric.read('content/' + key + '.json')}
                    for number in exercises:
                        if (key, number) == rubric.ALIAS:
                            continue
                        rating = MODERATED.get((key, number)) or rubric.skill_rating(key, content[number])
                        add(f'{key}:{number}', rating[0])
    im = {q['id']: q['difficulty'] for q in rubric.read('im-catalogue.json')['questions']}
    for item in rubric.read('textbook-catalogue.json')['questions']:
        if item['eligibility'] == 'integral':
            add(item['id'], LEVELS.index(im[item['id']]) + 1)
    return result


def render(ratings):
    return PREFIX + json.dumps(ratings, sort_keys=True, separators=(',', ':')) + ');\n'


def check(root):
    """Cheap catalogue check, also run when content changes without rebuilding."""
    def read(bank):
        return json.loads((root / (bank + '-catalogue.json')).read_text())['questions']
    raw = (root / 'difficulty-data.js').read_text()
    ratings = json.loads(raw.removeprefix(PREFIX).removesuffix(');\n'))
    errors = []
    for item in read('textbook'):
        if item['eligibility'] == 'integral':
            key = item['id']
        else:
            pair = (item['skill'], item['question'])
            if pair == rubric.ALIAS:
                pair = rubric.TARGET
            key = '%s:%s' % pair
        if ratings.get(key) not in range(1, 5):
            errors.append('Missing Questions rating for ' + key)
    for bank in ('practice', 'im', 'exam', 'old-spec', 'pmt', 'madas'):
        for q in read(bank):
            native = q.get('difficulty')
            if bank == 'practice' and native is None:
                if ratings.get(q['id']) not in range(1, 4):
                    errors.append('Missing Practice rating for ' + q['id'])
            elif native not in (('standard', 'hard', 'very-hard') if bank == 'madas' else LEVELS[:3]):
                errors.append('Invalid source difficulty for ' + q['id'])
            elif bank == 'im' and q['id'] in ratings and ratings[q['id']] != LEVELS.index(native) + 1:
                errors.append('Inconsistent Integral rating for ' + q['id'])
    return errors


if __name__ == '__main__':
    ratings = compile_ratings()
    (ROOT / 'difficulty-data.js').write_text(render(ratings))
    print(Counter(ratings.values()))
    failures = check(ROOT)
    if failures:
        raise SystemExit(failures[:5])
