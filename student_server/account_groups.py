"""Private account categories and password-bound classroom devices."""
from hashlib import sha256
from datetime import datetime, timezone
import json
import re
import secrets
from pathlib import Path
import click

from flask import abort, g, redirect, render_template_string, request, send_file, url_for
from .admin_view import ADMIN_PAGE, directory_counts
from . import further_mechanics, room_access, board_offline


from .group_schema import migrate


def is_room(db, session):
    return bool(session and session.get('role') == 'staff' and db().execute(
        "SELECT 1 FROM staff_accounts WHERE username=? AND category='rooms'",
        (session['staff_username'],)).fetchone())


def automatic_teacher(db, session):
    """Owner-authorised personal offline admission; never infer from teacher access alone."""
    if room_access.device_hash() or re.search(r'iiyama|iiware|TE[0-9]{4}MIS', request.user_agent.string, re.I):
        return False
    return bool(session and session.get('role') == 'staff' and not session.get('must_change') and
        db().execute("SELECT 1 FROM staff_accounts WHERE username=? COLLATE NOCASE AND username='AL' COLLATE NOCASE AND category='teachers' AND active=1 AND force_change=0",
                     (session.get('staff_username'),)).fetchone())


def offline_transform():
    # A release can change the gateway decoration without changing the static source.
    source = Path(__file__).parent
    return sha256(b''.join(name.encode()+b'\0'+(source/name).read_bytes()
        for name in ('app.py', 'account_groups.py', 'randomiser.py'))).hexdigest()


def install_branding(page):
    from .banner import insert_head, strip_install_links
    tags = (f'<link rel="manifest" href="{url_for("room_manifest")}">'
            f'<link rel="apple-touch-icon" href="{url_for("room_app_icon", size=192)}">')
    return insert_head(strip_install_links(page), tags)


def decorate_room(page, csrf, scope, ticket, personal=False):
    from .banner import strip_install_links
    page = strip_install_links(page)
    mode = '?mode=teacher' if personal else ''
    marker = '<meta name="personal-offline" content="AL">' if personal else ''
    content = (f'<meta name="room-session" data-csrf="{csrf}" data-scope="{scope}" data-ticket="{ticket}">'
        f'{marker}<link rel="manifest" href="{url_for("room_manifest")}">'
        f'<link rel="apple-touch-icon" href="{url_for("room_app_icon", size=192)}">'
        f'<script defer src="{url_for("room_client")}{mode}"></script>')
    closing = re.search(r'</head\s*>', page, re.I)
    if closing:
        at = closing.start()
    else:
        # HTML permits omitted head tags (Resources and legacy reports used them).
        # Insert before body content so the browser places the helper in its head.
        opening = (re.search(r'<head\b[^>]*>', page, re.I)
            or re.search(r'<html\b[^>]*>', page, re.I)
            or re.search(r'<!doctype\b[^>]*>', page, re.I))
        at = opening.end() if opening else 0
    return page[:at] + content + page[at:]


