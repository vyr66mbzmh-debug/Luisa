from pathlib import Path
import tempfile
import unittest

import pymupdf as pdf
from scripts.booklets.portable_links import check_document, portable


class PortableLinks(unittest.TestCase):
    def test_urls(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            base = "https://example.org"
            (root / "resources").mkdir()
            (root / "resources/a b.xlsx").write_bytes(b"fixture")
            doc = pdf.open()
            page = doc.new_page()
            url = "http://127.0.0.1:8001/resources/a%20b.xlsx#test"
            page.insert_link(
                {"kind": pdf.LINK_URI, "uri": url, "from": pdf.Rect(1, 2, 31, 20)}
            )
            doc = pdf.open(stream=doc.tobytes(), filetype="pdf")
            check_document(doc, root, base)
            with pdf.open(stream=doc.tobytes(), filetype="pdf") as final:
                self.assertEqual(
                    final[0].get_links()[0]["uri"], base + "/resources/a%20b.xlsx#test"
                )
            for bad in [
                "file:///test",
                "http://localhost/resources/absent",
                "http://localhost/resources/../outside",
                "http://localhost/private",
            ]:
                with self.assertRaises(ValueError):
                    portable(bad, root, base)
            self.assertEqual(portable(base, root, base), base)
