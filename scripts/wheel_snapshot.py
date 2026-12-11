"""Install the approved display labels in the public owner edition."""
import os
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from urllib.request import Request, urlopen

ASSET = 'assets/luisa/al-wheel.json'
DIGEST = 'c11d1ea87f86f07e0a42788a508d942dc253e24be51f2b2a60018c4a52f9b6ce'
PUBLISHED = (
    'https://fmq-6d9.pages.dev/' + ASSET,
    'https://codex-v120-al-wheel.fmq-6d9.pages.dev/' + ASSET,
)
# During initial publication only, this read-only source serves the approved display labels.
# Future builds use the deployed asset or a local recovery copy.
BOOTSTRAP = 'https://legendary-scenarios-notify-series.trycloudflare.com/al-wheel.json'
BOOTSTRAP_END = datetime(2026, 12, 14, tzinfo=timezone.utc)


def published_snapshot():
    origins = PUBLISHED
    if datetime.now(timezone.utc) < BOOTSTRAP_END:
        origins += (BOOTSTRAP,)
    for url in origins:
        try:
            request = Request(url, headers={'User-Agent': 'luisa-release'})
            with urlopen(request, timeout=30) as response:
                payload = response.read(32769)
            if sha256(payload).hexdigest() == DIGEST:
                return payload
        except OSError:
            continue
    raise RuntimeError('No verified AL display snapshot available. Set LUISA_WHEEL_SNAPSHOT to the approved local copy.')


def install(directory, entries):
    source = os.environ.get('LUISA_WHEEL_SNAPSHOT')
    payload = Path(source).read_bytes() if source else published_snapshot()
    if sha256(payload).hexdigest() != DIGEST:
        raise ValueError('AL display snapshot differs from the reviewed snapshot')
    (directory / ASSET).write_bytes(payload)
    entries[ASSET] = {'sha256': DIGEST, 'bytes': len(payload)}