PAGE = '''<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>{{ title }} · Luisa</title>
<style>body{margin:0;color:#183957;background:#f2f5f5;font:16px/1.5 system-ui}header{background:#102b43;padding:18px;color:white}main{max-width:1100px;margin:auto;padding:24px}a{color:inherit}nav{display:flex;gap:20px}article{background:white;border:1px solid #d5dfe3;border-radius:12px;padding:20px;margin:16px 0}input,select,button{font:inherit;padding:8px;margin:5px;max-width:100%}button{background:#116057;color:white;border:0;border-radius:6px}form{margin:12px 0}label{display:inline-block}small{display:block}code{overflow-wrap:anywhere}</style>
<header><a href="{{ url_for('admin_home') }}">Luisa · Account management</a></header><main>
{% if notice %}<p role=status class="notice">{{ notice }}</p>{% endif %}
{% if password %}<article class="card" style="padding:20px;margin:16px 0">Copy this first password and give it privately: <code id="issued-password">{{ password }}</code> <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('issued-password').textContent).then(()=>this.textContent='Copied').catch(()=>this.textContent='Select and copy the password')">Copy password</button></article>{% endif %}
<article class="card" style="padding:20px;margin:16px 0"><h2>Add {{ 'room' if rooms else 'external account' }}</h2><form method=post action="{{ url_for('group_add',category=category) }}">
<input type=hidden name=_csrf value="{{ csrf }}"><label>{{ 'Room name' if rooms else 'Username or email' }}<input name=identifier required maxlength=254></label>
<label>Name<input name=name maxlength=80></label>{% if not rooms %}<label>Access<select name=access><option value=student>Student</option><option value=teacher>Teacher</option></select></label>{% endif %}<button>Add</button></form></article>
<section class="card"><div class="directory-head"><h2>{{ title }} accounts</h2></div>
{% if rooms %}
<div class="filters">
{% for action,label in [('logout','Log out all rooms'),('reset','Reset usage for all rooms')] %}
<details><summary>{{ label }}</summary>
<form method="post" action="{{ url_for('all_rooms',action=action) }}">{{ token() }}
<p>{% if action=='reset' %}Clear sign-in counts. Keep boards signed in and preserve last-use details. The next login opens Home.{% else %}Every board will need to sign in again when online. Keep sign-in counts and saved work.{% endif %}</p>
<button name="confirm" value="{{ action }}">Confirm · {{ label }}</button></form></details>
{% endfor %}</div>
{% endif %}<!--directory-filters-->
<table aria-label="{{ title }} accounts"><thead><tr><th>{{ 'Room code' if rooms else 'Username' }}</th><th>Name</th><th>Access</th><th>Status</th><th>Last successful sign-in</th><th>Sign-ins</th><th>Account controls</th></tr></thead><tbody>
{% for row in rows %}{% set login=row.username[5:] if rooms else row.username %}
<tr data-live="{{ 1 if row.active else 0 }}" data-login="{{ login }}" data-name="{{ row.first_name or '' }}" data-stamp="{{ row.last_sign_in_utc or '' }}" data-total="{{ row.signins }}">
<td class="id" data-title="{{ 'Room code' if rooms else 'Username' }}">{{ login }}</td><td data-title="Name">{{ row.first_name or '—' }}</td><td data-title="Access">{{ row.content_access|title }}</td>
<td data-title="Status"><span class="badge{% if not row.active %} off{% endif %}">{{ 'Active' if row.active else 'Access removed' }}</span></td>
<td data-title="Last sign-in">{{ row.display_signin }}<small class="note">{{ row.session_detail }}</small></td>
<td data-title="Sign-ins">{{ row.signins }}</td><td data-title="Controls"><details class="controls"><summary>Manage</summary>
<form method=post action="{{ url_for('group_action',category=category) }}"><input type=hidden name=_csrf value="{{ csrf }}"><input type=hidden name=identifier value="{{ row.username }}">
<label>Name<input name=name value="{{ row.first_name or '' }}" maxlength=80></label>{% if not rooms %}<label>Access<select name=access>{% for access in ['student','teacher'] %}<option value={{ access }} {{ 'selected' if row.content_access==access else '' }}>{{ access|title }}</option>{% endfor %}</select></label>{% endif %}
<button name=action value=details>Save details</button><button name=action value={{ 'remove' if row.active else 'restore' }}>{{ 'Remove access' if row.active else 'Restore access' }}</button><button name=action value=revoke>Revoke devices and sessions</button>{% if not rooms %}<button name=action value=password>Issue first password</button>{% endif %}</form>
{% if rooms %}<form method=post action="{{ url_for('group_action',category=category) }}"><input type=hidden name=_csrf value="{{ csrf }}"><input type=hidden name=identifier value="{{ row.username }}"><label>New room password<input type=password name=password minlength=7 maxlength=1024 required autocomplete=new-password></label><button name=action value=password>Set room password</button></form><p>Use the <a href="{{ url_for('login') }}">shared sign-in page</a> on the board. A correct room password signs in one board at a time.</p>{% for device in devices if device.username==row.username %}<form method=post action="{{ url_for('room_device_action') }}"><input type=hidden name=_csrf value="{{ csrf }}"><input type=hidden name=device value="{{ device.token_hash }}"><span>{{ device.label }} · {{ 'Registered' if device.approved else 'Sign in again' }}</span><button name=action value=revoke>Revoke</button></form>{% endfor %}{% endif %}{{ remove_account(category,row.username,login) }}</details></td></tr>
{% else %}<tr><td colspan="7">No {{ category }} yet.</td></tr>{% endfor %}</tbody></table></section></main></html>'''


PAGE = PAGE.replace('{% if rooms %}<form', '{% if rooms %}' + board_offline.CONTROLS + '<form')

