"""Permissions, credential continuity and classroom sign-in regressions."""
import json
import re
import unittest
from pathlib import Path

from tests import test_student_auth as fixtures


class AccountGroups(unittest.TestCase):
    def setUp(self):
        self.f = fixtures.StudentAuthAcceptance()
        self.f.setUp()
        manifest = self.f.build / "build-manifest.json"
        data = json.loads(manifest.read_text()); data["revision"] = "test-revision"
        manifest.write_text(json.dumps(data))

    def tearDown(self):
        self.f.tearDown()

    def post(self, path, data):
        return self.f.post_form(self.f.admin, path, data)

    def test_one_public_install_icon_for_signed_in_pages(self):
        from student_server.account_groups import decorate_room, install_branding
        root = Path(__file__).resolve().parents[1]
        with self.f.app.test_request_context('/'):
            for name in ('index.html', 'papers.html', 'textbook-view.html'):  # index becomes by-skill
                source = (root / name).read_text()
                for page in (install_branding(source), decorate_room(source, 'csrf', 'scope', 'ticket')):
                    self.assertEqual(page.count('rel="apple-touch-icon"'), 1, name)
                    self.assertEqual(page.count('rel="manifest"'), 1, name)
                    self.assertIn('href="/room-app-icon/192.png"', page)

    def test_omitted_head_tags_receive_one_offline_bootstrap(self):
        from student_server.account_groups import decorate_room
        root=Path(__file__).resolve().parents[1]
        with self.f.app.test_request_context('/'):
            samples=[(root/'teaching-chapters.html').read_text(),(root/'development-progress.html').read_text(),'<html><head><title>Implicit close</title><body><h1>Page</h1>','<h1>Fragment</h1>']
            for original in samples:
                page=decorate_room(original,'csrf','scope','ticket',personal=True)
                self.assertEqual(page.count('name="room-session"'),1)
                self.assertEqual(page.count('name="personal-offline"'),1)
                self.assertEqual(page.count('src="/room-client.js?mode=teacher"'),1)
                self.assertLess(page.index('name="room-session"'),page.index('<h1>') if '<h1>' in page else len(page))
            original='<html><head><title>Explicit</title></head><body>Content</body></html>'
            prior=original.replace('</head>','<meta name="room-session" data-csrf="csrf" data-scope="scope" data-ticket="ticket"></head>').replace('</head>','<meta name="personal-offline" content="AL"><link rel="manifest" href="/room.webmanifest"><link rel="apple-touch-icon" href="/room-app-icon/192.png"><script defer src="/room-client.js?mode=teacher"></script></head>')
            self.assertEqual(decorate_room(original,'csrf','scope','ticket',personal=True),prior)

    def test_offline_registration_is_exclusive_and_a_failure_survives_rebinding(self):
        from contextlib import closing
        import sqlite3
        f = self.f
        host = 'https://ada.test'
        for first, second in [('Chrome', 'Browser'), ('Browser', 'Chrome')]:
            code = 'Z' + first[0]
            user = 'Room_' + code
            self.post('/admin/groups/rooms/add', {'identifier':code})
            self.post('/admin/groups/rooms/action',dict(identifier=user, action='password', password='sample room'))
            def bind(name):
                client = f.app.test_client()
                client.environ_base['HTTP_USER_AGENT'] = name
                login = f.post_form(client, '/login', dict(email=code,password='sample room'))
                self.assertEqual(login.status_code,302)
                with closing(sqlite3.connect(f.db_path)) as conn:
                    return client, conn.execute('SELECT token_hash FROM room_bindings WHERE username=?',(user,)).fetchone()[0]
            def pack(client):
                return client.get('/room-pack',base_url=host,headers={'X-Luisa-Board':'1'}).json
            def result(client, info, action):
                return client.post('/room-offline',base_url=host,data=dict(_csrf=info['csrf'],attempt=info['attempt'],action=action))
            board, device = bind(first)
            admin = f.admin.get('/admin?role=rooms', base_url=host)
            self.assertIn('Authorise this browser',admin.text)
            start = dict(action='start',board=code,device=device,attempt='',confirmed='yes')
            self.assertEqual(self.post('/admin/board-offline',dict(start,confirmed='')).status_code,400)
            self.assertEqual(self.post('/admin/board-offline',start).status_code,302)
            admission = pack(board)
            self.assertIn('files',admission)
            self.assertEqual(result(board,admission['control'],'begin').status_code,200)
            self.assertEqual(result(board,admission['control'],'begin').status_code,409)
            checking = pack(board)
            self.assertNotIn('files',checking)
            self.assertEqual(result(board,checking['control'],'failed').status_code,200)
            stopped = pack(board)
            self.assertEqual(stopped['control']['state'],'blocked')
            self.assertNotIn('files',stopped)
            self.assertEqual(result(board,checking['control'],'complete').status_code,409)
            self.post('/admin/room-device',dict(device=device,action='revoke'))
            replacement, new_device = bind(second)
            self.assertNotIn('files',pack(replacement))
            self.assertEqual(self.post('/admin/board-offline',dict(start,device=new_device)).status_code,409)
            self.assertEqual(self.post('/admin/board-offline',dict(start,device=new_device,
                attempt=stopped['control']['attempt'])).status_code,302)
            self.assertIn('files',pack(replacement))
            self.assertEqual(board.get('/room-pack',base_url=host).status_code,401)

    def test_room_password_binds_first_board_and_can_be_revoked(self):
        f = self.f
        self.assertEqual(self.post('/admin/groups/rooms/add', {'identifier': 'ZZ', 'name': 'Test room'}).status_code, 200)
        import sqlite3
        from contextlib import closing
        new_password = 'example'
        def change(password):
            return self.post('/admin/groups/rooms/action', {'identifier':'Room_ZZ', 'action':'password', 'password':password})
        def login(board):
            return f.post_form(board, '/login', {'email':'ZZ', 'password':new_password})
        board = f.app.test_client()
        self.assertEqual(board.get('/room?room=Room_ZZ', base_url='https://ada.test').location, '/login')
        self.assertEqual(change('short').status_code, 400)
        self.assertEqual(change(new_password).status_code, 200)
        self.assertEqual(f.sign_in('ZZ', 'invalid')[1].status_code, 401)
        self.assertEqual(login(board).location, '/')
        with closing(sqlite3.connect(f.db_path)) as c:
            device = c.execute('SELECT token_hash FROM room_devices').fetchone()[0]
        self.assertEqual(login(board).location, '/')
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 409)
        result = board.get('/room-pack', base_url='https://ada.test', headers={'X-Luisa-Board':'1'})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['control']['state'], 'unassigned')
        self.assertNotIn('files', result.json)
        self.assertEqual(board.get('/admin', base_url='https://ada.test').status_code, 403)
        other = f.app.test_client()
        self.assertEqual(login(other).status_code, 409)
        self.assertEqual(other.get('/room', base_url='https://ada.test').location, '/login')
        # A copied session cookie is insufficient without the registered browser cookie.
        other.set_cookie('__Secure-LuisaSession', board.get_cookie('__Secure-LuisaSession', domain='ada.test').value, domain='ada.test',secure=True)
        self.assertEqual(other.get('/room-pack', base_url='https://ada.test').status_code, 401)
        board.delete_cookie('__Secure-LuisaSession', domain='ada.test')
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 409)
        result = board.get('/room-pack', base_url='https://ada.test', headers={'X-Luisa-Board':'1'})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['control']['state'], 'unassigned')
        self.assertNotIn('files', result.json)
        with closing(sqlite3.connect(f.db_path)) as c:
            self.assertEqual(c.execute('SELECT COUNT(*) FROM sessions WHERE staff_username=?', ('Room_ZZ',)).fetchone()[0], 1)
        self.assertEqual(change('replacement').status_code, 200)
        self.assertEqual(login(board).status_code, 401)
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 401)
        new_password = 'replacement'
        self.assertEqual(login(board).location, '/')
        self.post('/admin/room-device', {'device':device, 'action':'revoke'})
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 401)
        self.assertEqual(login(other).location, '/')
        self.post('/admin/groups/rooms/action', {'identifier':'Room_ZZ', 'action':'remove'})
        self.assertEqual(other.get('/room-pack', base_url='https://ada.test').status_code, 401)
        self.assertEqual(login(board).status_code, 401)

    def test_legacy_pending_board_needs_password_and_gets_fresh_cookie(self):
        import sqlite3
        from hashlib import sha256
        from contextlib import closing
        self.post('/admin/groups/rooms/add', {'identifier':'ZZ'})
        credentials = {'email':'ZZ', 'password':'synthetic board password'}
        self.post('/admin/groups/rooms/action', {'identifier':'Room_ZZ','action':'password',
                                                 'password':credentials['password']})
        board = self.f.app.test_client()
        board.set_cookie('luisa_room_device', 'pending', domain='ada.test', secure=True)
        with closing(sqlite3.connect(self.f.db_path)) as conn, conn:
            conn.execute('INSERT INTO room_devices VALUES(?,?,0,?,?)',
                         (sha256(b'pending').hexdigest(), 'Room_ZZ', 'test', 'test'))
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 401)
        self.assertEqual(self.f.post_form(board, '/login', dict(credentials, password='wrong')).status_code, 401)
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 401)
        self.assertEqual(self.f.post_form(board, '/login', credentials).location, '/')
        self.assertNotEqual(board.get_cookie('luisa_room_device', domain='ada.test').value, 'pending')
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 409)
        result = board.get('/room-pack', base_url='https://ada.test', headers={'X-Luisa-Board':'1'})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['control']['state'], 'unassigned')
        self.assertNotIn('files', result.json)

    def test_new_room_uses_private_default_and_preserves_admin_changes(self):
        import sqlite3
        from contextlib import closing
        with closing(sqlite3.connect(self.f.db_path)) as c, c:
            c.execute('INSERT INTO room_password_policy VALUES(1,?)', ('local-',))
        self.post('/admin/groups/rooms/add', {'identifier':'QR'})
        board, result = self.f.sign_in('qr', 'local-qr')
        self.assertEqual(result.location,'/')
        self.post('/admin/groups/rooms/action', {'identifier':'Room_QR','action':'password','password':'private fixture password'})
        self.f.app.extensions['luisa_init_db']()
        self.assertEqual(self.f.sign_in('QR','local-qr')[1].status_code,401)
        self.assertEqual(self.f.sign_in('QR','private fixture password')[1].location,'/')

    def test_two_new_browsers_cannot_claim_a_room_concurrently(self):
        import sqlite3
        from concurrent.futures import ThreadPoolExecutor
        from contextlib import closing
        self.post('/admin/groups/rooms/add', {'identifier':'ZZ'})
        password = 'synthetic board password'
        self.post('/admin/groups/rooms/action', {'identifier':'Room_ZZ','action':'password','password':password})
        boards = [self.f.app.test_client(), self.f.app.test_client()]
        def sign_in(board):
            return self.f.post_form(board, '/login', {'email':'ZZ','password':password})
        with ThreadPoolExecutor(max_workers=2) as workers:
            responses = list(workers.map(sign_in, boards))
        self.assertEqual(sorted(r.status_code for r in responses), [302,409])
        winner = next(i for i,r in enumerate(responses) if r.status_code==302)
        with closing(sqlite3.connect(self.f.db_path)) as conn:
            csrf = conn.execute('SELECT csrf_token FROM sessions WHERE staff_username=?', ('Room_ZZ',)).fetchone()[0]
        self.assertEqual(boards[winner].post('/logout',data={'_csrf':csrf},base_url='https://ada.test').location, '/login')
        self.assertEqual(sign_in(boards[1-winner]).location,'/')
        self.assertEqual(boards[winner].get('/room-pack',base_url='https://ada.test').status_code,401)

    def test_private_provisioner_preserves_existing_hashes(self):
        import sqlite3
        import sys
        import io
        from contextlib import closing, redirect_stdout
        from unittest.mock import patch
        from scripts.release import room_passwords
        from student_server.app import password_ok
        self.post('/admin/groups/rooms/add', {'identifier':'ZZ'})
        self.post('/admin/groups/rooms/add', {'identifier':'AB'})
        self.post('/admin/groups/rooms/action', {'identifier':'Room_AB','action':'password','password':'teacher chosen'})
        def simulate_remote(script):
            with redirect_stdout(io.StringIO()) as output:
                namespace = {}
                exec(script,namespace)
                namespace['c'].close()
            return output.getvalue().encode()
        with patch.object(room_passwords.private,'layout',return_value=str(self.f.db_path.parent)), patch.object(room_passwords.private,'remote_python',side_effect=simulate_remote), patch.object(sys,'argv',['provision']), patch.object(room_passwords.getpass,'getpass',return_value='fixture-'):
            room_passwords.main()
            with closing(sqlite3.connect(self.f.db_path)) as c:
                before = dict(c.execute('SELECT * FROM room_passwords'))
            room_passwords.main()
            with closing(sqlite3.connect(self.f.db_path)) as c:
                self.assertEqual(dict(c.execute('SELECT * FROM room_passwords')),before)
        self.assertTrue(password_ok(before['Room_ZZ'],'fixture-zz'))
        self.assertTrue(password_ok(before['Room_AB'],'teacher chosen'))

    def test_external_identifier_and_permission_changes_preserve_password(self):
        result = self.post('/admin/groups/external/add', {'identifier': 'visitor@example.net', 'name': 'Visitor', 'access': 'student'})
        password = re.search(r'<code[^>]*>([^<]+)</code>', result.text).group(1)
        client, response = self.f.sign_in('visitor@example.net', password)
        self.assertEqual(response.location, '/change-password')
        self.f.change_password(client, 'Visitor private password')
        self.assertEqual(client.get('/room-pack', base_url='https://ada.test').status_code, 403)
        self.assertEqual(client.get('/admin', base_url='https://ada.test').status_code, 403)
        self.post('/admin/groups/external/action', {'identifier': 'visitor@example.net', 'name': 'Changed', 'access': 'teacher', 'action': 'details'})
        other, signed = self.f.sign_in('visitor@example.net', 'Visitor private password')
        self.assertEqual(signed.location, '/')
        self.post('/admin/groups/external/action', {'identifier': 'visitor@example.net', 'action': 'remove'})
        self.assertIn('/login', client.get('/', base_url='https://ada.test').location)
        self.assertIn('/login', other.get('/', base_url='https://ada.test').location)

    def test_external_student_cannot_open_staff_only_content(self):
        from student_server.app import create_app
        staff = self.f.root / 'public-staff'; staff.mkdir()
        (staff / 'licensed.pdf').write_bytes(b'%PDF-teacher-only')
        (staff / 'index.html').write_text('<html><head></head><body>Teacher</body></html>')
        (staff / 'build-manifest.json').write_text(json.dumps(dict(edition='staff',revision='test-revision',files={'index.html':{},'licensed.pdf':{}})))
        app = create_app({**self.f.app.config, 'STAFF_BUILD_DIR':str(staff)})
        result = self.post('/admin/groups/external/add', {'identifier':'visitor', 'access':'student'})
        password = re.search(r'<code[^>]*>([^<]+)</code>',result.text).group(1)
        client = app.test_client()
        page = client.get('/login',base_url='https://ada.test')
        self.f.post_form(client,'/login',{'email':'visitor','password':password},page)
        self.f.change_password(client,'Visitor independent password')
        self.assertEqual(client.get('/licensed.pdf',base_url='https://ada.test').status_code,404)
        self.post('/admin/groups/external/action',{'identifier':'visitor','name':'Visitor','access':'teacher','action':'details'})
        response = client.get('/licensed.pdf',base_url='https://ada.test')
        self.assertEqual(response.status_code,200); response.close()
        self.post('/admin/groups/external/action',{'identifier':'visitor','name':'Visitor','access':'student','action':'details'})
        self.assertEqual(client.get('/licensed.pdf',base_url='https://ada.test').status_code,404)

    def test_student_details_do_not_revoke_session(self):
        client = self.f.pupil('02340', 'L6E', 'Synthetic private password')
        result = self.post('/admin/students/name', {'identifier': '02340', 'first_name': 'New name', 'class_code': 'L6Y'})
        self.assertEqual(result.status_code, 302)
        self.assertEqual(client.get('/', base_url='https://ada.test').status_code, 200)
        page = self.f.admin.get('/admin', base_url='https://ada.test').text
        self.assertIn('New name', page)
        self.assertIn('L6Y', page)

    def test_duplicate_and_csrf_protection(self):
        payload = {'identifier': 'someone', 'access': 'student'}
        self.assertEqual(self.post('/admin/groups/external/add', payload).status_code, 200)
        self.assertEqual(self.post('/admin/groups/external/add', payload).status_code, 409)
        self.assertEqual(self.f.admin.post('/admin/groups/external/add', data=payload, base_url='https://ada.test').status_code, 400)

    def test_room_worker_is_public_but_content_is_not(self):
        client = self.f.app.test_client()
        self.assertEqual(client.get('/room-sw.js', base_url='https://ada.test').status_code, 200)
        self.assertEqual(client.get('/room-pack', base_url='https://ada.test').status_code, 401)
        self.assertEqual(client.get('/room.webmanifest', base_url='https://ada.test').status_code, 200)

    def test_public_install_metadata_exposes_only_branding(self):
        client = self.f.app.test_client()
        manifest = client.get('/room.webmanifest', base_url='https://ada.test')
        self.assertEqual(manifest.status_code, 200)
        self.assertEqual(manifest.mimetype, 'application/manifest+json')
        data = manifest.json
        self.assertEqual(set(data), {'name','short_name','id','start_url','scope','display','background_color','theme_color','icons'})
        self.assertEqual((data['name'], data['display'], data['id'], data['start_url'], data['scope']), ('Luisa','standalone','/','/','/'))
        prefixed = client.get('/room.webmanifest', base_url='https://ada.test', environ_overrides={'SCRIPT_NAME':'/AL'}).json
        self.assertEqual((prefixed['id'], prefixed['start_url'], prefixed['scope']), ('/AL/','/AL/','/AL/'))
        self.assertTrue(all(icon['src'].startswith('/AL/room-app-icon/') for icon in prefixed['icons']))
        for size, icon in zip((192, 512), data['icons']):
            path = Path('assets/luisa') / f'icon-{size}.png'
            target = self.f.build / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(path.read_bytes())
            image = client.get(icon['src'], base_url='https://ada.test')
            self.assertEqual(image.status_code, 200)
            self.assertEqual(image.mimetype, 'image/png')
            self.assertEqual(image.data, path.read_bytes())
            self.assertEqual(icon['sizes'], f'{size}x{size}')
        for alias in ('/apple-touch-icon.png','/apple-touch-icon-precomposed.png'):
            with client.get(alias, base_url='https://ada.test') as response:
                self.assertEqual(response.mimetype, 'image/png')
                self.assertEqual(response.data, Path('assets/luisa/icon-192.png').read_bytes())
        login = client.get('/login', base_url='https://ada.test', environ_overrides={'SCRIPT_NAME':'/AL'})
        self.assertIn(b'href="/AL/room.webmanifest"',login.data)
        self.assertIn(b'href="/AL/room-app-icon/192.png"',login.data)
        self.assertEqual(client.get('/room-app-icon/193.png', base_url='https://ada.test').status_code, 404)
        for path in ('/content/questions.json','/assets/question.png','/question-bundle.js','/admin'):
            self.assertIn('/login', client.get(path, base_url='https://ada.test').location)
        self.assertEqual(client.get('/room-pack', base_url='https://ada.test').status_code, 401)
