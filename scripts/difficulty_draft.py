"""Generate an offline moderation sheet for #273. No release assets are changed."""
import argparse
import csv
import json
import re
from collections import Counter
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ('Easy', 'Medium', 'Difficult', 'Very difficult')
ALIAS = ('2.30', 4)
TARGET = ('2.20', 13)
EXAM = re.compile(r'class="practice-tag"[^>]*>\s*E(?:/P)?\s*<')
MARKS = re.compile(r'\((\d+) marks?\)')


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf8'))


def text(html):
    with_math = re.sub(r'data-math="([^"]*)"', r'> \1 <', html)
    return ' '.join(unescape(re.sub('<[^>]+>', ' ', with_math)).split())


def practice():
    bank = read('practice-catalogue.json')['questions']
    content = {q['id']: q['question'] for path in {item['dataPath'] for item in bank}
               for q in read(path)['questions']}
    six = read('scripts/difficulty_six.json')
    for item in bank:
        if item.get('difficulty') is not None:
            continue
        key = item['id']
        h = content[key]
        n = sum(map(int, MARKS.findall(h)))
        review = 'Booklet rule'
        if item['bank'] != 'exam' and not EXAM.search(h):
            level, why = 1, 'No E or E/P flag'
            if n:
                review = 'Check missing exam flag'
        elif not n:
            raise ValueError('Missing marks: ' + key)
        elif n == 6:
            reason = six.pop(key)
            level = 3 if reason else 2
            why = reason or 'Familiar method or scaffolded parts'
            review = 'Moderate six-mark judgement'
        else:
            level = 2 if n < 6 else 3
            why = 'Exam style, 1–5 marks' if n < 6 else 'Exam style, 7+ marks'
        yield ('Practice', item['bookId'], item['chapterTitle'], item['subchapterTitle'],
               item['questionLabel'], LEVELS[level-1], n or '', why, review, key)
    if six:
        raise ValueError('Stale six-mark decisions: ' + str(list(six)))


# Editorial anchors including linked reasoning, repeated short parts
# and a long solution compressed into one reveal.
ANCHORS = {
    'fm-core1-1.47-q15': (2, 'The difference is supplied for a standard induction'),
    'fm-core1-1.47-q16': (3, 'Establish divisibility of the difference before induction'),
    'fm-core2-2.14-q24': (3, 'Use the given factorisation and a hyperbolic range restriction'),
    'smq-year2-2.15-q33': (3, 'Use the earlier factorisation and the range of cosecant'),
    'smq-year2-2.44-q16': (3, 'Use the supplied parity step in a proof by contradiction'),
    'fm-core1-1.07-q39': (4, 'Connect complex loci, parameter restrictions and existence'),
    'fm-core2-2.03-q9': (4, 'Derive a multiple-angle identity and use it to solve a quintic'),
    'smq-year2-2.40-q39': (4, 'Combine substitution with a differential equation and model bounds'),
    'smq-year2-2.42-q22': (4, 'Combine parametric gradients, numerical methods and line intersections'),
    'smq-year1-1.22-q1': (1, 'Direct conversion to logarithmic form'),
    'smq-year1-1.22-q10': (1, 'Evaluate a logarithm at its base'),
    'smq-year1-1.22-q20': (2, 'Use the power law and express a constant as a logarithm'),
    'smq-year1-1.22-q40': (3, 'Recognise a disguised quadratic and recover the exponents'),
    'smq-year1-1.22-q55': (3, 'Combine logs, solve a cubic and check intersection coordinates'),
}


