"""Permissions, credential continuity and classroom approval regressions."""
import json
import re
import unittest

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
        password = re.search(r'<code>([^<]+)</code>', result.text).group(1)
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
        self.assertIn('/login', client.get('/room.webmanifest', base_url='https://ada.test').location)
