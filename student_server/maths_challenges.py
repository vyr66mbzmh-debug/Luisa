"""Names eligible for the school's online Maths Challenges pack."""
from pathlib import PurePosixPath

PREFIX = 'maths-challenges/'
PAGES = {'index.html', 'training.html', 'practice.html', 'present.html', 'paper.html'}
SCRIPTS = {
    'training.js', 'present.js', 'practice.js', 'paper.js', 'common.js', 'catalogue.js',
    'papers-data.js', 'pythagoras-a.js', 'pythagoras-b.js', 'hypatia-a.js', 'hypatia-b.js',
    *(f'level-{n}.js' for n in range(3, 10)),
}
TOP = PAGES | SCRIPTS | {'ukmt.css'}
FOLDERS = {'img': (2, '.png'), 'mentoring': (3, '.pdf'), 'papers': (3, '.webp'), 'library': (3, '.pdf')}


PUPIL_FILES = {'index.html', 'practice.html', 'paper.html', 'practice.js', 'paper.js',
               'common.js', 'catalogue.js', 'papers-data.js', 'ukmt.css'}


def permitted(name, audience):
    if audience not in {'pupil', 'teacher'}:
        return False
    if audience == 'pupil' and name not in PUPIL_FILES and not name.startswith(('library/', 'papers/')):
        return False
    if name in TOP:
        return True
    parts = name.split('/')
    if any(not part or part.startswith('.') or '\\' in part for part in parts):
        return False
    rule = FOLDERS.get(parts[0])
    return bool(rule and len(parts) == rule[0] and PurePosixPath(name).suffix.lower() == rule[1])
