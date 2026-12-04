"""Additive private account-group migration, usable before service activation."""
def migrate(conn):
    columns = {r['name'] for r in conn.execute('PRAGMA table_info(staff_accounts)')}
    for name, definition in [('category', "TEXT NOT NULL DEFAULT 'teachers'"),
                             ('content_access', "TEXT NOT NULL DEFAULT 'teacher'")]:
        if name not in columns:
            conn.execute(f'ALTER TABLE staff_accounts ADD COLUMN {name} {definition}')
    conn.execute('''CREATE TABLE IF NOT EXISTS room_devices (
        token_hash TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES staff_accounts(username),
        approved INTEGER NOT NULL DEFAULT 0, label TEXT NOT NULL, requested TEXT NOT NULL)''')

