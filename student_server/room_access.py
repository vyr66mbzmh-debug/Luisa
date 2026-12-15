"""Bind classroom access and silent session renewal to the bound browser."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import hmac
import secrets

from flask import current_app, request


def code(username):
    return username[5:] if username[:5].lower() == 'room_' else username


def default_password(conn, username):
    policy = conn.execute('SELECT prefix FROM room_password_policy WHERE singleton=1').fetchone()
    return policy[0] + code(username).lower() if policy else None


def device_hash():
    value = request.cookies.get('luisa_room_device', '')
    return sha256(value.encode()).hexdigest() if value else None


def binding(conn, *, issued_device=None):
    key = sha256(issued_device.encode()).hexdigest() if issued_device else device_hash()
    if key:
        return conn.execute('''SELECT b.* FROM room_bindings b JOIN room_devices d
            ON d.token_hash=b.token_hash AND d.username=b.username JOIN staff_accounts a ON a.username=b.username
            WHERE b.token_hash=? AND d.approved=1 AND a.active=1 AND a.category='rooms' ''', (key,)).fetchone()


def session_for_board(conn, new_session, utc_text, signin_summary, *, issued_device=None):
    """Called in a write transaction. Concurrent board requests reuse one session."""
    bound = binding(conn, issued_device=issued_device)
    if not bound:
        return None
    username = bound['username']
    def token_for(nonce):
        return hmac.new((issued_device or request.cookies['luisa_room_device']).encode(), nonce.encode(), sha256).hexdigest()
    token = token_for(bound['nonce'])
    oldest = datetime.now(timezone.utc) - timedelta(seconds=current_app.config['SESSION_ABSOLUTE_SECONDS'])
    if conn.execute('''SELECT 1 FROM sessions WHERE session_hash=? AND staff_username=?
        AND expires_utc>? AND created_utc>?''',
        (sha256(token.encode()).hexdigest(), username, utc_text(), utc_text(oldest))).fetchone():
        return token
    nonce = secrets.token_hex(32)
    token = token_for(nonce)
    conn.execute('DELETE FROM sessions WHERE staff_username=?', (username,))
    conn.execute('UPDATE room_bindings SET nonce=? WHERE username=?', (nonce, username))
    new_session('staff', username, token=token)
    conn.execute('UPDATE staff_accounts SET last_sign_in_utc=? WHERE username=?', (utc_text(), username))
    signin_summary.record(conn, 'staff_accounts', 'username', username, sha256(token.encode()).hexdigest(), defer_home=True)
    return token
