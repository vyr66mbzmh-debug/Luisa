"""Permissions, credential continuity and classroom approval regressions."""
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

    def test_room_requires_private_device_approval_and_can_be_revoked(self):
        f = self.f
        self.assertEqual(self.post('/admin/groups/rooms/add', {'identifier': 'ZZ', 'name': 'Test room'}).status_code, 200)
        board = f.app.test_client()
        page = board.get('/room?room=Room_ZZ', base_url='https://ada.test')
        result = f.post_form(board, '/room', {'room': 'Room_ZZ'}, page)
        self.assertEqual(result.status_code, 302)
        self.assertIn('/login', board.get('/', base_url='https://ada.test').location)
        with f.app.app_context():
            import sqlite3
            conn = sqlite3.connect(f.db_path)
            device = conn.execute('SELECT token_hash FROM room_devices').fetchone()[0]
            conn.close()
        self.post('/admin/room-device', {'device': device, 'action': 'approve'})
        page = board.get('/room', base_url='https://ada.test')
        self.assertIn('Enter Luisa from Room Test room', page.text)
        result = f.post_form(board, '/room', {}, page)
        self.assertEqual(result.location, '/')
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 200)
        self.assertEqual(board.get('/admin', base_url='https://ada.test').status_code, 403)
        self.post('/admin/room-device', {'device': device, 'action': 'revoke'})
        self.assertEqual(board.get('/room-pack', base_url='https://ada.test').status_code, 401)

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
        self.assertEqual(client.get('/room-app-icon/193.png', base_url='https://ada.test').status_code, 404)
        for path in ('/content/questions.json','/assets/question.png','/question-bundle.js','/admin'):
            self.assertIn('/login', client.get(path, base_url='https://ada.test').location)
        self.assertEqual(client.get('/room-pack', base_url='https://ada.test').status_code, 401)
