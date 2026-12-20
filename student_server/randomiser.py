"""Authorised class lists and atomic, short-lived shared draws. Assigned teachers can read existing independent solution history."""
from collections import Counter
from datetime import date, datetime
from functools import wraps
import json
from pathlib import Path
import re
import secrets
import time
from zoneinfo import ZoneInfo

import click
from flask import abort, g, jsonify, redirect, render_template_string, request, send_file, url_for

from . import class_import
from .admin_view import ADMIN_PAGE
from .randomiser_schema import migrate


def clean(value, maximum=80):
    if not isinstance(value, str) or not value.strip() or len(value) > maximum or any(not c.isprintable() for c in value):
        raise ValueError('Use a non-empty printable name within the length limit.')
    return value.strip()


def validate_classes(classes):
    if not isinstance(classes, list) or len(classes) > 300:
        raise ValueError('Invalid class list.')
    codes = set()
    for item in classes:
        code = clean(item['code'], 80)
        if not re.fullmatch('[A-Za-z0-9_-]+', code) or code in codes:
            raise ValueError('Class identifiers must be unique letters, digits, underscores or hyphens.')
        codes.add(code)
        item['label'] = clean(item['label'])
        numbers = set()
        if not isinstance(item['members'], list) or len(item['members']) > 100:
            raise ValueError('A class supports up to 100 pupils.')
        for pupil in item['members']:
            number = pupil['number']
            if not isinstance(number, str) or not re.fullmatch('[0-9]{5}', number) or number in numbers:
                raise ValueError('Each pupil needs a unique five-digit school number within the class.')
            numbers.add(number)
            pupil['preferred'] = clean(pupil['preferred'])
            if 'exam_surname' in pupil:
                pupil['exam_surname'] = clean(pupil['exam_surname'])
            pupil['initials'] = clean(pupil.get('initials', '—'), 80)
    return classes


def current_period(now, settings):
    local = now.astimezone(ZoneInfo('Europe/London'))
    starts = [520, 565, 610, 675, 720, 765, 990, 1035]
    if settings['summer_start'] <= local.date().isoformat() <= settings['summer_end'] and local.weekday() in (0, 2, 4):
        starts[-2:] = [870, 915]
    minute = local.hour * 60 + local.minute
    return local, next((i + 1 for i, start in enumerate(starts) if start <= minute < start + 40), None)


def display_members(rows):
    counts = Counter(class_import.normal(r['preferred']) for r in rows)
    output = []
    for row in rows:
        name = row['preferred']
        if counts[class_import.normal(name)] > 1:
            n=1
            while n<len(row['initials']) and any(other['number']!=row['number'] and class_import.normal(other['preferred'])==class_import.normal(name) and other['initials'][:n].casefold()==row['initials'][:n].casefold() for other in rows):
                n+=1
            name += ' ' + row['initials'][:n].title()
        output.append(dict(id=row['number'], name=name))
    # Identical names can survive two surname letters: keep selections identifiable.
    duplicates = Counter(r['name'].casefold() for r in output)
    original_labels={p['id']:p['name'].casefold() for p in output}
    for row in output:
        if duplicates[row['name'].casefold()] > 1:
            peers=sorted(p['id'] for p in output if original_labels[p['id']]==original_labels[row['id']])
            row['name'] += ' (' + chr(65+peers.index(row['id'])) + ')'
    return output


