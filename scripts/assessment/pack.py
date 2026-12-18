"""Offline-only paper overlay, validation and conservative scan intake."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
import zipfile

import pymupdf as pdf
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from reportlab.graphics.barcode.code128 import Code128
from reportlab.pdfgen.canvas import Canvas
import zxingcpp

FONT = Path(__file__).resolve().parents[2] / "vendor/fonts/KaTeX_Main-Regular.ttf"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def outside(path):
    p = path.resolve()
    if any((parent / ".git").exists() for parent in [p, *p.parents]):
        raise ValueError("Use private storage outside any checkout")
    return p


def unique(rows):
    result = dict(rows)
    if len(rows) != len(result):
        raise ValueError("Duplicate JSON key")
    return result


def roster(source):
    rows = json.loads(outside(source).read_text(), object_pairs_hook=unique)
    if not isinstance(rows, dict) or not rows:
        raise ValueError("Supply a roster object")
    for number, name in rows.items():
        if (
            not re.fullmatch("[0-9]{5}", number)
            or not isinstance(name, str)
            or not name.strip()
            or not name.isprintable()
        ):
            raise ValueError("Expected a five digit text identifier and printable name")
    return rows


def symbol(number):
    stream = io.BytesIO()
    canvas = Canvas(stream, pagesize=(114, 24), invariant=True)
    code = Code128(number, barWidth=0.85, barHeight=22, humanReadable=False)
    if code.width > 114:
        raise ValueError("Barcode too wide")
    code.drawOn(canvas, (114 - code.width) / 2, 1)
    canvas.save()
    return pdf.open(stream=stream.getvalue(), filetype="pdf")


def raster(page, rect=None, dpi=144):
    px = page.get_pixmap(clip=rect, dpi=dpi, colorspace=pdf.csRGB, alpha=False)
    return Image.frombytes("RGB", (px.width, px.height), px.samples)


def decode(im):
    return [
        r.text
        for r in zxingcpp.read_barcodes(im, formats=zxingcpp.BarcodeFormat.Code128)
    ]


def verify(original, named, combined, boxes, name, number):
    if (named.mediabox, named.cropbox, named.rotation) != (
        original.mediabox,
        original.cropbox,
        original.rotation,
    ):
        raise ValueError("Changed page geometry")
    if original.number == 0 and name not in named.get_text():
        raise ValueError("Name cannot be read on cover")
    if decode(raster(named, boxes[-1], 300)) != [number]:
        raise ValueError("Cannot verify the school number")
    full_reads = [decode(raster(named, dpi=dpi)) for dpi in (200, 300)]
    if [number] not in full_reads or any(q and q != [number] for q in full_reads):
        raise ValueError("Ambiguous barcode on issued page")
    actual = raster(named)
    if ImageChops.difference(actual, raster(combined)).getbbox():
        raise ValueError("Pack differs from individual PDF")
    diff = ImageChops.difference(raster(original), actual)
    for box in boxes:
        ImageDraw.Draw(diff).rectangle(tuple(round(x * 2) for x in box), fill="black")
    if diff.getbbox():
        raise ValueError("Unexpected change outside approved areas")


def pack(
    blank,
    roster_path,
    dest,
    select=(),
    footer=(446, 801),
    baseline=(151, 61),
    scheme=None,
):
    rows = roster(roster_path)
    if len(set(select)) != len(select) or set(select) - rows.keys():
        raise ValueError("Invalid reprint selection")
    data = outside(blank).read_bytes()
    master = pdf.open(stream=data, filetype="pdf")
    if (
        not len(master)
        or master.is_form_pdf
        or master.needs_pass
        or master.get_sigflags() > 0
    ):
        raise ValueError("Supply a flat unsigned blank PDF")
    for page in master:
        if any(decode(raster(page, dpi=dpi)) for dpi in (200, 300)):
            raise ValueError("The blank already contains a Code 128 barcode")
    font = pdf.Font(fontfile=str(FONT))
    x, y = baseline
    left, top = footer
    foot = pdf.Rect(left, top, left + 114, top + 24)
    # Compare the entire name field, including the space after a shorter name.
    longest = max(
        font.text_length(value, fontsize=12)
        for key, value in rows.items()
        if not select or key in select
    )
    field = pdf.Rect(x - 2, y - 13, x + longest + 2, y + 3)
    target = outside(dest)
    if target.exists():
        raise ValueError("Choose a fresh private output folder")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        folder = Path(temp)
        manifest = dict(
            blank=sha(data),
            pages=len(master),
            copies=[],
            footer=list(foot),
            baseline=list(baseline),
            nameField=list(field),
        )
        combined = pdf.open()
        with zipfile.ZipFile(
            folder / "Individual_Papers.zip", "x", zipfile.ZIP_DEFLATED
        ) as archive:
            for number, name in rows.items():
                if select and number not in select:
                    continue
                if any(not font.has_glyph(ord(c)) for c in name):
                    raise ValueError("Name requires an alternative font")
                namebox = field
                doc = pdf.open(stream=data, filetype="pdf")
                code = symbol(number)
                for page in doc:
                    if page.rotation:
                        raise ValueError("Check rotated master before placement")
                    boxes = [foot] if page.number else [namebox, foot]
                    if namebox.intersects(foot):
                        raise ValueError("Overlapping fields")
                    for box in boxes:
                        if (
                            not page.rect.contains(box)
                            or min(c[0] for c in raster(page, box, 300).getextrema())
                            < 248
                        ):
                            raise ValueError(
                                f"No clear area on page {page.number+1}. Review preview and adjust placement."
                            )
                    if not page.number:
                        page.insert_text(
                            (x, y),
                            name,
                            fontfile=str(FONT),
                            fontname="LuisaName",
                            fontsize=12,
                        )
                    page.show_pdf_page(foot, code, 0)
                output = doc.tobytes(garbage=3, deflate=True)
                file = number + "_" + re.sub(r"[^\w.\-’\x27]", "_", name) + ".pdf"
                archive.writestr(file, output)
                combined.insert_pdf(doc)
                manifest["copies"].append(
                    dict(id=number, name=name, file=file, digest=sha(output))
                )
                doc.close()
                code.close()
        combined.save(folder / "Class_Pack.pdf", garbage=3, deflate=True)
        combined.close()
        with pdf.open(folder / "Class_Pack.pdf") as complete, zipfile.ZipFile(
            folder / "Individual_Papers.zip"
        ) as archive:
            if archive.namelist() != [r["file"] for r in manifest["copies"]] or len(
                complete
            ) != len(master) * len(manifest["copies"]):
                raise ValueError("Incomplete batch")
            for i, row in enumerate(manifest["copies"]):
                contents = archive.read(row["file"])
                if sha(contents) != row["digest"]:
                    raise ValueError("ZIP mismatch")
                with pdf.open(stream=contents, filetype="pdf") as doc:
                    if len(doc) != len(master):
                        raise ValueError("Page count changed")
                    width = font.text_length(row["name"], fontsize=12)
                    for j, page in enumerate(doc):
                        boxes = (
                            [foot]
                            if j
                            else [pdf.Rect(x - 2, y - 13, x + width + 2, y + 3), foot]
                        )
                        verify(
                            master[j],
                            page,
                            complete[i * len(master) + j],
                            boxes,
                            row["name"],
                            row["id"],
                        )
        if scheme:
            raw = outside(scheme).read_bytes()
            with pdf.open(stream=raw, filetype="pdf") as scheme_pdf:
                if not len(scheme_pdf):
                    raise ValueError("Empty scheme")
            (folder / "Scheme.pdf").write_bytes(raw)
            manifest["scheme"] = sha((folder / "Scheme.pdf").read_bytes())
            if manifest["scheme"] != sha(raw):
                raise ValueError("Scheme copy differs")
        manifest["classPack"] = sha((folder / "Class_Pack.pdf").read_bytes())
        manifest["indexDigest"] = sha(json.dumps(manifest, sort_keys=True).encode())
        (folder / "manifest.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False)
        )
        folder.rename(target)


def cover_matches(page, master, field, rotation):
    # A dense page cannot compensate for a missing or changed name. Check
    # both lost and extra strokes in the issued name field at scan resolution.
    expected = raster(master, dpi=200).convert("L")
    actual = (
        raster(page, dpi=200)
        .convert("L")
        .rotate(rotation, expand=True)
        .resize(expected.size)
    )
    bounds = tuple(round(v * 200 / 72) for v in field)
    a, b = expected.crop(bounds), actual.crop(bounds)
    for original, sample in ((a, b), (b, a)):
        dark = original.point(lambda v: 255 if v < 100 else 0)
        absent = sample.filter(ImageFilter.MinFilter(3)).point(
            lambda v: 255 if v > 185 else 0
        )
        if not dark.getbbox() or ImageChops.multiply(dark, absent).getbbox():
            return False
    return True


def intake(batch, scan, output):
    batch = outside(batch)
    record = json.loads((batch / "manifest.json").read_text(), object_pairs_hook=unique)
    fingerprint = record.pop("indexDigest", None)
    if (
        sha(json.dumps(record, sort_keys=True).encode()) != fingerprint
        or sha((batch / "Class_Pack.pdf").read_bytes()) != record["classPack"]
    ):
        raise ValueError("Batch or roster changed since issue")
    pages = record["pages"]
    expected = {
        (row["id"], n + 1): i * pages + n
        for i, row in enumerate(record["copies"])
        for n in range(pages)
    }
    matched = {}
    exceptions = []
    # A barcode identifies only the pupil. Require the printed page to match
    # one and only one master, including the cover name. Never guess by order.
    with pdf.open(batch / "Class_Pack.pdf") as master, pdf.open(
        outside(scan)
    ) as source:
        for idx, page in enumerate(source):
            reads = [decode(raster(page, dpi=dpi)) for dpi in (200, 300)]
            codes = set(code for attempt in reads for code in attempt)
            if any(len(attempt) > 1 for attempt in reads):
                codes.clear()
            codes = list(codes)
            if len(codes) != 1 or (codes[0], 1) not in expected:
                exceptions.append([idx + 1, "unknown or ambiguous identifier"])
                continue
            image = raster(page, dpi=96).convert("L")
            candidates = []
            for n in range(1, pages + 1):
                key = (codes[0], n)
                template = raster(master[expected[key]], dpi=96).convert("L")
                for angle in (0, 90, 180, 270):
                    sample = image.rotate(angle, expand=True)
                    if (
                        abs(
                            sample.width / sample.height
                            - template.width / template.height
                        )
                        > 0.01
                    ):
                        continue
                    sample = sample.resize(template.size)
                    # Ink added by a pupil is allowed, lost print is not.
                    mask = template.point(lambda v: 255 if v < 140 else 0)
                    ImageDraw.Draw(mask).rectangle(
                        tuple(round(x * 96 / 72) for x in record["footer"]), fill=0
                    )
                    ink = mask.histogram()[255]
                    missing = ImageChops.multiply(
                        mask,
                        sample.filter(ImageFilter.MinFilter(3)).point(
                            lambda v: 255 if v > 190 else 0
                        ),
                    ).histogram()[255]
                    if ink and missing / ink < 0.008:
                        candidates.append((key, angle))
            if len(candidates) != 1:
                exceptions.append([idx + 1, "verify master and page manually"])
                continue
            key, angle = candidates[0]
            if key[1] == 1 and not cover_matches(
                page, master[expected[key]], record["nameField"], angle
            ):
                exceptions.append([idx + 1, "cover name and barcode require review"])
                continue
            if key in matched:
                exceptions.append([idx + 1, "duplicate page"])
            else:
                matched[key] = dict(source=idx + 1, rotate=angle)
    for key in expected.keys() - matched.keys():
        exceptions.append([list(key), "missing page"])
    result = dict(
        paper=record["blank"],
        scan=sha(outside(scan).read_bytes()),
        pages=[dict(id=k[0], page=k[1], **v) for k, v in matched.items()],
        exceptions=exceptions,
    )
    with outside(output).open("x") as file:
        json.dump(result, file, indent=2)
    if exceptions:
        raise ValueError("Scan needs private review. See exception list.")


if __name__ == "__main__":
    os.umask(0o077)
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_subparsers(required=True, dest="mode")
    make = modes.add_parser("pack")
    for key in ("blank", "roster", "output"):
        make.add_argument(key, type=Path)
    make.add_argument("--only", nargs="+", default=[])
    make.add_argument("--footer", nargs=2, type=float, default=[446, 801])
    make.add_argument("--baseline", nargs=2, type=float, default=[151, 61])
    make.add_argument("--scheme", type=Path)
    check = modes.add_parser("scan")
    for key in ("batch", "scan", "output"):
        check.add_argument(key, type=Path)
    a = cli.parse_args()
    if a.mode == "pack":
        pack(a.blank, a.roster, a.output, a.only, a.footer, a.baseline, a.scheme)
    else:
        intake(a.batch, a.scan, a.output)
