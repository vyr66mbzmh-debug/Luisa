"""Read-only summary of built editions. Never print resource paths or private values."""
from collections import Counter
import argparse
import json
from pathlib import Path
import stat


def footprint(directories):
    seen = set()
    hashes = {}
    editions = {}
    revision = None
    allocated = 0
    for directory in directories:
        manifest = json.loads((directory / 'build-manifest.json').read_bytes())
        edition = manifest['edition']
        if edition not in ('owner', 'staff', 'student') or edition in editions:
            raise ValueError('Expected distinct Luisa editions')
        if not manifest['revision'] or manifest['dirty']:
            raise ValueError('Use verified clean builds')
        revision = revision or manifest['revision']
        if revision != manifest['revision']:
            raise ValueError('Cannot compare different revisions')
        sizes = Counter()
        for name, item in manifest['files'].items():
            path = directory / name
            if Path(name).is_absolute() or '..' in Path(name).parts:
                raise ValueError('Unexpected file location')
            info = path.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_size != item['bytes']:
                raise ValueError('Expected a regular file matching the recorded size')
            sizes['files'] += 1
            sizes['logicalBytes'] += info.st_size
            if hashes.setdefault(item['sha256'], info.st_size) != info.st_size:
                raise ValueError('Inconsistent manifest sizes for identical content')
            inode = (info.st_dev, info.st_ino)
            if inode not in seen:
                allocated += info.st_blocks * 512
                seen.add(inode)
        editions[edition] = dict(sizes)
    return dict(revision=revision, editions=editions, distinctContents=len(hashes),
                distinctBytes=sum(hashes.values()), allocatedBytesByInode=allocated,
                logicalBytes=sum(s['logicalBytes'] for s in editions.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directories', nargs='+', type=Path)
    print(json.dumps(footprint(parser.parse_args().directories), sort_keys=True))
