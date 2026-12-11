"""Actual first-frame animation and cross-browser selection acceptance."""
import json
import os
from pathlib import Path
import subprocess
import threading
import unittest
from unittest.mock import patch
from datetime import datetime
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright, expect
from werkzeug.serving import make_server
from student_server.app import create_app
from tests import test_randomiser as fixture


class PickerBrowser(unittest.TestCase):
    def test_opening_animation_shared_draw_and_compact_controls(self):
        f = fixture.Randomiser(); f.setUp(); server = None
        clock=patch('student_server.randomiser.current_period',return_value=(datetime(2026,12,7,8,45,tzinfo=ZoneInfo('Europe/London')),1));clock.start()
        try:
            cert, key = f.f.root/'cert.pem', f.f.root/'key.pem'
            subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(key),'-out',str(cert),'-days','1','-subj','/CN=localhost'],check=True,capture_output=True)
            root = Path(__file__).resolve().parents[1]
            manifest_path = f.f.build/'build-manifest.json'
            manifest = json.loads(manifest_path.read_text())
            for asset in ('document-viewer.html', 'app-navigation.js'):
                (f.f.build/asset).write_bytes((root/asset).read_bytes())
                manifest['files'][asset] = {}
            manifest_path.write_text(json.dumps(manifest))
            server = make_server('127.0.0.1',0,create_app(f.f.app.config),ssl_context=(str(cert),str(key)),threaded=True)
            threading.Thread(target=server.serve_forever,daemon=True).start()
            origin='https://127.0.0.1:'+str(server.server_port)
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel=os.environ.get('LUISA_BROWSER_CHANNEL','chrome'),args=['--ignore-certificate-errors'])
                def context(client):
                    c=browser.new_context(ignore_https_errors=True,viewport=dict(width=1100,height=950))
                    c.add_cookies([dict(name='__Secure-LuisaSession',value=client.get_cookie('__Secure-LuisaSession',domain='ada.test').value,url=origin,secure=True)])
                    return c
                c=context(f.teacher); page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(origin+'/'); expect(page.locator('#luisa-picker-toggle')).to_be_visible()
                self.assertEqual(page.locator('#luisa-picker-toggle').evaluate('n=>n.nextElementSibling.href.includes("geogebra.org")'),True)
                page.locator('#luisa-picker-toggle').click()
                expect(page.locator('.picker-result')).to_have_text('Spinning…')
                first=page.locator('.picker-wheel').evaluate('n=>getComputedStyle(n).transform')
                page.wait_for_timeout(250)
                self.assertNotEqual(first,page.locator('.picker-wheel').evaluate('n=>getComputedStyle(n).transform'))
                expect(page.locator('.picker-spin')).to_be_enabled(timeout=10000)
                name=page.locator('.picker-result').inner_text()
                self.assertIn(name,['Alex G','Alex H','Robin'])
                expect(page.locator('.picker-bottom input')).not_to_be_checked()
                self.assertNotIn('remaining',page.locator('#luisa-picker').inner_text())
                self.assertNotIn('Resets',page.locator('#luisa-picker').inner_text())
                c2=context(f.second); p2=c2.new_page();p2.goto(origin+'/');p2.locator('#luisa-picker-toggle').click();expect(p2.locator('.picker-result')).to_have_text('Spinning…');expect(p2.locator('.picker-spin')).to_be_enabled(timeout=10000)
                self.assertNotEqual(name,p2.locator('.picker-result').inner_text())
                page.bring_to_front();page.set_viewport_size(dict(width=360,height=950))
                page.wait_for_function("() => document.getElementById('luisa-picker').getBoundingClientRect().x>=0")
                box=page.locator('#luisa-picker').bounding_box();self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],360)
                if folder:=os.environ.get('LUISA_QA_OUTPUT'):
                    Path(folder).mkdir(parents=True,exist_ok=True);page.screenshot(path=str(Path(folder)/'picker-mobile.png'))
                edit=page.locator('.picker-bottom a').get_attribute('href');response=page.goto(origin+edit)
                self.assertEqual(response.status,200)
                self.assertIn('Classes',page.locator('h1').inner_text())
                ext=context(f.external);ep=ext.new_page();ep.goto(origin+'/');self.assertEqual(ep.locator('#luisa-picker-toggle').count(),0)
                # The full-screen PDF reader inerts the underlying page and supplies its own toolbar.
                page.goto(origin+'/')
                page.add_script_tag(url=origin+'/app-navigation.js')
                page.evaluate("window.LUISA_NAVIGATION.openDocument('/resources/printouts/sample.pdf', 'Booklet')")
                reader=page.frame_locator('iframe[role="dialog"]')
                reader.locator('#luisa-picker-toggle').click()
                expect(reader.locator('.picker-spin')).to_be_enabled(timeout=10000)
                self.assertIn(reader.locator('.picker-result').inner_text(), ['Alex G','Alex H','Robin'])
                self.assertEqual(reader.locator('.picker-bottom a').get_attribute('target'), '_top')
                self.assertFalse(errors,errors)
                browser.close()
        finally:
            if server:server.shutdown()
            clock.stop()
            f.tearDown()