# Keep the established admin branding, password and sign-out controls in every directory.
PAGE = PAGE.replace(PAGE[PAGE.index('<style>'):PAGE.index('</style>')+8], ADMIN_PAGE[ADMIN_PAGE.index('<style>'):ADMIN_PAGE.index('</style>')+8])
PAGE = PAGE.replace(PAGE[PAGE.index('<header>'):PAGE.index('</header>')+9+6], ADMIN_PAGE[ADMIN_PAGE.index('{% macro token()'):ADMIN_PAGE.index('</nav>')+6])
PAGE = PAGE.replace('<!--directory-filters-->', ADMIN_PAGE[ADMIN_PAGE.index('<div class="filters">'):ADMIN_PAGE.index('<form class="mobile-sort"')])


def register(app, *, db, admin_only, require_csrf, base_context, new_session, establish,
             render_login, render_admin, staff_dir, digest_session, signin_summary,
             utc_text, password_hasher, temporary_password, teaching_script, login_page):
    board_offline.register(app, db, admin_only, require_csrf)
    cookie = 'luisa_room_device'

    @app.cli.command('provision-groups')
    @click.option('--file', 'source', type=click.Path(exists=True, dir_okay=False), required=True)
    def provision_groups(source):
        """Import owner-approved room labels and a teacher reclassification privately."""
        path = Path(source).resolve()
        if path.is_relative_to(Path(__file__).resolve().parents[1]) or path.is_relative_to(staff_dir):
            raise click.ClickException('Provisioning input must be outside source and public trees.')
        data = json.loads(path.read_text())
        rooms = data.get('rooms', [])
        if not isinstance(rooms, list) or any(not isinstance(x, str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,32}', x) for x in rooms):
            raise click.ClickException('Invalid room labels.')
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        try:
            for label in rooms:
                username = 'Room_' + label
                existing = conn.execute('SELECT category FROM staff_accounts WHERE username=? COLLATE NOCASE', (username,)).fetchone()
                if existing and existing['category'] != 'rooms':
                    raise click.ClickException('A room identifier is already assigned to another category.')
                if not existing:
                    conn.execute("INSERT INTO staff_accounts(username,category,content_access,force_change) VALUES(?,'rooms','teacher',0)", (username,))
                    conn.execute('INSERT INTO teacher_directory VALUES(?,?)', (username, label))
                    default = room_access.default_password(conn, username)
                    if default and len(default) >= 7:
                        conn.execute('INSERT INTO room_passwords VALUES(?,?)', (username, password_hasher.hash(default)))
            identity = data.get('external_teacher_username')
            if identity:
                result = conn.execute("UPDATE staff_accounts SET category='external' WHERE username=? AND category IN ('teachers','external')", (identity,))
                if result.rowcount != 1:
                    raise click.ClickException('Teacher reclassification did not match exactly one existing account.')
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        click.echo('Private account categories provisioned; credentials preserved.')

    def device():
        token = request.cookies.get(cookie, '')
        if not token:
            return None
        return db().execute('''SELECT d.*,a.active,t.first_name FROM room_devices d JOIN staff_accounts a
            USING(username) LEFT JOIN teacher_directory t USING(username) WHERE token_hash=? AND a.category='rooms' ''',
            (sha256(token.encode()).hexdigest(),)).fetchone()

    def group_page(category, notice='', password=None):
        rows = db().execute('''SELECT a.*,d.first_name FROM staff_accounts a
            LEFT JOIN teacher_directory d USING(username) WHERE category=? ORDER BY username''', (category,)).fetchall()
        sessions = {r['session_hash']: r for r in db().execute('SELECT * FROM sessions')}
        rows = [dict(row, session_detail=signin_summary.describe(row, sessions.get(row['latest_session']), app.config['SESSION_ABSOLUTE_SECONDS'], datetime.now(timezone.utc)), display_signin=(row['last_sign_in_utc'][8:10]+'/'+row['last_sign_in_utc'][5:7]+'/'+row['last_sign_in_utc'][2:4]+' '+row['last_sign_in_utc'][11:16]) if row['last_sign_in_utc'] else 'Never signed in') for row in rows]
        return render_template_string(PAGE, title=category.title(), category=category, role=category, directory_counts=directory_counts(db()),
            rooms=category == 'rooms', rows=rows, boards={r['username']:r for r in db().execute('SELECT * FROM board_offline')},
            devices=db().execute('SELECT d.*,b.username AS bound FROM room_devices d LEFT JOIN room_bindings b USING(token_hash,username)').fetchall(),
            csrf=base_context(), notice=notice, password=password, release_version=json.loads((staff_dir / 'build-manifest.json').read_text()).get('version', ''))

    @app.before_request
    def group_directory():
        if request.endpoint == 'admin_home' and request.args.get('role') in {'rooms', 'external'}:
            if not g.luisa_session or g.luisa_session['role'] != 'admin':
                abort(403)
            return group_page(request.args['role'])

    @app.post('/admin/groups/<any(rooms,external):category>/add')
    @admin_only
    def group_add(category):
        require_csrf()
        identifier = request.form.get('identifier', '').strip()
        if category == 'rooms':
            identifier = 'Room_' + room_access.code(identifier)
            if not re.fullmatch(r'Room_[A-Za-z0-9_-]{1,32}', identifier):
                abort(400)
            access = 'teacher'
        else:
            identifier = identifier.casefold()
            if not (re.fullmatch(r'[a-z][a-z0-9._-]{0,31}', identifier) or
                    re.fullmatch(r'[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+', identifier)):
                abort(400)
            if identifier == 'admin' or identifier.startswith(('room_', 'test_')) or re.fullmatch(r'[0-9]{5}@marlboroughcollege\.org', identifier):
                abort(400)
            access = request.form.get('access')
            if access not in {'student', 'teacher'}:
                abort(400)
        name = request.form.get('name', '').strip()
        if len(name) > 80 or any(not c.isprintable() for c in name):
            abort(400)
        alias = identifier.removesuffix('@marlboroughcollege.org')
        if db().execute('SELECT 1 FROM staff_accounts WHERE username=? COLLATE NOCASE OR username=? COLLATE NOCASE', (identifier, alias)).fetchone():
            return group_page(category, 'Identifier already exists.'), 409
        password = secrets.token_urlsafe(15) if category == 'external' else None
        db().execute('BEGIN IMMEDIATE')
        db().execute('''INSERT INTO staff_accounts(username,category,content_access,temporary_hash,
            temporary_available,force_change) VALUES(?,?,?,?,?,?)''',
            (identifier, category, access, password_hasher.hash(password) if password else None,
             int(bool(password)), int(bool(password))))
        notice = 'Account added.'
        if category == 'rooms':
            default = room_access.default_password(db(), identifier)
            if default and len(default) >= 7:
                db().execute('INSERT INTO room_passwords VALUES(?,?)', (identifier, password_hasher.hash(default)))
            else:
                notice = 'Room added. Set its password below before signing in.'
        db().execute('INSERT INTO teacher_directory VALUES(?,?)', (identifier, name))
        db().commit()
        return group_page(category, notice, password)

    @app.post('/admin/groups/<any(rooms,external):category>/action')
    @admin_only
    def group_action(category):
        require_csrf()
        identifier = request.form.get('identifier', '')
        if not db().execute('SELECT 1 FROM staff_accounts WHERE username=? AND category=?', (identifier, category)).fetchone():
            abort(404)
        action = request.form.get('action')
        if action not in {'details', 'remove', 'restore', 'revoke', 'password'}:
            abort(400)
        name = request.form.get('name', '').strip()
        if len(name) > 80 or any(not c.isprintable() for c in name):
            abort(400)
        password = None
        db().execute('BEGIN IMMEDIATE')
        if action == 'details':
            access = 'teacher' if category == 'rooms' else request.form.get('access')
            if access not in {'student', 'teacher'}:
                abort(400)
            db().execute('INSERT INTO teacher_directory VALUES(?,?) ON CONFLICT(username) DO UPDATE SET first_name=excluded.first_name', (identifier, name))
            db().execute('UPDATE staff_accounts SET content_access=? WHERE username=?', (access, identifier))
        elif action in {'remove', 'restore'}:
            db().execute('UPDATE staff_accounts SET active=? WHERE username=?', (action == 'restore', identifier))
        elif action == 'password':
            if category == 'rooms':
                chosen = request.form.get('password', '')
                if not 7 <= len(chosen) <= 1024:
                    db().rollback()
                    return group_page(category, 'Choose a room password of at least seven characters.'), 400
                db().execute('INSERT INTO room_passwords VALUES(?,?) ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash',
                             (identifier, password_hasher.hash(chosen)))
                db().execute('DELETE FROM room_bindings WHERE username=?', (identifier,))
                db().execute('DELETE FROM sessions WHERE staff_username=?', (identifier,))
            else:
                password = temporary_password(identifier, '', 'staff_accounts', 'username', 'staff_username')
        if action in {'remove', 'revoke'}:
            db().execute('DELETE FROM sessions WHERE staff_username=?', (identifier,))
            db().execute('DELETE FROM room_devices WHERE username=?', (identifier,))
        db().commit()
        return group_page(category, 'Account updated.', password)

    @app.post('/admin/room-device')
    @admin_only
    def room_device_action():
        require_csrf()
        token = request.form.get('device', '')
        db().execute('BEGIN IMMEDIATE')
        if request.form.get('action') == 'revoke':
            row = db().execute('SELECT username FROM room_bindings WHERE token_hash=?', (token,)).fetchone()
            db().execute('DELETE FROM room_devices WHERE token_hash=?', (token,))
            if row:
                db().execute('DELETE FROM sessions WHERE staff_username=?', (row['username'],))
        else:
            abort(400)
        db().commit()
        return redirect(url_for('admin_home', role='rooms'))

    def room_sign_in(room, rate_key):
        conn = db()
        conn.execute('BEGIN IMMEDIATE')
        valid = conn.execute("""SELECT a.home_once FROM room_passwords p JOIN staff_accounts a USING(username)
            WHERE p.username=? AND a.active=1 AND a.category='rooms' AND p.password_hash=?""",
            (room['username'], room['password_hash'])).fetchone()
        if not valid:
            conn.rollback()
            return render_login(login_page, 'Sign-in failed. Check your details.'), 401
        username = room['username']
        bound = conn.execute('SELECT token_hash FROM room_bindings WHERE username=?', (username,)).fetchone()
        if bound and bound['token_hash'] != room_access.device_hash():
            conn.rollback()
            return render_login(login_page, 'This room is in use on another board. Sign out there or ask an administrator to revoke access.'), 409
        current = device()
        new_cookie = None
        # Only after rate-limited password verification and the transactional
        # account recheck. A legacy pending cookie alone grants no access.
        if current and current['username'] != username and room_access.binding(conn):
            conn.rollback()
            return render_login(login_page, 'Sign out of the current room on this board first.'), 409
        if current and current['username'] == username and current['approved']:
            key = current['token_hash']
        else:
            if current and current['username'] == username:
                conn.execute('DELETE FROM room_devices WHERE token_hash=?', (current['token_hash'],))
            new_cookie = secrets.token_urlsafe(32)
            key = sha256(new_cookie.encode()).hexdigest()
            conn.execute('INSERT INTO room_devices VALUES(?,?,1,?,?)',
                         (key, username, secrets.token_hex(3).upper(), utc_text()))
        if not bound:
            conn.execute('INSERT INTO room_bindings VALUES(?,?,?)',
                         (username, key, secrets.token_hex(32)))
        token = room_access.session_for_board(conn, new_session, utc_text, signin_summary,
                                              issued_device=new_cookie)
        if not token:
            conn.rollback()
            return render_login(login_page, 'Sign-in failed. Check your details.'), 401
        # Only credential sign-in consumes Home. Background board renewals do not.
        if valid['home_once']:
            conn.execute('UPDATE staff_accounts SET home_once=0 WHERE username=?', (username,))
        conn.commit()
        g.luisa_session = {'must_change': False}
        app.extensions['luisa_login_limiter'].succeeded(rate_key)
        course = url_for('private_asset', asset='finance-course.html')
        destination = course if request.args.get('next') == course else None
        response = establish(token, url_for('index') + '#home' if valid['home_once'] else destination)
        if new_cookie:
            response.set_cookie(cookie, new_cookie, secure=True, httponly=True, samesite='Strict',
                max_age=31536000, path=app.config['SESSION_COOKIE_PATH'])
        return response

    @app.route('/room', methods=['GET', 'POST'])
    def room_entry():
        # Legacy board bookmarks lead through the standard credentials form.
        if room_access.binding(db()):
            return redirect(url_for('index'))
        return redirect(url_for('login'))

    @app.get('/room-client.js')
    def room_client():
        return app.response_class((Path(__file__).parent / 'room-client.js').read_text(), mimetype='application/javascript')

    @app.get('/room-sw.js')
    def room_worker():
        # Public worker bytes contain no private content. Downloads require approved room admission.
        response = app.response_class((Path(__file__).parent / 'room-sw.js').read_text(), mimetype='application/javascript')
        response.headers['Service-Worker-Allowed'] = app.config['SESSION_COOKIE_PATH']
        return response

    def offline_pack(identity):
        manifest = json.loads((staff_dir / 'build-manifest.json').read_text())
        files = dict(manifest['files'])
        if identity != "teacher-AL":
            files = {k:v for k,v in files.items() if not k.startswith("papers-exam")}
        helper = (Path(__file__).parent / 'room-client.js').read_bytes()
        files['room-client.js'] = dict(sha256=sha256(helper).hexdigest(), bytes=len(helper))
        if (staff_dir / 'teaching-catalogue.js').is_file():
            emitted = teaching_script(staff_dir).encode()
            files['teaching-catalogue.js'] = dict(sha256=sha256(emitted).hexdigest(), bytes=len(emitted))
        extra = staff_dir.parent / 'school-resources' / further_mechanics.BOOK
        if extra.is_dir():
            for path in extra.rglob('*'):
                relative = str(path.relative_to(extra))
                if path.is_file() and not path.is_symlink() and further_mechanics.permitted(relative, True):
                    raw = path.read_bytes()
                    files[further_mechanics.PREFIX + relative] = dict(sha256=sha256(raw).hexdigest(), bytes=len(raw))
        return dict(revision=manifest['revision'], device=identity, files=files, htmlTransform=offline_transform())

    @app.get('/room-pack')
    def room_pack():
        d = device()
        if not is_room(db, g.luisa_session) or not d or d['username'] != g.luisa_session['staff_username'] or not room_access.binding(db()):
            abort(403)
        # Older workers must never bypass assignment or resume on their own.
        if request.headers.get('X-Luisa-Board') != '1':
            abort(409)
        board_offline.provision(db(), d['token_hash'])
        control = board_offline.assignment(db(), d['token_hash'])
        control['csrf'] = base_context()
        if control['state'] != 'enabled':
            return dict(control=control)
        return dict(offline_pack(d['token_hash'][:16]), control=control)

    @app.get('/teacher-pack')
    def teacher_pack():
        if not automatic_teacher(db, g.luisa_session):
            abort(403)
        return offline_pack('teacher-AL')

    @app.get('/teacher-status')
    def teacher_status():
        if not automatic_teacher(db, g.luisa_session):
            abort(403)
        return '', 204

    @app.get('/room-status')
    def room_status():
        if not is_room(db, g.luisa_session) or not room_access.binding(db()):
            abort(403)
        control = board_offline.assignment(db(), room_access.device_hash())
        return '', 204, {'X-Luisa-Board': control['state'], 'X-Luisa-Attempt': control['attempt'], 'X-Luisa-Recovery': base_context()}

    @app.get('/room.webmanifest')
    def room_manifest():
        # Installation agents fetch metadata without classroom cookies. Only
        # generic branding is public; admission, content and packs stay guarded.
        return app.response_class(json.dumps(dict(name='Luisa', short_name='Luisa', id=url_for('index'),
            start_url=url_for('index'), scope=url_for('index'), display='standalone',
            background_color='#ffffff', theme_color='#102b43',
            icons=[dict(src=url_for('room_app_icon', size=n), sizes=str(n)+'x'+str(n), type='image/png', purpose='any') for n in [192,512]])), mimetype='application/manifest+json')

    @app.get('/room-app-icon/<int:size>.png')
    def room_app_icon(size):
        # Never turn this into a public asset/path proxy. These two fixed brand
        # images contain no teaching material or account-specific information.
        if size not in (192, 512):
            abort(404)
        target = (staff_dir / 'assets' / 'luisa' / f'icon-{size}.png').resolve()
        if not target.is_relative_to(staff_dir.resolve()) or not target.is_file():
            abort(404)
        return send_file(target, mimetype='image/png', conditional=False, etag=False, max_age=0)

    @app.get('/apple-touch-icon.png')
    @app.get('/apple-touch-icon-precomposed.png')
    @app.get('/favicon.ico')
    def room_favicon():
        # A browser's implicit favicon request must not redirect to login and
        # rotate the login CSRF cookie while the user is completing the form.
        return room_app_icon(192)

    return room_sign_in
