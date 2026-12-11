"""Private role boundary, shared draw and import acceptance using fictional pupils."""
from datetime import datetime
from io import BytesIO
import json
import re
import secrets
import sqlite3
from pathlib import Path
import subprocess
import unittest
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from unittest.mock import patch
from zoneinfo import ZoneInfo
from zipfile import ZipFile

from student_server.randomiser import current_period, display_members
from student_server import class_import
from tests import test_student_auth as fixtures
from contextlib import closing


class Randomiser(unittest.TestCase):
    def setUp(self):
        self.f = fixtures.StudentAuthAcceptance(); self.f.setUp()
        (self.f.build/'index.html').write_text('<html><head></head><body><header><a href="https://www.geogebra.org/classic">GeoGebra</a></header></body></html>')
        with closing(sqlite3.connect(self.f.db_path)) as c, c:
            for name, category in [('teach','teachers'),('other','teachers'),('visitor','external'),('Room_ZZ','rooms')]:
                c.execute('INSERT INTO staff_accounts(username,category,content_access,force_change) VALUES(?,?,?,0)', (name,category,'teacher'))
            c.execute('INSERT INTO picker_classes VALUES(?,?,?,?,?)', ('R-Ma-9','R9','["teach"]',1,0))
            for number, name, initials in [('00101','Alex','Gr'),('00102','Alex','Ha'),('00103','Robin','Sm')]:
                c.execute('INSERT INTO picker_pupils VALUES(?,?,?,0)', (number,name,initials))
                c.execute('INSERT INTO picker_members VALUES(?,?)', ('R-Ma-9',number))
            c.execute('INSERT INTO picker_lessons VALUES(0,1,?,?,?)', ('ZZ','R-Ma-9','teach'))
        self.teacher=self.session('teach');self.second=self.session('teach');self.external=self.session('visitor');self.other=self.session('other')

    def tearDown(self):
        self.f.tearDown()

    def session(self, username):
        token=secrets.token_urlsafe(32);csrf=secrets.token_urlsafe(32)
        with closing(sqlite3.connect(self.f.db_path)) as c, c:
            c.execute("INSERT INTO sessions(session_hash,role,staff_username,csrf_token,created_utc,expires_utc) VALUES(?,'staff',?,?,strftime('%Y-%m-%dT%H:%M:%SZ','now'),strftime('%Y-%m-%dT%H:%M:%SZ','now','+1 hour'))",(sha256(token.encode()).hexdigest(),username,csrf))
        client=self.f.app.test_client();client.set_cookie('__Secure-LuisaSession',token,domain='ada.test',secure=True)
        client.picker_csrf=csrf
        return client

    def get(self, client, path):
        return client.get(path,base_url='https://ada.test')

    def draw(self, client, **fields):
        return client.post('/randomiser/draw',base_url='https://ada.test',data=dict(_csrf=client.picker_csrf,**{'class':'R-Ma-9'},**fields))

    def test_cloudflare_local_rounds(self):
        subprocess.run(['node', '--test', str(Path(__file__).with_name('owner-wheel.test.cjs'))], check=True)

    def test_banner_without_geogebra_preserves_role_boundary(self):
        (self.f.build/'index.html').write_text('<html><head></head><body><header>Courses</header></body></html>')
        self.assertIn('randomiser-client.js', self.get(self.teacher, '/').text)
        self.assertNotIn('randomiser-client.js', self.get(self.external, '/').text)

    def test_role_boundary_and_script_injection(self):
        for client in (self.external,self.other):
            self.assertEqual(self.get(client,'/randomiser/roster?class=R-Ma-9').status_code,403)
        self.assertEqual(self.get(self.external,'/randomiser-client.js').status_code,403)
        self.assertEqual(self.get(self.external,'/randomiser/classes').status_code,403)
        self.assertNotIn('randomiser-client.js',self.get(self.external,'/').text)
        self.assertIn('randomiser-client.js',self.get(self.teacher,'/').text)
        self.assertEqual(self.get(self.f.admin,'/admin/classes').status_code,200)
        pupil=self.f.pupil('00109','R9','Independent synthetic password')
        self.assertEqual(self.get(pupil,'/randomiser/meta').status_code,403)
        room=self.session('Room_ZZ')
        self.assertIn('/login', self.get(room,'/randomiser/meta').location)
        device=secrets.token_urlsafe(32)
        with closing(sqlite3.connect(self.f.db_path)) as c, c:
            c.execute('INSERT INTO room_devices VALUES(?,?,1,?,?)',(sha256(device.encode()).hexdigest(),'Room_ZZ','Test','now'))
            c.execute('INSERT INTO room_bindings VALUES(?,?,?)',('Room_ZZ',sha256(device.encode()).hexdigest(),secrets.token_hex(32)))
        room.set_cookie('luisa_room_device',device,domain='ada.test',secure=True)
        self.assertEqual(self.get(room,'/randomiser/meta').status_code,200)
        self.assertEqual(self.draw(room).status_code,200)

    def test_shared_round_parallel_draws_and_csrf(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            answers=list(pool.map(self.draw,[self.teacher,self.second]))
        ids=[r.json['chosen']['id'] for r in answers]
        self.assertEqual(len(set(ids)),2)
        ids.append(self.draw(self.teacher).json['chosen']['id']);self.assertEqual(len(set(ids)),3)
        self.assertEqual(self.draw(self.teacher).status_code,200)
        self.assertEqual(self.teacher.post('/randomiser/draw',base_url='https://ada.test',data={'class':'R-Ma-9'}).status_code,400)
        self.assertEqual(self.get(self.teacher,'/randomiser/meta').headers['Cache-Control'],'private, no-store, max-age=0')

    def test_repeat_opt_in_and_expiry(self):
        with patch('student_server.randomiser.secrets.choice',side_effect=lambda xs:xs[0]):
            first=self.draw(self.teacher).json['chosen']['id']
            self.assertNotEqual(first,self.draw(self.teacher).json['chosen']['id'])
            self.assertEqual(first,self.draw(self.teacher,repeats='1').json['chosen']['id'])
            with closing(sqlite3.connect(self.f.db_path)) as c, c:c.execute('UPDATE picker_rounds SET started=0')
            self.assertEqual(first,self.draw(self.second).json['chosen']['id'])

    def test_display_labels_and_calendar(self):
        rows=[dict(number='00001',preferred='Alex',initials='Gr'),dict(number='00002',preferred='Alex',initials='Ga'),dict(number='00003',preferred='Robin',initials='Sm')]
        self.assertEqual([r['name'] for r in display_members(rows)],['Alex Gr','Alex Ga','Robin'])
        settings=dict(summer_start='2027-04-19',summer_end='2027-08-31')
        def period(value):return current_period(datetime.fromisoformat(value).replace(tzinfo=ZoneInfo('Europe/London')),settings)[1]
        self.assertEqual(period('2027-04-19T14:30'),7)
        self.assertIsNone(period('2027-04-19T15:10'))
        self.assertEqual(period('2027-04-20T16:30'),7)
        self.assertIsNone(period('2027-04-19T16:30'))
        self.assertEqual(period('2026-12-07T08:40'),1)
        self.assertIsNone(period('2026-12-07T09:20'))

    def test_teacher_edit_and_concurrent_version(self):
        response=self.teacher.post('/randomiser/classes',base_url='https://ada.test',data=dict(_csrf=self.teacher.picker_csrf,action='save',code='R-Ma-9',version='1',label='R9 revised',members='00101 | New preferred | Gr'))
        self.assertEqual(response.status_code,302)
        self.assertEqual(self.get(self.teacher,'/randomiser/roster?class=R-Ma-9').json['members'][0]['name'],'New preferred')
        self.assertEqual(self.teacher.post('/randomiser/classes',base_url='https://ada.test',data=dict(_csrf=self.teacher.picker_csrf,action='save',code='R-Ma-9',version='1',label='old',members='00101 | Old | Gr')).status_code,400)
        self.assertEqual(self.other.post('/randomiser/classes',base_url='https://ada.test',data=dict(_csrf=self.other.picker_csrf,action='save',code='R-Ma-9',version='2',label='Intruder',members='00101 | Old | Gr')).status_code,403)

    def test_import_preview_apply_manual_override_and_replay(self):
        original=self.f.admin.get('/admin/classes',base_url='https://ada.test')
        self.assertEqual(original.status_code,200)
        csrf=self.f.csrf(original)
        def preview():
            data=workbook([['Surname','Preferred Name','School Number'],['Green','Imported Alex','00101']])
            response=self.f.admin.post('/admin/classes/preview',base_url='https://ada.test',data={'_csrf':csrf,'kind':'sets','workbook':(BytesIO(data),'sets.xlsx')})
            self.assertEqual(response.status_code,200)
            self.assertIn('pupil additions', response.text)
            self.assertIn('protected preferred names retained', response.text)
            return re.search(r'name=draft value="([^"]+)"',response.text).group(1)
        token=preview()
        # A preview never changes membership.
        self.assertEqual(len(self.get(self.teacher,'/randomiser/roster?class=R-Ma-9').json['members']),3)
        self.assertEqual(self.f.admin.post('/admin/classes/apply',base_url='https://ada.test',data={'_csrf':csrf,'draft':token}).status_code,302)
        self.assertEqual(self.get(self.teacher,'/randomiser/roster?class=R-Ma-9').json['members'][0]['name'],'Imported Alex')
        self.assertEqual(self.f.admin.post('/admin/classes/apply',base_url='https://ada.test',data={'_csrf':csrf,'draft':token}).status_code,400)
        self.teacher.post('/randomiser/classes',base_url='https://ada.test',data=dict(_csrf=self.teacher.picker_csrf,action='save',code='R-Ma-9',version='2',label='Manual R9',members='00101 | Manual Alex | Gr'))
        token=preview()
        self.f.admin.post('/admin/classes/apply',base_url='https://ada.test',data={'_csrf':csrf,'draft':token})
        self.assertEqual(self.get(self.teacher,'/randomiser/roster?class=R-Ma-9').json['members'][0]['name'],'Manual Alex')
        # A teacher cannot upload a whole-school list.
        self.assertEqual(self.teacher.post('/admin/classes/preview',base_url='https://ada.test').status_code,403)

    def test_manual_timetable_survives_spreadsheet_refresh(self):
        page=self.f.admin.get('/admin/classes',base_url='https://ada.test');csrf=self.f.csrf(page)
        response=self.f.admin.post('/admin/classes',base_url='https://ada.test',data=dict(_csrf=csrf,action='save',code='R-Ma-9',version='1',label='R9',teachers='teach',members='00101 | Alex | Gr',lessons='Tue | 2 | MANUAL | teach'))
        self.assertEqual(response.status_code,302)
        with closing(sqlite3.connect(self.f.db_path)) as c,c:
            c.execute('INSERT INTO picker_drafts VALUES(?,strftime(\'%s\',\'now\'),?,?)',('test-draft','timetable',json.dumps([dict(day=0,period=1,room='IMPORTED',code='R-Ma-9',teacher='teach')])))
        response=self.f.admin.post('/admin/classes/apply',base_url='https://ada.test',data={'_csrf':csrf,'draft':'test-draft'})
        self.assertEqual(response.status_code,302)
        with closing(sqlite3.connect(self.f.db_path)) as c:
            self.assertEqual(c.execute('SELECT day,period,room FROM picker_lessons').fetchall(),[(1,2,'MANUAL')])


def workbook(rows):
    from xml.sax.saxutils import escape
    stream=BytesIO()
    with ZipFile(stream,'w') as z:
        z.writestr('xl/workbook.xml','<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="R-Ma-9" r:id="r1"/></sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>')
        body=''.join('<row r="'+str(i)+'">'+''.join(f'<c r="{chr(65+j)}{i}" t="inlineStr"><is><t>{escape(v)}</t></is></c>' for j,v in enumerate(row))+'</row>' for i,row in enumerate(rows,1))
        z.writestr('xl/worksheets/sheet1.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+body+'</sheetData></worksheet>')
    return stream.getvalue()


class ImportAcceptance(unittest.TestCase):
    def test_minimal_data_and_exact_school_number(self):
        data=class_import.set_lists(workbook([['Surname','Preferred Name','School Number'],['Green','Alex','00101']]),lambda *args:None)
        self.assertEqual(data[0]['label'],'R9')
        self.assertEqual(data[0]['members'],[dict(number='00101',preferred='Alex',initials='Gr')])
        self.assertNotIn('Green',json.dumps(data))
        for value in ['１２３４５','123456','1e4']:
            with self.assertRaises(ValueError):class_import.school_number(value)
        with self.assertRaises(ValueError):class_import.set_lists(workbook([['Surname','Preferred Name'],['Green','Alex']]),lambda *args:None)

    def test_minimal_extra_surname_letters_and_delivered_title(self):
        data=class_import.set_lists(workbook([['Surname','Preferred Name','School Number'],['Green','Alex','00101'],['Grey','Alex','00102']]),lambda *args:None)
        pupils=data[0]['members']
        self.assertEqual([p['initials'] for p in pupils],['Gree','Grey'])
        self.assertEqual([p['name'] for p in display_members(pupils)],['Alex Gree','Alex Grey'])
        from pathlib import Path
        root=Path(__file__).resolve().parents[1]
        self.assertIn('<title>Luisa</title>',(root/'courses/index.html').read_text())
        self.assertIn("document.title='Luisa'",(root/'courses/app.js').read_text())
