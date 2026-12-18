"""Local source comparison and approval before import. Run with python -I."""

import argparse
import hashlib
import html
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

import pymupdf as pdf
from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import lib  # noqa: E402


def digest(data):
    return hashlib.sha256(data).hexdigest()


def save(path, content):
    if isinstance(content, bytes):
        data = content
    else:
        data = (json.dumps(content, ensure_ascii=False, indent=2) + "\n").encode()
    if not path.exists() or path.read_bytes() != data:
        temp = path.with_suffix(path.suffix + ".new")
        temp.write_bytes(data)
        temp.replace(path)


def private(path):
    p = path.resolve()
    if ROOT in [p, *p.parents] or any((d / ".git").exists() for d in [p, *p.parents]):
        raise ValueError("Choose a private folder outside Git")
    return p


def ingest(source, job, kind, rotate):
    data = private(source).read_bytes()
    identity = dict(source=digest(data), kind=kind, rotation=rotate)
    stamp = job / "source.json"
    if stamp.exists() and json.loads(stamp.read_text()) != identity:
        raise ValueError("Use a separate job for a different source or rotation")
    save(stamp, identity)
    if source.suffix.lower() == ".pdf":
        doc = pdf.open(stream=data, filetype="pdf")
    else:
        doc = pdf.open()
        with Image.open(source) as im:
            for n in range(getattr(im, "n_frames", 1)):
                im.seek(n)
                image = ImageOps.exif_transpose(im).convert("RGB")
                page = doc.new_page(width=image.width, height=image.height)
                page.insert_image(page.rect, stream=image_bytes(image))
    if not len(doc):
        raise ValueError("No pages")
    originals = []
    for page in doc:
        path = job / f"p{page.number+1:04d}"
        path.mkdir(exist_ok=True)
        draft = path / "draft.json"
        if draft.exists():
            originals.append(json.loads((path / "source-digest.json").read_text()))
            continue
        page.set_rotation((page.rotation + rotate) % 360)
        image = path / "source.png"
        page.get_pixmap(matrix=pdf.Matrix(2, 2), alpha=False).save(str(image))
        text = page.get_text("text", sort=True)
        warnings = [
            "Compare wording, notation, working, diagrams and marks with the original"
        ]
        figures = []
        for i, box in enumerate(page.get_image_info()):
            rect = pdf.Rect(box["bbox"]) * page.rotation_matrix
            if rect.get_area() < page.rect.get_area() * 0.8 and not rect.is_empty:
                name = f"figure-{i}.png"
                page.get_pixmap(matrix=pdf.Matrix(3, 3), clip=rect).save(
                    str(path / name)
                )
                figures.append(name)
        if len(text.strip()) < 8 or "\ufffd" in text:
            warnings.append(
                "Check scan and handwriting manually. OCR is a suggestion only"
            )
            if shutil.which("tesseract"):
                proc = subprocess.run(
                    ["tesseract", str(image), "stdout"], capture_output=True, timeout=90
                )
                if proc.returncode == 0:
                    text = proc.stdout.decode(errors="replace")
        if page.get_drawings() or figures:
            warnings.append("Check vector and bitmap figures against the page")
        save(path / "original.svg", page.get_svg_image().encode())
        lines = []
        question, part = "", ""
        for line in text.splitlines():
            if not line.strip():
                continue
            q = re.match(r"^(\d+)[.)]?\s+", line)
            if q:
                question, part = q[1], ""
            sub = re.match(r"^\s*\(([a-z]+)\)", line)
            if sub:
                part = sub[1]
            marks = re.search(r"[\[(](\d+)[\])]\s*$", line)
            lines.append(
                dict(
                    question=question,
                    part=part,
                    text=line,
                    marks=int(marks[1]) if marks else None,
                )
            )
        originals.append(digest(image.read_bytes()))
        save(path / "source-digest.json", originals[-1])
        save(
            draft,
            dict(lines=lines, figures=figures, warnings=warnings, expectedMarks=None),
        )
    save(job / "manifest.json", dict(**identity, pages=len(doc), originals=originals))


def image_bytes(image):
    import io

    data = io.BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()


def render_line(line):
    text = line["text"]
    if text.count("$") % 2:
        raise ValueError("Pair the math delimiters")
    latex, web = [], []
    special = {
        "\\": r"\textbackslash{}",
        "~": r"\textasciitilde{}",
        "^": r"\textasciicircum{}",
    }
    for i, piece in enumerate(text.split("$")):
        if i % 2:
            latex.append("$" + piece + "$")
            web.append(lib.m(piece))
        else:
            latex.append(
                "".join(special.get(c, "\\" + c if c in "{}%&#_" else c) for c in piece)
            )
            web.append(html.escape(piece))
    return "".join(latex), lib.p("".join(web))