def skill_rating(skill, q):
    """Propose a rating for review. Count linked work separately from parallel drills."""
    if q['id'] in ANCHORS:
        return (*ANCHORS[q['id']], 'Sampled question')
    prompt = text(q['question']).lower()
    steps = q['steps']
    solution = text(' '.join(steps)).lower()
    parallel = bool(re.search(r'\beach (?:of |case|situation)', prompt))
    distributions = {family for family in ('N', 'B') if re.search(
        r'\\sim\s*(?:\\mathrm\s*)?\{?' + family + r'\}?\s*[(\\]', text(' '.join(steps)))}
    if len(distributions) == 2 and not parallel:
        return 3, 'Normal and binomial models in one solution', 'Check linked models'
    linked = not parallel and bool(re.search(r'\b(hence|deduce|using your|your answer to|previous part)\b', prompt))
    proof = bool(re.search(r'\b(prove|proof|justify|show that|verify that|explain why)\b', prompt))
    choice = bool(re.search(r'\b(by contradiction|by induction|irrespective|all possible|'
                            r'necessary and sufficient|unique solution|no real solutions|'
                            r'distinct real|set of possible|range of values|'
                            r'greatest possible|least possible|maximum possible)\b', prompt))
    cases = bool(re.search(r'\b(case (?:1|2|i)|reject (?!the |h|a null)|invalid|inadmissible|extraneous|'
                           r'not valid|not possible|discard|not in the domain)\b', solution))
    guided = bool(re.search(r'\b(using the substitution|by completing the square|'
                            r'use the formula|use the identity|by factorising|using integration by parts)\b', prompt))
    mixed = skill == '2.32'
    # An item containing independent versions of the same exercise does not
    # become hard just because the author supplied four versions.
    labels = sum(s.count('class="part-label"') for s in steps)
    parts = max(1, labels, q['question'].count('<li>'))
    divisor = 1 if linked else parts
    reveals = len(steps) / divisor
    lines = sum(max(1, s.count('data-display="true"'), s.count('\\\\') + 1)
                for s in steps) / divisor
    length = len(solution) / divisor
    work = max(reveals, min(lines, length / 36), length / 90)
    evidence = [desc for signal, desc in [
        (mixed, 'Mixed integration'), (linked, 'Linked answers'), (proof, 'Justification'),
        (choice, 'Constraint or proof method'), (cases, 'Case or validity check'),
        (guided, 'Method supplied'), (parts > 1 and not linked, 'Parts assessed separately')
    ] if signal]
    if not solution or not prompt:
        if skill in {'1.27', '2.40', 'smq-1.41', 'smq-1.66', 'smq-2.03', 'smq-2.50', 'smq-2.11'}:
            return 1, 'Direct sketch or plot', 'Check diagram'
        if skill == 'smq-1.52' and q['number'] in (11, 12):
            return 1, 'Fill a two-set diagram from the supplied overlap', 'Check diagram'
        if skill == 'smq-1.54' or q['id'] == 'smq-year2-2.20-q3':
            return 3, 'Multiple simultaneous diagram constraints', 'Check diagram'
        return 2, 'Construct a diagram from the given conditions', 'Check diagram'
    demand = sum([linked, proof, choice, cases]) - guided
    if work <= 1.3 and not any([mixed, linked, proof, choice, cases]) and solution.count('=') <= 2*parts:
        rating, desc = 1, 'Short direct working'
    elif work >= 10 and demand >= 3 and not mixed:
        rating, desc = 4, 'Extended reasoning with multiple demands'
    elif work >= 7 or (work >= 5 and demand >= 1) or (work >= 2.5 and demand >= 2):
        rating, desc = 3, 'Extended or linked working'
    else:
        rating, desc = 2, 'Standard working'
    review = 'Check top level' if rating == 4 else 'Provisional skill estimate'
    if len(steps) == 1 and length > 240:
        review = 'Inspect compressed solution'
    if '<img' in q['question'] and len(prompt) < 55:
        review = 'Inspect diagram'
    return rating, ' · '.join([desc, *evidence]), review


def skills():
    library = json.loads((ROOT / 'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    eligible = {(r['skill'], r['question']) for r in read('textbook-catalogue.json')['questions']
                if r.get('eligibility') != 'integral'}
    if not {TARGET, ALIAS} <= eligible:
        raise ValueError('Check the duplicate exercise mapping in papers.js')
    eligible.remove(ALIAS)
    active = {i for i, n in eligible}
    for course in library['courses']:
        for book in course['books']:
            for topic in book['topics']:
                for skill in topic['skills']:
                    i = skill['id']
                    if skill.get('reference') or not skill.get('available', True) or i not in active:
                        continue
                    for q in read('content/' + i + '.json'):
                        n = q['number']
                        if (i, n) not in eligible or q.get('reference'):
                            continue
                        eligible.remove((i, n))
                        key = '/'.join([course['id'], book['id'], topic['id'], i, 'q' + str(n)])
                        level, why, review = skill_rating(i, q)
                        yield ('Skills', book['title'], topic['title'], skill['title'], n,
                               LEVELS[level-1], '', why, review, key)
    if eligible:
        raise ValueError('Missing eligible questions: ' + str(len(eligible)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sheet', type=Path)
    args = parser.parse_args()
    rows = [*practice(), *skills()]
    if len({r[-1] for r in rows}) != len(rows):
        raise ValueError('Duplicate question ID')
    for source in ('Practice', 'Skills'):
        print(source, Counter(r[5] for r in rows if r[0] == source))
    print(len(rows), Counter(r[8] for r in rows))
    with args.sheet.open('w', encoding='utf-8-sig', newline='') as out:
        writer = csv.writer(out)
        writer.writerow(['Source', 'Book', 'Topic', 'Section', 'Question', 'Proposed difficulty',
                         'Marks', 'Basis', 'Review', 'Luisa ID'])
        writer.writerows(rows)


if __name__ == '__main__':
    main()
