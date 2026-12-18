"""Export labelled answer panels after print layout has settled."""
import os
from pathlib import Path
import unittest

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "scripts/booklets"


class PrintedLabels(unittest.TestCase):
    def test_label_moves_away_from_working_or_reports_no_space(self):
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=os.getenv("LUISA_BROWSER_CHANNEL") or None)
            page = browser.new_page()
            page.set_content("""
                <div id="lesson-title">Example</div>
                <div id="slide-content"><div class="source-slide" style="position:relative;width:750px;height:500px">
                  <div data-shape="answer" data-answer-for="box" style="position:absolute;top:50px;left:30px;
                    width:420px;height:120px;font-size:32px">Working</div>
                </div></div>
                <script>window.FMQ_TEST = {getState: () => ({slide:{
                  id:"sample",shapes:[{id:"box",coverLabel:"Solution 3(a)"}]}})}</script>
            """)
            exporter = (ROOT / "resources-panel.js").read_text()
            student = page.evaluate(exporter, {"edition": "student"})["html"]
            self.assertIn(">3(a)</div>", student)
            self.assertNotIn("Working", student)
            worked = page.evaluate(exporter, {"edition": "worked"})["html"]
            page.set_content(worked)
            page.add_style_tag(content=(ROOT / "resources-panel.css").read_text())
            locate = (ROOT / "worked-cues.js").read_text()
            self.assertEqual(page.evaluate(locate), [])
            label = page.locator(".part-cue")
            self.assertEqual(label.inner_text(), "3(a)")
            self.assertGreater(label.bounding_box()["x"], 150)
            label.evaluate("e=>e.remove()")
            page.locator(".write-area").evaluate("e=>e.style.height='10px'")
            self.assertEqual(page.evaluate(locate), ["3(a)"])
            self.assertEqual(label.count(), 0)
            browser.close()
