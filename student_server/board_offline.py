"""Administrator-confirmed physical boards. No device fingerprinting."""
import re
import secrets
from flask import abort, g, request, redirect, url_for
from . import room_access


CONTROLS = """
{% set pack=boards.get(row.username) %}
<p>Offline storage · {{ pack.board if pack else 'Unassigned' }}
· {{ pack.state if pack else 'Online only' }}{% if pack %} · {{ pack.detail }}{% endif %}</p>
{% if pack %}
<form method=post action="{{ url_for('board_admin') }}">
<input type=hidden name=_csrf value="{{ csrf }}"><input type=hidden name=board value="{{ pack.board }}">
<input type=hidden name=attempt value="{{ pack.attempt }}">
<button name=action value=stop>Stop downloads and request removal</button>
</form>
{% endif %}
{% if not pack or pack.state in ('blocked','cleared') %}
{% for device in devices if device.username==row.username and device.bound %}
<form method=post action="{{ url_for('board_admin') }}">
<input type=hidden name=_csrf value="{{ csrf }}"><input type=hidden name=device value="{{ device.token_hash }}">
<input type=hidden name=attempt value="{{ pack.attempt if pack else '' }}">
<label>Physical board code (use the same code in every browser)
<input name=board required maxlength=32 value="{{ pack.board if pack else '' }}"></label>
<p>Check Chrome and Browser, including other profiles. Open ADA online to receive removal requests.
For unreachable copies clear only Luisa downloads on the relevant site. Check Cloudflare separately.
Do not clear all browsing data.</p>
<label><input type=checkbox required name=confirmed value=yes>
I verified this board, removed all other copies and checked storage.
After a failure I also confirmed this copy was cleared.</label>
<button name=action value=start>Authorise this browser and start</button>
</form>
{% endfor %}{% endif %}
"""


def register(app, db, admin_only, require_csrf):
    @app.post('/admin/board-offline')
    @admin_only
    def board_admin():
        require_csrf()
        board = request.form.get('board', '').strip().upper()
        if not re.fullmatch('[A-Z0-9_-]{1,32}', board):
            abort(400)
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        prior = conn.execute('SELECT * FROM board_offline WHERE board=?', (board,)).fetchone()
        if request.form.get('attempt') != (prior['attempt'] if prior else ''):
            abort(409)
        attempt = secrets.token_hex(16)
        if request.form.get('action') == 'stop' and prior:
            conn.execute("""UPDATE board_offline SET state='blocked',attempt=?,
                detail='Removal requested. Confirm every browser.' WHERE board=?""", (attempt, board))
        elif request.form.get('action') == 'start' and request.form.get('confirmed') == 'yes':
            key = request.form.get('device', '')
            bound = conn.execute("""SELECT b.username FROM room_bindings b JOIN room_devices d
                USING(token_hash,username) JOIN staff_accounts a USING(username)
                WHERE d.approved=1 AND a.active=1 AND a.category='rooms' AND b.token_hash=?""", (key,)).fetchone()
            if not bound:
                abort(409)
            user = bound['username']
            if conn.execute('SELECT 1 FROM board_offline WHERE (username=? OR installation=?) AND board<>?',
                            (user, key, board)).fetchone():
                abort(409)
            if prior and (prior['state'] in ('checking','enabled') or prior['username'] != user):
                abort(409)
            conn.execute('INSERT OR REPLACE INTO board_offline VALUES (?,?,?,?,?,?)',
                         (board, user, key, 'enabled', attempt, 'Storage checked before transfer.'))
        else:
            abort(400)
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
        detail = {'begin': 'Check in progress. If interrupted, stop and confirm removal before restart.',
                  'complete': 'Verified.', 'pause': 'Connection interrupted.',
                  'failed': 'Download stopped. Removal pending. Check all browsers.',
                  'cleared': 'This store cleared. Check all other browsers and sites.'}[action]
        attempt = secrets.token_hex(16)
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
