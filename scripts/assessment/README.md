# Offline assessment preparation

Use a separate Python 3.13 virtual environment. Install the versions in
`requirements-offline.txt` once, then disconnect. These scripts run outside
the website. Use only approved private storage for jobs, rosters, test papers,
output files and scans. Never commit them or expose the output folder to a server.

Start with a clean, flat, unsigned teacher export and a JSON object in printing order.
Keys are five digits stored as strings. Values contain the preferred name and
full surname. A synthetic entry would be `{"00001":"LUISA TEST"}`.
Verify the sitting, scheme and roster before creating copies.

```sh
python -I scripts/assessment/check_pack.py
python -I scripts/assessment/pack.py pack "$BLANK" "$ROSTER" "$BATCH" --scheme "$SCHEME"
python -I scripts/assessment/pack.py pack "$BLANK" "$ROSTER" "$REPRINT" --only 00001
python -I scripts/assessment/pack.py scan "$BATCH" "$SCAN" "$INTAKE"
```

Use a fresh destination for each issue or reprint. The initial placement matches
the established teacher template. Use `--baseline X Y` for the name on the cover
and `--footer X Y` for the upper left of the 114 by 24 point Code 128 symbol
on each page. Coordinates are in points from the top left. A collision or a
rotated master stops the job. Inspect a clear alternative area in the master,
or request a new blank with space reserved. No automatic scaling.

Check Class_Pack.pdf visually before using Individual_Papers.zip. Each PDF in
the ZIP is a separate print job. The combined file is for checking only.
The manifest preserves the original order, individual digests and scheme reference.
Keep the returned manifest, ZIP and separate scheme with the sitting.

Scan single pages at a time or use a de-imposed PDF. The code identifies only
the pupil. The intake matches the printed layer against the selected batch,
tries rotations and rejects missing pages, conflicting identifiers, unreadable
codes or nonunique matches. Check the names on the covers, revision, page
numbers and all exceptions against the originals. Identical or very similar
masters can require manual review. Never infer an identity from page order.
A successful synthetic check does not qualify a physical scanner or printer.

Use an unbarcoded master. Both the barcode area and full page are checked.
A missing or altered cover name requires manual review, even if the barcode
is clear. Confirm duplicate names and every uncertain match against the roster.

## Provisional marking and moderation

This is a local, teacher-operated workflow. Keep the signed version separate
from provisional work. The CLI does not send reports, post grades or train on
submissions. Install the optional offline dependencies and use the approved
local results schema. Run the synthetic end-to-end test first.

```sh
python -I scripts/assessment/check_mark.py --standard "$STANDARD"
python -I scripts/assessment/mark.py "$BATCH" "$SCAN" "$RUBRIC" "$WORK" "$DRAFT" --comparison "$REVIEW_HTML"
python -I scripts/assessment/mark.py "$BATCH" "$SCAN" "$RUBRIC" "$WORK" "$NEW_FOLDER" --standard "$STANDARD" --teacher-signoff "$REVIEW_DIGEST"
```

The test module contains a complete fictional scheme and work record. Only
use the trusted installed SQL standard, never a file extracted from a scan.
Use the paper and scheme hashes from the batch manifest. Transcribe the
scheme, including handwritten corrections, with one criterion for each
available mark. Include a unique ID, code, rule, scheme page, accepted
alternatives and any prerequisite IDs. List dependencies in marking order.
Use distinct part IDs, question numbers, skill labels and part maxima.

Supply reviewed work by school number. Record each response state as
`attempt`, `verified blank` or `uncertain`, with a page, evidence, reviewed
transcription, and an annotation position in unrotated page points.
Explain all overrides using decision and reason. Supply a short correction
for any deduction. Supply scoreAt and summaryAt on each cover, plus strengths,
practice and review. Use a complete verified roster for the sitting.

The comparison shows the original scan and the relevant scheme alongside
the evidence. Confirm the correct name, printed page numbers, every step
and the original handwriting. This workflow only proposes an award for a
matched transcription with satisfied dependencies. It leaves unmatched
methods, follow-through or uncertain readings for a teacher. Resolve valid
alternatives in the pupil's favour. Verify a blank visually before entering
that state. A missing page blocks reporting. Keep evidence for concessions.

After checking the scheme, enter the scheme digest in verifiedScheme and
set verifiedIdentity to true only after checking the complete intake.
Run again to a fresh draft and check all results. Only the teacher may
use the resulting review digest as sign-off. A change in evidence requires
a fresh review. Optional --font accepts an approved local handwriting font
for red annotations. It does not infer a font from a photograph. Inspect
all pages and correction placement before releasing anything to pupils.

Each output uses a fresh directory with annotated copies, a private results
database, a five-sheet workbook and an audit record. Rebuild from the original
scan after any moderation, retaining the previous issue. Do not rely on an
isolated spreadsheet edit. Calibrate with a teacher-approved redacted sample
and the intended handwriting before classroom use.

### Printed mark locations

Where a paper has brackets and printed question totals, supply allocations
in the scheme, with a per-script replacement if a scan is offset. Use a list
of entries. For a bracket give parts, page, centre and maximum. For a question
total give question, page, centre and maximum. Each centre is an x and y pair
in upright page points. Group parts only when they share a printed allocation.
Once mapped, the list must cover every part exactly once and every question.
Check the positioning of all bracket ticks, crosses, circles and earned marks
on the rendered copy. Leave the map empty only for unlabelled papers.

The class percentage uses the combined raw score and available marks. Decisions
with uncertain evidence stay open unless a teacher awards credit. Refer to
the original script and resolve the uncertainty before withholding a mark.

### Private calibration

For a teacher-marked redacted sample, add the optional field teacherReference
to the work JSON. Map each synthetic school number to every criterion ID and
the teacher's independent 0 or 1. Inspect calibration in the draft for differences
including equal totals awarded for different reasons. Resolve discrepancies by
checking the original, recording justified decisions and repeating draft review.
A difference in the agreed awards blocks sign-off. Retain the independent
reference in the private record and never adjust it to match an automatic score.
