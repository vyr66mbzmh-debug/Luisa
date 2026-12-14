"""Loopback-only Luisa editor. No upload or write endpoint in the public site."""
import argparse
import datetime
import fcntl
import io
import json
import mimetypes
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from catalogue import ASSET, LIMIT, ORIGIN, PAGES, PROJECT, ROOT, assets, clean, digest, initial, public, require

sys.path.insert(0, str(ROOT / 'scripts/release'))
from private import state_dir

STATIC = {'extensions.css','pirate-game.css','finance-dials.js','extension-library.js',
          'courses/assets/KaTeX_Main-Regular.woff2',
          *('assets/luisa/'+x for x in ('logo.png','number-mark.svg','matrix-mark.svg','finance-spiral.png',
                                        'pirate-game.png','ukmt-triangle.png'))}
HERE = Path(__file__).resolve().parent


def write(path, data):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(data, indent=2, ensure_ascii=False))
    temp.replace(path)


def read(path):
    return json.loads(path.read_text())


def get(url):
    response = subprocess.run(['curl','-sSf','--max-time','25','--max-filesize',str(LIMIT),'--',url],
                              capture_output=True)
    require(response.returncode == 0, 'Could not verify the published library. Check the connection and retry.')
    return response.stdout


def check_destinations(doc, previous):
    old = {r['url'] for g in previous['groups'] for r in g['items']}
    for group in doc['groups']:
        for item in group['items']:
            url = item['url']
            if url in old or not url.startswith('https://'):
                continue
            # Never send arbitrary user URLs to a server-side fetcher. The teacher opens links in preview.
            if url.startswith('https://www.youtube-nocookie.com/embed/'):
                video = url.split('/')[-1].split('?')[0]
                require(json.loads(get('https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v='+video)).get('title'),
                        'This video could not be verified.')


def stage(doc, files, out):
    out.mkdir()
    write(out/'library.json', doc)
    (out/'_headers').write_text('/*\n  Access-Control-Allow-Origin: *\n  X-Content-Type-Options: nosniff\n'
                                '  Cache-Control: no-cache\n  Content-Security-Policy: default-src \'none\'; sandbox\n')
    (out/'404.html').write_text('<title>Unavailable</title>')
    (out/'files').mkdir()
    for name in assets(doc):
        shutil.copyfile(files/name, out/'files'/name)


class Library:
    def __init__(self, directory):
        self.home = directory
        self.files = directory/'files'
        self.history = directory/'history'
        for folder in (self.files, self.history):
            folder.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.draft = directory/'draft.json'
        self.base = directory/'published.json'
        if not self.draft.exists():
            write(self.draft, clean(initial(), self.files))

    def snapshot(self):
        return dict(data=read(self.draft), tag=digest(self.draft.read_bytes()),
                    history=sorted((p.stem for p in self.history.glob('*.json')), reverse=True),
                    published=read(self.base)['revision'] if self.base.exists() else '')

    def save(self, payload):
        state = self.snapshot()
        require(payload['tag'] == state['tag'], 'Another window saved a newer draft. Reload to compare before saving.')
        data = payload['data']
        if 'restore' in payload:
            require(payload['restore'] in state['history'], 'Unknown revision.')
            data = read(self.history/(payload['restore']+'.json'))
        write(self.draft, clean(data, self.files))
        return self.snapshot()

    def upload(self, data):
        if data.startswith(b'%PDF-'):
            import pymupdf
            with pymupdf.open(stream=data, filetype='pdf') as pdf:
                require(not pdf.needs_pass and pdf.page_count, 'Use a readable PDF.')
            ext = 'pdf'
        else:
            from PIL import Image
            with Image.open(io.BytesIO(data)) as image:
                require(image.format in ('PNG','JPEG') and image.width*image.height <= 24000000, 'Use a PNG or JPEG up to 24 megapixels.')
                ext = 'png' if image.format == 'PNG' else 'jpg'
                image.verify()
        name = digest(data)+'.'+ext
        (self.files/name).write_bytes(data)
        return {'name':name}

    def remote(self):
        return json.loads(get(ORIGIN+'/library.json?check='+secrets.token_hex(6)))

    def record(self, data, doc):
        stamp = datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%d %H-%M-%S.%f')
        write(self.history/(stamp+'.json'), data)
        write(self.base, doc)

    def publish(self, tag, first=False):
        state = self.snapshot()
        require(tag == state['tag'], 'Reload the latest draft before publishing.')
        data = clean(state['data'], self.files)
        doc = public(data)
        previous = read(self.base) if self.base.exists() else {'groups':[]}
        if first:
            require(not self.base.exists() and doc == public(clean(initial(),self.files)), 'Only seed the original library once.')
        else:
            remote = self.remote()
            if remote == doc:
                if previous != doc:
                    for name in assets(doc)-assets(previous):
                        require(digest(get(ORIGIN+'/files/'+name)) == name[:64], 'File readback failed.')
                    self.record(data,doc)
                return self.snapshot()
            require(remote == previous, 'The public revision differs from this Mac. Nothing overwritten. Compare the library with the latest export.')
            check_destinations(doc, previous)
        start = time.monotonic()
        with tempfile.TemporaryDirectory(dir=self.home) as folder:
            out = Path(folder)/'public'
            stage(doc,self.files,out)
            cli = os.environ.get('LUISA_WRANGLER','wrangler')
            with (self.home/'upload.log').open('a') as log:
                result = subprocess.run([cli,'pages','deploy',str(out),'--project-name',PROJECT,'--branch','main'],
                                        cwd=folder, stdout=log, stderr=subprocess.STDOUT, timeout=240)
            require(result.returncode == 0, 'Cloudflare upload failed. Check upload.log and sign-in. Draft retained.')
        for _ in range(20):
            try:
                if self.remote() == doc:
                    for name in assets(doc)-assets(previous):
                        require(digest(get(ORIGIN+'/files/'+name)) == name[:64], 'File readback failed.')
                    self.record(data,doc)
                    with (self.home/'audit.jsonl').open('a') as log:
                        print(json.dumps(dict(time=time.time(),revision=doc['revision'],previous=previous.get('revision'),
                                              seconds=round(time.monotonic()-start,2), reused=len(assets(doc)&assets(previous)),
                                              changedFileBytes=sum((self.files/n).stat().st_size for n in assets(doc)-assets(previous)))),
                              file=log)
                    return self.snapshot()
            except ValueError:
                pass
            time.sleep(3)
        raise ValueError('Publication could not be confirmed. Retry to reconcile before making another edit.')


