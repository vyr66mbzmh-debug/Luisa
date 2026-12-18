"""Private export adapter for the five-sheet results format."""

from collections import defaultdict
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter


def workbook(path, evidence):
    book = Workbook()
    book.remove(book.active)
    parts = evidence["scheme"]["parts"]
    questions = list(dict.fromkeys(p["question"] for p in parts))
    navy = "12324B"
    rows = evidence["awards"]
    pupils = evidence["manifest"]["copies"]
    metadata = evidence["work"]

    def append(sheet, fields, formulas=()):
        index = sheet.max_row + 1
        for j, item in enumerate(fields, 1):
            cell = sheet.cell(index, j, item)
            if isinstance(item, str) and j not in formulas:
                cell.data_type = "s"
            cell.alignment = Alignment(wrap_text=True, vertical="center")
            if j in formulas and item.startswith("=IF"):
                cell.number_format = "0%"
        sheet.row_dimensions[index].height = 38
        return index

    def tab(name, labels, header):
        ws = book.create_sheet(name)
        ws.sheet_view.showGridLines = False
        ws.freeze_panes = f"C{header+1}"
        ws["B1"] = name
        ws["B1"].font = Font(name="Calibri", bold=True, size=16, color=navy)
        if header > 3:
            append(ws, ["", metadata["class"], metadata["date"], metadata["subject"]])
        for col, label in enumerate(labels, 1):
            cell = ws.cell(header, col, label)
            cell.data_type = "s"
            cell.font = Font(name="Calibri", bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor=navy)
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            ws.column_dimensions[get_column_letter(col)].width = (
                42
                if label
                in {
                    "Pupil",
                    "Strengths",
                    "Practice",
                    "Review",
                    "Evidence",
                    "Skill",
                    "Reason",
                }
                else max(13, len(label) + 4)
            )
        ws.row_dimensions[header].height = 31
        return ws

    results = tab(
        "Results",
        [
            "School number",
            "Pupil",
            *[f"Q{q}" for q in questions],
            "Total",
            "Score",
            "Strengths",
            "Practice",
        ],
        6,
    )
    detail = tab("Parts", ["School number", "Pupil", *[p["id"] for p in parts]], 6)
    skills = tab(
        "Skills", ["Part", "Skill", "Maximum", "Awarded", "Available", "Score"], 6
    )
    proof = tab(
        "Evidence",
        [
            "School number",
            "Part",
            "Criterion",
            "Page",
            "Evidence",
            "Awarded",
            "Response",
            "Scheme page",
        ],
        3,
    )
    review = tab(
        "Review",
        [
            "School number",
            "Pupil",
            "Review",
            "Criterion",
            "Proposed",
            "Decision",
            "Reason",
        ],
        3,
    )
    for p in pupils:
        student = p["id"]
        script = metadata["scripts"][student]
        credits = defaultdict(int)
        for r in rows[student]:
            line = r["work"]
            credits[r["part"]] += r["credit"]
            append(
                proof,
                [
                    student,
                    r["part"],
                    r["code"],
                    line["page"],
                    line["evidence"],
                    r["credit"],
                    line["state"],
                    r["sourcePage"],
                ],
            )
            append(
                review,
                [
                    student,
                    p["name"],
                    script["review"],
                    r["criterion"],
                    r["proposed"],
                    r["credit"],
                    line.get("reason", ""),
                ],
            )
        n = append(
            detail, [student, p["name"], *[credits[part["id"]] for part in parts]]
        )
        qtotals = [
            "="
            + "+".join(
                f"Parts!{get_column_letter(i+3)}{n}"
                for i, part in enumerate(parts)
                if part["question"] == q
            )
            for q in questions
        ]
        col = 3 + len(questions)
        total = f"=SUM(C{n}:{get_column_letter(col-1)}{n})"
        possible = f"SUM(Skills!$C$7:$C${6+len(parts)})"
        ratio = f'=IF({possible}>0,{get_column_letter(col)}{n}/{possible},"")'
        append(
            results,
            [
                student,
                p["name"],
                *qtotals,
                total,
                ratio,
                script["strengths"],
                script["practice"],
            ],
            range(3, col + 2),
        )
    for i, p in enumerate(parts):
        col = get_column_letter(i + 3)
        n = i + 7
        append(
            skills,
            [
                p["id"],
                p["skill"],
                p["maximum"],
                f"=SUM(Parts!{col}7:{col}{6+len(pupils)})",
                f"=C{n}*COUNTA(Parts!$A$7:$A${len(pupils)+6})",
                f'=IF(E{n}>0,D{n}/E{n},"")',
            ],
            [4, 5, 6],
        )
    end = 6 + len(pupils)
    col = 3 + len(questions)
    total_col = get_column_letter(col)
    append(
        results,
        [
            "",
            "Class average",
            *[
                f"=AVERAGE({get_column_letter(c)}7:{get_column_letter(c)}{end})"
                for c in range(3, col + 1)
            ],
            f'=IF({possible}>0,SUM({total_col}7:{total_col}{end})/({possible}*{len(pupils)}),"")',
        ],
        range(3, col + 2),
    )
    book.save(path)
    saved = load_workbook(path)
    try:
        for j, p in enumerate(pupils, 7):
            expected = sum(row["credit"] for row in rows[p["id"]])
            actual = sum(c.value for c in saved["Parts"][j][2 : 2 + len(parts)])
            if actual != expected or saved["Results"].cell(j, 1).value != p["id"]:
                raise ValueError("Workbook does not match the assessment")
    finally:
        saved.close()
