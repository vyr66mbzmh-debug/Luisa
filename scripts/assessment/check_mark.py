"""Exercise synthetic marking and moderation against a private schema if supplied."""

import argparse
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_pack import Pack
import mark
import pack


class Marker(unittest.TestCase):
    def setUp(self):
        Pack.setUp(self)
        pack.pack(self.blank, self.rows, self.dest, scheme=self.blank)
        batch = pack.unique(
            json.loads((self.dest / "manifest.json").read_text()).items()
        )
        self.scheme = dict(
            paper=batch["blank"],
            source=batch["scheme"],
            maximum=2,
            parts=[
                dict(
                    id="1a",
                    question=1,
                    skill="Solving equations",
                    maximum=2,
                    steps=[
                        dict(
                            id="method",
                            sourcePage=1,
                            code="M1",
                            rule="Subtract 2 on each side",
                            accept=["x = 5 - 2", "5 - 2 = x"],
                        ),
                        dict(
                            id="answer",
                            sourcePage=1,
                            code="A1",
                            rule="State the result",
                            requires=["method"],
                            accept=["3", "x = 3"],
                        ),
                    ],
                )
            ],
        )
        self.scheme["allocations"] = [
            dict(parts=["1a"], page=2, centre=[500, 400], maximum=2),
            dict(question=1, page=2, centre=[500, 450], maximum=2),
        ]
        self.work = dict(
            sitting="Synthetic",
            date="2026-12-18",
            subject="Algebra",
            revision="A",
            verifiedIdentity=True,
            verifiedScheme=mark.fingerprint(self.scheme),
        )
        self.work["class"] = "Test"
        self.work["scripts"] = {
            i: dict(
                strengths="Clear method",
                practice="Check arithmetic",
                review="Reviewed",
                scoreAt=[315, 43],
                summaryAt=[315, 60],
                responses={
                    "method": dict(
                        page=2,
                        at=[310, 260],
                        evidence="Shown on second line",
                        transcription="5 - 2 = x",
                        state="attempt",
                    ),
                    "answer": dict(
                        page=2,
                        at=[310, 290],
                        evidence="Last line",
                        transcription="x = 3",
                        state="attempt",
                    ),
                },
            )
            for i in ["00001", "00002"]
        }
        self.scan = self.dest / "Class_Pack.pdf"

    def test_moderation(self):
        answers = self.work["scripts"]["00001"]["responses"]

        def score():
            return [
                e["credit"]
                for e in mark.assess(
                    self.scheme, self.work["scripts"]["00001"], set(answers), 3
                )
            ]

        self.assertEqual(score(), [1, 1])
        answers["method"]["state"] = "uncertain"
        self.assertEqual(score(), [None, None])
        answers["method"].update(decision=1, reason="Verified against original scan")
        self.assertEqual(score(), [1, 1])
        answers["method"]["decision"] = 0
        with self.assertRaises(ValueError):
            score()
        answers["method"]["state"] = "attempt"
        self.assertEqual(score(), [0, None])
        answers["answer"].update(decision=1, reason="Unmet dependency")
        with self.assertRaises(ValueError):
            score()
        self.assertEqual(mark.percentage(1, 8), "13%")

    def test_calibration(self):
        rows = {
            "00001": [
                dict(criterion="M", proposed=1, credit=1),
                dict(criterion="A", proposed=0, credit=0),
            ]
        }
        ref = {"00001": {"M": 0, "A": 1}}
        self.assertEqual(sum(r["unresolved"] for r in mark.calibrate(rows, ref)), 2)
        rows["00001"][0]["credit"] = 0
        rows["00001"][1]["credit"] = 1
        compared = mark.calibrate(rows, ref)
        self.assertEqual(len(compared), 2)
        self.assertFalse(any(r["unresolved"] for r in compared))
        with self.assertRaises(ValueError):
            mark.calibrate(rows, {"00001": {"M": 1}})

    def test_numeric_marks(self):
        batch = mark.load(self.dest / "manifest.json")
        part = self.scheme["parts"][0]
        part["steps"].pop()
        self.scheme["maximum"] = part["maximum"] = 1
        step = part["steps"][0]
        mark.validate(self.scheme, self.dest, batch)
        for field, key, value in (
            (part, "maximum", True),
            (self.scheme, "maximum", True),
            (step, "sourcePage", True),
            (part, "id", "  "),
            (step, "id", ""),
        ):
            original = field[key]
            field[key] = value
            with self.assertRaises(ValueError):
                mark.validate(self.scheme, self.dest, batch)
            field[key] = original

    def test_visible_content_only(self):
        import results
        from openpyxl import load_workbook

        self.scheme["parts"][0]["id"] = "=2+2"
        self.scheme["allocations"][0]["parts"] = ["=2+2"]
        with pack.pdf.open(self.scan) as source:
            altered = self.root / "cropped.pdf"
            source[0].insert_text((145, 238), "HIDDEN OTHER COVER", render_mode=3)
            source[1].set_rotation(90)
            source.save(altered)
        record = mark.review(self.dest, altered, self.scheme, self.work)
        with pack.pdf.open(altered) as scan:
            self.assertIn("HIDDEN OTHER COVER", scan[0].get_text())
            mark.marked(scan, record, "00001", self.root, None)
        with pack.pdf.open(self.root / "00001.pdf") as output:
            self.assertNotIn("HIDDEN OTHER COVER", output[0].get_text())
            self.assertEqual(len(output), 3)
            for page in output:
                self.assertEqual(len(page.get_images()), 1)
                self.assertEqual(page.rotation, 0)
                self.assertEqual(pack.decode(pack.raster(page, dpi=200)), ["00001"])
        file = self.root / "safe.xlsx"
        results.workbook(file, record)
        book = load_workbook(file)
        self.assertEqual(book["Parts"]["C6"].data_type, "s")
        self.assertEqual(book["Parts"]["C6"].value, "=2+2")
        book.close()

    def test_signed(self):
        self.work["scripts"]["00002"]["responses"]["answer"].update(
            transcription="x = 4",
            decision=0,
            reason="Arithmetic slip",
            correction="Check 5 - 2",
        )
        record = mark.review(self.dest, self.scan, self.scheme, self.work)
        preview = self.root / "review.html"
        mark.comparison(record, self.scan, self.dest, preview)
        self.assertIn("data:image/png;base64", preview.read_text())
        out = self.root / "signed"
        with self.assertRaises(ValueError):
            mark.publish(record, self.scan, out, "", "stale")
        self.assertFalse(out.exists())
        if not standard:
            return
        mark.publish(
            record, self.scan, out, standard.read_text(), mark.fingerprint(record)
        )
        db = sqlite3.connect(out / "03 Results/Results.sqlite")
        self.assertEqual(
            db.execute(
                "SELECT school_number,score FROM scripts ORDER BY school_number"
            ).fetchall(),
            [("00001", 2), ("00002", 1)],
        )
        db.close()
        self.assertEqual(len(list((out / "02 Marked").glob("*.pdf"))), 2)
        from openpyxl import load_workbook

        book = load_workbook(out / "03 Results/Results.xlsx")
        self.assertEqual(book["Results"]["E9"].number_format, "0%")
        self.assertIn("SUM(D7:D8)", book["Results"]["E9"].value)
        self.assertEqual(book["Evidence"]["G4"].value, "attempt")
        book.close()
        with pack.pdf.open(out / "02 Marked/00002.pdf") as marked:
            self.assertIn("Check 5 - 2", marked[1].get_text())
            self.assertTrue(
                any(
                    d["type"] == "s" and d["rect"].y0 >= 450
                    for d in marked[1].get_drawings()
                )
            )
        self.assertTrue((out / "04 Handoff/audit.json").exists())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--standard", type=Path)
    standard = ap.parse_args().standard
    unittest.main(argv=[sys.argv[0]], defaultTest="Marker")
