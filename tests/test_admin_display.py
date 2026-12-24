"""BOARD-05. Display data is available only inside the existing admin boundary."""
import re
import unittest

from tests import test_student_auth as fixtures


class AdminDisplay(unittest.TestCase):
    def test_private_read_only_view(self):
        auth = fixtures.StudentAuthAcceptance()
        auth.setUp()
        self.addCleanup(auth.tearDown)
        endpoint = '/admin/display'
        host = 'https://ada.test'
        self.assertEqual(auth.client.get(endpoint, base_url=host).location, '/admin/login')
        issued = auth.post_form(auth.admin, '/admin/teachers',
                                {'first_name': 'LUISA TEST', 'acronym': 'luisatest'})
        temporary = re.search(r'<code>([^<]+)</code>', issued.text)[1]
        self.assertEqual(auth.student_login('luisatest', temporary).location, '/change-password')
        self.assertEqual(auth.change_password(auth.client, 'Local test password').location, '/')
        self.assertEqual(auth.client.get(endpoint, base_url=host).status_code, 403)
        self.assertIn('href="/admin/display"', auth.admin.get('/admin', base_url=host).text)
        response = auth.admin.get(endpoint, base_url=host)
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response.headers['Cache-Control'])
        self.assertEqual(response.headers['X-Frame-Options'], 'DENY')
        self.assertIn('Display diagnostics', response.text)
        for private in ('LUISA TEST', temporary, '<form', '_csrf', 'ada.test', 'userAgent',
                        'localStorage', 'sessionStorage', 'fetch(', 'sendBeacon', 'document.cookie'):
            self.assertNotIn(private, response.text)
        self.assertEqual(auth.admin.post(endpoint, base_url=host).status_code, 405)
