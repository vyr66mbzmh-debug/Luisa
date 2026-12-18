"""Local acceptance fixtures. No class records or network required."""

import json
import sys
import tempfile
import unittest
from pathlib import Path

import pymupdf as pdf
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack import pack, intake, roster


class Pack(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = r = Path(folder.name)
        self.rows = r / "class.json"
        self.rows.write_text(json.dumps({"00001": "LUISA TEST", "00002": "LUISA TEST"}))
        self.blank = r / "blank.pdf"
        c = Canvas(str(self.blank), pagesize=A4)
        for i in range(3):
            c.setFont("Helvetica", 14)
            c.drawString(36, 760, "Question " + str(i + 1))
            c.drawString(36, 640 + i * 16, "Find the value of x.")
            c.drawString(275, 36, "Page " + str(i + 1))
            c.showPage()
        c.save()
        self.dest = r / "issued"

    def test_reprint(self):
        pack(self.blank, self.rows, self.dest, ["00002"], scheme=self.blank)
        self.assertEqual(
            (self.dest / "Scheme.pdf").read_bytes(), self.blank.read_bytes()
        )
        m = json.loads((self.dest / "manifest.json").read_text())
        self.assertEqual([x["id"] for x in m["copies"]], ["00002"])

    def test_validation(self):
        for kw in [
            dict(footer=(36, 68)),
            dict(baseline=(45, 82)),
            dict(select=["11111"]),
        ]:
            with self.assertRaises(ValueError):
                pack(self.blank, self.rows, self.dest, **kw)
            self.assertFalse(self.dest.exists())
        for data in [
            '{"00001":"LUISA TEST","00001":"LUISA TEST"}',
            '{"123":"LUISA TEST"}',
            "{}",
        ]:
            self.rows.write_text(data)
            with self.assertRaises(ValueError):
                roster(self.rows)

    def test_cover_identity(self):
        self.rows.write_text(
            json.dumps({"00001": "LUISA TEST A", "00002": "LUISA TEST B"})
        )
        c = Canvas(str(self.blank), pagesize=A4)
        for n in range(33):
            c.drawString(
                45,
                720 - 19 * n,
                "Synthetic exercise for checking the printed name and school number",
            )
        c.showPage()
        c.save()
        pack(self.blank, self.rows, self.dest)
        issued = self.dest / "Class_Pack.pdf"
        with self.assertRaisesRegex(ValueError, "already contains"):
            pack(issued, self.rows, self.root / "again")
        swapped = self.root / "swapped.pdf"
        rect = pdf.Rect(446, 801, 560, 825)
        with pdf.open(issued) as original, pdf.open(issued) as changed:
            for i in (0, 1):
                page = changed[i]
                page.draw_rect(rect, color=None, fill=(1, 1, 1))
                page.show_pdf_page(rect, original, 1 - i, clip=rect)
            changed.save(swapped)
        report = self.root / "swapped.json"
        with self.assertRaises(ValueError):
            intake(self.dest, swapped, report)
        data = json.loads(report.read_text())
        self.assertFalse(data["pages"])
        self.assertEqual(sum("cover name" in str(e) for e in data["exceptions"]), 2)

    def test_shuffled(self):
        pack(self.blank, self.rows, self.dest)
        with pdf.open(self.dest / "Class_Pack.pdf") as master:
            for case, indexes in [
                ("clean", [5, 1, 0, 3, 2, 4]),
                ("duplicate", [0, 1, 1, 3, 4, 5]),
                ("damaged", [0, 1, 2, 3, 4, 5]),
            ]:
                doc = pdf.open()
                source = self.root / (case + ".pdf")
                out = self.root / (case + ".json")
                for i in indexes:
                    page = doc.new_page(
                        width=master[i].rect.width, height=master[i].rect.height
                    )
                    page.insert_image(page.rect, pixmap=master[i].get_pixmap(dpi=200))
                    if case == "damaged" and i == 2:
                        page.draw_rect((440, 798, 569, 828), fill=(1, 1, 1))
                    if i == 1:
                        page.set_rotation(180)
                doc.save(source, deflate=True)
                if case == "clean":
                    intake(self.dest, source, out)
                    result = json.loads(out.read_text())
                    self.assertEqual(
                        [x["page"] for x in result["pages"]], [3, 2, 1, 1, 3, 2]
                    )
                    self.assertEqual(result["pages"][0]["id"], "00002")
                else:
                    with self.assertRaises(ValueError):
                        intake(self.dest, source, out)
                    self.assertGreaterEqual(
                        len(json.loads(out.read_text())["exceptions"]), 2
                    )


if __name__ == "__main__":
    unittest.main()
