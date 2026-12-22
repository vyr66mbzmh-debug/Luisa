"""Refresh the small, offline Hundred search index from the 13 printed editions."""
import json
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parents[1] / 'igcse'
SCRIPT = DIRECTORY / 'rev-01' / 'search.js'


def catalogue():
    skills = []
    books = []
    for n in range(1, 14):
        code = f'{n:02}'
        page = (DIRECTORY / f'rev-{code}' / 'index.html').read_text()

        def read(name):
            return json.loads(page.split(f'id="{name}" type="application/json">', 1)[1].split('</script>', 1)[0])

        locations = read('locations')
        groups = {}
        for question in read('revision-data'):
            key = question['id']
            tags = question['skills'] + locations[key].get('extraSkills', [])
            for name in tags:
                if name not in skills:
                    skills.append(name)
            record = [key, question['number'], *[skills.index(name) for name in tags]]
            groups.setdefault(question['topic'], []).append(record)
        books.append([code, groups])

    def compact(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))

    return ('  const skills=' + compact(skills) + ';\n  const catalogue=[\n'
            + ',\n'.join('    ' + compact(row) for row in books) + '\n  ];\n')


def refresh():
    text = SCRIPT.read_text()
    start = text.index('  const skills=')
    end = text.index('  // End generated catalogue', start)
    return text[:start] + catalogue() + text[end:]


if __name__ == '__main__':
    SCRIPT.write_text(refresh())
