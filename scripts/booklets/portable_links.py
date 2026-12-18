"""Map development URLs only to verified, publishable teaching assets."""

from urllib.parse import unquote, urlsplit, urlunsplit


def portable(uri, root, base):
    link = urlsplit(uri)
    if link.scheme == "file":
        raise ValueError("Replace local file references before export")
    if link.hostname not in {"localhost", "127.0.0.1", "::1"}:
        return uri
    path = unquote(link.path)
    if not path.startswith("/resources/") or link.query or "\\" in path:
        raise ValueError("Review local teaching link before publication")
    asset = (root / path[1:]).resolve()
    if not asset.is_relative_to((root / "resources").resolve()) or not asset.is_file():
        raise ValueError("Missing local teaching asset")
    site = urlsplit(base)
    if site.scheme != "https" or not site.hostname:
        raise ValueError("Check release publicBaseUrl")
    return urlunsplit(
        (site.scheme, site.netloc, site.path.rstrip("/") + link.path, "", link.fragment)
    )


def check_document(doc, root, base):
    for page in doc:
        for link in page.get_links():
            if "uri" in link:
                new = portable(link["uri"], root, base)
                if new != link["uri"]:
                    page.update_link(dict(link, uri=new))
