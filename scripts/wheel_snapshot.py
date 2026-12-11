"""Install the approved display labels in the public owner edition."""
from hashlib import sha256
from pathlib import Path
from urllib.request import Request, urlopen
import os

ASSET = 'assets/luisa/al-wheel.json'
DIGEST = 'c11d1ea87f86f07e0a42788a508d942dc253e24be51f2b2a60018c4a52f9b6ce'
ORIGIN = 'https://legendary-scenarios-notify-series.trycloudflare.com/al-wheel.json'


def install(directory, entries):
    source = os.environ.get('LUISA_WHEEL_SNAPSHOT')
    if source:
        payload = Path(source).read_bytes()
    else:
        with urlopen(Request(ORIGIN, headers={'User-Agent': 'luisa-release'}), timeout=30) as response:
            payload = response.read(32769)
    if sha256(payload).hexdigest() != DIGEST:
        raise ValueError('AL display snapshot differs from the reviewed snapshot')
    (directory / ASSET).write_bytes(payload)
    entries[ASSET] = {'sha256': DIGEST, 'bytes': len(payload)}
