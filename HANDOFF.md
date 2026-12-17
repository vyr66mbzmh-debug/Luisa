# Current Luisa handoff

<!-- LUISA-REPORT-HANDOFF v1.32 -->
## Luisa v1.32 handoff

Changing class resets the exam year to L6 or U6. Changing topics suggests a fresh title. You can edit either field afterwards.

Saved paper summaries show the class or classes selected when you opened the print preview.

In Questions and Papers, select a class to see how many pupils have viewed each full solution independently. On Cloudflare, connect class counts through ADA.

Teachers can open Analytics for a class summary and expand a pupil to see questions by topic and date. Pupil details stay on ADA.

See [issue #271](https://github.com/vyr66mbzmh-debug/Luisa/issues/271) for verification and deployment evidence. Token counts unavailable.
<!-- END LUISA-RELEASE-BLOCK -->

## Projectiles corrections for v1.33 (#273)

P133-07 pending. At 1366 × 768 the introductory text starts 44, 28, 23 and 24 pixels to the right of the (b) label on slides 24, 27, 28 and 29 respectively. The source has no paragraph reset after (a), so formatSubparts treats the introductions as continuations. Mark the preambles explicitly. In both PDFs on page 15 the first words of the slide 29 condition run together in maths italics. The local viewer renders the words as prose. Keep AB and its equality inside the maths expression. Inspect the corresponding panels on PDF pages 12, 14 and 15. Preserve issued pupil copies. The v1.16 review evidence covers interactions and geometry but does not demonstrate these contextual checks.

## Brave offline warning for v1.33 (#273)

P133-06 is open. The exact reported message comes from the ADA offline worker catch block in student_server/room-sw.js. It groups quota and disk errors together. The failing operation is unknown. Reproduce in Brave and verify recovery without losing verified downloads.

## Difficulty draft for v1.33 (#273)

Owner clarification. Visible difficulty words belong only in Build a paper. Elsewhere show chillies alone with accessible labels. Retire Unclassified after complete coverage and legacy filter checks. The draft flags 406 questions for targeted review. No runtime changes.

P133-01 through P133-04 are recorded on codex/difficulty-133. The offline draft covers 8,355 distinct ungraded questions in one pass. It omits the duplicate skill alias and preserves existing grades. No release or runtime change. v1.32 remains live.

Run `python3 scripts/difficulty_draft.py ratings.csv` outside the publication process, with a private output path. The 2,209 Practice items use exam flags and whole-question marks. The six-mark proposals split into 137 Medium and 77 Difficult. Check the unflagged eight-mark question in Pure Year 1 section 10.6 Q8. The 6,146 skill estimates still require moderation, especially diagram-only solutions, compressed answers and the upper threshold. Their reasoning and solution-length indicators are provisional. Totals across the draft are 1,697 Easy, 4,118 Medium, 2,536 Difficult and four Very difficult.

Checks passed for coverage, uniqueness, mark brackets, protected sources and four interactive preview states at 320 and 736 pixels. Keep the preview separate until design and grading are agreed. Next, moderate the draft and integrate a single canonical map into both Papers and Questions together, including mixed routes and the duplicate alias.

## Tooling, access and where everything lives

Everything needed to import papers, build, test, land, deploy, verify, archive and report a release is in this repository (OPS-064). Only private values stay outside Git (OPS-065).

**Start from scratch (any agent, any engine, or a human).**
1. Clone the repository. Read AGENTS.md (quick start), this file and `docs/agentic/RELEASE-RUNBOOK.md`.
2. Ask the owner for the private state folder (default `~/.local/share/luisa-agent-state`, or set `LUISA_STATE_DIR`) containing `WORKSPACE.json`. You also need GitHub CLI access to the repository and SSH access to the ADA host.
3. Run `python3 scripts/bootstrap.py`. It creates the pinned environment at `<state>/env`.
4. Run `<state>/env/bin/python scripts/luisa.py doctor`. Every line must say PASS. Each MISSING line names the human action needed.
5. Follow the runbook for the job.

**Where each tool lives.**

| Area | Location | What it does |
|---|---|---|
| Gate, build, artifact checks, privacy scan, cold-start check | `scripts/luisa.py` | Commands: `gate`, `check`, `test`, `scan`, `privacy`, `build`, `check-artifact`, `doctor`, `requirements` |
| Environment | `scripts/bootstrap.py`, `requirements-tools.txt` | Builds the pinned Python environment: Playwright, PyMuPDF, SymPy and Node (nodejs-wheel), plus a browser |
| Release tooling | `scripts/release/` | Its README describes each script: `land_build.py`, `ada.py`, `verify_owner.py`, `qa_live.py`, `qa_offline.py`, `docs.py`, `report.py`, `finish.py`, `tokens.py`, `doctor.py` and `private.py` |
| Past-paper import | `scripts/import/` | Per-paper pipeline (README), with the v0.72 Sample set as the reference input set in `scripts/import/sets/` |
| Landing a reviewed PR | `scripts/land.py` | Run through `scripts/release/land_build.py` |
| Recovery archive | `scripts/archive_release.py` | Run through `scripts/release/finish.py archive` |
| Usage records | `scripts/usage.py` | `start`/`end` per job |
| Release specs | `docs/releases/v<version>.json`, `docs/releases/v<version>-handoff.md` | Release notes, report intro and this file's release block |
| Review role | `docs/agentic/REVIEWER-RULES.md`, `docs/agentic/review-record.schema.json` | Reviewer role and output schema |

**Private configuration keys** (`WORKSPACE.json`; names only, values never in Git, logs or reports): `master`, `mailSender`, `pastPaperSource` (the folder where the owner puts new past papers; since v0.73 `<state>/past-paper-source/`), `ada.sshHost`, `ada.sshPort`, `ada.url`, `ada.pupilEmailDomain`, and `ada.layout.releaseRoot`, `releasePrefix`, `startScript`, `dataDir`, `runtimePython`, `supervisorCommand`, `serviceName`, `nginx`. `scripts/release/private.py` is the only reader.

**What stays private, and why.** The following stay in the private state folder or the owner's machine:
- credentials and SMTP settings, inside the mail adapter;
- the ADA SSH host and the server's internal paths;
- mail sender and recipient;
- account databases and their snapshots;
- owner source PDFs;
- unpublished corrections;
- session transcripts;
- release work folders (`<state>/releases/v<version>/`, holding QA results and printed PDFs);
- owner reports (`<state>/reports/`).

The repository is public, so anything committed is visible to everyone. `python3 scripts/luisa.py privacy` (part of the gate) blocks credentials, personal paths, private hosts and owner source PDFs.

**The ADA website address** is public. The owner site's offline page links pupils to it, and the auth app names it. The SSH host and server layout are private.

## Standing rules and authority
- **Rules:** AGENTS.md (mandatory standard), `docs/agentic/LEAD-RULES.md`, `docs/agentic/REVIEWER-RULES.md`, and the requirement register `docs/requirements/register.json` (generated `REQUIREMENTS.md`). New owner instructions take precedence; record them on GitHub and in the register while implementing (OPS-063).
- **Release targets:** every release goes to Cloudflare (owner edition, deployed automatically from main) and to ADA (staff and pupil editions), all from the same checked artifact. Then the recovery ZIP and the SMTP owner report (FR-024, `docs/handoff/RELEASE-EMAIL.md`) follow.
- **Report:** one handoff in every form (OPS-069). A release is complete only when `scripts/release/finish.py complete` passes (OPS-070).
- **Usage limits:** never schedule wakeups. On a usage limit, write the exact resume point to `<state>/v<version-without-dot>/PROGRESS.md` (the agent's notes folder; the tools' work folder is `<state>/releases/v<version>/`, see the runbook) and stop; the owner restarts the work.
- **Legacy Maths progress:** questions 3423/3423 (100%) and sections 132/132, reported separately from slide, booklet and expanded-index progress.

## History
Earlier release handoffs (v0.51 onwards) and the historical notes kept here before v0.73 are in `docs/handoff/HISTORY.md`.