def register(app, *, db, require_csrf, base_context, admin_only):
    def actor():
        session = g.luisa_session
        if not session or session.get('role') != 'staff' or session.get('must_change'):
            return None
        row = db().execute("SELECT username,category,content_access FROM staff_accounts WHERE username=? AND active=1", (session['staff_username'],)).fetchone()
        if not row or row['category'] not in ('teachers', 'rooms') or row['content_access'] != 'teacher':
            return None
        if row['category'] == 'rooms':
            from hashlib import sha256
            token = request.cookies.get('luisa_room_device', '')
            if not token or not db().execute('SELECT 1 FROM room_devices WHERE token_hash=? AND username=? AND approved=1',
                                            (sha256(token.encode()).hexdigest(), row['username'])).fetchone():
                return None
        return row

    def eligible(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            if not actor():
                abort(403)
            return fn(*args, **kwargs)
        return wrapped

    def permitted(row, member=None):
        member = member or actor()
        if not member:
            return False
        if member['category'] == 'teachers':
            return member['username'].casefold() in json.loads(row['teachers'])
        room = member['username'].removeprefix('Room_')
        return bool(db().execute('SELECT 1 FROM picker_lessons WHERE code=? AND room=? COLLATE NOCASE', (row['code'], room)).fetchone())

    def classes():
        return [dict(r) for r in db().execute('SELECT * FROM picker_classes ORDER BY label,code') if permitted(r)]

    def selected(code):
        row = db().execute('SELECT * FROM picker_classes WHERE code=?', (code,)).fetchone()
        if not row or not permitted(row):
            abort(403)
        return row

    def members(code):
        return db().execute('SELECT p.* FROM picker_pupils p JOIN picker_members m USING(number) WHERE m.code=? ORDER BY preferred,number', (code,)).fetchall()

    def metadata():
        settings = db().execute('SELECT * FROM picker_settings').fetchone()
        local, period = current_period(datetime.now(ZoneInfo('UTC')), settings)
        member = actor()
        choices = classes()
        labels = Counter(r['label'] for r in choices)
        for row in choices:
            row['display'] = row['label']
            if labels[row['label']] > 1:
                row['display'] += ' · ' + ('Further Maths' if '-Ma-5' in row['code'] else 'Maths')
        matches = []
        if period:
            for row in choices:
                field, value = ('room', member['username'].removeprefix('Room_')) if member['category'] == 'rooms' else ('teacher', member['username'].casefold())
                if db().execute(f'SELECT 1 FROM picker_lessons WHERE code=? AND day=? AND period=? AND {field}=? COLLATE NOCASE',
                                (row['code'], local.weekday(), period, value)).fetchone():
                    matches.append(row['code'])
        return dict(classes=[dict(code=r['code'], label=r['display']) for r in choices], suggested=matches[0] if len(matches) == 1 else None,
                    csrf=base_context(), editor=url_for('picker_editor'), lesson=f'{local.date()}:{period or "manual"}')

    @app.route('/question-history', methods=['GET', 'POST'])
    def question_history():
        session = g.luisa_session
        if not session or session['role'] not in {'student', 'staff'} or session['must_change']:
            abort(403)
        pupil = session['role'] == 'student'
        owner = session['school_number' if pupil else 'staff_username']
        table = 'pupil_question_state' if pupil else 'staff_question_state'
        conn = db()
        now = datetime.now(ZoneInfo('Europe/London'))
        year = now.year - int(now.month < 9)
        choices = dict(classes=[], suggested=None, lesson='general')
        member = actor()
        # Only assigned teachers write coverage. Pupil membership comes from the
        # signed-in account, never from a code or number supplied by the client.
        if member and member['category'] == 'teachers':
            info = metadata()
            choices['classes'] = [r for r in info['classes'] if r['code'].upper().startswith(('L6', 'U6'))]
            choices['lesson'] = info['lesson']
            if any(r['code'] == info['suggested'] for r in choices['classes']):
                choices['suggested'] = info['suggested']
        codes = {r['code'] for r in choices['classes']}
        if pupil:
            codes = {r[0] for r in conn.execute('SELECT code FROM picker_members WHERE number=?', (owner,))}
        if request.method == 'GET':
            coverage = {}
            for code in codes:
                entries = dict(conn.execute('SELECT question,seen FROM question_coverage WHERE code=? AND year=?', (code, year)))
                if pupil:
                    for q, seen in entries.items():
                        coverage[q] = max(coverage.get(q, ''), seen)
                else:
                    coverage[code] = entries
            personal, dismissed, positions = {}, {}, {}
            for kind, key, value in conn.execute(f'SELECT kind,entry,value FROM {table} WHERE owner=?', (owner,)):
                if kind == 'position' and (not key or key in codes):
                    positions[key] = value
                elif kind == 'seen':
                    personal[key] = value
                elif kind == 'dismissed':
                    dismissed[key] = value
            if pupil:
                coverage = {'': {q:v for q,v in coverage.items() if v > dismissed.get(q, '')}}
            return dict(**choices, personal=personal, coverage=coverage, positions=positions, pupil=pupil), 200, {'Cache-Control':'private, no-store'}
        request.max_content_length = 256 * 1024
        require_csrf()
        code = request.form.get('code', '')
        if code and (pupil or code not in codes):
            abort(403)
        action = request.form.get('action')
        ids = request.form.getlist('question')
        value = request.form.get('position', '')
        if action == 'position':
            if not value or len(value) > 4096:
                abort(400)
        elif action not in ('complete', 'reset') or not 1 <= len(ids) <= 128 or any(not q or len(q) > 1024 for q in ids):
            abort(400)
        seen = now.astimezone(ZoneInfo('UTC')).isoformat()
        with conn:
            conn.execute('BEGIN IMMEDIATE')
            put = f'INSERT OR REPLACE INTO {table}(owner,kind,entry,value) VALUES(?,?,?,?)'
            if action == 'position':
                conn.execute(put, (owner, 'position', code, value))
            elif action == 'complete':
                if code:
                    conn.execute('INSERT OR REPLACE INTO question_coverage(code,year,question,seen) VALUES(?,?,?,?)',
                                 (code, year, ids[0], seen))
                else:
                    conn.execute(put, (owner, 'seen', ids[0], seen))
            else:
                for q in ids:
                    if code:
                        conn.execute('DELETE FROM question_coverage WHERE code=? AND year=? AND question=?', (code, year, q))
                    else:
                        conn.execute(f"DELETE FROM {table} WHERE owner=? AND kind='seen' AND entry=?", (owner,q))
                        if pupil:
                            conn.execute(put, (owner, 'dismissed', q, seen))
        return {'seen': seen}

    @app.get('/class-activity')
    @eligible
    def class_activity():
        # Read the current register on every request. Exam printing has wider
        # permissions and must never determine whose activity can be read.
        conn = db()
        # Check assignment, register and history in the same read snapshot.
        if not conn.in_transaction:
            conn.execute('BEGIN')
        teacher = actor()
        if teacher['category'] != 'teachers':
            abort(403)
        groups = []
        now = datetime.now(ZoneInfo('Europe/London'))
        year = now.year - int(now.month < 9)
        for group in metadata()['classes']:
            code = group['code']
            if not code.upper().startswith(('L6', 'U6')):
                continue
            # Teachers can create or edit wheel sets. A manual set alone must
            # never grant access. Require the admin timetable and verify every
            # member against the admin's account class, never the editable label.
            if conn.execute('SELECT manual FROM picker_classes WHERE code=?', (code,)).fetchone()[0]:
                scheduled = conn.execute('''SELECT 1 FROM picker_lessons WHERE code=?
                    AND teacher=? COLLATE NOCASE''', (code, teacher['username'])).fetchone()
                short = re.sub(r'^([LU]6)-MA-1([A-Z])$', r'\1\2', code.upper())
                unverified = conn.execute('''SELECT 1 FROM picker_members m LEFT JOIN accounts a
                    ON a.school_number=m.number WHERE m.code=? AND
                    upper(coalesce(a.class_code,'')) NOT IN (?,?) LIMIT 1''',
                    (code, code.upper(), short)).fetchone()
                if not scheduled or unverified:
                    continue
            people = {}
            rows = db().execute('''SELECT p.number,p.preferred,p.initials,s.surname,h.entry,h.value
                FROM picker_members m JOIN picker_pupils p USING(number)
                LEFT JOIN exam_surnames s USING(number)
                LEFT JOIN pupil_question_state h ON h.owner=m.number AND h.kind='seen'
                WHERE m.code=? ORDER BY s.surname COLLATE NOCASE,p.preferred,p.number''', (group['code'],))
            for row in rows:
                owner = row['number']
                if owner not in people:
                    name = ' '.join(filter(None, (row['preferred'], row['surname'] or row['initials'])))
                    people[owner] = dict(name=name, seen={})
                if row['entry']:
                    people[owner]['seen'][row['entry']] = row['value']
            coverage = dict(conn.execute('SELECT question,seen FROM question_coverage WHERE code=? AND year=?', (code, year)))
            groups.append(dict(**group, pupils=list(people.values()), coverage=coverage))
        return dict(teacher=teacher['username'], classes=groups), 200, {'Cache-Control':'private, no-store'}

    @app.get('/class-activity.html')
    @eligible
    def allow_activity_counts():
        if actor()['category'] != 'teachers':
            abort(403)
        return render_template_string("""<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Luisa · Class counts</title>
<style>body{font:17px/1.55 system-ui;max-width:32em;margin:8vh auto;padding:1em;color:#143450}
h1{font:2rem Georgia;border-bottom:2px solid #bc985b}
button{background:#143450;color:white;padding:.8em 1.3em;font:inherit;border:none;border-radius:6px}</style>
<h1>Luisa · Class counts</h1><p>Signed in as <strong>{{ username }}</strong></p>
<p>Share question totals for your A level classes with this tab on fmq-6d9.pages.dev?
Pupil names and individual records stay on ADA.</p>
<button id="allow" disabled>Share counts</button> <button onclick="window.close()">Cancel</button>
<p id="status" role="status"></p>
<script>
const button=document.getElementById('allow'), note=document.getElementById('status');
const site='https://fmq-6d9.pages.dev';
const aliases=new Map();
window.addEventListener('message',event=>{
  if(event.origin!==site||event.source!==window.opener||event.data?.type!=='luisa-question-aliases')return;
  for(const group of event.data.groups)for(const id of group)aliases.set(id,group[0]);
  button.disabled=false;
});
window.opener?.postMessage({type:'luisa-counts-ready'},site);
button.onclick=async()=>{
  button.disabled=true;
  try{
    const response=await fetch({{ url_for('class_activity')|tojson }},{cache:'no-store',redirect:'error'});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(data.teacher!=={{ username|tojson }}||!window.opener||window.opener.closed)throw Error();
    const classes=data.classes.map(({code,label,pupils})=>{
      const counts=Object.create(null);
      for(const pupil of pupils){
        const ids=new Set(Object.keys(pupil.seen).map(q=>aliases.get(q)||q));
        for(const q of ids)counts[q]=(counts[q]||0)+1;
      }
      return {code,label,size:pupils.length,counts};
    });
    window.opener.postMessage({type:'luisa-counts',classes},site);
    note.textContent='Return to Luisa.';
  }catch{note.textContent='Reopen class counts and sign in again.'}
};
</script></html>""", username=actor()['username']), 200, {'Cache-Control':'private, no-store'}

    @app.get('/exam-classes.html')
    @eligible
    def authorise_class_print():
        if actor()['category'] != 'teachers':
            abort(403)
        # No list, credentials or return URL in the page. Only a teacher gesture
        # authorises this transfer to the one production owner origin.
        return render_template_string("""<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Luisa · Teacher access</title>
<style>body{font:17px/1.55 system-ui;max-width:32em;margin:8vh auto;padding:1em;color:#143450}
h1{font:2rem Georgia;border-bottom:2px solid #bc985b}
button{background:#143450;color:white;padding:.8em 1.3em;font:inherit;border:none;border-radius:6px}</style>
<h1>Luisa · Individual papers</h1>
<p>Signed in as <strong>{{ username }}</strong></p>
<p>Allow the Luisa paper builder at fmq-6d9.pages.dev to use all A-level maths classes,
preferred names, surnames and school numbers for this tab? Pupil details stay out of saved papers.</p>
<button id="allow">Use my classes</button> <button onclick="window.close()">Cancel</button>
<p id="status" role="status"></p>
<script>
const button=document.getElementById('allow'), note=document.getElementById('status');
button.onclick=async()=>{
  button.disabled=true;
  try {
    if (!window.opener || window.opener.closed) throw Error();
    const reply=await fetch({{ url_for('exam_classes')|tojson }},{cache:'no-store',redirect:'error'});
    if(!reply.ok)throw Error();
    const data=await reply.json();
    if(data.teacher!=={{ username|tojson }})throw Error();
    window.opener.postMessage({type:'luisa-exam-classes',classes:data.classes},'https://fmq-6d9.pages.dev');
    note.textContent='Return to your Luisa paper.';
  } catch {
    note.textContent='Reopen the class picker from your Luisa paper and sign in again.';
    button.disabled=false;
  }
};
</script></html>""", username=actor()['username'])

    @app.get('/exam-classes')
    @eligible
    def exam_classes():
        if actor()['category'] != 'teachers':
            abort(403)
        # Only the authenticated teacher exam picker can access all sixth-form sets.
        # The wheel and class editor continue to use their existing assignments.
        groups = [dict(row) for row in db().execute('SELECT * FROM picker_classes ORDER BY label,code')
                  if row['code'].upper().startswith(('L6', 'U6'))]
        labels = Counter(g['label'] for g in groups)
        output = []
        for group in groups:
            code = group['code']
            label = group['label']
            if labels[label] > 1:
                label += ' · ' + ('Further Maths' if '-Ma-5' in code else 'Maths')
            people = db().execute('''SELECT p.number,p.preferred,s.surname FROM picker_members m
                JOIN picker_pupils p USING(number) LEFT JOIN exam_surnames s USING(number)
                WHERE m.code=? ORDER BY s.surname COLLATE NOCASE,p.preferred,p.number''', (code,))
            output.append(dict(code=code, label=label, year=code[:2].upper(), own=permitted(group),
                               members=[dict(number=p['number'], preferred=p['preferred'],
                                             surname=p['surname'] or '') for p in people]))
        response = jsonify(classes=sorted(output, key=lambda g: not g['own']), teacher=actor()['username'])
        response.headers['Cache-Control'] = 'private, no-store'
        return response

    @app.get('/randomiser/meta')
    @eligible
    def picker_meta():
        return jsonify(metadata())

    @app.get('/randomiser/roster')
    @eligible
    def picker_roster():
        code = request.args.get('class', '')
        selected(code)
        return jsonify(members=display_members(members(code)))

    @app.post('/randomiser/draw')
    @eligible
    def picker_draw():
        require_csrf()
        code = request.form.get('class', '')
        if request.form.get('repeats', '0') not in ('0', '1'):
            abort(400)
        c = db()
        c.execute('BEGIN IMMEDIATE')
        try:
            row = selected(code)
            pupils = display_members(members(code))
            if not pupils:
                return jsonify(error='This class has no pupils. Edit the class first.'), 409
            local, period = current_period(datetime.now(ZoneInfo('UTC')), c.execute('SELECT * FROM picker_settings').fetchone())
            lesson = f'{local.date()}:{period or "manual"}'
            now = time.time()
            c.execute('DELETE FROM picker_rounds WHERE started<?', (now-2400,))
            previous = c.execute('SELECT * FROM picker_rounds WHERE code=?', (code,)).fetchone()
            used = set(json.loads(previous['used'])) if previous and previous['version'] == row['version'] and previous['lesson'] == lesson else set()
            started = previous['started'] if previous and used else now
            eligible_pupils = [p for p in pupils if request.form.get('repeats') == '1' or p['id'] not in used]
            if not eligible_pupils:
                used.clear(); started = now; eligible_pupils = pupils
            result = secrets.choice(eligible_pupils)
            used.add(result['id'])
            c.execute('INSERT OR REPLACE INTO picker_rounds VALUES(?,?,?,?,?)', (code, started, json.dumps(sorted(used)), row['version'], lesson))
            c.commit()
            return jsonify(chosen=result, members=pupils)
        except Exception:
            c.rollback()
            raise
        finally:
            if c.in_transaction:
                c.rollback()

    @app.get('/randomiser-client.js')
    @eligible
    def picker_script():
        return send_file(Path(__file__).with_name('randomiser-client.js'), mimetype='application/javascript', conditional=False, etag=False)

    def save_classes(data, manual=False):
        c = db()
        for item in validate_classes(data):
            old = c.execute('SELECT * FROM picker_classes WHERE code=?', (item['code'],)).fetchone()
            if old and old['manual'] and not manual:
                continue
            teachers = item.get('teachers', json.loads(old['teachers']) if old else [])
            if not isinstance(teachers, list) or any(not re.fullmatch('[a-z][a-z0-9]{0,31}', t) for t in teachers):
                raise ValueError('Invalid assigned teacher acronym.')
            c.execute('INSERT INTO picker_classes(code,label,teachers,manual) VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET label=excluded.label,teachers=excluded.teachers,version=version+1,manual=excluded.manual',
                      (item['code'], item['label'], json.dumps(sorted(set(teachers))), int(manual)))
            c.execute('DELETE FROM picker_members WHERE code=?', (item['code'],))
            for pupil in item['members']:
                c.execute('INSERT INTO picker_pupils VALUES(?,?,?,?) ON CONFLICT(number) DO UPDATE SET preferred=CASE WHEN picker_pupils.manual=1 AND excluded.manual=0 THEN picker_pupils.preferred ELSE excluded.preferred END,initials=CASE WHEN picker_pupils.manual=1 AND excluded.manual=0 THEN picker_pupils.initials ELSE excluded.initials END,manual=MAX(picker_pupils.manual,excluded.manual)',
                          (pupil['number'], pupil['preferred'], pupil['initials'], int(manual or pupil.get('confirmed', False))))
                if pupil.get('exam_surname') and item['code'].upper().startswith(('L6','U6')):
                    c.execute('INSERT INTO exam_surnames VALUES(?,?) ON CONFLICT(number) DO UPDATE SET surname=excluded.surname',
                              (pupil['number'], pupil['exam_surname']))
                c.execute('INSERT INTO picker_members VALUES(?,?)', (item['code'], pupil['number']))
            c.execute('DELETE FROM picker_rounds WHERE code=?', (item['code'],))

    def save_lessons(data, preserve_manual=True):
        c = db()
        if not isinstance(data, list) or len(data) > 5000:
            raise ValueError('Invalid timetable.')
        valid = {r['code'] for r in c.execute('SELECT code FROM picker_classes')}
        for row in data:
            if row['code'] not in valid or row['day'] not in range(6) or row['period'] not in range(1, 9):
                raise ValueError('Timetable references an unknown class or invalid period. Import sets first.')
            clean(row['room'], 32)
            if not re.fullmatch('[a-z][a-z0-9]{0,31}', row['teacher']):
                raise ValueError('Invalid teacher acronym.')
        if preserve_manual:
            manual={r['code'] for r in c.execute('SELECT code FROM picker_classes WHERE manual=1')}
            data=[r for r in data if r['code'] not in manual]+[dict(r) for r in c.execute('SELECT * FROM picker_lessons') if r['code'] in manual]
        c.execute('DELETE FROM picker_lessons')
        for row in data:
            c.execute('INSERT OR IGNORE INTO picker_lessons VALUES(?,?,?,?,?)', tuple(row[k] for k in ('day', 'period', 'room', 'code', 'teacher')))
        for code in valid:
            old = c.execute('SELECT manual FROM picker_classes WHERE code=?', (code,)).fetchone()
            if not old['manual']:
                teachers = sorted({r['teacher'] for r in data if r['code'] == code})
                c.execute('UPDATE picker_classes SET teachers=? WHERE code=?', (json.dumps(teachers), code))

    @app.cli.command('import-private-classes')
    @click.option('--file', 'source', required=True, type=click.Path(exists=True, dir_okay=False))
    def import_private_classes(source):
        path = Path(source).resolve()
        public = [Path(app.config[k]).resolve() for k in ('STUDENT_BUILD_DIR', 'STAFF_BUILD_DIR') if app.config.get(k)]
        if path.is_relative_to(Path(__file__).resolve().parents[1]) or any(path.is_relative_to(p) for p in public):
            raise click.ClickException('Class import must remain outside the source tree.')
        payload = json.loads(path.read_text())
        c = db(); c.execute('BEGIN IMMEDIATE')
        try:
            save_classes(payload['classes'])
            save_lessons(payload['lessons'])
            c.commit()
        except Exception:
            c.rollback(); raise
        click.echo('Private classes and timetable imported; login accounts unchanged.')

    style = ADMIN_PAGE[ADMIN_PAGE.index('<style>'):ADMIN_PAGE.index('</style>')+8]
    header = ADMIN_PAGE[ADMIN_PAGE.index('{% macro token()'):ADMIN_PAGE.index('</header>')+9]
    header = header.replace('<header>', '{% if admin %}<header>', 1) + '''{% else %}<header><div class=bar><a href="{{url_for('index')}}"><img class=luisa-logo src="{{url_for('private_asset',asset='assets/luisa/logo.png')}}" alt=Luisa></a><span class=context>Classes</span><form class=tools method=post action="{{url_for('logout')}}">{{token()}}<button class=luisa-signout aria-label="Sign out"><svg viewBox="0 0 24 24" width=22 height=22 fill=none stroke=currentColor stroke-width=1.8 aria-hidden=true><path d="M10 5H4v14h6m4-14 7 7-7 7M8 12h13"/></svg></button></form></div></header>{% endif %}'''
    page = '''<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Classes · Luisa</title>''' + style + '''{% for file in ['banner.css','banner.js'] %}{% set src = url_for('admin_tool_asset', name=file) if admin else url_for('private_asset',asset='assets/luisa/'+file) %}{% if file == 'banner.css' %}<link rel="stylesheet" href="{{src}}">{% else %}<script defer src="{{src}}"></script>{% endif %}{% endfor %}</head><body>''' + header + '''<main><h1>Classes</h1><nav>{% if admin %}<a href="{{url_for('admin_home')}}">Account management</a>{% endif %}<a href="{{url_for('index')}}">Luisa library</a></nav>
{% if notice %}<p class=notice role=status>{{notice}}</p>{% endif %}
{% if admin %}<div class=utilities><details class=card><summary>Refresh from ISAMS</summary><p>Import class lists first, then the timetable. A preview appears before anything changes. Manual edits are preserved.</p><p><strong>Class lists:</strong> Teaching Manager → View Teaching Sets Lists → Mathematics → Select all sets → Preferred Name, Surname and School Number → Excel (sets.xlsx).</p><p><strong>Timetable:</strong> Timetable Manager → Timetable Spreadsheets → Department Teacher Spreadsheet → Mathematics → Export to Excel (master_spreadsheet.xlsx).</p><form method=post action="{{url_for('picker_import_preview')}}" enctype=multipart/form-data>{{token()}}<label>Spreadsheet type<select name=kind><option value=sets>Class lists</option><option value=timetable>Department teacher timetable</option></select></label><label>Excel workbook<input type=file name=workbook accept=.xlsx required></label><button>Preview refresh</button></form></details>
<details class=card><summary>School calendar</summary><form method=post>{{token()}}<input type=hidden name=action value=calendar><label>Summer adjustment starts<input type=date name=start value="{{settings.summer_start}}" required></label><label>Summer adjustment ends<input type=date name=end value="{{settings.summer_end}}" required></label><p>Mon/Wed/Fri: P7 14:30; P8 15:15. Set the final summer-term date here. Other days retain usual times.</p><button>Save calendar</button></form></details></div>{% endif %}
{% if draft %}<section class=notice><h2>Review refresh</h2><p>{{draft.summary}}</p><ul>{% for line in draft.changes %}<li>{{line}}</li>{% endfor %}</ul><p>Imported classes replace their imported memberships; manually edited classes and preferred names are retained. Classes absent from a refresh are kept for explicit review. No login accounts change.</p><form method=post action="{{url_for('picker_import_apply')}}">{{token()}}<input type=hidden name=draft value="{{draft.token}}"><button>Apply this refresh</button></form></section>{% endif %}
<section class=card style="padding:20px"><form method=get action="{{url_for('picker_admin_editor' if admin else 'picker_editor')}}"><label>Class<select name=code>{% for c in choices %}<option value="{{c.code}}" {{'selected' if c.code==code else ''}}>{{c.label}} · {{c.code}}</option>{% endfor %}</select></label><button>Open class</button></form>
{% if item %}<form method=post>{{token()}}<input type=hidden name=action value=save><input type=hidden name=code value="{{code}}"><input type=hidden name=version value="{{item.version}}"><label>Class name<input name=label value="{{item.label}}" required maxlength=80></label>{% if admin %}<label>Assigned teacher acronyms, separated by commas<input name=teachers value="{{teachers}}"></label>{% endif %}<label>Pupils: one line per school number | preferred name | minimal surname letters<textarea name=members rows=16 required>{{roster}}</textarea></label><p class=hint>Membership does not create a sign-in account. Saving marks this class as manually maintained, preserving it on spreadsheet refresh.</p>{% if admin %}<label>Timetable: Mon–Sat | period | room | teacher acronym<textarea name=lessons rows=6>{{lesson_text}}</textarea></label>{% endif %}<button>Save class</button></form>{% if admin and item.manual %}<form method=post style="margin-top:20px">{{token()}}<input type=hidden name=action value=use-import><input type=hidden name=code value="{{code}}"><label><input type=checkbox name=names value=1>Also allow imported preferred names to replace manual names</label><button>Allow spreadsheet refresh for this class</button></form>{% endif %}{% endif %}</section>
<details class=card style="padding:20px;margin-top:20px"><summary>Create a class</summary><form method=post>{{token()}}<input type=hidden name=action value=create><label>Class identifier<input name=code pattern="[A-Za-z0-9_-]+" required maxlength=40></label><label>Class name<input name=label required maxlength=80></label>{% if admin %}<label>Teacher acronyms<input name=teachers required></label>{% endif %}<label>Pupils: school number | preferred name | minimal surname letters<textarea name=members rows=5 required></textarea></label><button>Create class</button></form></details></main></body></html>'''

    def is_admin():
        return bool(g.luisa_session and g.luisa_session.get('role') == 'admin')

    def editor_page(code='', notice='', draft=None, status=200):
        admin = is_admin()
        choices = [dict(r) for r in db().execute('SELECT * FROM picker_classes ORDER BY label,code')] if admin else classes()
        code = code or (choices[0]['code'] if choices else '')
        item = next((r for r in choices if r['code'] == code), None)
        if code and not item:
            abort(403)
        roster = '\n'.join(f"{r['number']} | {r['preferred']} | {r['initials']}" for r in members(code)) if item else ''
        return render_template_string(page, csrf=base_context(), admin=admin, choices=choices, item=item, code=code, roster=roster,
            teachers=', '.join(json.loads(item['teachers'])) if item else '', draft=draft, notice=notice,
            lesson_text='\n'.join(f"{['Mon','Tue','Wed','Thu','Fri','Sat'][r['day']]} | {r['period']} | {r['room']} | {r['teacher']}" for r in db().execute('SELECT * FROM picker_lessons WHERE code=? ORDER BY day,period,room',(code,))),
            settings=db().execute('SELECT * FROM picker_settings').fetchone(),
            release_version=json.loads((Path(app.config.get('STAFF_BUILD_DIR') or app.config['STUDENT_BUILD_DIR'])/'build-manifest.json').read_text()).get('version','')), status

    @app.route('/admin/classes', methods=['GET', 'POST'], endpoint='picker_admin_editor')
    @app.route('/randomiser/classes', methods=['GET', 'POST'])
    def picker_editor():
        if not is_admin() and not actor():
            abort(403)
        if request.method == 'GET':
            return editor_page(request.args.get('code', ''))
        require_csrf()
        c = db(); c.execute('BEGIN IMMEDIATE')
        try:
            action = request.form.get('action')
            if action == 'use-import':
                if not is_admin():
                    abort(403)
                code=request.form.get('code','')
                c.execute('UPDATE picker_classes SET manual=0 WHERE code=?',(code,))
                if request.form.get('names')=='1':
                    c.execute('UPDATE picker_pupils SET manual=0 WHERE number IN (SELECT number FROM picker_members WHERE code=?)',(code,))
            elif action == 'calendar':
                if not is_admin():
                    abort(403)
                start = date.fromisoformat(request.form.get('start', '')).isoformat()
                end = date.fromisoformat(request.form.get('end', '')).isoformat()
                if date.fromisoformat(start) > date.fromisoformat(end):
                    raise ValueError('Summer end must follow its start.')
                c.execute('UPDATE picker_settings SET summer_start=?,summer_end=?', (start, end))
            elif action in ('save', 'create'):
                code = request.form.get('code', '')
                old = c.execute('SELECT * FROM picker_classes WHERE code=?', (code,)).fetchone()
                if action == 'save':
                    if not old or (not is_admin() and not permitted(old)):
                        abort(403)
                    if str(old['version']) != request.form.get('version'):
                        raise ValueError('This class changed in another window. Reload before saving.')
                elif old:
                    raise ValueError('That class identifier already exists.')
                elif not is_admin() and actor()['category'] != 'teachers':
                    abort(403)
                teachers = [t.strip().casefold() for t in request.form.get('teachers', '').split(',') if t.strip()] if is_admin() else (json.loads(old['teachers']) if old else [actor()['username'].casefold()])
                pupils = []
                for line in request.form.get('members', '').splitlines():
                    if not line.strip():
                        continue
                    fields = [p.strip() for p in line.split('|')]
                    if len(fields) != 3:
                        raise ValueError('Each pupil line needs school number | preferred name | surname letters.')
                    pupils.append(dict(number=fields[0], preferred=fields[1], initials=fields[2]))
                save_classes([dict(code=code, label=request.form.get('label', ''), teachers=teachers, members=pupils)], manual=True)
                if is_admin() and 'lessons' in request.form:
                    lessons=[dict(r) for r in c.execute('SELECT * FROM picker_lessons WHERE code!=?',(code,))]
                    days=['mon','tue','wed','thu','fri','sat']
                    for line in request.form['lessons'].splitlines():
                        if not line.strip():
                            continue
                        fields=[p.strip() for p in line.split('|')]
                        if len(fields)!=4 or fields[0].casefold() not in days or not fields[1].isdigit() or fields[3].casefold() not in teachers:
                            raise ValueError('Each timetable line needs Mon–Sat | period | room | an assigned teacher acronym.')
                        lessons.append(dict(day=days.index(fields[0].casefold()),period=int(fields[1]),room=fields[2],teacher=fields[3].casefold(),code=code))
                    save_lessons(lessons, preserve_manual=False)
            else:
                abort(400)
            c.commit()
        except (ValueError, KeyError) as exc:
            c.rollback()
            return editor_page(notice=str(exc), status=400)
        finally:
            if c.in_transaction:
                c.rollback()
        return redirect(url_for('picker_admin_editor' if is_admin() else 'picker_editor', code=request.form.get('code', '')))

    @app.post('/admin/classes/preview')
    @admin_only
    def picker_import_preview():
        request.max_content_length = 12_500_000
        require_csrf()
        try:
            upload = request.files.get('workbook')
            if not upload:
                raise ValueError('Choose an Excel workbook.')
            blob = upload.stream.read(12_000_001)
            kind = request.form.get('kind')

            def resolve(code, preferred, surname):
                candidates = [r['number'] for r in members(code) if class_import.normal(r['preferred']) == class_import.normal(preferred) and class_import.normal(surname).startswith(class_import.normal(r['initials']))]
                return candidates[0] if len(candidates) == 1 else None

            data = validate_classes(class_import.set_lists(blob, resolve)) if kind == 'sets' else class_import.timetable(blob) if kind == 'timetable' else None
            if data is None:
                raise ValueError('Choose a spreadsheet type.')
            token = secrets.token_urlsafe(32)
            db().execute('DELETE FROM picker_drafts WHERE created<?', (time.time()-1800,))
            db().execute('INSERT INTO picker_drafts VALUES(?,?,?,?)', (token, time.time(), kind, json.dumps(data)))
            changes=[]
            old={r['code']:dict(r) for r in db().execute('SELECT * FROM picker_classes')}
            if kind=='sets':
                incoming={r['code'] for r in data}
                for item in data:
                    existing=old.get(item['code'])
                    before={r['number'] for r in members(item['code'])}
                    after={r['number'] for r in item['members']}
                    kept=sum(bool(db().execute('SELECT 1 FROM picker_pupils WHERE number=? AND manual=1',(p['number'],)).fetchone()) for p in item['members'])
                    changes.append(item['code']+(f': manual class retained; {len(after-before)} pupil additions and {len(before-after)} removals skipped; {kept} protected preferred names retained.' if existing and existing['manual'] else f': {len(after-before)} pupil additions, {len(before-after)} removals; {kept} protected preferred names retained.'))
                    if not existing or not existing['manual']:
                        old_members={r['number']:r for r in members(item['code'])}
                        for pupil in item['members']:
                            previous=db().execute('SELECT * FROM picker_pupils WHERE number=?',(pupil['number'],)).fetchone()
                            if pupil['number'] not in before:
                                changes.append('Add '+pupil['number']+' · '+pupil['preferred']+' to '+item['code'])
                            elif previous and (previous['preferred'],previous['initials'])!=(pupil['preferred'],pupil['initials']):
                                changes.append(pupil['number']+' · '+previous['preferred']+' → '+pupil['preferred']+(' (manual name retained)' if previous['manual'] else ' (name update)'))
                        for number in sorted(before-after):changes.append('Remove '+number+' · '+old_members[number]['preferred']+' from '+item['code'])
                missing=sorted(set(old)-incoming)
                if missing:changes.append('Absent from this export; retained for review: '+', '.join(missing))
            else:
                old_lessons={tuple(r[k] for k in ('day','period','room','code','teacher')) for r in db().execute('SELECT * FROM picker_lessons')}
                new_lessons={tuple(r[k] for k in ('day','period','room','code','teacher')) for r in data}
                manual={code for code,r in old.items() if r['manual']}
                effective={r for r in new_lessons if r[3] not in manual}|{r for r in old_lessons if r[3] in manual}
                changes.append(f'{len(effective-old_lessons)} lesson additions; {len(old_lessons-effective)} lesson removals.')
                for code in sorted({r[3] for r in old_lessons|new_lessons}):
                    before={r for r in old_lessons if r[3]==code};after={r for r in new_lessons if r[3]==code}
                    if before!=after:
                        changes.append(code+(': manual timetable retained; spreadsheet differences skipped.' if code in manual else f': {len(after-before)} added slots, {len(before-after)} removed slots; teachers '+', '.join(sorted({r[4] for r in after}))))
                for prefix,slots in [('Add',effective-old_lessons),('Remove',old_lessons-effective)]:
                    for day,period,room,code,teacher in sorted(slots):
                        changes.append(f'{prefix}: {code} · '+['Mon','Tue','Wed','Thu','Fri','Sat'][day]+f' P{period} · {room} · {teacher.upper()}')
                occupied={}
                for day,period,room,code,teacher in effective:
                    occupied.setdefault((day,period,room),set()).add(code)
                conflicts=sum(len(codes)>1 for codes in occupied.values())
                if conflicts:changes.append(f'{conflicts} ambiguous room/period slots: automatic class selection will be unavailable there; review the timetable.')
                unknown=sorted({r['code'] for r in data}-set(old))
                if unknown:changes.append('Unknown classes must be imported before applying: '+', '.join(unknown))
            return editor_page(draft=dict(token=token, changes=changes, summary=f'{len(data)} '+('classes' if kind == 'sets' else 'timetable lessons')+' parsed successfully.'))
        except (ValueError, KeyError) as exc:
            return editor_page(notice=str(exc), status=400)

    @app.post('/admin/classes/apply')
    @admin_only
    def picker_import_apply():
        require_csrf()
        c = db(); c.execute('BEGIN IMMEDIATE')
        try:
            draft = c.execute('SELECT * FROM picker_drafts WHERE token=? AND created>?', (request.form.get('draft', ''), time.time()-1800)).fetchone()
            if not draft:
                abort(400)
            data = json.loads(draft['payload'])
            save_classes(data) if draft['kind'] == 'sets' else save_lessons(data)
            c.execute('DELETE FROM picker_drafts WHERE token=?', (draft['token'],))
            c.commit()
        except ValueError as exc:
            c.rollback(); return editor_page(notice=str(exc), status=400)
        finally:
            if c.in_transaction:
                c.rollback()
        return redirect(url_for('picker_admin_editor'))

    def decorate(html):
        if 'class="extension-header pirate-header"' in html or not actor() or not re.search(r'<header\b|role=[\"\']banner[\"\']', html, re.I):
            return html
        config = json.dumps(dict(root=url_for('picker_meta').removesuffix('meta'), csrf=base_context())).replace('<', '\\u003c')
        snippet = '<script id="luisa-picker-config" type="application/json">'+config+'</script><script defer src="'+url_for('picker_script')+'"></script>'
        return html.replace('</head>', snippet+'</head>', 1) if '</head>' in html else html+snippet

    app.extensions['picker_decorate'] = decorate
    app.extensions['picker_metadata'] = metadata
