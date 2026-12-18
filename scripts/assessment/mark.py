"""Offline scheme-driven proposals, evidence review and signed assessment reports."""

import argparse
from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP
import json
import os
from pathlib import Path
import sqlite3
import sys
import tempfile

import pymupdf as pdf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack import outside, unique, sha, intake, raster, decode


def load(path):
    return json.loads(outside(path).read_text(), object_pairs_hook=unique)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fingerprint(value):
    return sha(json.dumps(value, sort_keys=True, ensure_ascii=False).encode())


def percentage(n, d):
    return (
        str((Decimal(n * 100) / d).quantize(Decimal("1"), rounding=ROUND_HALF_UP)) + "%"
    )


def validate(scheme, batch, manifest):
    require(scheme["paper"] == manifest["blank"], "Paper revision mismatch")
    require(
        scheme["source"]
        == manifest["scheme"]
        == sha((batch / "Scheme.pdf").read_bytes()),
        "Wrong scheme",
    )
    seen = set()
    parts = set()
    with pdf.open(batch / "Scheme.pdf") as source:
        for part in scheme["parts"]:
            require(
                isinstance(part["id"], str)
                and part["id"].strip()
                and part["id"] not in parts
                and part["skill"].strip(),
                "Invalid or repeated part",
            )
            parts.add(part["id"])
            require(
                type(part["question"]) is int and part["question"] > 0, "Bad question"
            )
            require(
                type(part["maximum"]) is int
                and 0 < len(part["steps"]) == part["maximum"],
                "Allocate each step exactly one mark",
            )
            for step in part["steps"]:
                require(
                    isinstance(step["id"], str)
                    and step["id"].strip()
                    and step["id"] not in seen,
                    "Duplicate criterion",
                )
                require(
                    type(step["sourcePage"]) is int
                    and 1 <= step["sourcePage"] <= len(source)
                    and step["rule"].strip()
                    and step["code"].strip(),
                    "Missing scheme reference",
                )
                require(
                    isinstance(step.get("requires", []), list)
                    and set(step.get("requires", [])) <= seen,
                    "Unknown or forward dependency",
                )
                choices = step.get("accept", [])
                require(
                    isinstance(choices, list)
                    and all(isinstance(c, str) and c.strip() for c in choices),
                    "Invalid alternatives",
                )
                seen.add(step["id"])
    require(
        type(scheme["maximum"]) is int and len(seen) == scheme["maximum"] > 0,
        "Wrong total",
    )
    return seen


def assess(scheme, work, criteria, pages):
    require(set(work["responses"]) == criteria, "Missing or unrelated response")
    earned = {}
    rows = []
    for part in scheme["parts"]:
        for step in part["steps"]:
            identity = step["id"]
            r = work["responses"][identity]
            require(
                type(r["page"]) is int
                and 1 <= r["page"] <= pages
                and r["evidence"].strip(),
                "Missing page reference or evidence",
            )
            require(
                r["state"] in ["attempt", "verified blank", "uncertain"],
                "Missing response needs review",
            )
            allowed = all(earned[d] == 1 for d in step.get("requires", []))
            answer = r.get("transcription", "").strip()
            require(
                r["state"] != "verified blank" or not answer,
                "Reconcile transcription before marking a blank",
            )
            require(
                r["state"] != "uncertain" or r.get("decision") != 0,
                "Check the original and resolve uncertainty before withholding credit",
            )
            # Never infer a deduction from an unmatched expression, handwriting or a faint scan.
            proposed = None
            if r["state"] == "verified blank":
                proposed = 0
            elif (
                allowed and r["state"] == "attempt" and answer in step.get("accept", [])
            ):
                proposed = 1
            override = r.get("decision")
            if override is not None:
                require(
                    type(override) is int
                    and override in (0, 1)
                    and r.get("reason", "").strip(),
                    "Explain each moderation",
                )
                require(
                    override == 0 or allowed, "Resolve dependent marks in scheme order"
                )
                require(
                    override == 0 or r["state"] != "verified blank",
                    "Resolve the blank first",
                )
            award = proposed if override is None else override
            earned[identity] = award
            rows.append(
                dict(
                    part=part["id"],
                    question=part["question"],
                    criterion=identity,
                    code=step["code"],
                    rule=step["rule"],
                    sourcePage=step["sourcePage"],
                    proposed=proposed,
                    credit=award,
                    work=r,
                )
            )
    return rows


