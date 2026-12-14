"""Read-only local storage and publication summary. No paths, content or identities in output."""
import json
from pathlib import Path
import sys
from catalogue import ROOT
sys.path.insert(0, str(ROOT/'scripts/release'))
from private import state_dir


def metrics():
    manifest = ROOT/'dist/build-manifest.json'
    result = {}
    if manifest.exists():
        rows = json.loads(manifest.read_text())['files']
        if isinstance(rows, dict):
            rows = list(rows.values())
        sizes = {r['sha256']:r['bytes'] for r in rows}
        result.update(files=len(rows),distinct=len(sizes),
                      logicalBytes=sum(r['bytes'] for r in rows),distinctBytes=sum(sizes.values()))
    for label,folder in [('build',ROOT/'dist'),('editor',state_dir()/'extension-library')]:
        seen=set()
        blocks=0
        for path in folder.rglob('*'):
            if path.is_symlink() or not path.is_file():
                continue
            info=path.stat()
            inode=(info.st_dev,info.st_ino)
            if inode not in seen:
                blocks+=info.st_blocks
                seen.add(inode)
        result[label+'AllocatedBytes']=blocks*512
    log=state_dir()/'extension-library/audit.jsonl'
    if log.is_file():
        records=[json.loads(line) for line in log.read_text().splitlines()]
        result['publishes']=len(records)
        result['lastPublish']={k:records[-1][k] for k in ('seconds','reused','changedFileBytes')}
    return result


if __name__=='__main__':
    print(json.dumps(metrics()))
