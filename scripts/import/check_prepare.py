"""Exercise local import and the approval boundary with generated sources."""

from pathlib import Path
import json, subprocess, sys, tempfile
import unittest
import pymupdf as pdf


class ImportTest(unittest.TestCase):
    def test_resume_comparison(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "question.pdf"
            doc = pdf.open()
            for n in range(1, 3):
                page = doc.new_page()
                page.insert_text(
                    (42, 82), f"{n}. Find the value of x when x + 2 = 5 (1)"
                )
            doc.save(source)
            doc[0].get_pixmap().save(str(root / "scan.png"))

            def run(job, *args, success=True):
                p = subprocess.run(
                    [
                        sys.executable,
                        "-I",
                        str(Path(__file__).with_name("prepare.py")),
                        root / job,
                        *args,
                    ],
                    capture_output=True,
                    text=True,
                )
                if success:
                    self.assertEqual(p.returncode, 0, p.stderr[-450:])
                    return json.loads(p.stdout)
                self.assertNotEqual(p.returncode, 0)

            for target in ("p0001", "source.json.new", "nested"):
                blocked = root / ("linked-" + target)
                blocked.mkdir()
                (blocked / target).symlink_to(root)
                run(blocked.name, "--source", source, success=False)
                self.assertFalse((root / "source.png").exists())
            initial = run("book", "--source", source)
            manifest = root / "book/manifest.json"
            original = manifest.read_text()
            for override in (
                {"pages": 1},
                {"rotation": 90},
                {"kind": "booklet"},
                {"originals": ["a", "b"]},
            ):
                manifest.write_text(json.dumps(dict(json.loads(original), **override)))
                run("book", success=False)
                manifest.write_text(original)
            link = root / "book/p0001/reference"
            link.symlink_to(source)
            run("book", success=False)
            link.unlink()
            self.assertEqual(initial["pages"], 2)
            self.assertGreater(initial["warnings"], 0)
            run("book", "--approve", initial["review"], success=False)
            unchanged = root / "book/p0002/preview.pdf"
            stamp = unchanged.stat().st_mtime_ns
            for i in (1, 2):
                path = root / f"book/p{i:04d}/draft.json"
                obj = json.loads(path.read_text())
                obj.update(warnings=[], expectedMarks=1)
                if i == 1:
                    obj["lines"][0][
                        "text"
                    ] = "1. Find the value of $x$ when $x + 2 = 5$ (1)"
                path.write_text(json.dumps(obj))
            current = run("book", "--source", source)
            self.assertNotEqual(initial["review"], current["review"])
            self.assertEqual(stamp, unchanged.stat().st_mtime_ns)
            run("book", "--approve", initial["review"], success=False)
            result = run("book", "--approve", current["review"])
            self.assertTrue(result["approved"])
            self.assertIn("data-math", (root / "book/p0001/index.html").read_text())
            self.assertEqual(len(pdf.open(root / "book/preview.pdf")), 2)
            self.assertEqual(len(list((root / "book").glob("approved-*.json"))), 1)
            run("book", "--source", root / "scan.png", success=False)
            self.assertGreater(
                run("scan", "--source", root / "scan.png")["warnings"], 0
            )


if __name__ == "__main__":
    unittest.main()