def calibrate(results, reference):
    require(results.keys() == reference.keys(), "Check calibration roster")
    mismatches = []
    for identity, rows in results.items():
        expected = reference[identity]
        require(
            set(expected) == {r["criterion"] for r in rows}, "Incomplete calibration"
        )
        for row in rows:
            criterion = row["criterion"]
            teacher = expected[criterion]
            require(
                type(teacher) is int and teacher in (0, 1), "Invalid reference award"
            )
            if row["proposed"] != teacher or row["credit"] != teacher:
                mismatches.append(
                    dict(
                        id=identity,
                        criterion=criterion,
                        teacher=teacher,
                        proposal=row["proposed"],
                        agreed=row["credit"],
                        unresolved=row["credit"] != teacher,
                    )
                )
    return mismatches


def review(batch, scan, scheme, work):
    batch = outside(batch)
    manifest = load(batch / "manifest.json")
    require(manifest["copies"] and manifest["pages"] > 0, "Empty batch")
    ids = [c["id"] for c in manifest["copies"]]
    require(
        len(set(ids)) == len(ids)
        and all(len(i) == 5 and i.isascii() and i.isdigit() for i in ids),
        "Invalid roster",
    )
    require(
        set(ids) == set(work["scripts"]),
        "Check all candidates and absences before marking",
    )
    criteria = validate(scheme, batch, manifest)
    with tempfile.TemporaryDirectory(dir=batch.parent) as folder:
        index = Path(folder) / "pages.json"
        intake(batch, scan, index)
        mapped = load(index)
    require(
        len(mapped["pages"]) == len(ids) * manifest["pages"]
        and not mapped["exceptions"],
        "Unresolved scan",
    )
    results = {
        i: assess(scheme, work["scripts"][i], criteria, manifest["pages"]) for i in ids
    }
    evidence = dict(
        manifest=manifest, index=mapped, scheme=scheme, work=work, awards=results
    )
    if "teacherReference" in work:
        evidence["calibration"] = calibrate(results, work["teacherReference"])
    return evidence


def ink(page, position, label, font=None):
    x, y = position
    face = "Teacher" if font else "helv"
    metrics = pdf.Font(fontfile=str(font)) if font else pdf.Font("helv")
    require(
        all(metrics.has_glyph(ord(c)) and (font or ord(c) < 256) for c in label),
        "Use a font covering the correction characters",
    )
    width = metrics.text_length(label, fontsize=10)
    box = pdf.Rect(
        x - 1, y - 10 * metrics.ascender, x + width + 1, y - 10 * metrics.descender
    )
    require(page.rect.contains(box), "Annotation outside the paper")
    require(
        min(c[0] for c in raster(page, box).getextrema()) > 220,
        "Move annotation clear of existing ink",
    )
    page.insert_text(
        (x, y),
        label,
        fontsize=10,
        color=(0.8, 0, 0),
        fontname=face,
        fontfile=str(font) if font else None,
    )


