"""Synthetic files only. Run actual inventory checks separately on the release Mac."""
from contextlib import closing
import json
import sqlite3
import unittest
from argon2 import PasswordHasher
from student_server import finance
from tests import test_student_auth as auth


class FinanceAccess(unittest.TestCase):
    def setUp(self):
        self.site = site = auth.StudentAuthAcceptance()
        site.setUp()
        self.addCleanup(site.tearDown)
        self.root = site.build.parent.resolve() / 'school-resources'
        self.host = 'https://ada.test'
        self.base = '/' + finance.PREFIXES[0]
        self.password = 'Local fixture password only'
        with closing(sqlite3.connect(site.db_path)) as conn, conn:
            for category in ['teachers', 'external']:
                conn.execute('INSERT INTO staff_accounts(username,password_hash,force_change,category,content_access)'
                             " VALUES(?,?,0,?,'teacher')",
                             ('luisa.test.' + category, PasswordHasher().hash(self.password), category))
        self.pupil = site.pupil('99991', 'TEST', self.password)
        self.teacher = self.login('teachers')
        self.board = self.room_login()

    def room_login(self):
        with closing(sqlite3.connect(self.site.db_path)) as conn, conn:
            conn.execute("INSERT OR IGNORE INTO staff_accounts(username,password_hash,force_change,category,content_access) "
                         "VALUES('Room_ZZ',?,0,'rooms','teacher')", (PasswordHasher().hash(self.password),))
            conn.execute("INSERT OR REPLACE INTO room_passwords(username,password_hash) VALUES('Room_ZZ',?)",
                         (PasswordHasher().hash(self.password),))
        client = self.site.app.test_client()
        result = self.site.post_form(client, '/login?next=/finance-course.html',
                                     dict(email='ZZ', password=self.password))
        self.assertEqual(result.location, '/finance-course.html')
        return client

    def login(self, category):
        self.site.client = self.site.app.test_client()
        result = self.site.student_login('luisa.test.' + category, self.password)
        self.assertEqual(result.location, '/')
        return self.site.client

    def resource(self, name, data='fixture'):
        f = self.root / finance.BOOK / name
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(data)
        return f

    def test_permissions(self):
        signed_out = self.site.app.test_client()
        external = self.login('external')
        for name in ('resources-teacher.json', 'lesson-pdf/t01-l1-reading.pdf',
                     'lesson-pdf/t00-l1-practice.pdf', 'teacher/t00-l1-practice-teacher.pdf', 'lesson-pdf/t00-l1-reading.pdf',
                     'booklets/chapter-01.pdf', 'lesson-pdf/t01-l1-solutions.pdf',
                     't01/lesson.html', 'qf/boot.js'):
            self.resource(name)
            private = name.startswith(('teacher/', 'textbook/', 'resources-teacher'))
            for client, status in [(signed_out,302),(self.teacher,200),(self.board,200),
                                   (self.pupil,404 if private else 200),(external,404 if private else 200)]:
                with client.get(self.base + name + '?download=1', base_url=self.host) as response:
                    self.assertEqual(response.status_code, status, name)
                    if status == 200:
                        self.assertIn('no-store', response.headers['Cache-Control'])
                        self.assertEqual(response.data, b'fixture')
        for name in ('teacher/t21-l1-chapter.pdf','booklets/../textbook/chapter-20.pdf','random.pdf'):
            self.assertFalse(finance.permitted(finance.BOOK, name, True))
        self.resource('textbook/chapter-20.pdf')
        self.resource('booklets/chapter-02.pdf').unlink()
        (self.root / finance.BOOK / 'booklets/chapter-02.pdf').symlink_to('../textbook/chapter-20.pdf')
        self.assertEqual(self.pupil.get(self.base+'booklets/chapter-02.pdf', base_url=self.host).status_code,404)
        self.resource('index.json',json.dumps({'chapters':[{'number':20}]}))
        for client, staff in ((self.teacher,True),(self.board,True),(self.pupil,False),(external,False)):
            with client.get(self.base+'index.json',base_url=self.host) as response:
                self.assertNotIn('pdf', response.json['chapters'][0])

    def test_availability(self):
        self.assertFalse(finance.available(self.root))
        from student_server import banner
        library = ('<header class="top library-header"><a href="./" aria-label="Home">Luisa</a>'
                   '<nav><a href="./#year9">Shell</a><a href="./teaching-chapters.html">A Level</a></nav>'
                   + banner.account_link('logout') + '</header>')
        (self.site.build / 'finance-course.html').write_text(library)
        self.resource('index.html','<html><head></head><body></body></html>')
        self.resource('resources.json')
        intro = self.root / finance.INTRO
        intro.mkdir()
        (intro/'index.json').write_text('{}')
        self.assertTrue(finance.available(self.root))
        entry = '/finance-course.html'
        self.assertEqual(self.site.app.test_client().get(entry, base_url=self.host).location,
                         '/login?next=/finance-course.html')
        for client in (self.teacher, self.board, self.pupil):
            self.assertEqual(client.get(entry, base_url=self.host).location, self.base + 'index.html')
        with self.pupil.get(self.base+'index.html',base_url=self.host) as response:
            self.assertIn(b'Back to Quantitative Finance',response.data)
            self.assertIn(b'href="../../../../#year9"',response.data)
            self.assertIn(b'href="../../../../teaching-chapters.html"',response.data)
            self.assertIn(b'luisa-signout',response.data)
            self.assertIn(b'action="../../../../logout"',response.data)
            self.assertIn(b'href="../../../../quantitative-finance.html"',response.data)
            self.assertEqual(response.data.count(b'rel="apple-touch-icon"'),1)
            self.assertEqual(response.data.count(b'rel="manifest"'),1)
        self.assertFalse(finance.permitted(finance.INTRO,'textbook/chapter-01.pdf',True))
        self.assertTrue(finance.permitted(finance.INTRO,'t00/lesson.html',False))

    def test_bound_room_and_worked_practice(self):
        worked = 'teacher/t01-l2-practice-teacher.pdf'
        self.resource(worked)
        with self.board.get(self.base + worked, base_url=self.host) as response:
            self.assertEqual(response.status_code, 200)
        self.board.delete_cookie('luisa_room_device',domain='ada.test')
        for path in (worked, 'resources-teacher.json'):
            self.assertNotEqual(self.board.get(self.base + path,base_url=self.host).status_code, 200)
        self.assertFalse(finance.permitted(finance.BOOK, 'teacher/t20-l3-practice-teacher.pdf', False))
        for name in ('teacher/t20-l3-chapter.pdf','textbook/chapter-20.pdf',
                     'resources-teacher.json','teacher/t20-l3-practice-teacher.pdf/../t20-l3-chapter.pdf'):
            self.assertFalse(finance.permitted(finance.BOOK, name, False))

    def test_readings_and_retired_files(self):
        for lesson in ['t00-l1'] + [f't{n:02}-l{i}' for n in range(1,21) for i in range(1,4)]:
            for allowed in (False, True):
                self.assertTrue(finance.permitted(finance.BOOK, f'lesson-pdf/{lesson}-reading.pdf', allowed))
                self.assertEqual(finance.permitted(finance.BOOK, f'teacher/{lesson}-practice-teacher.pdf', allowed), allowed)
        for old in ('lesson-pdf/t00-l1-summary.pdf','teacher/t01-l1-chapter.pdf','textbook/chapter-01.pdf',
                    'lesson-pdf/t00-l2-reading.pdf','lesson-pdf/t21-l1-reading.pdf'):
            self.resource(old)
            for client in (self.teacher, self.board, self.pupil):
                with client.get(self.base + old, base_url=self.host) as response:
                    self.assertEqual(response.status_code, 404, old)

    def test_one_practice_button_and_correct_catalogue(self):
        snippet = ("get('resources-teacher.json').then(d => d || get('resources.json'));"
                   "btn('Practice chapter', teacher ? l.practiceTeacher : l.practice, 'practice')")
        self.resource('course.js', snippet)
        for client, staff in ((self.teacher, True), (self.board, True),
                              (self.pupil, False), (self.login('external'), False)):
            with client.get(self.base+'course.js', base_url=self.host) as response:
                self.assertEqual(response.status_code, 200)
                self.assertIn('no-store', response.headers['Cache-Control'])
                code = response.data.decode()
                self.assertEqual(code.count("btn("), 1)
                self.assertIn("btn('Practice chapter', teacher ? l.practiceTeacher : l.practice, 'practice')", code)
                self.assertEqual('resources-teacher.json' in code, staff)
                self.assertEqual('resources.json' in code, not staff)

    def test_static_pack_exclusion(self):
        from scripts.luisa import reject_private_course
        for prefix in finance.PREFIXES:
            with self.assertRaises(ValueError):
                reject_private_course(prefix + 'index.json', b'{}')
        with self.assertRaises(ValueError):
            reject_private_course('quantitative-finance.html', b'<a href="resources/teaching/v003/quant-finance/index.html">')


class FinanceBackup(unittest.TestCase):
    def test_companion_uses_native_pdf_links(self):
        library = '<header class="top library-header"></header>'
        source = '<html><head></head><body><a href="practice.pdf">Practice chapter</a></body></html>'
        page = finance.course_header(source, library, owner=True)
        self.assertIn('href="practice.pdf"', page)
        self.assertNotIn('app-navigation.js', page)
        self.assertNotIn('name-wheel.js', page)
        self.assertIn('app-navigation.js', finance.course_header(source, library))

    def test_encrypted_companion(self):
        from pathlib import Path
        import subprocess
        subprocess.run(['node', str(Path(__file__).with_name('finance_backup.mjs'))], check=True)
