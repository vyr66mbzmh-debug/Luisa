from pathlib import Path
import tempfile
import unittest

from unittest.mock import Mock
from scripts.booklets.portable_links import check_document, portable


class PortableLinks(unittest.TestCase):
    def test_urls(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            base = "https://example.org"
            (root / "resources").mkdir()
            (root / "resources/a b.xlsx").write_bytes(b"fixture")
            url = "http://127.0.0.1:8001/resources/a%20b.xlsx#test"
            page = Mock()
            page.get_links.return_value = [{"uri": url, "xref": 4}, {"page": 2}]
            check_document([page], root, base)
            page.update_link.assert_called_once_with(
                {"uri": base + "/resources/a%20b.xlsx#test", "xref": 4}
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