def allocations(doc, rows, layout, font):
    # Coordinates refer to the original printed allocation. Only the
    # specified brackets and printed maximum may receive overlaid ink.
    red = (0.8, 0, 0)
    covered = set()
    totals = set()
    for spot in layout:
        n = spot["page"]
        require(type(n) is int and 1 <= n <= len(doc), "Unknown allocation page")
        page = doc[n - 1]
        x, y = spot["centre"]
        require(
            page.rect.contains(pdf.Rect(x - 10, y - 10, x + 10, y + 10)),
            "Allocation outside page",
        )
        if "parts" in spot:
            parts = spot["parts"]
            require(
                isinstance(parts, list)
                and parts
                and len(set(parts)) == len(parts)
                and not covered.intersection(parts),
                "Overlapping allocations",
            )
            group = [r for r in rows if r["part"] in parts]
            require(
                set(parts) == {r["part"] for r in group}
                and len({r["question"] for r in group}) == 1,
                "Wrong printed part group",
            )
            covered.update(parts)
        else:
            question = spot["question"]
            require(
                type(question) is int and question not in totals,
                "Duplicate question total",
            )
            totals.add(question)
            group = [r for r in rows if r["question"] == question]
        require(
            type(spot["maximum"]) is int and group and len(group) == spot["maximum"],
            "Check printed maximum against scheme",
        )
        score = sum(r["credit"] for r in group)
        if score == len(group):
            if "parts" in spot:
                page.draw_polyline(
                    [(x - 6, y), (x - 2, y + 4), (x + 7, y - 6)], color=red, width=1.25
                )
            else:
                page.draw_circle((x, y), 9, color=red, width=1.25)
        else:
            for direction in (-1, 1):
                page.draw_line(
                    (x - 5, y - 5 * direction),
                    (x + 5, y + 5 * direction),
                    color=red,
                    width=1.1,
                )
            if "parts" in spot:
                ink(page, (x + 11, y + 3), str(score), font)
            else:
                area = pdf.Rect(x - 11, y + 9, x + 11, y + 31)
                require(
                    page.rect.contains(area)
                    and min(v[0] for v in raster(page, area).getextrema()) > 220,
                    "Leave clear space for the question score",
                )
                ink(page, (x - 3 * len(str(score)), y + 23), str(score), font)
                page.draw_circle((x, y + 20), 10, color=red, width=1.25)
    if layout:
        require(
            totals == {r["question"] for r in rows}
            and covered == {r["part"] for r in rows},
            "Incomplete printed part or question map",
        )


def marked(scan, report, identity, folder, font):
    pages = sorted(
        (p for p in report["index"]["pages"] if p["id"] == identity),
        key=lambda p: p["page"],
    )
    rows = report["awards"][identity]
    script = report["work"]["scripts"][identity]
    out = pdf.open()
    for loc in pages:
        raw = scan[loc["source"] - 1]
        # A cropped source can still contain the other half of a shared scan.
        # Copy only visible upright pixels into a new document, never PDF objects.
        rotation = raw.rotation
        try:
            raw.set_rotation((rotation - loc["rotate"]) % 360)
            view = raw.rect
            visible = raw.get_pixmap(dpi=300, alpha=False, colorspace=pdf.csRGB)
        finally:
            raw.set_rotation(rotation)
        page = out.new_page(width=view.width, height=view.height)
        page.insert_image(
            page.rect, stream=visible.tobytes("png"), keep_proportion=False
        )
        del visible
        reads = [decode(raster(page, dpi=d)) for d in (200, 300)]
        require(
            [identity] in reads and all(not r or r == [identity] for r in reads),
            "Barcode mismatch",
        )
    total = sum(row["credit"] for row in rows)
    breakdown = Counter()
    maxima = Counter()
    for row in rows:
        w = row["work"]
        breakdown[row["question"]] += row["credit"]
        maxima[row["question"]] += 1
        label = row["code"] if row["credit"] else "x " + w.get("correction", "").strip()
        require(
            row["credit"] or label.strip() != "x", "Supply a correction for a deduction"
        )
        ink(out[w["page"] - 1], w["at"], label, font)
    ink(out[0], script["scoreAt"], f"{total}    {percentage(total,len(rows))}", font)
    ink(
        out[0],
        script["summaryAt"],
        "   ".join(f"Q{q}  {breakdown[q]}/{maxima[q]}" for q in maxima),
        font,
    )
    allocations(
        out,
        rows,
        script.get("allocations", report["scheme"].get("allocations", [])),
        font,
    )
    out.save(folder / (identity + ".pdf"), deflate=True, garbage=4)
    out.close()


