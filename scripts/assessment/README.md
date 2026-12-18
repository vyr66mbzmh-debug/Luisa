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
