"""Install the owner's private initial room password policy on ADA. Existing hashes survive reruns."""
import argparse
import getpass
import json
from pathlib import Path

from argon2 import PasswordHasher
from scripts.release import private


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--prefix-file', type=Path, help='Private, owner-only file outside the repository')
    args = parser.parse_args()
    if args.prefix_file:
        path = args.prefix_file.resolve()
        if path.is_relative_to(Path(__file__).resolve().parents[2]) or path.stat().st_mode & 0o077:
            raise SystemExit('Use a private owner-only prefix file outside the repository.')
        prefix = path.read_text().rstrip('\r\n')
    else:
        prefix = getpass.getpass('Private initial password prefix: ')
    if not prefix or len(prefix) > 128 or not prefix.isprintable():
        raise SystemExit('Invalid prefix.')
    database = private.layout('dataDir') + '/accounts.sqlite'
    connect = f'import sqlite3\nc=sqlite3.connect({database!r},timeout=30)\nc.execute("PRAGMA foreign_keys=ON")\n'
    missing = "SELECT username FROM staff_accounts WHERE category='rooms' AND username NOT IN (SELECT username FROM room_passwords)"
    names = json.loads(private.remote_python(connect + f'import json\nprint(json.dumps([r[0] for r in c.execute({missing!r})]))'))
    ph = PasswordHasher()
    rows = []
    for name in names:
        if not name.lower().startswith('room_') or len(prefix) + len(name[5:]) < 7:
            raise SystemExit('A room requires a custom password. Use Account Management before retrying.')
        rows.append((name, ph.hash(prefix + name[5:].lower())))
    private.remote_python(connect + f"""c.execute('BEGIN IMMEDIATE')
c.execute('INSERT INTO room_password_policy VALUES(1,?) ON CONFLICT(singleton) DO UPDATE SET prefix=excluded.prefix', ({prefix!r},))
c.executemany('INSERT OR IGNORE INTO room_passwords VALUES(?,?)',{rows!r})
if c.execute({missing!r}).fetchone(): raise SystemExit('A room was added during provisioning. Retry.')
c.commit()
""")
    print(f'Private password policy installed. {len(rows)} previously unconfigured rooms processed.')


if __name__ == '__main__':
    main()
