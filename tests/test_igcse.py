from contextlib import closing
import re
import sqlite3
import unittest

from tests import test_finance_access as fixtures


class Scheme(unittest.TestCase):
    setUp = fixtures.FinanceAccess.setUp
    login = fixtures.FinanceAccess.login
    room_login = fixtures.FinanceAccess.room_login

    def test_slides_and_personal_teacher_solutions(self):
        root = self.root / 'igcse' / '10-7'
        root.mkdir(parents=True)
        (root / 'worked.pdf').write_bytes(b'private-text')
        (root / 'index.html').write_text('<head></head><header>'
            '<a id="worked" href="worked.pdf">Solutions</a></header>')
        (root / 'lesson.js').write_text('slideViewer()')
        (root / 'data.js').symlink_to(root / 'worked.pdf')
        (root / 'other.pdf').write_bytes(b'private-text')
        base = '/igcse/10-7/'
        external = self.login('external')
        with closing(sqlite3.connect(self.site.db_path)) as conn, conn:
            conn.execute("""INSERT INTO picker_classes(code,label,teachers)
                         VALUES('R-Ma-9','R9','["luisa.test.teachers"]')""")
            conn.execute("UPDATE accounts SET class_code='SX1' WHERE school_number='99991'")
        (self.site.build/'index.html').write_text('<head></head><header></header>')
        scopes = set()
        for client, expected in [(self.teacher, b'content="teacher" data-classes="R9"'),
                                 (self.pupil,b'content="reader" data-classes="SX1"'),
                                 (self.board,b'content="reader" data-classes=""')]:
            data = client.get('/', base_url=self.host).data
            self.assertIn(expected,data)
            slides = client.get(base+'index.html',base_url=self.host).data
            self.assertIn(expected, slides)
            self.assertEqual(b'luisa-picker-config' in slides, client == self.teacher)
            self.assertEqual(b'worked.pdf' in slides, client == self.teacher)
            self.assertNotIn(b'__LUISA_TEACHER_ACRONYM__', slides)
            scope = re.search(expected + rb' data-scope="(\w+)"', data)[1]
            self.assertIn(expected + b' data-scope="' + scope + b'"', slides)
            scopes.add(scope)
        self.assertEqual(len(scopes), 3)
        self.assertIn(b'content="booklet"', external.get('/', base_url=self.host).data)
        for client in [self.pupil,external,self.board,self.site.app.test_client(),self.teacher]:
            for path in ['worked.pdf','worked.pdf?download=1','index.html','lesson.js','other.pdf','data.js','../10-7/worked.pdf']:
                for method, headers in [('GET',{}),('HEAD',{}),('GET',{'Range':'bytes=0-2'}),('GET',{'X-Luisa-Offline-Pack':'1'})]:
                    with client.open(base+path,method=method,headers=headers,base_url=self.host) as response:
                        policy = response.headers['Content-Security-Policy']
                        frame = 'https://luisa-geometry-lab.pages.dev/resources/models/'
                        if path == 'index.html' and response.status_code == 200:
                            self.assertIn(f"frame-src 'self' {frame};", policy)
                            self.assertIn("script-src 'self' 'unsafe-inline';", policy)
                        else:
                            self.assertNotIn(frame, policy)
                        allowed = (client == self.teacher and path.startswith('worked.pdf')
                                   or client in (self.pupil,self.board,self.teacher) and path in ('index.html','lesson.js'))
                        if allowed and 'X-Luisa-Offline-Pack' not in headers:
                            self.assertEqual(response.status_code,200,path)
                            self.assertIn('no-store',response.headers['Cache-Control'])
                        else:
                            self.assertIn(response.status_code,(302,404),path)
                            self.assertNotIn(b'private-text',response.data)
        with closing(sqlite3.connect(self.site.db_path)) as conn, conn:
            conn.execute("UPDATE staff_accounts SET force_change=1 WHERE username='luisa.test.teachers'")
            conn.execute("UPDATE room_devices SET approved=0")
        self.assertNotIn(b'private-text',self.teacher.get(base+'worked.pdf',base_url=self.host).data)
        self.assertEqual(self.board.get(base+'index.html',base_url=self.host).status_code, 302)

    def test_direct_lesson_survives_sign_in(self):
        with closing(sqlite3.connect(self.site.db_path)) as conn, conn:
            conn.execute("UPDATE staff_accounts SET content_access='student' WHERE category='teachers'")
        root = self.root / 'igcse' / 'fm-10-7'
        root.mkdir(parents=True)
        (root / 'index.html').write_text('<head></head><header></header>')
        (root / 'worked.pdf').write_bytes(b'private-text')
        guest = self.site.app.test_client()
        link = '/igcse/fm-10-7/index.html?slide=2'
        login = guest.get(link, base_url=self.host).location
        response = self.site.post_form(guest, login, dict(email='luisa.test.teachers', password=self.password))
        self.assertEqual(response.location, link)
        self.assertIn(b'content="reader"', guest.get(link, base_url=self.host).data)
        self.assertEqual(guest.get('/igcse/fm-10-7/worked.pdf', base_url=self.host).status_code, 404)
        self.assertEqual(self.site.app.test_client().get('/igcse/fm-10-7/worked.pdf', base_url=self.host).location, '/login')


    def test_reporting_links_match_the_current_audience(self):
        from pathlib import Path
        from scripts.luisa import student_content
        root = Path(__file__).resolve().parents[1]
        import json
        version = json.loads((root / 'release.json').read_bytes())['version']
        for name in ('development-progress.html', 'release-report-1.47.html', f'release-report-{version}.html'):
            source = (root / name).read_bytes()
            for staff in (False, True):
                packed = student_content(name, source, set(), set(), root, staff=staff)
                self.assertEqual(packed.count(b'href="courses/pupils/'), 98)
                self.assertEqual(packed.count(b'href="igcse/'), 196 if staff else 98)
                self.assertEqual(packed.count(b'/worked.pdf">'), 98 if staff else 0)
        # Exercise the same report HTML via the authenticated course-page handler.
        (self.site.build / 'index.html').write_bytes(source)
        for client in (self.pupil, self.teacher, self.board, self.login('external')):
            for offline in (False, True):
                headers = {'X-Luisa-Offline-Pack': '1'} if offline else {}
                with client.get('/', base_url=self.host, headers=headers) as response:
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(response.data.count(b'href="courses/pupils/'), 98)
                    links = 196 if client == self.teacher else 98 if client in (self.pupil,self.board) else 0
                    self.assertEqual(response.data.count(b'href="igcse/'), 0 if offline else links)
                    self.assertEqual(response.data.count(b'/worked.pdf">'), 98 if not offline and links == 196 else 0)

    def test_all_teaching_destinations(self):
        """Every report and scheme destination must obey the same role boundary."""
        import json
        from pathlib import Path
        source = Path(__file__).resolve().parents[1] / 'courses/igcse-topics.js'
        lessons = json.loads(source.read_text().split('=', 1)[1].strip().removesuffix(';'))
        for item in lessons.values():
            for kind in ('slides', 'solutions'):
                name = item[kind]
                target = self.root / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(b'<head></head><header></header>private-content')
                for client in (self.pupil, self.board, self.teacher):
                    with client.get('/'+name, base_url=self.host) as response:
                        if client == self.teacher or kind == 'slides':
                            self.assertEqual(response.status_code, 200, name)
                            self.assertIn('no-store', response.headers['Cache-Control'])
                            self.assertIn(b'private-content', response.data)
                        else:
                            self.assertEqual(response.status_code, 404, name)
                            self.assertNotIn(b'private-content', response.data)
                with self.teacher.get('/'+name, headers={'X-Luisa-Offline-Pack':'1'},
                                      base_url=self.host) as response:
                    self.assertEqual(response.status_code, 404, name)