def database(path, report, schema):
    # SQL is supplied by the trusted installed standard, never from a submission.
    scheme = report["scheme"]
    work = report["work"]
    sitting = work["sitting"]
    db = sqlite3.connect(path)
    try:
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript(schema)
        db.execute(
            "INSERT INTO sittings VALUES (?,?,?,?,?,?,?,?)",
            (
                sitting,
                work["class"],
                work["date"],
                work["subject"],
                work["revision"],
                scheme["paper"],
                scheme["source"],
                report["index"]["scan"],
            ),
        )
        for part in scheme["parts"]:
            db.execute(
                "INSERT INTO parts VALUES (?,?,?,?,?,?)",
                (
                    sitting,
                    part["id"],
                    part["question"],
                    part["skill"],
                    part["maximum"],
                    json.dumps(part["steps"]),
                ),
            )
        for candidate in report["manifest"]["copies"]:
            identity = candidate["id"]
            rows = report["awards"][identity]
            pupil = work["scripts"][identity]
            start = min(
                p["source"] for p in report["index"]["pages"] if p["id"] == identity
            )
            total = sum(r["credit"] for r in rows)
            db.execute(
                "INSERT INTO scripts VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    sitting,
                    identity,
                    candidate["name"],
                    identity + ".pdf",
                    start,
                    total,
                    len(rows),
                    pupil["strengths"],
                    pupil["practice"],
                    pupil["review"],
                    "Teacher confirmed",
                ),
            )
            for part in scheme["parts"]:
                items = [r for r in rows if r["part"] == part["id"]]
                db.execute(
                    "INSERT INTO results VALUES (?,?,?,?,?)",
                    (
                        sitting,
                        identity,
                        part["id"],
                        sum(x["credit"] for x in items),
                        json.dumps(items),
                    ),
                )
                for k, item in enumerate(items, 1):
                    w = item["work"]
                    db.execute(
                        "INSERT INTO criteria VALUES (?,?,?,?,?,?,?,?)",
                        (
                            sitting,
                            identity,
                            part["id"],
                            k,
                            item["code"],
                            item["credit"],
                            w["page"],
                            w["at"][1],
                        ),
                    )
                    if not item["credit"]:
                        db.execute(
                            "INSERT INTO feedback VALUES (?,?,?,?,?,?)",
                            (
                                sitting,
                                identity,
                                part["question"],
                                w["page"],
                                w["at"][1],
                                w["correction"],
                            ),
                        )
        require(
            not db.execute("PRAGMA foreign_key_check").fetchall(),
            "Database relationships failed",
        )
        require(
            not db.execute(
                "SELECT school_number FROM scripts s WHERE score != (SELECT sum(credit) FROM criteria c WHERE c.school_number=s.school_number) OR score != (SELECT sum(awarded) FROM results r WHERE r.school_number=s.school_number)"
            ).fetchall(),
            "Inconsistent assessment",
        )
        db.commit()
    finally:
        db.close()


def publish(evidence, scan, dest, schema, signature, font=None):
    require(signature == fingerprint(evidence), "Review digest changed")
    require(
        not any(item["unresolved"] for item in evidence.get("calibration", [])),
        "Reconcile differences with the independent marking first",
    )
    require(
        evidence["work"].get("verifiedIdentity") is True
        and evidence["work"].get("verifiedScheme") == fingerprint(evidence["scheme"]),
        "Confirm identity and scheme first",
    )
    require(
        all(
            r["credit"] is not None
            for rows in evidence["awards"].values()
            for r in rows
        ),
        "Open decisions",
    )
    require(
        sha(outside(scan).read_bytes()) == evidence["index"]["scan"], "Scan changed"
    )
    dest = outside(dest)
    require(not dest.exists(), "Preserve previous results, choose a fresh folder")
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        root = Path(temp)
        marks = root / "02 Marked"
        results = root / "03 Results"
        audit = root / "04 Handoff"
        for p in [marks, results, audit]:
            p.mkdir()
        with pdf.open(scan) as original:
            for identity in evidence["awards"]:
                marked(original, evidence, identity, marks, font)
        database(results / "Results.sqlite", evidence, schema)
        from results import workbook

        workbook(results / "Results.xlsx", evidence)
        (audit / "audit.json").write_text(
            json.dumps(dict(signature=signature, review=evidence), indent=2)
        )
        root.rename(dest)


