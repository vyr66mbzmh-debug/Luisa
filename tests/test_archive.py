"""Synthetic accounts only. Confirm private history, class access and account erasure."""
import json
import sqlite3
import unittest
from contextlib import closing

from argon2 import PasswordHasher
from tests import test_student_auth as fixtures

HOST='https://ada.test'


class Archive(unittest.TestCase):
    def setUp(self):
        self.f=f=fixtures.StudentAuthAcceptance()
        f.setUp()
        f.preference_build()
        self.addCleanup(f.tearDown)

    def test_usage_and_board_scope(self):
        f=self.f
        self.assertIn('href="/login"',f.app.test_client().get('/admin/login',base_url=HOST).text)
        pupil=f.pupil('02345','L6','Test-pupil-passphrase')
        def action(path,**data):
            return f.post_form(f.admin,'/admin/'+path,data)
        rooms=[]
        for code in ('ZZ','YY'):
            action('groups/rooms/add',identifier=code,name='LUISA TEST')
            action('groups/rooms/action',identifier='Room_'+code,action='password',password='Example-test-room')
            board,response=f.sign_in(code,'Example-test-room')
            self.assertEqual(response.location,'/')
            rooms.append(board)
        def status():
            return [r.get('/room-status',base_url=HOST).status_code for r in rooms]
        self.assertEqual(status(),[204,204])
        self.assertEqual(f.admin.post('/admin/all-rooms/reset',base_url=HOST).status_code,400)
        self.assertEqual(action('all-rooms/reset',confirm='logout').status_code,400)
        self.assertEqual(pupil.post('/admin/all-rooms/reset',base_url=HOST).status_code,403)
        self.assertEqual(action('reset-usage/teachers',identifier='Room_ZZ').status_code,404)
        self.assertEqual(action('reset-usage/rooms',identifier='Room_ZZ').status_code,303)
        self.assertEqual(status(),[204,204])
        with closing(sqlite3.connect(f.db_path)) as c:
            self.assertEqual(c.execute("SELECT signins, last_sign_in_utc IS NOT NULL FROM staff_accounts WHERE username='Room_ZZ'").fetchone(),(0,1))
            self.assertEqual(c.execute("SELECT signins FROM staff_accounts WHERE username='Room_YY'").fetchone()[0],1)
        self.assertEqual(f.sign_in('ZZ','Example-test-room')[1].status_code,409)
        response=f.post_form(rooms[0],'/login?next=/papers.html',dict(email='ZZ',password='Example-test-room',fragment='#year9'))
        self.assertEqual(response.location,'/#home')
        self.assertEqual(f.sign_in('ZZ','Example-test-room')[1].status_code,409)
        self.assertEqual(action('all-rooms/logout',confirm='logout').status_code,303)
        self.assertEqual(status(),[401,401])
        with closing(sqlite3.connect(f.db_path)) as c:
            self.assertEqual(c.execute("SELECT sum(signins) FROM staff_accounts WHERE category='rooms'").fetchone()[0],1)
            self.assertEqual(c.execute('SELECT COUNT(*) FROM room_devices').fetchone()[0],0)
        rooms[1],_=f.sign_in('YY','Example-test-room')
        self.assertEqual(action('all-rooms/reset',confirm='reset').status_code,303)
        self.assertEqual(status(),[401,204])
        with closing(sqlite3.connect(f.db_path)) as c:
            self.assertEqual(c.execute("SELECT sum(signins),count(last_sign_in_utc),sum(home_once) FROM staff_accounts WHERE category='rooms'").fetchone(),(0,2,2))
        self.assertEqual(pupil.get('/papers.html',base_url=HOST).status_code,200)
        self.assertEqual(action('reset-usage/students',identifier='02345').status_code,303)
        self.assertEqual(pupil.get('/papers.html',base_url=HOST).status_code,200)
        for destination in ('/#home','/papers.html#old'):
            _,response=f.sign_in('02345@marlboroughcollege.org','Test-pupil-passphrase','/login?next=/papers.html','#old')
            self.assertEqual(response.location,destination)
        f.action('02345','force')
        self.assertEqual(action('reset-usage/students',identifier='02345').status_code,303)
        changing,response=f.sign_in('02345@marlboroughcollege.org','Test-pupil-passphrase','/login','#year9')
        self.assertEqual(response.location,'/change-password')
        self.assertEqual(f.change_password(changing,'New-test-passphrase').location,'/#home')

    def test_own_history_and_permanent_removal(self):
        f=self.f
        a=f.pupil('02341','L6','Example-pupil-one')
        b=f.pupil('02342','L6','Example-pupil-two')
        csrf=f.page_preferences(a)['csrf']
        item=dict(id='12345678',state=dict(selected=['abc'],draft='practice'),used=['abc'],label='Sample')
        def save(token=csrf):
            return a.post('/paper-history',data={'_csrf':token,'paper':json.dumps(item)},base_url=HOST).status_code
        self.assertEqual(save('incorrect'),400)
        self.assertEqual(save(),204)
        item['label']='updated'
        self.assertEqual(save(),204)
        self.assertEqual(len(a.get('/paper-history',base_url=HOST).json['papers']),1)
        self.assertEqual(b.get('/paper-history',base_url=HOST).json['papers'],[])
        item['state']['draft']='exam'
        self.assertEqual(save(),403)
        self.assertEqual(a.get('/exam-classes.html',base_url=HOST).status_code,403)
        self.assertEqual(a.get('/exam-classes',base_url=HOST).status_code,403)
        path='/admin/delete/students'
        data={'identifier':'02341','confirm':'02342'}
        self.assertEqual(f.post_form(f.admin,path,data).status_code,400)
        data['confirm']='02341'
        self.assertNotEqual(a.post(path,data={**data,'_csrf':csrf},base_url=HOST).status_code,303)
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('02341','Test','AB')")
            c.execute("INSERT INTO picker_classes(code,label) VALUES('A','Test')")
            c.execute("INSERT INTO picker_members VALUES('A','02341')")
        self.assertEqual(f.post_form(f.admin,path,data).status_code,303)
        self.assertIsNone(f.database_account('02341'))
        self.assertIsNotNone(f.database_account('02342'))
        self.assertEqual(a.get('/papers.html',base_url=HOST).location,'/login?next=/papers.html')
        with closing(sqlite3.connect(f.db_path)) as c:
            for table in ('pupil_papers','picker_members','picker_pupils'):
                self.assertEqual(c.execute('SELECT count(*) FROM '+table).fetchone()[0],0)

    def test_class_scope_and_delete_by_category(self):
        f=self.f
        secret='Synthetic-teacher-example'
        encoded=PasswordHasher().hash(secret)
        with closing(sqlite3.connect(f.db_path)) as c,c:
            for name,role in [('tt','teachers'),('guest','external'),('Room_ZZ','rooms')]:
                c.execute('INSERT INTO staff_accounts(username,password_hash,force_change,category) VALUES(?,?,0,?)',(name,encoded,role))
            c.execute("""INSERT INTO picker_classes(code,label,teachers) VALUES('L6X','X','["tt"]'),('U6A','A','["other"]'),('H1','Hundred','["tt"]'),('S1','Shell','["tt"]'),('R9','Remove','["tt"]')""")
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('00001','Example','AB')")
            c.execute("INSERT INTO picker_members VALUES('L6X','00001')")
            c.execute("INSERT INTO exam_surnames VALUES('00001','Abel')")
        t=f.app.test_client()
        self.assertEqual(f.post_form(t,'/login',dict(email='tt',password=secret)).location,'/')
        consent=t.get('/exam-classes.html',base_url=HOST)
        self.assertEqual(consent.status_code,200)
        self.assertIn('Use my classes',consent.text)
        self.assertNotIn('00001',consent.text)
        self.assertIn('no-store',consent.headers['Cache-Control'])
        groups=t.get('/exam-classes',base_url=HOST).json['classes']
        self.assertEqual([(g['code'],g['own']) for g in groups],[('L6X',True),('U6A',False)])
        self.assertEqual(groups[0]['members'][0]['surname'],'Abel')
        self.assertEqual(t.get('/randomiser/roster?class=U6A',base_url=HOST).status_code,403)
        self.assertNotIn('Abel',t.get('/randomiser/roster?class=L6X',base_url=HOST).text)
        self.assertEqual(groups[0]['members'][0]['number'],'00001')
        csrf=f.page_preferences(t)['csrf']
        item=dict(id='test-saved',state=dict(selected=['abc'],draft='exam'),used=['abc'],label='Sample',exam={'pageOverrides':{'abc':2},'titleEdited':True,'yearEdited':True,'monthEdited':True,'monthYear':'March 2027'})
        self.assertEqual(t.post('/paper-history',data={'_csrf':csrf,'paper':json.dumps(item)},base_url=HOST).status_code,204)
        for category,name in [('teachers','tt'),('rooms','Room_ZZ'),('external','guest')]:
            html=f.admin.get('/admin?role='+category,base_url=HOST).text
            self.assertIn('Delete permanently',html)
            self.assertIn('directory-search',html)
            res=f.post_form(f.admin,'/admin/delete/'+category,dict(identifier=name,confirm=name.removeprefix('Room_')))
            self.assertEqual(res.status_code,303)
        with closing(sqlite3.connect(f.db_path)) as c:
            self.assertEqual(c.execute('SELECT count(*) FROM staff_papers').fetchone()[0],0)
            self.assertEqual(c.execute("SELECT teachers FROM picker_classes WHERE code='L6X'").fetchone()[0],'[]')

    def test_existing_database_migration_and_long_paper(self):
        from student_server import group_schema
        f=self.f
        pupil=f.pupil('02341','L6','Example-pupil-three')
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.row_factory=sqlite3.Row
            for table in ('pupil_papers','staff_papers'):
                c.execute('DROP TABLE '+table)
            for table in ('accounts','staff_accounts'):
                c.execute('ALTER TABLE '+table+' DROP COLUMN home_once')
            group_schema.migrate(c)
            group_schema.migrate(c)
            self.assertEqual(c.execute('SELECT home_once FROM accounts WHERE school_number=?',('02341',)).fetchone()[0],0)
            c.execute('SELECT home_once FROM staff_accounts')
            self.assertEqual(c.execute('SELECT COUNT(*) FROM staff_papers').fetchone()[0],0)
        csrf=f.page_preferences(pupil)['csrf']
        q=[f'exam/edexcel-9ma0-01-2025-june/q{i}' for i in range(150)]
        item=dict(id='long-selection',state=dict(selected=q,selectionOrder=q,draft='practice'),used=q,label='Long sample')
        self.assertEqual(pupil.post('/paper-history',data={'_csrf':csrf,'paper':json.dumps(item)},base_url=HOST).status_code,204)
        self.assertEqual(pupil.get('/paper-history',base_url=HOST).json['papers'][0]['state']['selected'],q)

    def test_stable_numbers_and_individual_reset(self):
        f = self.f
        a = f.pupil('02341', 'L6', 'Example-pupil-one')
        b = f.pupil('02342', 'L6', 'Example-pupil-two')
        token = {client: f.page_preferences(client)['csrf'] for client in (a, b)}

        def save(client, key, questions):
            item = dict(id=key, state=dict(selected=questions, draft='practice'),
                        used=questions, label='LUISA TEST')
            response = client.post('/paper-history', data={'_csrf':token[client], 'paper':json.dumps(item)}, base_url=HOST)
            self.assertEqual(response.status_code, 204)
            return response.headers['X-Paper-Number']

        def history(client):
            return client.get('/paper-history', base_url=HOST).json['papers']

        q = ['first', 'second']
        self.assertEqual(save(a, 'paper-01', q), '1')
        self.assertEqual(save(a, 'paper-02', q), '2')
        self.assertEqual(save(b, 'paper-01', q), '1')
        self.assertEqual(save(a, 'paper-01', q[::-1]), '1')
        before = history(a)
        self.assertEqual([x['number'] for x in before], [1, 2])
        for csrf, status in [('invalid', 400), (token[a], 204)]:
            response = a.post('/paper-history', data={'_csrf':csrf, 'reset':'first'}, base_url=HOST)
            self.assertEqual(response.status_code, status)
        self.assertEqual(history(a), [dict(item, used=['second']) for item in before])
        self.assertEqual(history(b)[0]['used'], q)
        self.assertEqual(save(a, 'paper-01', q), '1')
        self.assertEqual(history(a)[0]['used'], ['second'])
        self.assertEqual(save(a, 'paper-03', q), '3')
        self.assertEqual(history(a)[0]['used'], q)
        def edit(client,action,key,title=''):
            return client.post('/paper-history',data={'_csrf':token[client], 'action':action,
                'id':key,'title':title},base_url=HOST).status_code
        self.assertEqual(edit(b,'delete','paper-03'),404)
        self.assertEqual(edit(a,'rename','paper-03','Practice'),204)
        self.assertEqual(history(a)[0]['label'],'Practice')
        self.assertEqual(edit(a,'delete','paper-03'),204)
        self.assertEqual(save(a,'paper-04',q),'4')
        self.assertEqual(history(b)[0]['number'],1)

    def test_class_history_membership_and_private_reset(self):
        f=self.f
        a=f.pupil('02341','L6','Example-pupil-one')
        b=f.pupil('02342','L6','Example-pupil-two')
        secret='Test-teacher-example'
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute("INSERT INTO staff_accounts(username,password_hash,force_change,category) VALUES('tt',?,0,'teachers')",(PasswordHasher().hash(secret),))
            c.execute("""INSERT INTO picker_classes(code,label,teachers) VALUES('L6X','X','["tt"]'),('U6Y','Y','[]'),('R1','R','["tt"]')""")
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('02341','LUISA TEST','T')")
            c.execute("INSERT INTO picker_members VALUES('L6X','02341')")
        t=f.app.test_client()
        f.post_form(t,'/login',dict(email='tt',password=secret))
        url='/question-history'
        def read(client):
            return client.get(url,base_url=HOST).json
        def change(client, action, code=''):
            return client.post(url,data={'_csrf':f.page_preferences(client)['csrf'],'action':action,
                'code':code,'question':'example','position':'chapter=3'},base_url=HOST).status_code
        self.assertEqual(read(t)['classes'],[dict(code='L6X',label='X')])
        self.assertEqual(t.post(url,data={'action':'reset'},base_url=HOST).status_code,400)
        self.assertEqual(change(t,'complete','U6Y'),403)
        self.assertEqual(change(t,'complete','R1'),403)
        self.assertEqual(change(a,'complete','L6X'),403)
        self.assertEqual(change(t,'position','L6X'),200)
        self.assertEqual(change(t,'complete','L6X'),200)
        self.assertEqual(read(t)['positions'],{'L6X':'chapter=3'})
        self.assertEqual(read(a)['positions'],{})
        self.assertIn('example',read(a)['coverage'][''])
        self.assertNotIn('example',read(b)['coverage'][''])
        self.assertEqual(change(a,'complete'),200)
        self.assertIn('example',read(a)['personal'])
        for path in ('/class-activity','/class-activity.html'):
            self.assertEqual(a.get(path,base_url=HOST).status_code,403)
            self.assertEqual(t.get(path,base_url=HOST).status_code,200)
        activity=t.get('/class-activity?class=U6Y',base_url=HOST)
        self.assertIn('no-store',activity.headers['Cache-Control'])
        self.assertNotIn('02341',activity.text)
        self.assertEqual([g['code'] for g in activity.json['classes']],['L6X'])
        self.assertEqual(activity.json['classes'][0]['pupils'][0]['seen'],read(a)['personal'])
        self.assertEqual(read(b)['personal'],{})
        self.assertEqual(change(a,'reset'),200)
        self.assertEqual(read(a)['personal'],{})
        self.assertEqual(t.get('/class-activity',base_url=HOST).json['classes'][0]['pupils'][0]['seen'],{})
        self.assertEqual(read(a)['coverage'][''],{})
        self.assertIn('example',read(t)['coverage']['L6X'])
        activity=lambda: t.get('/class-activity',base_url=HOST).json['classes']
        self.assertIn('example',activity()[0]['coverage'])
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute("UPDATE picker_classes SET manual=1 WHERE code='L6X'")
            c.execute("UPDATE accounts SET class_code='L6X' WHERE school_number='02341'")
        self.assertEqual(activity(),[])  # Creating a class cannot grant access.
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute("INSERT INTO picker_lessons VALUES(0,1,'ZZ','L6X','tt')")
        self.assertEqual(len(activity()),1)
        with closing(sqlite3.connect(f.db_path)) as c,c:
            c.execute("INSERT INTO picker_pupils(number,preferred,initials) VALUES('02342','LUISA TEST','B')")
            c.execute("INSERT INTO picker_members VALUES('L6X','02342')")
        self.assertEqual(activity(),[])  # Adding another class's pupil cannot grant access.
        self.assertEqual(change(t,'complete','L6X'),200)
        self.assertIn('example',read(a)['coverage'][''])
