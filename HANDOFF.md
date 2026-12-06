# Current Luisa handoff

<!-- LUISA-REPORT-HANDOFF v1.09 -->
**Release 1.09 · GitHub #209.**

Teaching viewers use the approved Navy shelf: four fuller pen illustrations, three highlighters, rubber without a pale pink-cap rim, paper-and-rubber clear-page tool and rounded gold selection underline. The toolbar replaces the banner title while writing. Smooth constant-width 3px strokes use a pixel-density-aware drawing surface; the prior fountain variation and width menu are removed. The pen toggle still clears writing and reveals the next prepared teaching step; a light writing veil and print exclusion remain.

Hold a completed line, circle, rectangle or triangle stationary for one second to tidy it when confidently recognised. The red/white laser trace remains visible during contact and disappears one second after lifting. Ink is session-only and clears when leaving the chapter. Pen, finger-highlighter and broad-contact eraser shortcuts use reported browser inputs, with manual tools where the hardware cannot distinguish them; resting contact is ignored during active pen input. Apple Pencil barrel double-tap is not promised by the web app; no native iPad wrapper is included. Actual iPad/iiyama input and pen feel require physical confirmation.

ADA teacher AL automatically prepares and updates the available staff library, keeping its normal sign-in. Cloudflare offers Enable automatic downloads once per browser/device, then checks on opening, reconnecting and periodically while open. Both public chapter downloads and authenticated automatic packs reuse fingerprint-matched files and fetch only new, changed, missing or invalid content. The bottom-right counter counts transfers, not local copies. Open documents keep their matching generation; later navigation uses the latest verified copy. Previous complete copies survive interrupted updates. Keep the iPad app open while downloading; background completion with the app closed is not guaranteed. Each origin and device has separate storage.

Existing teacher, student, external and classroom accounts, approvals and private class records are preserved. Personal offline admission is limited to internal AL, isolated from room and public packs and locked when a personal session expires, unlocked only after AL admission, and cleared on explicit logout or a different successful login. Denied access locks or clears the private copy; only active internal AL admission can unlock it. The live Moments verifier now compares exact role-specific artifact bytes after the student JSON transformation, closing #208 without reducing acceptance checks. Questions, answers, source diagrams and printable booklets are unchanged by this release.

Publication, browser, offline, account-preservation, independent-review and SMTP evidence is recorded on issue #209. Token counts unavailable; usage boundaries are recorded privately and on the release issue.
<!-- END LUISA-RELEASE-BLOCK -->

## Queued for the next authorised build

Owner intake [#211](https://github.com/vyr66mbzmh-debug/Luisa/issues/211), requirement RES-211: erase complete ink strokes; slightly smaller pen illustrations so writing mode does not increase the banner height; restore an Undo icon for recent annotation actions. Annotation Undo includes erase and clear-page recovery, without rewinding lesson navigation or prepared-answer reveals. This is a planning default for the requested Undo behavior. **Collect only: do not implement, build or deploy until the owner authorises development.** The live release remains v1.09. Additional owner reports: iPad circle/triangle/line/rectangle hold recognition does nothing (RES-211); iPad download progress appears to restart on page navigation, requiring transfer-versus-counter diagnosis and verified partial reuse (PWA-211); the and-more hub and every subpage, including Pirate Game, need the standard A-level blue banner and exact logo plus Shell / Remove / Hundred / A Level top links (NAV-211). This blue-banner instruction supersedes the earlier light-header direction for these pages. Latest refinement: tap the selected pen/highlighter to open a vertical thickness slider below its icon, as an overlay keeping banner height unchanged; the eraser icon toggles normal pixel/area and whole-stroke modes. These supersede fixed-width/no-size-choice and stroke-only directions; Undo includes both eraser modes. Critical follow-up (PWA-211, P0): owner confirmed ADA AL in the installed iPad app. After apparent download completion, Wi-Fi-off homepage access triggers another download attempt and an unfinished-resource/reconnect error; Wi-Fi-on appears to restart at zero. Treat as actual offline-readiness failure, not merely a counter reset. Require physical installed-app offline start/home/deck/document and relaunch acceptance; preserve caches and normal admission while diagnosing. Further navigation requirement (NAV-211): keep the Resources library banner pinned at the top, with every existing header control accessible, while resources scroll underneath; verify role-appropriate headers on ADA/Cloudflare and iPad/board/desktop. Pirate Game-only refinement (GAME-211, 6 December): centre the title in the slide-style blue banner, remove the opening Call a square instruction, and place the existing pirate ship below Random location beside G5–G7, centred with the button and broadly matching Last location size. Interactive preview requested; preserve game behavior and await feedback on proposed secondary-control placement. Latest Pirate Game preview correction: use the normal slide-banner thickness, keep Random location at its actual current dimensions/style rather than stretching it, and remove all four course links from the Pirate Game banner. This is a page-specific override of the earlier course-link proposal. All additions remain deferred until development is authorised.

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
