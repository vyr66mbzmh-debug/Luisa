"""One automatic offline installation per signed-in classroom."""
import secrets
from flask import abort, g, request, redirect, url_for
from . import room_access


CONTROLS = """
{% set pack=boards.get(row.username) %}
{% if pack %}
<p>Offline storage · {{ pack.detail }}</p>
<form method=post action="{{ url_for('board_admin') }}">
<input type=hidden name=_csrf value="{{ csrf }}">
<input type=hidden name=attempt value="{{ pack.attempt }}">
{% if pack.state in ('blocked','cleared') %}
<button name=action value=start>Resume downloads</button>
{% else %}
<button name=action value=stop>Stop downloads and request removal</button>
{% endif %}
</form>
{% else %}
<p>Offline downloads start automatically on the classroom browser.</p>
{% endif %}
"""


def provision(conn, key):
    """Use the existing exclusive room binding. Never issue or grant a login here."""
    conn.execute('BEGIN IMMEDIATE')
    device = room_access.binding(conn)
    if not device or device['token_hash'] != key or device['username'] != g.luisa_session.get('staff_username'):
        conn.rollback()
        abort(403)
    user = device['username']
    old = conn.execute('SELECT * FROM board_offline WHERE username=?', (user,)).fetchone()
    attempt = secrets.token_hex(16)
    if not old:
        # Legacy physical codes could be arbitrary. The internal ID is never entered by a teacher.
        conn.execute("""INSERT INTO board_offline(board,username,installation,state,attempt,detail)
            VALUES (?,?,?,'enabled',?,'Preparing downloads.')""",
            ('auto:' + secrets.token_hex(16), user, key, attempt))
    elif old['installation'] != key:
        # Only one binding can exist. Invalidate the previous attempt without
        # giving the new installation any other browser's local files.
        conn.execute("""UPDATE board_offline SET installation=?,attempt=? WHERE username=?""",
                     (key, attempt, user))
    if old and ((old['state'] == 'blocked' and old['detail'].startswith('Signed out.')) or
                (old['installation'] != key and old['state'] in ('enabled', 'checking'))):
        conn.execute("""UPDATE board_offline SET state='enabled',attempt=?,detail='Preparing downloads.'
            WHERE username=?""", (attempt, user))
    conn.commit()


def register(app, db, admin_only, require_csrf):
    @app.post('/admin/board-offline')
    @admin_only
    def board_admin():
        require_csrf()
        action = request.form.get('action')
        if action not in ('start', 'stop'):
            abort(400)
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        prior = conn.execute('SELECT * FROM board_offline WHERE attempt=?', (request.form.get('attempt'),)).fetchone()
        if not prior or (action == 'start') != (prior['state'] in ('blocked','cleared')):
            abort(409)
        state, detail = (('enabled', 'Preparing downloads.') if action == 'start' else
                         ('blocked', 'Downloads stopped. Removal requested.'))
        conn.execute('UPDATE board_offline SET state=?,attempt=?,detail=? WHERE board=?',
                     (state, secrets.token_hex(16), detail, prior['board']))
        conn.commit()
        return redirect(url_for('admin_home', role='rooms'))

    @app.post('/room-offline')
    def board_result():
        require_csrf()
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        device = room_access.binding(conn)
        if not device or device['username'] != g.luisa_session.get('staff_username'):
            abort(403)
        action = request.form.get('action')
        expected, state = {'begin': ('enabled','checking'), 'complete': ('checking','enabled'),
                           'pause': ('checking','enabled'), 'failed': ('checking','blocked'),
                           'cleared': ('blocked','cleared')}.get(action, (None, None))
        if not state:
            abort(400)
        detail = {'begin': 'Checking saved files or downloading updates.',
                  'complete': 'Verified.', 'pause': 'Connection interrupted.',
                  'failed': 'Download stopped. Removal pending. Check all browsers.',
                  'cleared': 'Downloads stopped. This copy was cleared.'}[action]
        # A recoverable attempt requires its matching browser journal.
        # Old workers issued plain tokens and had no such journal.
        attempt = secrets.token_hex(16)
        if action == 'begin' and request.form.get('journal') == '1':
            attempt = 'v2-' + request.form.get('attempt', '')
        updated = conn.execute("""UPDATE board_offline SET state=?, attempt=?, detail=?
            WHERE installation=? AND state=? AND attempt=?""",
            (state, attempt, detail, device['token_hash'], expected, request.form.get('attempt')))
        if not updated.rowcount:
            abort(409)
        conn.commit()
        return dict(attempt=attempt)


def assignment(conn, key):
    row = conn.execute('SELECT state,attempt FROM board_offline WHERE installation=?', (key,)).fetchone()
    return dict(row) if row else dict(state='unassigned', attempt='')