def preview(job, approve):
    manifest = json.loads((job / "manifest.json").read_text())
    if manifest["source"] != json.loads((job / "source.json").read_text())["source"]:
        raise ValueError("Wrong source")
    vendor = job / "vendor"
    vendor.mkdir(exist_ok=True)
    for file in ["katex.min.css", "katex.min.js"]:
        save(vendor / file, (ROOT / "vendor" / file).read_bytes())
    if not (vendor / "fonts").exists():
        shutil.copytree(ROOT / "vendor/fonts", vendor / "fonts")
    bundle = []
    issues = []
    comparison = []
    combined = pdf.open()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel=os.environ.get("LUISA_BROWSER_CHANNEL") or None
        )
        tab = browser.new_page()
        tab.route(
            "**/*",
            lambda route: (
                route.continue_()
                if route.request.url.startswith(job.as_uri() + "/")
                else route.abort()
            ),
        )
        for number in range(1, manifest["pages"] + 1):
            key = f"p{number:04d}"
            path = job / key
            draft = json.loads((path / "draft.json").read_text())
            if (
                digest((path / "source.png").read_bytes())
                != manifest["originals"][number - 1]
            ):
                raise ValueError("Original comparison image has changed")
            issues.extend([f"{key} {w}" for w in draft["warnings"]])
            if not any(x["text"].strip() for x in draft["lines"]):
                issues.append(f"{key} missing transcription")
            marks = [x["marks"] for x in draft["lines"] if x.get("marks") is not None]
            if any(type(mark) is not int or mark < 0 for mark in marks):
                raise ValueError("Invalid allocation")
            if (marks or draft["expectedMarks"] is not None) and sum(marks) != draft[
                "expectedMarks"
            ]:
                issues.append(f"{key} confirm page marks")
            items = [render_line(line) for line in draft["lines"]]
            tex = [t for t, _ in items]
            body = "".join(h for _, h in items)
            figures = {}
            for name in draft["figures"]:
                if not re.fullmatch(r"figure-\d+\.png", name):
                    raise ValueError("Unexpected figure reference")
                figures[name] = digest((path / name).read_bytes())
                body += f'<img src="{name}">'
                tex.append(r"\includegraphics[width=.5\linewidth]{" + name + "}")
            save(path / "content.tex", ("\n\n".join(tex) + "\n").encode())
            page = f"""<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../vendor/katex.min.css">
<style>@page{{size:A4;margin:0}}*{{box-sizing:border-box}}body{{margin:0;color:#112e48;font:12pt/1.36 Georgia}}
main{{width:210mm;padding:16mm}}p{{margin:0 0 2mm}}img{{max-width:50%}}</style>
<main>{body}</main><script src="../vendor/katex.min.js"></script><script>
for(const el of document.querySelectorAll('[data-math]'))katex.render(el.dataset.math,el,{{trust:false,maxExpand:500,maxSize:20}});
document.body.dataset.rendered='yes'</script>"""
            save(path / "index.html", page.encode())
            token = digest(
                page.encode()
                + json.dumps(figures, sort_keys=True).encode()
                + (vendor / "katex.min.js").read_bytes()
                + (vendor / "katex.min.css").read_bytes()
            )
            held = path / "render.json"
            out = path / "preview.pdf"
            if not (
                held.exists()
                and out.exists()
                and json.loads(held.read_text()) == [token, digest(out.read_bytes())]
            ):
                tab.goto((path / "index.html").as_uri())
                tab.evaluate("document.fonts.ready")
                if not tab.evaluate(
                    """document.body.dataset.rendered==='yes' &&
                  [...document.images].every(i=>i.naturalWidth>0) &&
                  document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth"""
                ):
                    raise ValueError(f"{key} invalid or overflowing maths or image")
                tab.pdf(path=str(out), prefer_css_page_size=True)
                save(held, [token, digest(out.read_bytes())])
            with pdf.open(out) as part:
                if len(part) != 1:
                    issues.append(f"{key} overflow")
                combined.insert_pdf(part)
            comparison.append(
                f'<h2>Page {number}</h2><section><img src="{key}/source.png"><iframe src="{key}/index.html"></iframe></section>'
            )
            bundle.append(
                dict(
                    page=number,
                    sourceImage=digest((path / "source.png").read_bytes()),
                    lines=draft["lines"],
                    figures=figures,
                    prompt=body,
                    latex=(path / "content.tex").read_text(),
                    expectedMarks=draft["expectedMarks"],
                )
            )
        browser.close()
    save(job / "preview.pdf", combined.tobytes())
    save(
        job / "compare.html",
        (
            '<!doctype html><meta charset="utf-8"><title>Luisa source review</title><style>body{font:16px system-ui;color:#112e48}section{display:flex;gap:12px}img{width:48%;object-fit:contain;align-self:start}iframe{width:52%;height:1125px;border:1px solid #cca85f}</style>'
            + "".join(comparison)
        ).encode(),
    )
    save(job / "warnings.json", issues)
    record = {**manifest, "pages": bundle}
    fingerprint = digest(json.dumps(record, sort_keys=True).encode())
    if approve:
        if issues:
            raise ValueError("Resolve warnings before approval")
        if approve != fingerprint:
            raise ValueError("Review the current comparison before approval")
        save(job / f"approved-{fingerprint}.json", record)
    print(
        json.dumps(
            dict(
                pages=len(bundle),
                warnings=len(issues),
                review=fingerprint,
                approved=bool(approve),
            )
        )
    )


if __name__ == "__main__":
    os.umask(0o077)
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("job", type=Path)
    ap.add_argument("--source", type=Path)
    ap.add_argument(
        "--kind",
        choices=[
            "booklet",
            "question",
            "official-scheme",
            "source-scheme",
            "worked-solution",
        ],
        default="question",
    )
    ap.add_argument("--rotate", type=int, choices=[0, 90, 180, 270], default=0)
    ap.add_argument("--approve")
    args = ap.parse_args()
    job = private(args.job)
    job.mkdir(parents=True, exist_ok=True)
    if args.source:
        ingest(args.source, job, args.kind, args.rotate)
    preview(job, args.approve)
