import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from threading import Thread
from http.server import HTTPServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts/library'))
import publisher as editor
from catalogue import assets, public, resource


class LibraryTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.home = Path(directory.name)
        self.lib = editor.Library(self.home)
        self.old = self.lib.snapshot()
        self.doc = public(self.old['data'])
        self.lib.record(self.old['data'],self.doc)

    def test_baseline_and_links(self):
        self.assertEqual([len(g['items']) for g in self.doc['groups']], [3,6,2])
        self.assertEqual(self.doc['groups'][2]['items'][1]['url'], 'lesson')
        self.assertEqual(resource('https://youtu.be/x32Zq-XvID4?t=1m3s'),
                         'https://www.youtube-nocookie.com/embed/x32Zq-XvID4?start=63')
        self.assertEqual(resource('HTTPS://Example.ORG:443/path'), 'https://example.org/path')
        for bad in ['https://bad%.com','https://example.123','https://bad..org','data:text/html,bad','file:///etc','https://youtu.be/bad','https://host.invalid@evil.example/','http://a.example']:
            with self.assertRaises(ValueError):
                resource(bad)

    def test_hidden_order_and_rollback(self):
        rows = self.old['data']['groups'][0]['items']
        rows.append(dict(id='x',title='Fourth video',url='https://youtu.be/bBC-nXj3Ng4'))
        rows.insert(0,rows.pop())
        rows[1]['hidden'] = True
        rows[2]['removed'] = True
        newer = self.lib.save(self.old)
        live = public(newer['data'])
        self.assertEqual([r['id'] for r in live['groups'][0]['items']],['x','number-theory-2'])
        with self.assertRaises(ValueError):
            self.lib.save(self.old)
        with patch.object(self.lib,'remote',return_value={'revision':'different'}), self.assertRaises(ValueError):
            self.lib.publish(newer['tag'])
        restored = self.lib.save(dict(newer,restore=newer['history'][0]))
        self.assertEqual(public(restored['data']), self.doc)

    def test_only_selected_public_files(self):
        png=(editor.ROOT/'assets/luisa/logo.png').read_bytes()
        name=editor.digest(png)+'.png'
        (self.lib.files/name).write_bytes(png)
        self.old['data']['groups'][0]['logo']=name
        data=self.lib.save(self.old)['data']
        doc=public(data)
        editor.stage(doc,self.lib.files,self.home/'out')
        self.assertEqual(assets(doc),{name})
        self.assertFalse((self.home/'out/draft.json').exists())
        self.assertEqual((self.home/'out/files'/name).read_bytes(),png)
        (self.lib.files/name).write_bytes(b'broken')
        with self.assertRaises(ValueError):
            self.lib.save(self.lib.snapshot())

    def test_missing_state_cannot_overwrite_published_library(self):
        self.lib.base.unlink()
        with patch.object(self.lib, 'remote') as remote, self.assertRaises(ValueError):
            self.lib.publish(self.old['tag'])
        remote.assert_not_called()

    def test_local_auth(self):
        with HTTPServer(('127.0.0.1',0),editor.BaseHTTPRequestHandler) as server:
            origin='http://127.0.0.1:'+str(server.server_port)
            server.RequestHandlerClass=editor.handler(self.lib,origin,'test')
            thread=Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                for method,url,headers in [('GET','/draft',{}),('POST','/publish',{'Origin':origin}),
                                           ('POST','/save',{'Origin':'https://example.org','Authorization':'Bearer test'})]:
                    with self.assertRaises(HTTPError) as error:
                        urlopen(Request(origin+url,method=method,headers=headers),timeout=3)
                    self.assertEqual(error.exception.code,403)
                    error.exception.close()
                with urlopen(Request(origin+'/draft',headers={'Authorization':'Bearer test'}),timeout=3) as res:
                    self.assertEqual(json.load(res)['tag'],self.old['tag'])
            finally:
                server.shutdown()
                thread.join()
