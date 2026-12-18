"""Return a small, public working brief from explicit Luisa requirement IDs."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def brief(ids, root=ROOT):
    register = json.loads((root / 'docs/requirements/register.json').read_text())
    by_id = {entry['id']: entry for entry in register['requirements']}
    requested = list(dict.fromkeys(ids))
    if not 1 <= len(requested) <= 8:
        raise ValueError('Specify one to eight distinct requirement IDs')
    missing = [key for key in requested if key not in by_id]
    if missing:
        raise ValueError('Unknown requirements ' + ', '.join(missing))
    keys = ('id', 'scope', 'requirement', 'acceptance', 'implementation', 'verification')
    return [{key: by_id[name][key] for key in keys} for name in requested]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('requirements', nargs='+')
    args = parser.parse_args()
    try:
        print(json.dumps(brief(args.requirements), ensure_ascii=False))
    except ValueError as error:
        parser.error(str(error))
