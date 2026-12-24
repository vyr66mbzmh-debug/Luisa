"""Additive private account-group migration, usable before service activation."""
def migrate(conn):
    # Shared by fresh setup and the ADA upgrade before the service switches.
    for prefix, account, key in [('pupil','accounts','school_number'), ('staff','staff_accounts','username')]:
        conn.execute(f"""CREATE TABLE IF NOT EXISTS {prefix}_question_state (
            owner TEXT NOT NULL REFERENCES {account}({key}) ON DELETE CASCADE,
            kind TEXT NOT NULL, entry TEXT NOT NULL, value TEXT NOT NULL,
            PRIMARY KEY(owner,kind,entry))""")
        # ADA upgrades call this migration before switching the service.
        if not any(row['name']=='home_once' for row in conn.execute(f'PRAGMA table_info({account})')):
            conn.execute(f'ALTER TABLE {account} ADD COLUMN home_once INTEGER NOT NULL DEFAULT 0')
        conn.execute(f"""CREATE TABLE IF NOT EXISTS {prefix}_papers (
            owner TEXT NOT NULL REFERENCES {account}({key}) ON DELETE CASCADE,
            paper_id TEXT NOT NULL, payload TEXT NOT NULL, updated TEXT NOT NULL,
            PRIMARY KEY(owner, paper_id))""")
        # Preserve the numbers previously displayed by insertion order, including
        # after deleting the last paper. The counter contains no paper contents.
        if not any(r['name']=='paper_number' for r in conn.execute(f'PRAGMA table_info({prefix}_papers)')):
            conn.execute(f'ALTER TABLE {prefix}_papers ADD COLUMN paper_number INTEGER')
            conn.execute(f"""WITH numbered AS (
                SELECT rowid AS rid, ROW_NUMBER() OVER (PARTITION BY owner ORDER BY rowid) AS n
                FROM {prefix}_papers)
                UPDATE {prefix}_papers SET paper_number=(SELECT n FROM numbered WHERE rid={prefix}_papers.rowid)""")
        conn.execute(f'CREATE UNIQUE INDEX IF NOT EXISTS {prefix}_paper_numbers ON {prefix}_papers(owner,paper_number)')
        conn.execute(f"""CREATE TABLE IF NOT EXISTS {prefix}_papers_counter (
            owner TEXT PRIMARY KEY REFERENCES {account}({key}) ON DELETE CASCADE,
            last_number INTEGER NOT NULL)""")
        conn.execute(f"""INSERT OR IGNORE INTO {prefix}_papers_counter(owner,last_number)
            SELECT owner,MAX(paper_number) FROM {prefix}_papers GROUP BY owner""")
    columns = {r['name'] for r in conn.execute('PRAGMA table_info(staff_accounts)')}
    for name, definition in [('category', "TEXT NOT NULL DEFAULT 'teachers'"),
                             ('content_access', "TEXT NOT NULL DEFAULT 'teacher'")]:
        if name not in columns:
            conn.execute(f'ALTER TABLE staff_accounts ADD COLUMN {name} {definition}')
    conn.execute('''CREATE TABLE IF NOT EXISTS room_devices (
        token_hash TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES staff_accounts(username),
        approved INTEGER NOT NULL DEFAULT 0, label TEXT NOT NULL, requested TEXT NOT NULL)''')

    conn.execute('''CREATE TABLE IF NOT EXISTS room_passwords (
        username TEXT PRIMARY KEY REFERENCES staff_accounts(username) ON DELETE CASCADE,
        password_hash TEXT NOT NULL)''')
    conn.execute('''CREATE TABLE IF NOT EXISTS room_password_policy (
        singleton INTEGER PRIMARY KEY CHECK(singleton=1), prefix TEXT NOT NULL)''')
    first = not conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='room_bindings'").fetchone()
    conn.execute('''CREATE TABLE IF NOT EXISTS room_bindings (
        username TEXT PRIMARY KEY REFERENCES staff_accounts(username) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE REFERENCES room_devices(token_hash) ON DELETE CASCADE,
        nonce TEXT NOT NULL)''')
    if first:
        # Retain the trusted browser for previously approved rooms with one unambiguous device.
        conn.execute('''INSERT INTO room_bindings SELECT d.username, min(d.token_hash), hex(randomblob(32))
            FROM room_devices d JOIN staff_accounts a USING(username)
            WHERE d.approved=1 AND a.category='rooms' AND a.active=1
            GROUP BY d.username HAVING count(*)=1''')
        conn.execute('''DELETE FROM sessions WHERE staff_username IN
            (SELECT username FROM staff_accounts WHERE category='rooms')
            AND (staff_username NOT IN (SELECT username FROM room_bindings)
            OR rowid NOT IN (SELECT max(rowid) FROM sessions GROUP BY staff_username))''')
    # Retain ownership through sign-out, password changes and device revocation.
    # A new binding must never silently inherit a different browser's pack.
    conn.execute('''CREATE TABLE IF NOT EXISTS board_offline (
        board TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL,
        installation TEXT UNIQUE NOT NULL, state TEXT NOT NULL,
        attempt TEXT NOT NULL, detail TEXT NOT NULL)''')
