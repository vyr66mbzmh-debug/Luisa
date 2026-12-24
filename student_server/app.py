"""ADA student content gateway. All durable state is private SQLite data."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from functools import wraps
from html import escape
from hashlib import sha256
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import threading
import time

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import Flask, abort, g, make_response, redirect, render_template_string, request, send_from_directory, url_for
import pyotp

from .admin_view import ADMIN_PAGE, DISPLAY_PAGE, directory_counts
from . import account_groups, room_access, banner
from . import randomiser, igcse


_PH = PasswordHasher()
# NAV-091: one last module and one latest selection per module for each signed-in account.
PREFERENCE_PAGES = {'courses': '', 'skill': 'by-skill.html', 'textbook': 'textbook-view.html', 'resources': 'teaching-chapters.html', 'papers': 'papers.html'}
PREFERENCE_MODULES = {'student': frozenset(PREFERENCE_PAGES), 'staff': frozenset(PREFERENCE_PAGES) | {'exam'}}
PREFERENCE_STATE_LIMIT = 12000
# Pupils in these classes default to Further Maths A level; every other pupil to Maths A level.
FURTHER_MATHS_CLASSES = frozenset({'L6X', 'U6X', 'L6Y', 'U6Y'})
_FRAGMENT = re.compile(r'#[A-Za-z0-9_.~%=&+:/-]{1,600}')
_DUMMY_PASSWORD_HASH = _PH.hash(secrets.token_urlsafe(32))
_SCHOOL_NUMBER = re.compile(r"[0-9]{5}\Z", re.ASCII)
_SIGN_IN = re.compile(r"[0-9]{5}@marlboroughcollege\.org\Z", re.ASCII | re.IGNORECASE)
_UTC = timezone.utc
from . import finance, further_mechanics, maths_challenges, signin_summary

# Shared by the PDF, password and administration screens.
SIGN_OUT_FORM = """<form method="post" target="_top" action="{{ (url_for('admin_home') + '/logout') if request.path.startswith('/admin') else url_for('logout') }}" style="display:inline;margin:0">
<input type="hidden" name="_csrf" value="{{ csrf }}"><button type="submit">Sign out</button></form>"""

# Poll only visible top-level pupil pages. A status read never extends the session.
PUPIL_SESSION_WATCH = """<script>(() => {
  if (window !== window.top) return;
  const statusUrl = __STATUS_URL__;
  const loginUrl = __LOGIN_URL__;
  let checking = false;
  async function checkSession() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      const response = await fetch(statusUrl, {cache: 'no-store', redirect: 'error'});
      if (response.status === 401) window.location.replace(loginUrl);
    } catch { /* A network interruption does not establish that a session has ended. */ }
    finally { checking = false; }
  }
  window.addEventListener('pageshow', checkSession);
  window.addEventListener('focus', checkSession);
  document.addEventListener('visibilitychange', checkSession);
  window.setInterval(checkSession, 10000);
})();</script>"""

PDF_PAGE = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>{{ title }}</title><style>body{margin:0;height:100dvh;display:flex;flex-direction:column;font:16px system-ui}
nav{display:flex;align-items:center;justify-content:space-between;padding:.6rem 1rem;background:#183957}a{color:white}
iframe{width:100%;border:0;flex:1}</style><nav><a href="{{ file }}?download=1" download>Download PDF</a>
""" + SIGN_OUT_FORM + """</nav><iframe src="{{ file }}?inline=1{% if page_number %}#page={{ page_number }}{% endif %}" title="{{ title }}"></iframe></html>"""
LOGIN_PAGE = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Luisa sign in</title><style>body{font:17px system-ui;max-width:32rem;margin:8vh auto;padding:1.5rem;color:#183957}label,input,button{display:block;width:100%;box-sizing:border-box;margin:.5rem 0 1rem}input,button{font:inherit;padding:.7rem}button{background:#183957;color:white;border:0;border-radius:.3rem}.error{color:#8b2020}</style><h1>Luisa sign in</h1>{% if error %}<p class=error role=alert>{{ error }}</p>{% endif %}<form method=post><input type=hidden name=_csrf value='{{ csrf }}'><input type=hidden name=fragment><script>document.currentScript.closest('form').elements.fragment.value=location.hash</script><label>School email, username or room code<input name=email type=text autocomplete=username required maxlength=254></label><label>Luisa password<input name=password type=password autocomplete=current-password required maxlength=1024></label><button>Sign in</button></form><p><a href="{{ url_for('admin_login') }}">Admin login</a></p></html>"""
ADMIN_LOGIN_PAGE = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Luisa admin login</title><style>body{font:17px system-ui;max-width:32rem;margin:8vh auto;padding:1.5rem;color:#183957}label,input,button{display:block;width:100%;box-sizing:border-box;margin:.5rem 0 1rem}input,button{font:inherit;padding:.7rem}button{background:#183957;color:white;border:0;border-radius:.3rem}.error{color:#8b2020}</style><h1>Admin login</h1>{% if error %}<p class=error role=alert>{{ error }}</p>{% endif %}<form method=post><input type=hidden name=_csrf value='{{ csrf }}'><label>Admin password<input name=password type=password autocomplete=current-password required maxlength=1024></label>{% if config.ADMIN_AUTH_MODE == "totp" %}<label>Authenticator code<input name=totp inputmode=numeric autocomplete=one-time-code required pattern='[0-9]{6}'></label>{% endif %}<button>Sign in</button></form><p><a href="{{ url_for('login') }}">User login</a></p></html>"""
CHANGE_PAGE = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Change Luisa password</title><style>body{font:17px system-ui;max-width:32rem;margin:8vh auto;padding:1.5rem;color:#183957}label,input,button{display:block;width:100%;box-sizing:border-box;margin:.5rem 0 1rem}input,button{font:inherit;padding:.7rem}button{background:#183957;color:white;border:0;border-radius:.3rem}.error{color:#8b2020}</style><div style="text-align:right">""" + SIGN_OUT_FORM + """</div><h1>Choose a new Luisa password</h1><p>Change your temporary password before opening course content.</p>{% if error %}<p class=error role=alert>{{ error }}</p>{% endif %}<form method=post><input type=hidden name=_csrf value='{{ csrf }}'><label>New password<input name=password type=password autocomplete=new-password required minlength=8 maxlength=1024></label><label>Repeat new password<input name=confirm type=password autocomplete=new-password required minlength=8 maxlength=1024></label><button>Save password</button></form></html>"""
TEACHER_PASSWORD_PAGE = """<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>Change admin password · Luisa</title>
<style>body{font:17px/1.5 system-ui;color:#183957;max-width:32rem;margin:6vh auto;padding:1.5rem}
label,input,button{display:block}input,button{box-sizing:border-box;width:100%;padding:.7rem;font:inherit}
label{margin:1rem 0}button{background:#183957;color:white;border:0;border-radius:.3rem}[role=alert]{color:#8b2020}</style>
<a href="{{ url_for('admin_home') }}">Back to account management</a> · """ + SIGN_OUT_FORM + """<h1>Change admin password</h1>
{% if error %}<p role=alert>{{ error }}</p>{% endif %}
<form method=post><input type=hidden name=_csrf value='{{ csrf }}'>
<label>Current admin password<input name=current type=password autocomplete=current-password required maxlength=1024></label>
<label>New admin password (at least 8 characters)<input name=password type=password autocomplete=new-password required minlength=8 maxlength=1024></label>
<label>Repeat new password<input name=confirm type=password autocomplete=new-password required maxlength=1024></label>
<button>Save password</button></form></html>"""

SLIPS_PAGE = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Luisa password slips</title><style>@page{size:A4;margin:12mm}body{font:16px/1.45 system-ui;color:#183957}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}article{border:1px dashed #778;padding:5mm;break-inside:avoid;overflow-wrap:anywhere}
h2,p{margin:.4em 0}code{font-size:1.1em}nav{margin:1em}button{font:inherit}@media print{nav{display:none}main{display:block}article{display:inline-block;vertical-align:top;width:49%;box-sizing:border-box}}</style>
<nav><button onclick="window.print()">Print slips</button> <a href="{{ url_for('admin_home') }}">Back to account management</a> · """ + SIGN_OUT_FORM + """</nav>
<main>{% for row, password in slips %}<article><h2>Luisa · {{ row.school_number }}</h2><p>{{ link }}</p>
<p>School email<br>{{ row.school_number }}@marlboroughcollege.org</p><p>First password<br><code>{{ password }}</code></p>
<p>Sign in once, then choose your own Luisa password.</p></article>{% endfor %}</main></html>"""

class LoginLimiter:
    """Short-lived in-process throttle counters keyed by identifier digest, never IP."""
    def __init__(self, limit=8, window_seconds=900):
        self.limit = limit
        self.window = window_seconds
        self.entries: dict[str, tuple[float, int]] = {}
        self.lock = threading.Lock()

    def allowed(self, key: str) -> bool:
        now = time.monotonic()
        with self.lock:
            start, failures = self.entries.get(key, (now, 0))
            if now - start >= self.window:
                self.entries[key] = (now, 0)
                return True
            return failures < self.limit

    def failed(self, key: str) -> None:
        now = time.monotonic()
        with self.lock:
            start, failures = self.entries.get(key, (now, 0))
            if now - start >= self.window:
                self.entries[key] = (now, 1)
            else:
                self.entries[key] = (start, failures + 1)

    def succeeded(self, key: str) -> None:
        with self.lock:
            self.entries.pop(key, None)


def utc_now() -> datetime:
    return datetime.now(_UTC)


def utc_text(value: datetime | None = None) -> str:
    return (value or utc_now()).replace(microsecond=0).isoformat().replace('+00:00', 'Z')


def digest_session(value: str) -> str:
    return sha256(value.encode('ascii')).hexdigest()


def email_key(value: str, key: bytes) -> str:
    return hmac.new(key, value[:120].encode('utf-8', 'ignore'), sha256).hexdigest()


def password_ok(encoded: str | None, candidate: str) -> bool:
    if not encoded:
        return False
    try:
        return _PH.verify(encoded, candidate)
    except (VerifyMismatchError, VerificationError, InvalidHashError, ValueError):
        return False


def create_app(overrides: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(
        STUDENT_BUILD_DIR=os.environ.get('LUISA_STUDENT_BUILD_DIR', ''),
        STAFF_BUILD_DIR=os.environ.get('LUISA_STAFF_BUILD_DIR', ''),
        DATABASE_PATH=os.environ.get('LUISA_STUDENT_DATABASE', ''),
        ADMIN_PASSWORD_HASH=os.environ.get('LUISA_ADMIN_PASSWORD_HASH', ''),
        TEACHER_SETUP=os.environ.get('LUISA_TEACHER_SETUP') == '1',
        PUBLIC_ORIGIN=os.environ.get('LUISA_PUBLIC_ORIGIN', 'https://adazmq.marlboroughcollege.org'),
        ADMIN_AUTH_MODE=os.environ.get('LUISA_ADMIN_AUTH_MODE', 'totp'),
        ADMIN_TOTP_SECRET=os.environ.get('LUISA_ADMIN_TOTP_SECRET', ''),
        SCHOOL_YEAR=os.environ.get('LUISA_SCHOOL_YEAR', '2026-27'),
        SESSION_COOKIE='__Secure-LuisaSession',
        LOGIN_CSRF_COOKIE='__Secure-LuisaLoginCSRF',
        SESSION_COOKIE_PATH=os.environ.get('LUISA_COOKIE_PATH', os.environ.get('LUISA_URL_PREFIX', '/') or '/'),
        SESSION_SECONDS=3600,
        SESSION_ABSOLUTE_SECONDS=12 * 3600,
        MAX_CONTENT_LENGTH=16 * 1024,
        COOKIE_SECURE=True,
    )
    if overrides:
        app.config.update(overrides)
    prefix = app.config['SESSION_COOKIE_PATH']
    if prefix != '/' and (not prefix.startswith('/') or prefix.endswith('/') or '..' in prefix.split('/')):
        raise RuntimeError('Cookie path must be / or a normalized absolute URL prefix such as /AL')
    if not app.config['STUDENT_BUILD_DIR'] or not app.config['DATABASE_PATH']:
        raise RuntimeError('Student build directory and private database path must be configured')
    build_dir = Path(app.config['STUDENT_BUILD_DIR']).resolve()
    db_path = Path(app.config['DATABASE_PATH']).resolve()
    source_root = Path(__file__).resolve().parents[1]
    mode = app.config['ADMIN_AUTH_MODE']
    if mode not in {'password', 'totp'} or not app.config['ADMIN_PASSWORD_HASH']:
        raise RuntimeError('A supported teacher sign-in mode and password hash are required')
    if mode == 'totp' and not app.config['ADMIN_TOTP_SECRET']:
        raise RuntimeError('Teacher authenticator secret is missing for TOTP mode')
    if not build_dir.is_dir() or db_path.is_relative_to(build_dir) or db_path.is_relative_to(source_root):
        raise RuntimeError('Student artifact must exist and authentication storage must be outside public and source trees')
    build_manifest = build_dir / 'build-manifest.json'
    if not build_manifest.is_file():
        raise RuntimeError('Student artifact is missing build-manifest.json')
    manifest = json.loads(build_manifest.read_text())
    asset_paths = frozenset(manifest.get('files', {}))
    if manifest.get('edition') != 'student':
        raise RuntimeError('Refusing to serve a non-student artifact')

    staff_dir = build_dir
    staff_paths = asset_paths
    if app.config['STAFF_BUILD_DIR']:
        staff_dir = Path(app.config['STAFF_BUILD_DIR']).resolve()
        staff_manifest = json.loads((staff_dir / 'build-manifest.json').read_text())
        if (staff_manifest.get('edition') != 'staff' or
                staff_manifest.get('revision') != manifest.get('revision') or
                staff_manifest.get('version') != manifest.get('version') or
                db_path.is_relative_to(staff_dir)):
            raise RuntimeError('Expected matching private staff and pupil releases')
        staff_paths = frozenset(staff_manifest['files'])

    app.logger.disabled = True
    limiter = LoginLimiter()
    app.extensions['luisa_login_limiter'] = limiter
    rate_key = secrets.token_bytes(32)

    def connect_db():
        conn = sqlite3.connect(str(db_path), timeout=10, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute('PRAGMA foreign_keys=ON')
        conn.execute('PRAGMA busy_timeout=10000')
        return conn

    def db():
        if 'luisa_db' not in g:
            g.luisa_db = connect_db()
        return g.luisa_db

    @app.teardown_appcontext
    def close_db(_error=None):
        conn = g.pop('luisa_db', None)
        if conn is not None:
            conn.close()

    def init_db():
        db_path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        try:
            os.chmod(db_path.parent, 0o700)
        except OSError:
            pass
        conn = connect_db()
        try:
            conn.executescript('''
                CREATE TABLE IF NOT EXISTS accounts (
                    school_number TEXT PRIMARY KEY CHECK(length(school_number)=5 AND school_number NOT GLOB '*[^0-9]*'),
                    password_hash TEXT,
                    active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
                    force_change INTEGER NOT NULL DEFAULT 0 CHECK(force_change IN (0,1)),
                    temporary_hash TEXT,
                    temporary_expires_utc TEXT,
                    last_sign_in_utc TEXT
                );
                CREATE TABLE IF NOT EXISTS pupil_preview_logins (
                    school_number TEXT PRIMARY KEY REFERENCES accounts(school_number) ON DELETE CASCADE,
                    username TEXT NOT NULL UNIQUE CHECK(username GLOB 'test_[a-z]*' AND
                        username NOT GLOB '*[^a-z0-9_]*' AND length(username) <= 32)
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    session_hash TEXT PRIMARY KEY,
                    school_number TEXT REFERENCES accounts(school_number) ON DELETE CASCADE,
                    role TEXT NOT NULL CHECK(role IN ('student','admin')),
                    must_change INTEGER NOT NULL DEFAULT 0 CHECK(must_change IN (0,1)),
                    csrf_token TEXT NOT NULL,
                    created_utc TEXT NOT NULL,
                    expires_utc TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS staff_accounts (
                    username TEXT PRIMARY KEY,
                    password_hash TEXT,
                    temporary_hash TEXT,
                    temporary_available INTEGER NOT NULL DEFAULT 0,
                    active INTEGER NOT NULL DEFAULT 1,
                    force_change INTEGER NOT NULL DEFAULT 1
                );
                CREATE TABLE IF NOT EXISTS student_directory (
                    school_number TEXT PRIMARY KEY REFERENCES accounts(school_number) ON DELETE CASCADE,
                    first_name TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS teacher_directory (
                    username TEXT PRIMARY KEY REFERENCES staff_accounts(username) ON DELETE CASCADE,
                    first_name TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS teacher_credential (
                    singleton INTEGER PRIMARY KEY CHECK(singleton=1),
                    password_hash TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS admin_mfa_state (
                    singleton INTEGER PRIMARY KEY CHECK(singleton=1),
                    last_accepted_step INTEGER NOT NULL
                );
                INSERT OR IGNORE INTO admin_mfa_state(singleton,last_accepted_step) VALUES(1,-1);
            ''')
            conn.execute('BEGIN IMMEDIATE')
            if 'staff_username' not in {row['name'] for row in conn.execute('PRAGMA table_info(sessions)')}:
                conn.execute('ALTER TABLE sessions RENAME TO old_sessions')
                conn.execute("""CREATE TABLE sessions (
                    session_hash TEXT PRIMARY KEY,
                    school_number TEXT REFERENCES accounts(school_number) ON DELETE CASCADE,
                    role TEXT NOT NULL CHECK(role IN ('student','staff','admin')),
                    must_change INTEGER NOT NULL DEFAULT 0 CHECK(must_change IN (0,1)),
                    csrf_token TEXT NOT NULL, created_utc TEXT NOT NULL, expires_utc TEXT NOT NULL,
                    staff_username TEXT REFERENCES staff_accounts(username) ON DELETE CASCADE,
                    CHECK ((role='staff')=(staff_username IS NOT NULL)),
                    CHECK ((role='student')=(school_number IS NOT NULL))
                )""")
                conn.execute("""INSERT INTO sessions(session_hash,school_number,role,must_change,csrf_token,created_utc,expires_utc)
                    SELECT session_hash,school_number,role,must_change,csrf_token,created_utc,expires_utc FROM old_sessions""")
                conn.execute('DROP TABLE old_sessions')
            staff_columns = {row['name'] for row in conn.execute('PRAGMA table_info(staff_accounts)')}
            if 'last_sign_in_utc' not in staff_columns:
                conn.execute('ALTER TABLE staff_accounts ADD COLUMN last_sign_in_utc TEXT')
            account_groups.migrate(conn)
            randomiser.migrate(conn)
            columns = {row['name'] for row in conn.execute('PRAGMA table_info(accounts)')}
            if 'class_code' not in columns:
                conn.execute("ALTER TABLE accounts ADD COLUMN class_code TEXT NOT NULL DEFAULT ''")
            if 'temporary_available' not in columns:
                conn.execute('ALTER TABLE accounts ADD COLUMN temporary_available INTEGER NOT NULL DEFAULT 0')
                conn.execute('UPDATE accounts SET temporary_available=1 WHERE temporary_expires_utc IS NOT NULL')
            conn.execute("""DELETE FROM sessions WHERE role='student' AND rowid IN (
                SELECT id FROM (SELECT rowid AS id, ROW_NUMBER() OVER (
                    PARTITION BY school_number ORDER BY created_utc DESC, rowid DESC) AS n FROM sessions WHERE role='student')
                WHERE n>1)""")
            conn.execute("CREATE UNIQUE INDEX IF NOT EXISTS single_pupil_session ON sessions(school_number) WHERE role='student'")
            conn.execute('''CREATE TABLE IF NOT EXISTS teacher_recents (
                username TEXT NOT NULL REFERENCES staff_accounts(username) ON DELETE CASCADE,
                chapter_key TEXT NOT NULL, slide INTEGER NOT NULL, UNIQUE(username,chapter_key))''')
            # NAV-091: current preferences only (no history, no timestamps), removed with the account.
            conn.execute('''CREATE TABLE IF NOT EXISTS pupil_preferences (
                school_number TEXT NOT NULL REFERENCES accounts(school_number) ON DELETE CASCADE,
                module TEXT NOT NULL, state TEXT NOT NULL, PRIMARY KEY(school_number, module))''')
            conn.execute('''CREATE TABLE IF NOT EXISTS staff_preferences (
                username TEXT NOT NULL REFERENCES staff_accounts(username) ON DELETE CASCADE,
                module TEXT NOT NULL, state TEXT NOT NULL, PRIMARY KEY(username, module))''')
            signin_summary.migrate(conn, app.config['SESSION_ABSOLUTE_SECONDS'])
            conn.execute('INSERT OR IGNORE INTO teacher_credential VALUES(1, ?)', (app.config['ADMIN_PASSWORD_HASH'],))
            conn.commit()
            conn.execute('PRAGMA journal_mode=WAL')
        finally:
            conn.close()
        try:
            os.chmod(db_path, 0o600)
            if Path(str(db_path) + '-wal').exists(): os.chmod(str(db_path) + '-wal', 0o600)
            if Path(str(db_path) + '-shm').exists(): os.chmod(str(db_path) + '-shm', 0o600)
        except OSError:
            pass

    app.extensions['luisa_init_db'] = init_db

    @app.cli.command('init-db')
    def init_db_command():
        init_db()
        print('Private Luisa account database initialized.')

    def new_session(role: str, identity: str | None = None, must_change: bool = False, *, token=None):
        if role == 'staff' and db().execute("SELECT 1 FROM staff_accounts WHERE username=? AND category='external' AND content_access='student'", (identity,)).fetchone():
            db().execute("DELETE FROM sessions WHERE staff_username=?", (identity,))
        if role == 'student':
            db().execute("DELETE FROM sessions WHERE school_number=? AND role='student'", (identity,))
        token = token or secrets.token_urlsafe(32)
        csrf = secrets.token_urlsafe(32)
        created = utc_now()
        expiry = utc_text(created + timedelta(seconds=app.config['SESSION_SECONDS']))
        db().execute('INSERT INTO sessions(session_hash,school_number,role,must_change,csrf_token,created_utc,expires_utc,staff_username) VALUES(?,?,?,?,?,?,?,?)',
                     (digest_session(token), identity if role == 'student' else None, role, int(must_change), csrf, utc_text(created), expiry, identity if role == 'staff' else None))
        return token

    def establish(token: str, destination: str | None = None):
        response = redirect(url_for('change_password') if g.luisa_session['must_change'] else destination or url_for('index'))
        response.set_cookie(app.config['SESSION_COOKIE'], token, max_age=app.config['SESSION_SECONDS'],
                            secure=True, httponly=True, samesite='Lax', path=app.config['SESSION_COOKIE_PATH'])
        return response

    # ---- NAV-091: account preferences and destinations through sign-in ----
    def preference_table(session=None):
        session = session or g.luisa_session
        if session['role'] == 'student':
            return 'pupil_preferences', 'school_number', session['school_number']
        if session['role'] == 'staff':
            return 'staff_preferences', 'username', session['staff_username']
        return None

    def read_preferences(session=None):
        target = preference_table(session)
        if not target:
            return {}
        table, column, identity = target
        role = (session or g.luisa_session)['role']
        modules, last = {}, None
        # Table and column names are internal constants chosen by role.
        for row in db().execute(f'SELECT module,state FROM {table} WHERE {column}=?', (identity,)):
            if row['module'] == '_last':
                last = row['state'] if row['state'] in PREFERENCE_PAGES else None
            elif row['module'] in PREFERENCE_MODULES['staff' if role == 'staff' and teacher_access(session) else 'student']:
                try:
                    value = json.loads(row['state'])
                except ValueError:
                    continue
                if isinstance(value, dict):
                    modules[row['module']] = value
        return {'last': last, 'modules': modules}

    def default_course():
        session = g.luisa_session
        if session['role'] != 'student':
            return ''
        row = db().execute('SELECT class_code FROM accounts WHERE school_number=?', (session['school_number'],)).fetchone()
        code = (row['class_code'] if row else '').strip().upper()
        return 'further-maths-a-level' if code in FURTHER_MATHS_CLASSES else 'maths-a-level'

    def tab_scope():
        # Distinct for every sign-in, so tab data from another account or sign-in is never reused.
        return sha256(b'Luisa:tab-scope:v1:' + g.luisa_session['session_hash'].encode()).hexdigest()[:32]

    def safe_next(value):
        # Only a Luisa course page under this deployment's prefix; never an account, sign-in or other route.
        if not isinstance(value, str) or len(value) > 600 or '\\' in value or any(ord(c) < 33 for c in value):
            return None
        root = url_for('index')
        if not value.startswith(root) or value.startswith('//') or '..' in value.split('?', 1)[0].split('/'):
            return None
        path = value[len(root):].split('?', 1)[0]
        if path == '' or path == 'index.html':
            return None if '?' in value else ''
        if (path.startswith('igcse/') and path.endswith('/index.html')
                and igcse.FILE.fullmatch(path.removeprefix('igcse/'))):
            return value
        return value if re.fullmatch(r'[a-z0-9][a-z0-9-]*\.html', path) else None

    def signed_in_destination(session_row, next_value='', fragment=''):
        # An explicit destination wins; an ordinary sign-in opens the account's last main page.
        fragment = fragment if fragment and _FRAGMENT.fullmatch(fragment) else ''
        target = safe_next(next_value)
        if target or fragment:
            return (target or url_for('index')) + fragment
        preferences = read_preferences(session_row)
        last = preferences.get('last')
        if last == 'courses':
            course = preferences.get('modules', {}).get('courses', {})
            route = course.get('route', '') if isinstance(course, dict) else ''
            if isinstance(route, str) and re.fullmatch(r'#(?:home|year(?:9|10|11)|teach/(?:Core|Higher|Advanced)|graphs)', route):
                return url_for('index') + route
        page = PREFERENCE_PAGES.get(last or '', '')
        return url_for('private_asset', asset=page) if page else url_for('index')

    def csrf_ok() -> bool:
        session = getattr(g, 'luisa_session', None)
        candidate = request.form.get('_csrf', '')
        return bool(session and candidate and hmac.compare_digest(session['csrf_token'], candidate))

    def require_csrf():
        if not csrf_ok():
            abort(400)

    @app.before_request
    def load_private_session():
        g.luisa_session = None
        if not request.is_secure and not app.testing and request.endpoint != 'health':
            abort(400)
        if request.endpoint == 'session_status':
            return None
        if request.endpoint in {'room_entry', 'room_enrol', 'room_worker', 'room_client', 'room_manifest', 'room_app_icon', 'room_favicon'}:
            return None
        if request.path in {'/login', '/admin/login'} or request.path.endswith('/sw.js') or request.path == '/healthz':
            return None
        token = request.cookies.get(session_cookie(), '')
        if token:
            session_hash = digest_session(token)
            now = utc_now()
            row = db().execute('SELECT * FROM sessions WHERE session_hash=? AND expires_utc>? AND created_utc>?',
                               (session_hash, utc_text(now), utc_text(now - timedelta(seconds=app.config['SESSION_ABSOLUTE_SECONDS'])))).fetchone()
            if not row:
                db().execute('DELETE FROM sessions WHERE session_hash=?', (session_hash,))
            if row:
                if row['role'] in {'student', 'staff'}:
                    if row['role'] == 'staff':
                        account = db().execute('SELECT active,force_change,category FROM staff_accounts WHERE username=?', (row['staff_username'],)).fetchone()
                    else:
                        account = db().execute('SELECT active,force_change FROM accounts WHERE school_number=?', (row['school_number'],)).fetchone()
                    if not account or not account['active']:
                        db().execute('DELETE FROM sessions WHERE session_hash=?', (row['session_hash'],))
                        row = None
                    elif row['role'] == 'staff' and account['category'] == 'rooms':
                        bound = room_access.binding(db())
                        if not bound or bound['username'] != row['staff_username']:
                            row = None
                    elif account['force_change'] and not row['must_change']:
                        db().execute('UPDATE sessions SET must_change=1 WHERE session_hash=?', (row['session_hash'],))
                        row = dict(row); row['must_change'] = 1
                if row:
                    db().execute('UPDATE sessions SET expires_utc=? WHERE session_hash=?',
                                 (utc_text(utc_now() + timedelta(seconds=app.config['SESSION_SECONDS'])), row['session_hash']))
                    g.luisa_session = dict(row)
        if g.luisa_session is None:
            remembered = request.cookies.get('luisa_room_device', '')
            if remembered and not request.path.startswith('/admin') and room_access.binding(db()):
                db().execute('BEGIN IMMEDIATE')
                token = room_access.session_for_board(db(), new_session, utc_text, signin_summary)
                db().commit()
                if token:
                    g.luisa_session = dict(db().execute('SELECT * FROM sessions WHERE session_hash=?', (digest_session(token),)).fetchone())
                    g.room_restored = token
        public = {'login', 'admin_login', 'service_worker', 'health'}
        endpoint = request.endpoint
        if endpoint in {'room_pack', 'room_status', 'board_result', 'teacher_pack', 'teacher_status'} and g.luisa_session is None:
            abort(401)
        if endpoint not in public and g.luisa_session is None:
            if request.path.startswith('/admin'):
                return redirect(url_for('admin_login'))
            # A shared link to a course page survives sign-in (the browser keeps any #fragment).
            wanted = request.full_path.rstrip('?') if request.method == 'GET' else ''
            wanted = (request.script_root + wanted) if wanted else ''
            if safe_next(wanted):
                return redirect(url_for('login', next=wanted))
            return redirect(url_for('login'))
        if (app.config['TEACHER_SETUP'] and g.luisa_session and g.luisa_session['role'] == 'admin'
                and endpoint not in {'teacher_password', 'logout'} and teacher_hash() == app.config['ADMIN_PASSWORD_HASH']):
            return redirect(url_for('teacher_password'))
        if endpoint in {'change_password', 'change_password_post'} and g.luisa_session and g.luisa_session['role'] in {'student', 'staff'}:
            return None
        if g.luisa_session and g.luisa_session['role'] in {'student', 'staff'} and g.luisa_session['must_change'] and endpoint not in {'change_password', 'change_password_post', 'logout'}:
            return redirect(url_for('change_password'))
        return None

    @app.after_request
    def private_headers(response):
        remembered = request.cookies.get('luisa_room_device', '')
        if remembered and response.mimetype == 'text/html' and account_groups.is_room(db, g.luisa_session):
            approved = db().execute('SELECT 1 FROM room_devices WHERE token_hash=? AND username=? AND approved=1',
                (sha256(remembered.encode()).hexdigest(), g.luisa_session['staff_username'])).fetchone()
            if approved:
                response.set_cookie('luisa_room_device', remembered, secure=True, httponly=True,
                    samesite='Strict', max_age=31536000, path=app.config['SESSION_COOKIE_PATH'])
        if getattr(g, 'room_restored', None):
            response.set_cookie(app.config['SESSION_COOKIE'], g.room_restored, max_age=app.config['SESSION_SECONDS'], secure=True, httponly=True, samesite='Lax', path=app.config['SESSION_COOKIE_PATH'])
        response.headers['Cache-Control'] = 'private, no-store, max-age=0'
        # Identity is authoritative even on PDF wrappers and account pages.
        response.headers['X-Luisa-Offline-Identity'] = ('teacher-AL' if account_groups.automatic_teacher(db, g.luisa_session) else 'other')
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        embedded = request.endpoint == 'private_asset'
        response.headers['X-Frame-Options'] = 'SAMEORIGIN' if embedded else 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Strict-Transport-Security'] = 'max-age=31536000'
        asset = (request.view_args or {}).get('asset') if embedded else None
        complex_applet = 'https://www.geogebra.org/material/iframe/id/njaxwn74/'
        # Only these reviewed GeoGebra constructions can be framed by the shared teaching viewer.
        teaching_materials = (
            'cttvd57m gfhubxxv gzaf7wub ntaberre '
            'pjhujytg sh6ctqrv suytyfqa urwjjsas '
            'vpnwpepr wfeqnxph xaqzuhfn xhqernjx '
            'xphszuzu yjytgwka zvaywx4c '
            'BYu4u2d2 KAT9FdpA WF7yPthN Z3yBu2TB Zs2bTFk2 '
            'a6rr5pka azzxSuYb bD9E5TEp bhap6tzn ebjvnes5 '
            'fHEPKJQa gWcSsJNY ga2pemhh haB4G2nc kz6svtxe '
            'mgq9zpkh nvk5yjuk pAkz57Tp q6BtnMYh qmjhcz3w '
            'tbbrkvdm tfw3cxpa xXXCQ54n xzMzEAWr yNZUWxda '
            'cfgvssda gbc5hhqc mubh5ajv qh5vxauj szmgtsbg uu6js7kf ymjcnqpe '
        ).split()
        def frames(keys):
            return ' '.join(f'https://www.geogebra.org/material/iframe/id/{key}/' for key in keys)

        teaching_frames = frames(teaching_materials)
        v025_frames = frames('TUXGCSsu XWW4JtZH fcxb5Yne tv8BNv6S yg3U5cDh'.split())
        v027_frames = frames('VKXP98mU f9svFrmA gvQ4j7uE vP6Z2jWE z335jHR2'.split())
        frame_policy = {
            **dict.fromkeys(('extensions.html', 'matrices-and-vectors.html', 'number-theory.html',
                             'quantitative-finance.html'),
                            "connect-src 'self' https://luisa-extension-library.pages.dev; "
                            "frame-src https://www.youtube-nocookie.com/embed/; "),
            'teaching-lesson-viewer.html': f"frame-src 'self' https://www.youtube-nocookie.com/embed/6dTyOl1fmDo https://www.youtube-nocookie.com/embed/5XNSXbFH4xY {complex_applet} {teaching_frames}; ",
            'v025-lesson-viewer.html': f"frame-src 'self' {v025_frames}; ",
            'v027-lesson-viewer.html': f"frame-src 'self' {complex_applet} {v027_frames}; ",
            'pure1-native-viewer.html': "frame-src 'self' https://www.geogebra.org; ",
            'v026-lesson-viewer.html': "frame-src 'self' https://www.geogebra.org https://www.youtube-nocookie.com; ",
            'pure2-lesson-viewer.html': "frame-src 'self' https://www.geogebra.org https://www.youtube-nocookie.com; ",
        }.get(asset, '')
        # The isolated model frame can load GeoGebra without letting third-party
        # scripts run in the authenticated origin. Limit the exception to lessons.
        if (response.status_code == 200 and asset and
                (asset in {'teaching-lesson-viewer.html', 'pure1-native-viewer.html',
                           'pure2-lesson-viewer.html', 'v025-lesson-viewer.html',
                           'v026-lesson-viewer.html', 'v027-lesson-viewer.html', 'lesson-viewer.html'}
                 or (asset.startswith('igcse/') and asset.endswith('/index.html') and
                     igcse.FILE.fullmatch(asset.removeprefix('igcse/'))))):
            viewer = 'https://luisa-geometry-lab.pages.dev/resources/models/'
            frame_policy = (frame_policy or "frame-src 'self'; ").replace(
                "frame-src 'self'", f"frame-src 'self' {viewer}", 1)
        response.headers['Content-Security-Policy'] = frame_policy + "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors " + ("'self'" if embedded else "'none'")
        token = request.cookies.get(session_cookie())
        if token and getattr(g, 'luisa_session', None) and g.luisa_session.get('session_hash') == digest_session(token):
            response.set_cookie(session_cookie(), token, max_age=app.config['SESSION_SECONDS'],
                                secure=True, httponly=True, samesite='Lax', path=admin_path() if session_cookie() == 'luisa_admin_session' else app.config['SESSION_COOKIE_PATH'])
        return response

    def admin_path():
        return app.config['SESSION_COOKIE_PATH'].rstrip('/') + '/admin'

    def session_cookie():
        if request.path.startswith('/admin') and request.cookies.get('luisa_admin_session'):
            return 'luisa_admin_session'
        return app.config['SESSION_COOKIE']

    def base_context():
        session = getattr(g, 'luisa_session', None)
        return session['csrf_token'] if session else ''

    def render_login(template, error=None, **context):
        token = secrets.token_urlsafe(32)
        response = make_response(account_groups.install_branding(
            render_template_string(template, csrf=token, error=error, **context)))
        response.set_cookie(app.config['LOGIN_CSRF_COOKIE'], token, max_age=600, secure=True,
                            httponly=True, samesite='Lax', path=app.config['SESSION_COOKIE_PATH'])
        return response

    def login_csrf_ok() -> bool:
        cookie = request.cookies.get(app.config['LOGIN_CSRF_COOKIE'], '')
        candidate = request.form.get('_csrf', '')
        return bool(cookie and candidate and hmac.compare_digest(cookie, candidate))

    def consume_admin_totp(code: str) -> bool:
        if not re.fullmatch(r'[0-9]{6}', code, re.ASCII):
            return False
        totp = pyotp.TOTP(app.config['ADMIN_TOTP_SECRET'])
        current_step = int(time.time() // totp.interval)
        matching = [step for step in (current_step - 1, current_step, current_step + 1)
                    if step >= 0 and totp.verify(code, for_time=step * totp.interval, valid_window=0)]
        if not matching:
            return False
        latest = max(matching)
        result = db().execute('UPDATE admin_mfa_state SET last_accepted_step=? WHERE singleton=1 AND last_accepted_step<?',
                              (latest, latest))
        return result.rowcount == 1

    @app.get('/login')
    def login():
        return render_login(LOGIN_PAGE)

    @app.post('/login')
    def student_login():
        if not login_csrf_ok():
            abort(400)
        email = request.form.get('email', '')
        password = request.form.get('password', '')
        external = db().execute("SELECT username FROM staff_accounts WHERE category='external' AND username=? COLLATE NOCASE", (email.strip(),)).fetchone()
        username = external['username'] if external else email.lower().removesuffix('@marlboroughcollege.org')
        is_staff = bool(external) or email.isascii() and re.fullmatch(r'[a-z][a-z0-9._-]{0,31}', username) and username != 'admin'
        room = None
        if re.fullmatch(r'[A-Za-z0-9_-]{1,37}', email.strip()):
            room = db().execute('''SELECT a.username,p.password_hash FROM staff_accounts a
                JOIN room_passwords p USING(username) WHERE a.category='rooms' AND a.active=1
                AND a.username=? COLLATE NOCASE''', ('Room_' + room_access.code(email.strip()),)).fetchone()
        identity = room['username'].casefold() if room else (username if is_staff else email.casefold())
        key = email_key(identity, rate_key)
        if not limiter.allowed(key):
            return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details or contact your teacher.'), 429
        if room and len(password) <= 1024 and password_ok(room['password_hash'], password):
            return room_sign_in(room, key)
        school_number = email[:5] if _SIGN_IN.fullmatch(email) else ''
        if is_staff:
            if not username.startswith('test_'):
                return staff_login(username, password, key)
            preview = db().execute('SELECT school_number FROM pupil_preview_logins WHERE username=?', (username,)).fetchone()
            staff = db().execute('SELECT 1 FROM staff_accounts WHERE username=?', (username,)).fetchone()
            if staff and preview is None:
                return staff_login(username, password, key)
            if preview and not staff and email == username:
                school_number = preview['school_number']
        elif school_number and db().execute('SELECT 1 FROM pupil_preview_logins WHERE school_number=?', (school_number,)).fetchone():
            school_number = ''

        account = db().execute('SELECT * FROM accounts WHERE school_number=? AND active=1', (school_number,)).fetchone() if school_number else None
        temp_is_valid = bool(account and account['temporary_hash'] and account['temporary_available'] and (not account['temporary_expires_utc'] or account['temporary_expires_utc'] > utc_text()))
        permanent_hash = account['password_hash'] if account and account['password_hash'] else _DUMMY_PASSWORD_HASH
        temporary_hash = account['temporary_hash'] if temp_is_valid else _DUMMY_PASSWORD_HASH
        if len(password) <= 1024:
            permanent_ok = password_ok(permanent_hash, password)
            temporary_ok = password_ok(temporary_hash, password)
        else:
            permanent_ok = temporary_ok = False
        using_temporary = bool(temp_is_valid and temporary_ok and not permanent_ok)
        ok = permanent_ok or using_temporary
        needs_change = using_temporary
        if not ok:
            limiter.failed(key)
            return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details or contact your teacher.'), 401
        db().execute('BEGIN IMMEDIATE')
        if using_temporary:
            consumed = db().execute('UPDATE accounts SET temporary_available=0,temporary_expires_utc=NULL,force_change=1,last_sign_in_utc=? WHERE school_number=? AND active=1 AND temporary_hash=? AND temporary_available=1 AND (temporary_expires_utc IS NULL OR temporary_expires_utc>?)',
                                    (utc_text(), school_number, account['temporary_hash'], utc_text()))
            if consumed.rowcount != 1:
                limiter.failed(key)
                return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details or contact your teacher.'), 401
        elif account['force_change']:
            still_valid = db().execute('UPDATE accounts SET last_sign_in_utc=? WHERE school_number=? AND active=1 AND force_change=1 AND password_hash=?',
                                       (utc_text(), school_number, account['password_hash']))
            if still_valid.rowcount != 1:
                limiter.failed(key)
                return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details or contact your teacher.'), 401
            needs_change = True
        else:
            signed_in = db().execute('UPDATE accounts SET last_sign_in_utc=? WHERE school_number=? AND active=1 AND force_change=0 AND password_hash=?',
                                     (utc_text(), school_number, account['password_hash']))
            if signed_in.rowcount != 1:
                limiter.failed(key)
                return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details or contact your teacher.'), 401
        limiter.succeeded(key)
        token = new_session('student', school_number, needs_change)
        home = signin_summary.record(db(), 'accounts', 'school_number', school_number, digest_session(token), defer_home=needs_change)
        db().execute('COMMIT')
        g.luisa_session = {'must_change': int(needs_change)}
        destination = url_for('index') + '#home' if home else signed_in_destination({'role': 'student', 'school_number': school_number},
                                            request.args.get('next', ''), request.form.get('fragment', ''))
        response = redirect(url_for('change_password') if needs_change else destination)
        response.set_cookie(app.config['SESSION_COOKIE'], token, max_age=app.config['SESSION_SECONDS'], secure=True,
                            httponly=True, samesite='Lax', path=app.config['SESSION_COOKIE_PATH'])
        return response

    def staff_login(username, password, key):
        account = db().execute("SELECT * FROM staff_accounts WHERE username=? AND active=1 AND category!='rooms'", (username,)).fetchone()
        first = bool(account and account['temporary_available'])
        encoded = (account['temporary_hash'] if first else account['password_hash']) if account else None
        if len(password) <= 1024 and password_ok(encoded or _DUMMY_PASSWORD_HASH, password) and encoded:
            db().execute('BEGIN IMMEDIATE')
            if first:
                valid = db().execute("""UPDATE staff_accounts SET temporary_available=0 WHERE username=? AND active=1
                    AND temporary_available=1 AND temporary_hash=?""", (username, encoded)).rowcount
            else:
                valid = db().execute("SELECT force_change FROM staff_accounts WHERE username=? AND active=1 AND password_hash=?",
                                     (username, encoded)).fetchone()
            if valid:
                db().execute('UPDATE staff_accounts SET last_sign_in_utc=? WHERE username=?', (utc_text(), username))
                must_change = first or bool(valid['force_change'])
                token = new_session('staff', username, must_change)
                home = signin_summary.record(db(), 'staff_accounts', 'username', username, digest_session(token), defer_home=must_change)
                db().commit()
                limiter.succeeded(key)
                g.luisa_session = {'must_change': must_change}
                return establish(token, url_for('index') + '#home' if home else signed_in_destination({'role': 'staff', 'staff_username': username},
                                                               request.args.get('next', ''), request.form.get('fragment', '')))
            db().rollback()
        limiter.failed(key)
        return render_login(LOGIN_PAGE, 'Sign-in failed. Check your details.'), 401

    def teacher_hash():
        return db().execute('SELECT password_hash FROM teacher_credential WHERE singleton=1').fetchone()[0]

    @app.get('/admin/login')
    def admin_login():
        return render_login(ADMIN_LOGIN_PAGE)

    @app.post('/admin/login')
    def admin_login_post():
        if not login_csrf_ok():
            abort(400)
        password = request.form.get('password', '')
        code = request.form.get('totp', '')
        key = email_key('teacher-admin', rate_key)
        if not limiter.allowed(key):
            return render_login(ADMIN_LOGIN_PAGE, 'Sign-in failed.'), 429
        verified_hash = teacher_hash()
        if len(password) > 1024 or not password_ok(verified_hash, password):
            limiter.failed(key)
            return render_login(ADMIN_LOGIN_PAGE, 'Sign-in failed.'), 401
        db().execute('BEGIN IMMEDIATE')
        if verified_hash != teacher_hash() or (mode == 'totp' and not consume_admin_totp(code)):
            db().rollback()
            limiter.failed(key)
            return render_login(ADMIN_LOGIN_PAGE, 'Sign-in failed.'), 401
        limiter.succeeded(key)
        # Retire both generations of admin cookies. A separate teaching login survives.
        legacy = request.cookies.get(app.config['SESSION_COOKIE'], '')
        retire_legacy = legacy and db().execute(
            "DELETE FROM sessions WHERE session_hash=? AND role='admin'", (digest_session(legacy),)).rowcount
        scoped = request.cookies.get('luisa_admin_session', '')
        if scoped:
            db().execute("DELETE FROM sessions WHERE session_hash=? AND role='admin'", (digest_session(scoped),))
        token = new_session('admin')
        db().commit()
        g.luisa_session = {'csrf_token': '', 'must_change': 0}
        setup = app.config['TEACHER_SETUP'] and verified_hash == app.config['ADMIN_PASSWORD_HASH']
        response = redirect(url_for('teacher_password' if setup else 'admin_home'))
        if retire_legacy:
            response.delete_cookie(app.config['SESSION_COOKIE'], path=app.config['SESSION_COOKIE_PATH'], secure=True, httponly=True, samesite='Lax')
        response.set_cookie('luisa_admin_session', token, max_age=app.config['SESSION_SECONDS'], secure=True,
                            httponly=True, samesite='Lax', path=admin_path())
        return response

    @app.get('/session-status')
    def session_status():
        token = request.cookies.get(session_cookie(), '')
        if token:
            now = utc_now()
            session = db().execute("""SELECT 1 FROM sessions JOIN accounts USING(school_number)
                WHERE session_hash=? AND role='student' AND active=1
                AND expires_utc>? AND created_utc>?""",
                (digest_session(token), utc_text(now),
                 utc_text(now - timedelta(seconds=app.config['SESSION_ABSOLUTE_SECONDS'])))).fetchone()
            if session:
                return '', 204
            external = db().execute("""SELECT 1 FROM sessions s JOIN staff_accounts a ON s.staff_username=a.username
                WHERE s.session_hash=? AND a.active=1 AND a.content_access='student' AND s.expires_utc>? AND s.created_utc>?""",
                (digest_session(token), utc_text(now), utc_text(now - timedelta(seconds=app.config['SESSION_ABSOLUTE_SECONDS'])))).fetchone()
            if external:
                return '', 204
        return '', 401

    @app.post('/admin/logout')
    @app.post('/logout')
    def logout():
        require_csrf()
        token = request.cookies.get(session_cookie(), '')
        db().execute('BEGIN IMMEDIATE')
        if account_groups.is_room(db, g.luisa_session):
            db().execute("""UPDATE board_offline SET state='blocked', attempt=hex(randomblob(16)),
                detail='Signed out. Confirm removal before reassignment.' WHERE installation=?""", (room_access.device_hash(),))
            db().execute('DELETE FROM room_bindings WHERE username=? AND token_hash=?',
                         (g.luisa_session['staff_username'], room_access.device_hash()))
        if token:
            db().execute('DELETE FROM sessions WHERE session_hash=?', (digest_session(token),))
        db().commit()
        destination = 'admin_login' if g.luisa_session['role'] == 'admin' else 'login'
        if request.path == '/admin/logout' and g.luisa_session['role'] == 'admin' and request.form.get('library') == '1':
            destination = 'index'
        g.luisa_session = None
        response = redirect(url_for(destination))
        response.delete_cookie(session_cookie(), path=admin_path() if session_cookie() == 'luisa_admin_session' else app.config['SESSION_COOKIE_PATH'], secure=True, httponly=True, samesite='Lax')
        return response

    def offline_logout_ticket():
        # The downloads site receives authority for exactly this staff session's logout.
        return hmac.new(base_context().encode(), b'Luisa:staff-offline-logout:v1', sha256).hexdigest()

    @app.route('/staff/offline-logout', methods=['GET', 'POST'])
    def staff_offline_logout():
        if not teacher_access():
            abort(403)
        if request.method == 'POST':
            ticket = request.form.get('ticket', '')
            if not re.fullmatch(r'[a-f0-9]{64}', ticket) or not hmac.compare_digest(ticket, offline_logout_ticket()):
                abort(403)
            return logout()
        return render_template_string("""<!doctype html><html lang="en"><meta charset="utf-8">
<title>Sign out · Luisa</title><p id="status">Signing out…</p>
<form method="post"><input type="hidden" name="_csrf" value="{{ csrf }}"><input type="hidden" name="ticket"></form>
<script>const ticket=new URLSearchParams(location.hash.slice(1)).get('ada-staff');
history.replaceState(null,'',location.pathname);
if(/^[a-f0-9]{64}$/.test(ticket||'')){document.forms[0].elements.ticket.value=ticket;document.forms[0].submit();}
else document.getElementById('status').textContent='Open Offline downloads from your ADA library to sign out here.';</script></html>""", csrf=base_context())

    @app.get('/change-password')
    def change_password():
        if not g.luisa_session or g.luisa_session['role'] not in {'student', 'staff'}:
            return redirect(url_for('login'))
        return watch_pupil_session(render_template_string(CHANGE_PAGE, csrf=base_context(), error=None))

    @app.post('/change-password')
    def change_password_post():
        require_csrf()
        if not g.luisa_session or g.luisa_session['role'] not in {'student', 'staff'} or not g.luisa_session['must_change']:
            abort(403)
        password = request.form.get('password', '')
        confirm = request.form.get('confirm', '')
        if len(password) < 8 or len(password) > 1024 or password != confirm:
            return watch_pupil_session(render_template_string(CHANGE_PAGE, csrf=base_context(), error='Use at least 8 characters and enter the same password twice.')), 400
        is_staff = g.luisa_session['role'] == 'staff'
        table, column, session_column = ('staff_accounts', 'username', 'staff_username') if is_staff else ('accounts', 'school_number', 'school_number')
        number = g.luisa_session[session_column]
        identifiers = {number, number + '@marlboroughcollege.org'}
        if not is_staff:
            preview = db().execute('SELECT username FROM pupil_preview_logins WHERE school_number=?', (number,)).fetchone()
            if preview:
                identifiers.add(preview['username'])
        if password in identifiers:
            return watch_pupil_session(render_template_string(CHANGE_PAGE, csrf=base_context(), error='Choose a password independent of your school number and email.')), 400
        old = db().execute(f'SELECT password_hash,temporary_hash FROM {table} WHERE {column}=? AND active=1', (number,)).fetchone()
        if old is None:
            abort(403)
        if any(password_ok(value, password) for value in old if value):
            return watch_pupil_session(render_template_string(CHANGE_PAGE, csrf=base_context(), error='Choose a different Luisa password.')), 400
        new_hash = _PH.hash(password)
        db().execute('BEGIN IMMEDIATE')
        if not db().execute('SELECT 1 FROM sessions WHERE session_hash=? AND must_change=1', (g.luisa_session['session_hash'],)).fetchone():
            db().execute('ROLLBACK')
            abort(403)
        home = db().execute(f'SELECT home_once FROM {table} WHERE {column}=?', (number,)).fetchone()[0]
        changed = db().execute(f'UPDATE {table} SET password_hash=?,home_once=0,force_change=0,temporary_hash=NULL,temporary_available=0 WHERE {column}=? AND active=1', (new_hash, number))
        if changed.rowcount != 1:
            abort(403)
        db().execute(f'DELETE FROM sessions WHERE {session_column}=?', (number,))
        token = new_session(g.luisa_session['role'], number, False)
        db().execute(f'UPDATE {table} SET latest_session=?, session_ended=NULL WHERE {column}=? AND latest_session=?',
                     (digest_session(token), number, g.luisa_session['session_hash']))
        db().execute('COMMIT')
        g.luisa_session = {'must_change': 0}
        response = redirect(url_for('index') + ('#home' if home else ''))
        response.set_cookie(app.config['SESSION_COOKIE'], token, max_age=app.config['SESSION_SECONDS'], secure=True,
                            httponly=True, samesite='Lax', path=app.config['SESSION_COOKIE_PATH'])
        return response

    def admin_only(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            if not g.luisa_session or g.luisa_session.get('role') != 'admin':
                abort(403)
            return fn(*args, **kwargs)
        return wrapped

    # Table and column names are internal constants chosen by the route.
    def temporary_password(identifier, chosen, table, column, session_column):
        candidate = chosen or secrets.token_urlsafe(18)
        if not 8 <= len(candidate) <= 128:
            raise ValueError('Temporary passwords must be 8 to 128 characters.')
        if candidate.lower() in {identifier, identifier + '@marlboroughcollege.org'}:
            raise ValueError('Choose a password independent of the username and email.')
        current = db().execute(f'SELECT password_hash,temporary_hash FROM {table} WHERE {column}=?',
                               (identifier,)).fetchone()
        if chosen:
            if any(password_ok(value, chosen) for value in current if value):
                raise ValueError('Choose a different temporary password.')
            others = db().execute("""SELECT temporary_hash FROM accounts WHERE temporary_available=1
                AND (temporary_expires_utc IS NULL OR temporary_expires_utc>?)
                UNION ALL SELECT temporary_hash FROM staff_accounts WHERE temporary_available=1""", (utc_text(),))
            if any(password_ok(row[0], chosen) for row in others if row[0]):
                raise ValueError('That password is already in use. Choose or generate another.')
        expiry = ',temporary_expires_utc=NULL' if table == 'accounts' else ''
        db().execute(f'UPDATE {table} SET password_hash=NULL,force_change=1,temporary_hash=?,temporary_available=1{expiry} WHERE {column}=?',
                     (_PH.hash(candidate), identifier))
        db().execute(f'DELETE FROM sessions WHERE {session_column}=?', (identifier,))
        return candidate

    def uk_sign_in(stamp, missing='Never signed in'):
        if not stamp:
            return missing
        t = signin_summary.moment(stamp).astimezone(timezone.utc)
        return f'{t:%d/%m/%y} {t.hour}:{t:%M}'

    def render_admin(notice=None, temp_password=None, temp_school_number=None, status=200,
                     new_teacher=None, teacher_password=None):
        teachers = request.endpoint in {'teacher_action', 'add_teacher'} or request.view_args.get('role') == 'teachers' or request.args.get('role') == 'teachers'
        rows = []
        sessions = {r['session_hash']: r for r in db().execute('SELECT session_hash,expires_utc,created_utc FROM sessions')}
        now = utc_now()
        def extra(row):
            return dict(count=row['signins'], detail=signin_summary.describe(row, sessions.get(row['latest_session']), app.config['SESSION_ABSOLUTE_SECONDS'], now))
        labels = {'2026-27': {'23': 'Lower Sixth', '22': 'Upper Sixth'}}
        mapping = labels.get(app.config['SCHOOL_YEAR'], {})
        for account in db().execute('SELECT accounts.*, student_directory.first_name, pupil_preview_logins.username AS preview FROM accounts LEFT JOIN pupil_preview_logins USING(school_number) LEFT JOIN student_directory USING(school_number) ORDER BY school_number'):
            sign_in = uk_sign_in(account['last_sign_in_utc'])
            rows.append({**extra(account), 'class_code': account['class_code'], 'number': account['school_number'], 'label': account['preview'] or account['school_number'], 'cohort': mapping.get(account['school_number'][:2], '—'),
                         'active': bool(account['active']), 'force_change': bool(account['force_change']), 'last_sign_in': sign_in, 'stamp': account['last_sign_in_utc'], 'first_name': account['first_name'] or ''})
        staff = []
        for member in db().execute("""SELECT staff_accounts.*, first_name
                                      FROM staff_accounts LEFT JOIN teacher_directory USING(username) ORDER BY username"""):
            missing = 'Awaiting first sign-in' if member['temporary_available'] else 'No sign-in recorded'
            if member['category'] != 'teachers':
                continue
            staff.append(dict(**extra(member), username=member['username'], active=member['active'], force_change=member['force_change'],
                              stamp=member['last_sign_in_utc'], first_name=member['first_name'] or '',
                              last_sign_in=uk_sign_in(member['last_sign_in_utc'], missing)))
        headers = [('identity', 'Username' if teachers else 'School number'), ('name', 'First name')]
        if not teachers:
            headers.append(('class', 'Class / cohort'))
        headers.extend([('access', 'Access'), ('signin', 'Last successful sign-in'), ('count', 'Sign-ins')])
        default = 'identity' if teachers else 'class'
        sort = request.args.get('sort', default)
        if sort not in dict(headers):
            sort = default
        descending = request.args.get('direction', 'desc' if sort == 'signin' else 'asc') == 'desc'
        def sort_value(row):
            if sort == 'identity':
                return row['username'] if teachers else row['number']
            if sort == 'name':
                return row['first_name'].casefold()
            if sort == 'class':
                return (row['class_code'], row['cohort'])
            if sort == 'access':
                return (not row['active'], bool(row['force_change']))
            if sort == 'count':
                return row['count']
            return row['stamp'] or ''
        directory = staff if teachers else rows
        directory.sort(key=sort_value, reverse=descending)
        if sort == 'signin':
            directory.sort(key=lambda row: not row['stamp'])
        return render_template_string(ADMIN_PAGE, directory_counts=directory_counts(db()), release_version=manifest.get('version'), count_since=db().execute('SELECT started FROM signin_policy').fetchone()[0], headers=headers, sort=sort, descending=descending, role='teachers' if teachers else 'students', staff=staff, rows=rows, csrf=base_context(), notice=notice,
                                      temp_password=temp_password, temp_school_number=temp_school_number,
                                      new_teacher=new_teacher, teacher_password=teacher_password,
                                      classes=sorted({row['class_code'] for row in rows if row['class_code']})), status

    def manage_usage(role, identity, reset):
        c = db()
        c.execute('BEGIN IMMEDIATE')
        try:
            count = signin_summary.manage_usage(c, role, identity, reset)
            if identity is not None and not count:
                abort(404)
            c.commit()
        except Exception:
            c.rollback()
            raise
        return redirect(url_for('admin_home', role=role), code=303)

    @app.post('/admin/reset-usage/<any(students,teachers,rooms,external):role>')
    @admin_only
    def reset_usage(role):
        require_csrf()
        return manage_usage(role, request.form['identifier'], True)

    @app.post('/admin/all-rooms/<any(reset,logout):action>')
    @admin_only
    def all_rooms(action):
        require_csrf()
        if request.form.get('confirm') != action:
            abort(400)
        return manage_usage('rooms', None, action == 'reset')

    @app.post('/admin/delete/<any(students,teachers,rooms,external):role>')
    @admin_only
    def delete_account(role):
        require_csrf()
        identity = request.form.get('identifier', '')
        c = db()
        c.execute('BEGIN IMMEDIATE')
        try:
            if role == 'students':
                row = c.execute("""SELECT coalesce(p.username,a.school_number) FROM accounts a
                    LEFT JOIN pupil_preview_logins p USING(school_number) WHERE a.school_number=?""",(identity,)).fetchone()
            else:
                row = c.execute("SELECT username FROM staff_accounts WHERE username=? AND category=?",(identity,role)).fetchone()
            if row is None:
                abort(404)
            login = row[0][5:] if role == 'rooms' else row[0]
            if not login or request.form.get('confirm') != login:
                abort(400, 'Type the displayed login exactly to confirm permanent deletion.')
            # Foreign keys remove sessions, saved papers, names, preferences and credentials.
            if role == 'students':
                c.execute('DELETE FROM picker_rounds WHERE code IN (SELECT code FROM picker_members WHERE number=?)',(identity,))
                c.execute('DELETE FROM picker_members WHERE number=?',(identity,))
                c.execute('DELETE FROM picker_pupils WHERE number=?',(identity,))
                c.execute('DELETE FROM accounts WHERE school_number=?',(identity,))
            else:
                if role in ('rooms','teachers'):
                    field = 'room' if role == 'rooms' else 'teacher'
                    c.execute(f'DELETE FROM picker_rounds WHERE code IN (SELECT code FROM picker_lessons WHERE {field}=? COLLATE NOCASE)',(login,))
                    c.execute(f'DELETE FROM picker_lessons WHERE {field}=? COLLATE NOCASE',(login,))
                if role == 'teachers':
                    for group in c.execute('SELECT code,teachers FROM picker_classes').fetchall():
                        teachers = json.loads(group['teachers'])
                        kept = [t for t in teachers if t.casefold()!=login.casefold()]
                        if teachers!=kept:
                            c.execute('UPDATE picker_classes SET teachers=?,version=version+1 WHERE code=?',(json.dumps(kept),group['code']))
                            c.execute('DELETE FROM picker_rounds WHERE code=?',(group['code'],))
                c.execute('DELETE FROM room_devices WHERE username=?',(identity,))
                c.execute('DELETE FROM staff_accounts WHERE username=? AND category=?',(identity,role))
            if role!='external':
                c.execute('DELETE FROM picker_drafts WHERE instr(lower(payload),lower(?))>0',(json.dumps(identity if role=='students' else login),))
            c.commit()
        except Exception:
            c.rollback()
            raise
        return redirect(url_for('admin_home',role=role),code=303)

    @app.get('/admin')
    @admin_only
    def admin_home():
        return render_admin('Admin password changed.' if request.args.get('password_changed') == '1' else None)

    @app.get('/admin/display')
    @admin_only
    def admin_display():
        return render_template_string(DISPLAY_PAGE)

    @app.get('/admin/tools/<name>')
    @admin_only
    def admin_tool_asset(name):
        if name not in {'slide-controls.svg','geogebra-gold.png','banner.css','banner.js'}:
            abort(404)
        return send_from_directory(build_dir / 'assets/luisa', name, conditional=False, etag=False)

    @app.route('/paper-history', methods=['GET', 'POST'])
    def paper_history():
        session = g.luisa_session
        if not session or session['role'] not in {'student', 'staff'} or session['must_change']:
            abort(403)
        table, _, identity = preference_table()
        table = 'staff_papers' if table == 'staff_preferences' else 'pupil_papers'
        teacher = teacher_access() and db().execute(
            "SELECT 1 FROM staff_accounts WHERE username=? AND category='teachers' AND active=1",
            (identity,)).fetchone()
        if request.method == 'GET':
            entries = []
            for row in db().execute(f'SELECT payload,paper_number FROM {table} WHERE owner=?', (identity,)):
                item = json.loads(row[0])
                if teacher or item['state']['draft'] == 'practice':
                    entries.append(dict(item, number=row[1]))
            entries.sort(key=lambda item: (item['date'], item['number']), reverse=True)
            return {'papers': entries}, 200, {'Cache-Control':'private, no-store'}
        # Selected IDs, their order and past aliases can exceed the login form limit.
        request.max_content_length = 256 * 1024
        require_csrf()
        if 'action' in request.form:
            action = request.form['action']
            key = request.form.get('id', '')
            title = request.form.get('title', '').strip()
            if action not in ('rename', 'delete') or not key or len(key) > 64:
                abort(400)
            if action == 'rename' and not 1 <= len(title) <= 160:
                abort(400)
            with db() as conn:
                conn.execute('BEGIN IMMEDIATE')
                row = conn.execute(f'SELECT payload FROM {table} WHERE owner=? AND paper_id=?',
                                   (identity, key)).fetchone()
                if not row:
                    abort(404)
                item = json.loads(row[0])
                if not teacher and item['state']['draft'] != 'practice':
                    abort(403)
                if action == 'delete':
                    conn.execute(f'DELETE FROM {table} WHERE owner=? AND paper_id=?', (identity, key))
                else:
                    item['label'] = title
                    if item.get('exam') is not None:
                        item['exam'].update(title=title, titleEdited=True)
                    conn.execute(f'UPDATE {table} SET payload=? WHERE owner=? AND paper_id=?',
                                 (json.dumps(item, separators=(',', ':')), identity, key))
            return '', 204
        if 'reset' in request.form:
            keys = request.form.getlist('reset')
            if len(keys) > 128 or any(not k or len(k) > 1024 for k in keys):
                abort(400)
            # Only clear active history flags. Preserve questions, dates and saved searches.
            with db() as conn:
                conn.execute('BEGIN IMMEDIATE')
                for row in conn.execute(f'SELECT paper_id, payload FROM {table} WHERE owner=?', (identity,)).fetchall():
                    item = json.loads(row[1])
                    if not teacher and item['state']['draft'] != 'practice':
                        continue
                    if item['state'].get('historyClass', '') != request.form.get('historyClass', ''):
                        continue
                    if set(keys).intersection(item['used']):
                        item['used'] = [q for q in item['used'] if q not in keys]
                        conn.execute(f'UPDATE {table} SET payload=? WHERE owner=? AND paper_id=?',
                                     (json.dumps(item, separators=(',', ':')), identity, row[0]))
            return '', 204
        try:
            item = json.loads(request.form.get('paper',''))
            if not isinstance(item, dict) or set(item) - {'id','state','exam','used','date','label'}:
                abort(400)
            key, state = item['id'], item['state']
            if not isinstance(key,str) or not re.fullmatch('[a-zA-Z0-9-]{8,64}',key) or not isinstance(state,dict):
                abort(400)
            if state.get('draft') not in ('practice','exam') or not isinstance(item['label'],str):
                abort(400)
            if (state['draft']=='exam' or item.get('exam') is not None) and not teacher:
                abort(403)
            if not state.get('selected') or any(not isinstance(lst,list) or not all(isinstance(q,str) for q in lst)
                    for lst in (state['selected'],item['used'],state.get('selectionOrder',[]),state.get('chapters',[]))):
                abort(400)
            settings = item.get('exam')
            if settings is not None and (not isinstance(settings,dict) or
                    set(settings) - {'yearGroup','title','monthYear','date','instructions','targetMinutes','generationMode','questionCount','printContent','stride','dateEdited','monthEdited','titleEdited','yearEdited','titleTopics','yearClass','classCodes','pageOverrides'} or
                    not all(isinstance(v,(str,bool)) for k,v in settings.items() if k != 'pageOverrides') or
                    not isinstance(settings.get('pageOverrides',{}),dict) or
                    any(key not in state['selected'] or type(value) is not int or value not in (1,2)
                        for key,value in settings.get('pageOverrides',{}).items())):
                abort(400)
            for field,value in state.items():
                if field == 'historyClass':
                    if not isinstance(value, str) or (value and (not teacher or not re.fullmatch('[a-zA-Z0-9_-]{1,80}',value))):
                        abort(400)
                elif field in ('selected','chapters','selectionOrder','levels'):
                    if not isinstance(value,list) or not all(isinstance(v,str) for v in value):
                        abort(400)
                elif field in ('sources','practiceSources'):
                    if not isinstance(value,dict) or not all(isinstance(v,bool) for v in value.values()):
                        abort(400)
                elif field not in ('version','draft','fromSkill','skipUsed','pastPaper','difficulty','imSection',
                                   'layout','includeAnswers','order','course','book','count','mode','minutes') or not isinstance(value,(str,bool,int)):
                    abort(400)
            item['date'] = datetime.now(timezone.utc).isoformat()
            json.dumps(item, allow_nan=False)
        except (ValueError,TypeError,KeyError,RecursionError):
            abort(400)
        db().execute('BEGIN IMMEDIATE')
        prior = db().execute(f'SELECT payload,paper_number FROM {table} WHERE owner=? AND paper_id=?', (identity, key)).fetchone()
        if prior:
            previous = json.loads(prior[0])
            if previous['state']['draft'] != state['draft']:
                abort(403)
            # Reordering or saving a different question must not undo a reset.
            unchanged = set(previous['state']['selected']).intersection(state['selected'])
            muted = unchanged.difference(previous['used'])
            item['used'] = [q for q in item['used'] if q not in muted]
            number = prior[1]
        else:
            db().execute(f"""INSERT INTO {table}_counter(owner,last_number) VALUES(?,1)
                ON CONFLICT(owner) DO UPDATE SET last_number=last_number+1""", (identity,))
            number = db().execute(f'SELECT last_number FROM {table}_counter WHERE owner=?', (identity,)).fetchone()[0]
        payload = json.dumps(item, allow_nan=False, separators=(',', ':'))
        db().execute(f"""INSERT INTO {table}(owner,paper_id,payload,updated,paper_number) VALUES(?,?,?,?,?)
            ON CONFLICT(owner,paper_id) DO UPDATE SET payload=excluded.payload, updated=excluded.updated""",
            (identity,key,payload,item['date'],number))
        db().commit()
        return '', 204, {'X-Paper-Number': str(number)}

    @app.post('/preferences')
    def preferences():
        session = g.luisa_session
        if not session or session['role'] not in {'student', 'staff'} or session['must_change']:
            abort(403)
        require_csrf()
        table, column, identity = preference_table()
        if 'last' in request.form:
            module, state = '_last', request.form.get('last', '')
            if state not in PREFERENCE_PAGES:
                abort(400)
        else:
            module = request.form.get('module', '')
            if module not in PREFERENCE_MODULES['staff' if teacher_access() else 'student']:
                abort(400)
            text = request.form.get('state', '')
            if len(text) > PREFERENCE_STATE_LIMIT:
                abort(400)
            try:
                value = json.loads(text)
            except ValueError:
                abort(400)
            if not isinstance(value, dict):
                abort(400)
            state = json.dumps(value, separators=(',', ':'), ensure_ascii=False)
        db().execute(f'INSERT INTO {table}({column},module,state) VALUES(?,?,?) ON CONFLICT({column},module) DO UPDATE SET state=excluded.state',
                     (identity, module, state))
        return '', 204

    @app.route('/recent-chapters', methods=['GET','POST'])
    def teacher_recents():
        if not g.luisa_session or g.luisa_session['role'] != 'staff' or g.luisa_session['must_change']:
            abort(403)
        username = g.luisa_session['staff_username']
        if request.method == 'POST':
            require_csrf()
            key = request.form.get('key','')
            slide = request.form.get('slide', type=int)
            if not re.fullmatch(r'(?:maths-(?:pure|applied)-year-[12]|further-core-pure-[12]):[1-9][0-9]?',key) or not slide or not 1 <= slide <= 2000:
                abort(400)
            conn = db()
            conn.execute('BEGIN IMMEDIATE')
            conn.execute('DELETE FROM teacher_recents WHERE username=? AND chapter_key=?',(username,key))
            conn.execute('INSERT INTO teacher_recents VALUES(?,?,?)',(username,key,slide))
            conn.execute("""DELETE FROM teacher_recents WHERE username=? AND rowid NOT IN
                (SELECT rowid FROM teacher_recents WHERE username=? ORDER BY rowid DESC LIMIT 4)""",(username,username))
            conn.commit()
            return '',204
        return [dict(key=row['chapter_key'],slide=row['slide']) for row in db().execute(
            'SELECT chapter_key,slide FROM teacher_recents WHERE username=? ORDER BY rowid DESC LIMIT 4',(username,))]

    @app.get('/admin/progress')
    @admin_only
    def admin_progress():
        return redirect('https://fmq-6d9.pages.dev/development-progress.html')

    @app.get('/admin/logo.png')
    @admin_only
    def admin_logo():
        return send_from_directory(build_dir, 'assets/luisa/logo.png', conditional=False, etag=False)

    def submitted_first_name():
        value = request.form.get('first_name', '').strip()
        if len(value) > 80 or any(not ch.isprintable() for ch in value):
            raise ValueError('Enter a first name of up to 80 characters.')
        return value

    def save_name(role, identifier, name):
        table, column = ('teacher_directory', 'username') if role == 'teachers' else ('student_directory', 'school_number')
        if name:
            db().execute(f'INSERT INTO {table}({column},first_name) VALUES(?,?) '
                         f'ON CONFLICT({column}) DO UPDATE SET first_name=excluded.first_name', (identifier, name))
        else:
            db().execute(f'DELETE FROM {table} WHERE {column}=?', (identifier,))

    @app.post('/admin/<any(students,teachers):role>/name')
    @admin_only
    def edit_name(role):
        require_csrf()
        identifier = request.form.get('identifier', '')
        try:
            name = submitted_first_name()
        except ValueError as error:
            return render_admin(str(error), status=400)
        table, column = ('staff_accounts', 'username') if role == 'teachers' else ('accounts', 'school_number')
        if not db().execute(f'SELECT 1 FROM {table} WHERE {column}=?', (identifier,)).fetchone():
            abort(404)
        class_code = request.form.get('class_code', '').strip().upper()
        if role == 'students' and 'class_code' in request.form:
            if class_code and not re.fullmatch(r'[A-Z0-9-]{1,12}', class_code):
                return render_admin('Use letters, digits or hyphens for the class.', status=400)
            db().execute('UPDATE accounts SET class_code=? WHERE school_number=?', (class_code, identifier))
        save_name(role, identifier, name)
        return redirect(url_for('admin_home', role=role, sort=request.args.get('sort'), direction=request.args.get('direction')))

    @app.post('/admin/teachers')
    @admin_only
    def add_teacher():
        require_csrf()
        acronym = request.form.get('acronym', '').strip()
        if not re.fullmatch(r'[A-Za-z]{1,32}', acronym) or acronym.lower() == 'admin':
            return render_admin('Enter a teacher acronym using letters only. The admin username is reserved.', status=400)
        username = acronym.lower()
        try:
            name = submitted_first_name()
        except ValueError as error:
            return render_admin(str(error), status=400)
        password = secrets.token_urlsafe(15)
        db().execute('BEGIN IMMEDIATE')
        result = db().execute("""INSERT INTO staff_accounts(username, temporary_hash, temporary_available, force_change)
                                 VALUES(?,?,1,1) ON CONFLICT(username) DO NOTHING""", (username, _PH.hash(password)))
        if not result.rowcount:
            db().rollback()
            return render_admin('This teacher already has an account.', status=409)
        save_name('teachers', username, name)
        db().commit()
        return render_admin(new_teacher=username, teacher_password=password)

    @app.route('/admin/password', methods=['GET', 'POST'])
    @admin_only
    def teacher_password():
        def form(error=None, status=200):
            return render_template_string(TEACHER_PASSWORD_PAGE, csrf=base_context(), error=error), status

        if request.method == 'GET':
            return form()
        require_csrf()
        current = request.form.get('current', '')
        new = request.form.get('password', '')
        verified_hash = teacher_hash()
        if len(current) > 1024 or not password_ok(verified_hash, current):
            return form('The current admin password is incorrect.', 400)
        if not 8 <= len(new) <= 1024 or new != request.form.get('confirm'):
            return form('Enter the same new password twice, using at least 8 characters.', 400)
        if new == current:
            return form('Choose a different admin password.', 400)
        replacement = _PH.hash(new)
        session_hash = g.luisa_session['session_hash']
        db().execute('BEGIN IMMEDIATE')
        changed = db().execute(
            """UPDATE teacher_credential SET password_hash=? WHERE singleton=1 AND password_hash=?
               AND EXISTS (SELECT 1 FROM sessions WHERE session_hash=? AND role='admin' AND expires_utc>?)""",
            (replacement, verified_hash, session_hash, utc_text()))
        if not changed.rowcount:
            db().rollback()
            return redirect(url_for('admin_login'))
        db().execute("DELETE FROM sessions WHERE role='admin' AND session_hash<>?", (session_hash,))
        db().commit()
        return redirect(url_for('admin_home', password_changed=1))

    @app.post('/admin/roster')
    @admin_only
    def add_roster():
        require_csrf()
        class_code = request.form.get('class_code', '').strip().upper()
        if class_code and not re.fullmatch(r'[A-Z0-9-]{1,12}', class_code):
            return render_admin('Use letters, digits or hyphens for the class.', status=400)
        raw = request.form.get('numbers', '')
        candidates = [piece for piece in re.split(r'[\s,;]+', raw.strip()) if piece]
        invalid = False
        db().execute('BEGIN IMMEDIATE')
        for candidate in candidates:
            if not _SCHOOL_NUMBER.fullmatch(candidate):
                invalid = True
                continue
            db().execute('INSERT OR IGNORE INTO accounts(school_number,active,class_code) VALUES(?,1,?)', (candidate, class_code))
        db().execute('COMMIT')
        return render_admin('Roster update complete. Check that every roster entry is exactly five ASCII digits.' if invalid else 'Roster update complete.')

    @app.post('/admin/slips')
    @admin_only
    def issue_slips():
        require_csrf()
        code = request.form.get('class_code', '')
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        rows = conn.execute("""SELECT school_number FROM accounts
            WHERE active=1 AND password_hash IS NULL AND temporary_hash IS NULL AND force_change=0
            AND school_number NOT IN (SELECT school_number FROM pupil_preview_logins)
            AND last_sign_in_utc IS NULL AND (?='' OR class_code=?) ORDER BY class_code,school_number""", (code, code)).fetchall()
        slips = []
        for row in rows:
            password = secrets.token_urlsafe(15)
            conn.execute("""UPDATE accounts SET temporary_hash=?, temporary_available=1, force_change=1
                WHERE school_number=?""", (_PH.hash(password), row['school_number']))
            slips.append((row, password))
        if slips:
            page = render_template_string(SLIPS_PAGE, csrf=base_context(), slips=slips, link=app.config['PUBLIC_ORIGIN'].rstrip('/') + url_for('login'))
            conn.commit()
            return page
        conn.rollback()
        return render_admin('All active pupils in this selection have already been issued a password, or the selection is empty.')

    @app.post('/admin/account')
    @admin_only
    def account_action():
        require_csrf()
        identifier = request.form.get('school_number', '')
        if not _SCHOOL_NUMBER.fullmatch(identifier):
            abort(400)
        return manage_account(identifier, teacher=False)

    @app.post('/admin/teachers/account')
    @admin_only
    def teacher_action():
        require_csrf()
        return manage_account(request.form.get('username', ''), teacher=True)

    def manage_account(identifier, teacher):
        if teacher:
            table, column, session_column = 'staff_accounts', 'username', 'staff_username'
        else:
            table, column, session_column = 'accounts', 'school_number', 'school_number'
        action = request.form.get('action', '')
        if action not in {'reset', 'force', 'suspend', 'reactivate', 'revoke'}:
            abort(400)
        conn = db()
        temp = None
        try:
            conn.execute('BEGIN IMMEDIATE')
            account = conn.execute(f'SELECT active FROM {table} WHERE {column}=?', (identifier,)).fetchone()
            if account is None:
                abort(404)
            if action == 'reset':
                if not account['active']:
                    raise ValueError('Reactivate this account before issuing a temporary password.')
                temp = temporary_password(identifier, request.form.get('chosen_password', ''), table, column, session_column)
                notice = 'Temporary password issued.'
            else:
                if action == 'force':
                    conn.execute(f'UPDATE {table} SET force_change=1 WHERE {column}=?', (identifier,))
                    notice = 'Password change required at next sign-in.'
                elif action in {'suspend', 'reactivate'}:
                    active = action == 'reactivate'
                    conn.execute(f'UPDATE {table} SET active=? WHERE {column}=?', (active, identifier))
                    notice = 'Access reactivated.' if active else 'Access suspended and sessions revoked.'
                else:
                    notice = 'Sessions revoked.'
                if action != 'reactivate':
                    conn.execute(f'DELETE FROM sessions WHERE {session_column}=?', (identifier,))
            conn.commit()
        except ValueError as error:
            conn.rollback()
            return render_admin(str(error), status=400)
        except Exception:
            conn.rollback()
            raise
        if teacher:
            return render_admin(notice, new_teacher=identifier, teacher_password=temp)
        return render_admin(notice, temp, identifier)

    @app.get('/sw.js')
    def service_worker():
        # Migration-only service worker; it contains no offline fetch handler or pack data.
        if account_groups.is_room(db, g.luisa_session):
            return redirect(url_for('room_worker'))
        response = send_from_directory(str(build_dir), 'sw.js')
        response.headers['Service-Worker-Allowed'] = app.config['SESSION_COOKIE_PATH']
        return response

    @app.get('/healthz')
    def health():
        return 'ok', 200, {'Content-Type': 'text/plain'}

    @app.get('/')
    def index():
        if not g.luisa_session or g.luisa_session['role'] not in {'student', 'staff'} or g.luisa_session['must_change']:
            return redirect(url_for('login'))
        directory, _ = course_artifact()
        return course_page(directory / 'index.html')

    def teacher_access(session=None):
        session = session or g.luisa_session
        if session.get('role') != 'staff':
            return False
        member = db().execute('SELECT content_access FROM staff_accounts WHERE username=?', (session['staff_username'],)).fetchone()
        return bool(member and member['content_access'] == 'teacher')

    school_root = build_dir.parent / 'school-resources'
    challenges_root = school_root / 'maths-challenges'

    def challenges_audience():
        session = g.luisa_session
        if session['role'] == 'student':
            return 'pupil'
        if session['role'] == 'staff' and db().execute(
            "SELECT 1 FROM staff_accounts WHERE username=? AND category='teachers' "
            "AND active=1 AND force_change=0 AND content_access='teacher'",
            (session['staff_username'],),
        ).fetchone():
            return 'teacher'
        return None

    def igcse_audience():
        # load_private_session verifies the approved device and matching room.
        session = g.luisa_session
        if session['role'] == 'student':
            return 'reader'
        if session['role'] == 'staff':
            staff = db().execute(
                "SELECT category,content_access FROM staff_accounts WHERE username=? "
                "AND active=1 AND force_change=0 AND category IN ('teachers','rooms')",
                (session['staff_username'],)).fetchone()
            if staff:
                if staff['category'] == 'teachers' and staff['content_access'] == 'teacher':
                    return 'teacher'
                return 'reader'
        return None

    def course_artifact():
        if teacher_access():
            return staff_dir, staff_paths
        return build_dir, asset_paths

    def watch_pupil_session(page):
        if g.luisa_session['role'] == 'staff' and teacher_access():
            return page
        script = PUPIL_SESSION_WATCH.replace('__STATUS_URL__', json.dumps(url_for('session_status')))
        return page + script.replace('__LOGIN_URL__', json.dumps(url_for('login')))

    def course_page(target):
        source = target.read_bytes()
        page = source.decode('utf-8')
        lesson = target.is_relative_to(school_root / 'igcse')
        entrance = target == course_artifact()[0] / 'index.html'
        report = 'data-resource="' in page
        offline = bool(request.headers.get('X-Luisa-Offline-Pack'))
        audience = igcse_audience() if not offline and (lesson or entrance or report) else None
        if report and audience != 'teacher':
            page = igcse.reader_report(page, slides=bool(audience))
        if (entrance or lesson) and not offline:
            meta = igcse.access_meta(db(), g.luisa_session, audience == 'teacher',
                                     app.extensions['picker_metadata'], slides=bool(audience))
            page = page.replace('</head>', meta + '</head>', 1)
        if lesson:
            if audience != 'teacher':
                page = igcse.reader_lesson(page)
            page = banner.add_assets(page, '../../')
            account = banner.account_link(url_for('logout'), teacher_toolbar=teacher_access(), show_name=False)
            page = page.replace('</header>', account + '</header>', 1)
        if target == school_root / finance.BOOK / 'index.html':
            library = (course_artifact()[0] / 'finance-course.html').read_text()
            page = finance.course_header(page, library)
        if target.parent == challenges_root.resolve() and target.name in maths_challenges.PAGES:
            page = banner.challenge_page(page, target.name, signed_in=True)
        if (target.name == 'extensions.html' and not request.headers.get('X-Luisa-Offline-Pack')
                and challenges_audience() and (challenges_root / 'index.html').is_file()):
            href = url_for('private_asset', asset=maths_challenges.PREFIX + 'index.html')
            page = page.replace('<!--maths-challenges-entry--><div class="entry">',
                                f'<a class="entry" href="{escape(href)}">').replace(
                                    '</div><!--/maths-challenges-entry-->', '</a>')
        identity = g.luisa_session['school_number'] or g.luisa_session['staff_username']
        if g.luisa_session['role'] == 'student':
            preview = db().execute('SELECT username FROM pupil_preview_logins WHERE school_number=?', (identity,)).fetchone()
            if preview:
                identity = preview['username']
        if teacher_access():
            page = page.replace('__LUISA_TEACHER_ACRONYM__', escape(identity.upper()))
            page = page.replace('__LUISA_OFFLINE_LOGOUT__', offline_logout_ticket())
        page = page.replace('<!--luisa-account-name-->', escape(identity))
        if target.name == 'papers.html' and teacher_access() and db().execute(
                "SELECT 1 FROM staff_accounts WHERE username=? AND category='teachers' AND active=1",
                (identity,)).fetchone():
            page = page.replace('</head>', '<meta name="exam-teacher" content="yes"></head>', 1)
        elif target.name == 'papers.html':
            page = re.sub(r'<!--luisa-teacher-exam-->.*?<!--/luisa-teacher-exam-->', '', page, flags=re.S)
        if '__LUISA_PREFERENCES__' in page:
            role = g.luisa_session['role']
            # A JSON escape keeps saved text from matching a later page placeholder.
            state = json.dumps(read_preferences(), separators=(',', ':')).replace('__LUISA', '\\u005f_LUISA')
            page = (page.replace('__LUISA_TAB_SCOPE__', tab_scope())
                    .replace('__LUISA_DEFAULT_COURSE__', default_course())
                    .replace('__LUISA_PREFERENCE_MODULES__', ','.join(sorted(PREFERENCE_PAGES)))
                    .replace('__LUISA_PREFERENCES__', escape(state)))
        page = page.replace('__LUISA_SESSION_CSRF__', escape(base_context()))
        if account_groups.is_room(db, g.luisa_session):
            page = account_groups.decorate_room(page, base_context(), tab_scope(), offline_logout_ticket())
        elif account_groups.automatic_teacher(db, g.luisa_session):
            page = account_groups.decorate_room(page, base_context(), tab_scope(), offline_logout_ticket(), personal=True)
        else:
            page = account_groups.install_branding(page)
        if not lesson or audience == 'teacher':
            page = app.extensions['picker_decorate'](page)
        page = watch_pupil_session(page)
        if request.headers.get('X-Luisa-Offline-Pack') == '1' and '<meta name="room-session"' in page:
            response = make_response(page)
            response.headers['X-Luisa-Offline-Source'] = sha256(source).hexdigest()
            response.headers['X-Luisa-Offline-Transform'] = account_groups.offline_transform()
            response.headers['X-Luisa-Offline-Digest'] = sha256(response.get_data()).hexdigest()
            return response
        return page

    def teaching_script(directory):
        book = further_mechanics.teaching_catalogue(teacher_access())
        return (directory / 'teaching-catalogue.js').read_text() + '\nLUISA_TEACHING[' + json.dumps(further_mechanics.BOOK) + '] = ' + json.dumps(book) + ';'

    @app.get('/<path:asset>')
    def private_asset(asset: str):
        if not g.luisa_session or g.luisa_session['role'] not in {'student', 'staff'} or g.luisa_session['must_change']:
            return redirect(url_for('login'))
        if asset == 'index.html':
            return index()
        directory, allowed = course_artifact()
        request_asset = asset
        if asset.startswith('papers-exam') and challenges_audience() != 'teacher':
            abort(404)
        if asset == 'finance-course.html':
            # This top-level URL survives sign-in through safe_next on ADA.
            if not finance.available(school_root):
                abort(404)
            return redirect(url_for('private_asset', asset=finance.PREFIXES[0] + 'index.html'))
        if asset.startswith('igcse/'):
            audience = igcse_audience()
            if (not audience or request.headers.get('X-Luisa-Offline-Pack')
                    or (asset.endswith('.pdf') and audience != 'teacher')):
                abort(404)
            directory = school_root / 'igcse'
            asset = asset.removeprefix('igcse/')
            if not igcse.FILE.fullmatch(asset) or (directory / asset).resolve() != directory / asset:
                abort(404)
        elif asset.startswith(finance.PREFIXES):
            book, _, name = asset[len(finance.BASE):].partition('/')
            audience = challenges_audience()
            board = room_access.binding(db()) if account_groups.is_room(db, g.luisa_session) else None
            extracts = audience == 'teacher' or bool(
                board and board['username'] == g.luisa_session['staff_username'])
            directory = school_root / book
            target = directory / name
            if (not finance.permitted(book, name, extracts) or target.resolve() != target
                    or not target.is_file()):
                abort(404)
            if name == 'course.js':
                script = finance.course_script(target.read_text(), extracts)
                return app.response_class(script, mimetype='application/javascript')
            if name.endswith('/lesson.html'):
                return send_from_directory(directory, name, conditional=False, etag=False)
            asset = name
        elif asset.startswith(maths_challenges.PREFIX):
            asset = asset[len(maths_challenges.PREFIX):]
            if not maths_challenges.permitted(asset, challenges_audience()):
                abort(404)
            directory = challenges_root
        elif asset.startswith(further_mechanics.PREFIX):
            asset = asset[len(further_mechanics.PREFIX):]
            if not further_mechanics.permitted(asset, teacher_access()):
                abort(404)
            directory = build_dir.parent / 'school-resources' / further_mechanics.BOOK
        elif asset not in allowed:
            abort(404)
        elif asset == 'teaching-catalogue.js':
            script = teaching_script(directory)
            return app.response_class(script, mimetype='application/javascript')
        target = (directory / asset).resolve()
        if not target.is_relative_to(directory) or not target.is_file():
            abort(404)
        if target.suffix.lower() == '.html':
            page = course_page(target)
            if request_asset == maths_challenges.PREFIX + 'index.html' and challenges_audience() == 'pupil':
                page = re.sub(r'<!--luisa-teacher-exam-->.*?<!--/luisa-teacher-exam-->', '', page, flags=re.S)
            return page
        if target.suffix.lower() == '.pdf' and request.headers.get('Sec-Fetch-Dest') == 'document' and 'download' not in request.args:
            return watch_pupil_session(render_template_string(PDF_PAGE, title=target.stem, csrf=base_context(), file=url_for('private_asset', asset=request_asset), page_number=request.args.get('page', type=int)))
        return send_from_directory(str(directory), asset, conditional=False, etag=False, max_age=0,
                                   as_attachment=target.suffix.lower() == '.pdf' and 'download' in request.args)

    room_sign_in = account_groups.register(app, db=db, admin_only=admin_only, require_csrf=require_csrf,
        base_context=base_context, new_session=new_session, establish=establish,
        render_login=render_login, render_admin=render_admin, staff_dir=staff_dir,
        digest_session=digest_session, signin_summary=signin_summary, utc_text=utc_text,
        password_hasher=_PH, temporary_password=temporary_password, teaching_script=teaching_script, login_page=LOGIN_PAGE)
    randomiser.register(app, db=db, require_csrf=require_csrf, base_context=base_context, admin_only=admin_only)
    return app


def backup_database(source: str | Path, destination: str | Path, public_root: str | Path,
                    source_root: str | Path | None = None) -> None:
    """Create a consistent SQLite backup outside the public artifact tree."""
    source = Path(source).resolve()
    destination = Path(destination).resolve()
    public_root = Path(public_root).resolve()
    source_root = Path(source_root or Path(__file__).resolve().parents[1]).resolve()
    if (source == destination or source.is_relative_to(public_root) or destination.is_relative_to(public_root)
            or source.is_relative_to(source_root) or destination.is_relative_to(source_root)):
        raise ValueError('Database and backup must both remain outside public and source trees')
    destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    src = sqlite3.connect(str(source))
    dst = sqlite3.connect(str(destination))
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()
    os.chmod(destination, 0o600)
