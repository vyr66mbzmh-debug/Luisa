# Current Luisa handoff

## Authoring continuity · #297 · 19 December 2026

[Start here by task](docs/requirements/START-HERE.md). The register now covers curriculum mapping, the IGCSE teaching sequence, exact questions, the separate four-period line trial, Papers transcription and the deferred Hundred and finance pilots. Next decision for the line trial is owner feedback. Keep private evidence separate. This documentation update changes no release. See #297 for checks and review.


<!-- LUISA-REPORT-HANDOFF v1.44 -->
## Luisa v1.44 handoff

Shell, Remove and Hundred now have 61 scheme entries with pupil booklets, including seven mixed revision sets. Open a topic in a personal ADA teacher session for its teaching slides. Use the worked solutions column for the teacher edition. The class appears when there is a single matching teaching group. The AQA Further Maths switch shows the existing scheme references only.

Ticks, column visibility and the last teaching page are stored separately in this browser for each account, year and class. Returning to a topic restores the page with answers hidden. The name wheel uses the teacher’s authorised classes. Pupil booklets are shared across classes. The final revision assignment starts on a fresh sheet when printed double-sided.

The authenticated classroom pack must be staged alongside the school editions and checked against docs/evidence/igcse-144.json. Keep source material, the private authoring record and all worked files out of the public site. See [issue #299](https://github.com/vyr66mbzmh-debug/Luisa/issues/299) for release checks and physical device follow-up. Token counts unavailable for this release.
<!-- END LUISA-RELEASE-BLOCK -->

## Cloudflare companion update · #291

P140-04 supersedes the original sign-in requirement in v1.40. The owner authorised public access to the complete Cloudflare course, including original book extracts, without a password. Maintain that behaviour on the independent companion. The server key only decrypts uploaded objects. Do not reintroduce a sign-in form. ADA remains a separate authenticated school service with its existing permissions. No main site release was required.

## Course integration for #289

The owner selected London to the world. Six local derivatives studies use the chosen compact orange header and three rows with smaller simulated figures. Keep Quantitative Finance as the course name and retain the Open course link. Under The mathematics of encryption place Diffie–Hellman first on the left and the video on the right. The terminal rotates through all six panels every four seconds with a short crossfade. The map and ticker run continuously. End the artwork at the ticker with no controls or captions below. Respect reduced motion. The mathematics of financial markets is the first heading. Keep all lesson material and both private manifests off the public site. Serve only the question version of practice to pupils. Check the classroom binding before serving book extracts.

## Release checks for v1.35 (#277)

Check the pupil difficulty order through preview, print and restore. Compare Further Mechanics 1 and Further Statistics 1 against their per-file review hashes in the owner email. Keep physical board checks (#228 and #91) separate from browser automation. If a quota warning recurs, record the verified count, size and fingerprint locally. Never clear the existing offline pack to test recovery. OPS-002 requires only the latest verified release on ADA. Follow the guarded connection procedure in the release runbook.

## Release checks for v1.33 (#273)

See docs/evidence/v133-difficulty.md for coverage and moderation. Use python3 -m scripts.ratings when an exercise changes and verify the resulting data before committing. The issue contains deployment and usage evidence.

P133-06 was reproduced with a controlled origin quota in a clean Brave profile. A PDF write failed, retry requested only the missing file. The cause on the owner's profile is unconfirmed. Retain the checks in tests/automatic_offline_browser.py for real browser quota and simulated disk and metadata failures.

RES-273 applies to every future slide review. All 29 Projectiles slides and worked panels checked, including six introductions, nesting on 20 and 29 and the words before the equation on 29 in the catalogue viewer. Both issued pupil files remain unchanged under RES-229. Carry corrections through to the next authorised reprint. See docs/evidence/v133-projectiles.json and tests/projectiles_layout_browser.py.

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
