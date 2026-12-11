"""Prepare and fingerprint the private ADA pack outside the repository."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from student_server import maths_challenges as policy

EVIDENCE = ROOT / 'docs/evidence/maths-challenges.json'


def inventory(directory):
    files = {}
    for path in sorted(directory.rglob('*')):
        if path.is_symlink():
            raise ValueError('Unexpected symbolic link in pack')
        if path.is_file():
            name = path.relative_to(directory).as_posix()
            if not policy.permitted(name, 'teacher'):
                raise ValueError('Unexpected file in pack')
            files[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    if not policy.TOP.issubset(files):
        raise ValueError('Missing pack entry point')
    return files


def fingerprint(files):
    folders = {}
    for folder in sorted(policy.FOLDERS):
        digest = hashlib.sha256()
        entries = [(name, value) for name, value in sorted(files.items()) if name.startswith(folder + '/')]
        if not entries:
            raise ValueError('Missing pack component')
        for name, value in entries:
            digest.update(name.encode() + b'\0' + value.encode() + b'\n')
        folders[folder] = {'count': len(entries), 'sha256': digest.hexdigest()}
    return {'files': {name: files[name] for name in sorted(policy.TOP)}, 'folders': folders}


def copy_resource(source, target, root):
    if source.resolve() != source or not source.is_relative_to(root):
        raise ValueError('Unexpected linked resource in source pack')
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, target)


def prepare(checkout, destination):
    source = checkout / 'ukmt-local'
    if destination.resolve().is_relative_to(ROOT) or destination.resolve().is_relative_to(checkout):
        raise ValueError('Choose a private destination outside the checkouts')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        stage = Path(tmp) / 'pack'
        stage.mkdir(mode=0o700)
        for folder in policy.FOLDERS:
            for path in (source / folder).rglob('*'):
                name = path.relative_to(source).as_posix()
                if path.is_file() and policy.permitted(name, 'teacher'):
                    copy_resource(path, stage / name, source)
        for name in policy.TOP - {'index.html'}:
            copy_resource(source / name, stage / name, source)
        home = (checkout / 'ukmt-preparation.html').read_text()
        for old, new in [('ukmt-local/', ''), ('"assets/', '"../assets/'), ('"./', '"../'),
                         ('"extensions.html"', '"../extensions.html"'), ('"pirate-game.css"', '"../pirate-game.css"'),
                         ('"extensions.css"', '"../extensions.css"')]:
            home = home.replace(old, new)
        if home.count('<!--luisa-teacher-exam-->') != 1 or home.count('<!--/luisa-teacher-exam-->') != 1:
            raise ValueError('Missing training card markers')
        (stage / 'index.html').write_text(home)
        for name in ('training.html', 'practice.html'):
            page = (stage / name).read_text().replace('../ukmt-preparation.html', 'index.html')
            (stage / name).write_text(''.join(line for line in page.splitlines(True) if 'href="ideas.html"' not in line))
        files = inventory(stage)
        result = fingerprint(files)
        if destination.exists():
            if inventory(destination) != files:
                raise ValueError('Existing private destination differs. Choose a fresh directory.')
        else:
            stage.rename(destination)
        return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('checkout', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    result = prepare(args.checkout.resolve(), args.destination)
    EVIDENCE.write_text(json.dumps(result, indent=2) + '\n')
    print('Prepared private pack. File counts and checksums recorded.')
