"""ADA permissions and common teaching-page controls for the two deployments."""
from hashlib import sha256
from html import escape
import hmac
import re

# The release pack has no catch-all download route.
FILE = re.compile(r'(?:(?:(?:9|10|11)-\d{1,2}|fm-(?:10|11)-\d{1,2}|rev-(?:0[1-9]|1[0-3]))/(?:index\.html|worked\.pdf|[a-z][a-z0-9-]*\.(?:js|css|svg|png))|studio\.(?:js|css))')


def reader_report(page, *, slides=True):
    """Keep the recorded status and only link to files the reader can open."""
    def link(match):
        return match[0] if slides and match[1].endswith('/index.html') else match[2]
    return re.sub(r'<a href="igcse/([^"]+)">([^<]+)</a>', link, page)


def reader_lesson(page):
    # The reviewed Line and Revision viewers write a page number to #worked.
    # Keep that target inert, with no link, label or PDF address.
    page = page.replace('<a id="worked" href="worked.pdf">Solutions</a>',
                        '<template id="worked"></template>')
    # Equation of a line binds these teacher controls during initialisation.
    return re.sub(r'<button id="(plan|save|resume|print-class)">[^<]*</button>',
                  r'<template id="\1"></template>', page)


def class_code(value):
    code = value.strip().upper().replace('-MA-', '')
    return code if re.fullmatch(r'[SRH][A-Z0-9]{1,6}', code) and any(c.isdigit() for c in code) else ''


def access_meta(conn, session, teacher, metadata, *, slides=True):
    role = 'teacher' if teacher else 'reader'
    classes = set()
    if teacher:
        groups = metadata()
        for item in groups['classes']:
            classes.add(class_code(item['label']) or class_code(item['code']))
    elif session['role'] == 'student':
        number = session['school_number']
        row = conn.execute('SELECT class_code FROM accounts WHERE school_number=?', (number,)).fetchone()
        if row and class_code(row[0]):
            classes.add(class_code(row[0]))
        else:
            for row in conn.execute('SELECT label, code FROM picker_members JOIN picker_classes USING(code) WHERE number=?', (number,)):
                classes.add(class_code(row[0]) or class_code(row[1]))
    classes.discard('')
    identity = session['school_number'] or session['staff_username']
    key = conn.execute('SELECT value FROM igcse_key WHERE singleton=1').fetchone()[0]
    namespace = f"scheme:{session['role']}:{role}:{identity}"
    scope = hmac.new(key, namespace.encode(), sha256).hexdigest()[:32]
    if not slides:
        role = 'booklet'  # Preserve the existing account scope for external users.
    codes = escape(','.join(sorted(classes)))
    return f'<meta name="igcse-access" content="{role}" data-classes="{codes}" data-scope="{scope}">'