class Catalogue(unittest.TestCase):
    def test_mark_codes_match_each_revision_part_and_total(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        for number in range(1, 14):
            source = (root / 'igcse' / f'rev-{number:02}' / 'index.html').read_text()

            def records(name):
                return json.loads(source.split(f'id="{name}" type="application/json">', 1)[1].split('</script>', 1)[0])

            locations = records('locations')
            for item in records('revision-data'):
                with self.subTest(question=item['id']):
                    parts = locations[item['id']]['parts']
                    self.assertEqual(' '.join(p[6] for p in parts).strip(), item['codes'])
                    self.assertEqual(sum(p[5] or 0 for p in parts), item['marks'])
                    for part in parts:
                        self.assertEqual(sum(map(int, re.findall(r'[MAB](\d+)', part[6]))), part[5] or 0)

    def test_main_rows_and_release_fingerprints(self):
        from pathlib import Path
        from hashlib import sha256
        import json
        from student_server.igcse import FILE
        root = Path(__file__).resolve().parents[1]

        def script(name):
            source = (root / 'courses' / name).read_text()
            return json.loads(source.split('=', 1)[1].strip().removesuffix(';'))

        expected = {f"{year}-{row['row']}" for year, info in script('schemes.js').items()
                    for term in info['terms'] for row in term['rows'] if row.get('main')}
        lessons = script('igcse-topics.js')
        evidence = json.loads((root / 'docs/evidence/igcse-147.json').read_text())
        self.assertEqual(len(expected), 61)
        expected.update(f"fm-{year}-{row['row']}" for year, info in script('schemes.js').items() if year in ('10','11')
                        for term in info['terms'] for row in term['rows'] if row.get('fm'))
        expected.update(f'rev-{number:02}' for number in range(1,14))
        self.assertEqual(len(expected),98)
        self.assertEqual(set(lessons), expected)
        self.assertEqual(set(evidence['topics']), expected)
        self.assertEqual({p.name for p in (root / 'courses/pupils').iterdir()}, {k+'.pdf' for k in expected})
        for key, topic in lessons.items():
            self.assertEqual(topic['pupil'], f'courses/pupils/{key}.pdf')
            pdf = (root / topic['pupil']).read_bytes()
            self.assertTrue(pdf.startswith(b'%PDF-'))
            self.assertEqual(sha256(pdf).hexdigest(), evidence['topics'][key]['pupil'])
            for kind, suffix in [('slides', 'index.html'), ('solutions', 'worked.pdf')]:
                url = topic[kind]
                self.assertEqual(url, 'igcse/' + key + '/' + suffix)
                self.assertTrue((root / url).is_file())
                self.assertIn(url.removeprefix('igcse/'), evidence['files'])
        for path, digest in evidence['files'].items():
            self.assertTrue(FILE.fullmatch(path), path)
            self.assertRegex(digest, '^[0-9a-f]{64}$')
            item = root / 'igcse' / path
            self.assertEqual(sha256(item.read_bytes()).hexdigest(), digest)
            if path.endswith('/index.html'):
                from student_server.igcse import reader_lesson
                page = item.read_text()
                self.assertEqual(page.count('../../app-navigation.js'), 1)
                self.assertIn('>Student booklet</a>', page)
                self.assertIn('>Solutions</a>', page)
                self.assertNotIn('href="worked.pdf"', reader_lesson(page))
                self.assertNotIn('<button id="plan">', reader_lesson(page))
                self.assertIn('>Student booklet</a>', reader_lesson(page))
                self.assertNotIn('Pupil booklet',page)
        self.assertEqual({str(p.relative_to(root/'igcse')) for p in (root/'igcse').rglob('*') if p.is_file()},set(evidence['files']))

    def test_classroom_pack_preserves_question_data_and_diagrams(self):
        import base64
        from hashlib import sha256
        import json
        from pathlib import Path

        root = Path(__file__).resolve().parents[1]
        original = json.loads((root/'docs/evidence/igcse-144.json').read_text())['files']
        diagrams = (root/'igcse/9-28/plots.js').read_text().split('const plots = ', 1)[1]
        plots, _ = json.JSONDecoder().raw_decode(diagrams)
        self.assertEqual(len(plots), 112)
        revised = json.loads((root/'docs/evidence/igcse-147.json').read_text())
        # Only Equation of a Line is carried forward from the earlier edition.
        # Compare the revised data and every diagram/handout to their new reviewed bytes.
        found = set()
        pairs = scenes = pages = extras = 0
        for key, spec in revised['topics'].items():
            if key == '9-28' or key.startswith(('fm-', 'rev-')):
                continue
            page = (root/'igcse'/key/'index.html').read_text()
            self.assertNotIn('igcse-access', page)
            data = page.split('id="topic-data" type="application/json">', 1)[1].split('</script>', 1)[0]
            self.assertEqual(sha256(data.encode()).hexdigest(), spec['data'], key)
            topic = json.loads(data)
            self.assertEqual(key, topic['key'])
            self.assertEqual(len(topic['pages']), spec['pages'])
            pages += len(topic['pages'])
            extras += len(topic['more'])
            required = set()
            for item in topic['pages'] + [q for x in topic['more'] for q in x['pages']]:
                if 'theory' in item:
                    self.assertTrue(item['discover'])
                    scenes += len(item['discover'])
                    if not item.get('noPair'):
                        pairs += 1
                        self.assertGreaterEqual(min(len(item['i']), len(item['we'])), 3)
                if item.get('sheet'):
                    required.add(item['sheet'])
                    self.assertNotIn('keyImage', item)
                    self.assertTrue(item['layout']['targets'])
                    for target in item['layout']['targets']:
                        self.assertGreaterEqual(len(target['work']), 2)
                if item.get('id') and item['kind'] == 'You do' and item['id'] != 'rough':
                    required.add(item['id']+'.pdf')
            parts = page.split('<script type="application/octet-stream" id="sheet-')[1:]
            self.assertEqual(len(parts), len(required))
            for part in parts:
                name, raw = part.split('">', 1)
                required.remove(name)
                binary = base64.b64decode(''.join(raw.split('</script>', 1)[0].split()), validate=True)
                self.assertEqual(sha256(binary).hexdigest(), revised['assets'][name], name)
                self.assertTrue(binary.startswith(b'%PDF-' if name.endswith('.pdf') else b'<svg'))
                found.add(name)
            self.assertFalse(required)
        self.assertEqual(found, set(revised['assets']))
        self.assertEqual((len(found), sum(x.endswith('.pdf') for x in found)), (875, 446))
        self.assertEqual((scenes, pairs, pages, extras), (459, 191, 593, 255))
        for path, digest in original.items():
            if not path.startswith('9-28/'):
                continue
            file = root/'igcse'/path
            if file.name in plots:
                content = base64.b64decode(plots[file.name].split(',', 1)[1], validate=True)
            elif file.suffix in ('.png', '.svg', '.pdf') or file.name == 'questions.js':
                content = file.read_bytes()
            else:
                continue
            self.assertEqual(sha256(content).hexdigest(), digest, path)