def comparison(evidence, scan, batch, output):
    from html import escape
    import base64

    output = outside(output)
    parts = [
        '<!doctype html><meta charset="utf-8"><title>Marking review</title>',
        "<style>body{font:17px system-ui;color:#14324b;margin:2rem}h2{border-bottom:2px solid #bc924b}details{padding:1rem;border-bottom:1px solid #ddd}summary{cursor:pointer}section{display:flex;gap:2%}article{width:49%}img{width:100%}</style>",
        "<h1>Provisional marking review</h1><p>Check the full response and scheme before confirming each judgement.</p>",
    ]

    def image(page):
        png = page.get_pixmap(dpi=125).tobytes("png")
        return (
            '<img loading="lazy" alt="Original page" src="data:image/png;base64,'
            + base64.b64encode(png).decode()
            + '">'
        )

    with pdf.open(scan) as source, pdf.open(batch / "Scheme.pdf") as scheme:
        index = {(p["id"], p["page"]): p for p in evidence["index"]["pages"]}
        for candidate in evidence["manifest"]["copies"]:
            number = candidate["id"]
            parts.append(
                "<h2>" + escape(candidate["name"]) + " · " + escape(number) + "</h2>"
            )
            groups = defaultdict(list)
            for row in evidence["awards"][number]:
                groups[row["work"]["page"], row["sourcePage"]].append(row)
            for (page, ref), rows in groups.items():
                loc = index[number, page]
                parts.append(
                    f'<details><summary>Paper page {page} · scan {loc["source"]} · scheme page {ref}</summary>'
                )
                for r in rows:
                    status = (
                        "Review required"
                        if r["credit"] is None
                        else str(r["credit"]) + " / 1"
                    )
                    parts.append(
                        "<p><b>"
                        + escape(str(r["part"]) + " · " + r["code"] + " · " + status)
                        + "</b> "
                        + escape(r["rule"])
                        + "<br>"
                        + escape(r["work"]["evidence"])
                        + "<br>"
                        + escape(r["work"]["state"])
                        + " · "
                        + escape(r["work"].get("transcription", ""))
                        + "<br>"
                        + escape(r["work"].get("reason", ""))
                        + " "
                        + escape(r["work"].get("correction", ""))
                        + "</p>"
                    )
                submitted = source[loc["source"] - 1]
                original = submitted.rotation
                submitted.set_rotation((original - loc["rotate"]) % 360)
                parts.append(
                    "<section><article>"
                    + image(submitted)
                    + "</article><article>"
                    + image(scheme[ref - 1])
                    + "</article></section></details>"
                )
                submitted.set_rotation(original)
    with output.open("x") as file:
        file.write("".join(parts))


if __name__ == "__main__":
    os.umask(0o077)
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ["batch", "scan", "scheme", "work", "output"]:
        cli.add_argument(arg, type=Path)
    cli.add_argument("--comparison", type=Path)
    cli.add_argument("--teacher-signoff")
    cli.add_argument("--font", type=Path)
    cli.add_argument("--standard", type=Path)
    args = cli.parse_args()
    evidence = review(args.batch, args.scan, load(args.scheme), load(args.work))
    if args.comparison:
        comparison(evidence, args.scan, args.batch, args.comparison)
    if args.teacher_signoff:
        require(args.standard is not None, "Supply the installed results schema")
        publish(
            evidence,
            args.scan,
            args.output,
            outside(args.standard).read_text(),
            args.teacher_signoff,
            outside(args.font) if args.font else None,
        )
    else:
        with outside(args.output).open("x") as file:
            json.dump(evidence, file, indent=2)
        print(
            json.dumps(
                dict(
                    scheme=fingerprint(evidence["scheme"]),
                    review=fingerprint(evidence),
                    pending=sum(
                        r["credit"] is None
                        for rows in evidence["awards"].values()
                        for r in rows
                    ),
                )
            )
        )