def handler(lib, origin, secret):
    class Editor(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def reply(self, status, data, mime='application/json'):
            if not isinstance(data, bytes):
                data = json.dumps(data).encode()
            self.send_response(status)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com/embed/; style-src 'self' 'unsafe-inline'")
            self.end_headers()
            self.wfile.write(data)

        def allowed(self):
            return self.headers.get('Host') == origin.split('//')[1] and secrets.compare_digest(
                self.headers.get('Authorization',''), 'Bearer '+secret)

        def do_GET(self):
            if self.headers.get('Host') != origin.split('//')[1]:
                return self.reply(403,{})
            name = urlsplit(self.path).path[1:]
            if name in {p+'.html' for p in (*PAGES,'extensions')}:
                html = (ROOT/name).read_text().replace('<body>', '<body data-editor>')
                html = html.replace('offline-register.js','editor.js').replace('</head>','<link rel="stylesheet" href="editor.css"></head>')
                return self.reply(200, html.encode(),'text/html; charset=utf-8')
            if name in STATIC or name in ('editor.js','editor.css'):
                src = (ROOT if name in STATIC else HERE)/name
                return self.reply(200, src.read_bytes(), mimetypes.guess_type(name)[0])
            if not self.allowed():
                return self.reply(403,{})
            if name == 'draft':
                return self.reply(200,lib.snapshot())
            if name == 'library.json':
                return self.reply(200,public(read(lib.draft)))
            if re.fullmatch('files/'+ASSET,name) and (lib.home/name).is_file():
                return self.reply(200,(lib.home/name).read_bytes(),mimetypes.guess_type(name)[0])
            self.reply(404,{})

        def do_POST(self):
            if not self.allowed() or self.headers.get('Origin') != origin:
                return self.reply(403,{})
            try:
                length = int(self.headers.get('Content-Length','0'))
                require(0 < length <= (LIMIT if self.path == '/upload' else 1500000), 'File or draft too large.')
                data = self.rfile.read(length)
                if self.path == '/upload':
                    return self.reply(200, lib.upload(data))
                payload = json.loads(data)
                if self.path == '/save':
                    return self.reply(200, lib.save(payload))
                if self.path == '/publish':
                    return self.reply(200, lib.publish(payload['tag']))
                self.reply(404,{})
            except (ValueError, KeyError, TypeError, OSError, RuntimeError, subprocess.TimeoutExpired) as exc:
                self.reply(400, {'error': str(exc) if type(exc) is ValueError else 'Could not process the file or edit.'})
    return Editor


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--seed', action='store_true')
    args = parser.parse_args()
    os.umask(0o077)
    lib = Library(state_dir()/'extension-library')
    with (lib.home/'editor.lock').open('w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        if args.seed:
            print(lib.publish(lib.snapshot()['tag'],first=True)['published'])
            return
        secret = secrets.token_urlsafe(32)
        with HTTPServer(('127.0.0.1',0), BaseHTTPRequestHandler) as server:
            origin = 'http://127.0.0.1:'+str(server.server_port)
            server.RequestHandlerClass = handler(lib,origin,secret)
            print('Luisa Extensions is open. Close this window to end the editing session.')
            webbrowser.open(origin+'/extensions.html#'+secret)
            server.timeout = 1
            end = time.monotonic()+4*3600
            while time.monotonic()<end:
                server.handle_request()


if __name__ == '__main__':
    main()
