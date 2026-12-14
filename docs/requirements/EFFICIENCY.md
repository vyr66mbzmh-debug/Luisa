# Luisa · Efficiency

[Planning issue #255](https://github.com/vyr66mbzmh-debug/Luisa/issues/255) · v1.25 begins with shared publishing. See [the editor guide](../../scripts/library/README.md). The remaining stages are tracked separately.

**The first test is adding a fourth Number Theory video.** An administrator should be able to paste a URL, enter the classroom title, preview it and publish once. Both sites should pick it up. There should be no code change, Git checkout, build, model call or new release email for that edit.

## What the last release cost

The v1.24 change added one video. The local logs show a 225-test suite running twice, for 287 and 285 seconds, and 92 browser and printing checks taking 714 seconds. Those three runs alone total about 21 minutes 25 seconds. Build, remote checks, deployment and final verification add more time. These timings measure machine work. Token counts were unavailable.

The owner manifest records 20,542 logical files, 19,608 distinct contents and 4.20 GB before packaging. Identical bytes account for about 468 MB, mainly resources and printouts. This is an upper bound on duplicate logical content. Packaging already aliases copies and storage may share blocks. Measure allocated space and transferred bytes before promising savings.

## Delivery order

| Stage | Outcome | Pilot that proves it works |
| --- | --- | --- |
| 1. Publish content | EFF-01 and EFF-02 | Add, reorder and restore a video. Take one site offline, edit on the other and reconnect. |
| 2. Reduce repeat work | EFF-03 and EFF-04 | Compare a link edit, a one-page correction and a viewer change against the current workflow. |
| 3. Personalise papers | EFF-06 | Take one existing PDF and a fictional class through print, scan, shuffle and reconciliation without Wi-Fi. |
| 4. Prepare materials | EFF-05 | Compare one born-digital exam and one scanned booklet against the originals. Reprocess one corrected page. |
| 5. Assist marking | EFF-07 | Mark an anonymised sample in parallel with a teacher. Review every discrepancy before issuing a report. |

Stages 3 and 4 can proceed independently. Personalisation works on the original PDF without waiting for conversion. A single paper and question numbering scheme connects preparation, printing, marking and reporting.

## A. Shared publishing

- Put the gold pencil on Number Theory, Matrices and Vectors and Quantitative Finance for the authenticated administrator only. Start with the existing entries and preserve their order, artwork, embedded content, lesson links and navigation.
- Accept YouTube URLs, external links and file uploads. Allow titles, descriptions, ordering, drafts, preview, visibility, removal, restore and new categories with logos and subtitles. Retain the chosen classroom title when a provider supplies different metadata.
- Keep one content library outside the application deployments. A proposed design uses a small metadata database for items and versions, object storage for immutable files, and a service that handles authorisation and publishing. Both sites read the published revision. A public visitor who sees the owner-style interface has no editing rights. Test direct write attempts as well as the interface.
- Publish only after uploads and destination checks pass. Reject conflicting edits with a comparison. Save the previous revision and an audit entry. Maintain an independent export and test recovery. A code rollback must preserve content.
- Start with releases reading the last good revision, then check for changes on page open and reconnect. Cache eligible files by content hash and transfer only changes. A failed update leaves the prior complete version available. Removing a link cannot recall copies already exported. Online video remains online.
- If the content service is unavailable, continue showing the last good copy. A saved draft is clearly marked unpublished. Keep permission changes separate from offline convenience.

## B. Releases and Codex

**Measure first.** Record wall time per stage, bytes read, changed, transferred and stored, cache hits, retries, human review time and model tokens where available. Record unknowns separately. Compare like-for-like tasks before and after each change.

| Change | Proposed checks | When to expand |
| --- | --- | --- |
| Video, file or link | Destination, permissions, metadata, phone and desktop preview, undo, live readback | Changes to publishing code or access rules |
| Lesson or paper | Affected pages, linked files, question fidelity, mathematics, reveals, print, offline dependencies | Common renderer, format or catalogue changes |
| Shared application | Full release checks and independent review | Unknown scope defaults to full checks |

Keep current release checks intact until an approved replacement demonstrates equivalent coverage. Reuse a verified result only for the same inputs, tools, dependencies and policy. Build each edition once, verify its manifest, promote that artifact and smoke-test production. Keep full regression runs as a comparison while trialling narrower checks. No schedule has been created.

**Storage.** Audit physical usage separately from logical sizes. Start with a read-only inventory of worktrees, build directories, generated PDFs, caches and recovery copies. Flag unmerged work, untracked files and unique originals. Use sparse worktrees for documentation. Reuse identical files behind existing URLs, including named and numbered booklet links. Preview savings and restore paths before approving any deletion. Check both access and print filenames after deduplication.

**Project-local Codex directory.** Keep the essential rules in a short entry file. Load the relevant task instructions and one accepted example on demand. Maintain a small task-to-model table with quality tests, escalation conditions and actual observed cost. Verify available model choices when implementing. Leave account-wide defaults untouched.

| Task | First choice | Escalation |
| --- | --- | --- |
| Hashing, resizing, barcode placement, catalogue generation, checking totals and polling | Local scripts, no model | Show the failing item and a short error |
| Routine metadata and formatting | Template or a small model when needed | Uncertain classification or failed validation |
| Reading a scan or handwritten expression | Extract existing text first, then process uncertain crops with a suitable vision model | Disputed notation, faint ink, conflicting sources or missing content |
| Proofs, alternative methods, grading judgements and shared code | Strong reasoning model for the relevant question or diff | Independent review and teacher decision for consequential ambiguity |

One job writes a short machine-readable result and a human preview. Store full logs locally. A single coordinator reads summaries and exceptions. Use bounded waits for builds so repeated status checks do not consume model context. Checkpoint per input and step. Changing one page should invalidate only that page and dependent outputs. Private material stays within the approved processing environment.

## C. Independent preparation tools

Use one local job folder per source version. Save the original read-only, a file fingerprint, page and question identifiers, a manifest, previews, warnings and approval status. Offer a drop folder or a simple local window over the same scripts. Each stage can be stopped, resumed or retried. Nothing publishes automatically.

**Prepare a booklet or exam.** Extend the existing Luisa Papers importer and its distinction between official schemes, source schemes and worked solutions. Extract digital text and diagrams first. Correct orientation and recognise only pages or regions that need it. Produce editable LaTeX, compatible web maths, separate diagram sources, question and part IDs, marks, source-page references, a rendered PDF and a comparison view. Preserve exact question wording, equation structure, figures, handwritten steps and alternatives. Flag discrepancies and illegible symbols beside the source crop. Check page order, missing parts, mark totals, clipped equations and writing space. Apply the existing booklet cover and template. Only an approved bundle goes to website integration.

**Print for a class.** The offline app accepts a PDF and a locally available roster. Keep school numbers as strings. Place the pupil name and a barcode encoding the school number in a safe footer on each assessed page. Inspect the actual page size, rotation, crop box, existing footer and duplex margins. Stop on collisions and offer a preview of a wider bottom margin or a separate cover. Never silently cover a question or change its numbering.

Confirm the existing marker's barcode format and exact payload before choosing a symbology. A pupil number alone cannot identify the paper or distinguish two pages. Keep the existing payload compatible and add a separate paper, version, page and copy reference where supported. Save a local print manifest, combined class PDF and selective reprint option. Test leading zeros, duplicate names, absences, reprints, photocopies, rotations, shuffled pages, missing pages and unreadable codes. Quarantine ambiguous matches. Keep rosters, mappings, named PDFs, scans and reports outside the website and Git.

**Mark and report.** Agree the meaning of “my handwriting” using an anonymised example. Reading a handwritten mark scheme, reading teacher annotations and rendering feedback in an approved handwriting style are separate capabilities. Any handwritten-looking output is a draft until the teacher approves it. Never infer approval from its appearance.

1. Prepare a paper map and transcribe the supplied scheme once. The teacher verifies each marking point, dependency, acceptable alternative, follow-through rule and total.
2. Reconcile scans with the print manifest, align pages to the blank paper and isolate responses. Match every page or flag it. Distinguish absent, missing, unreadable and genuinely blank answers.
3. Show proposed marks per part with the scheme point, supporting work and source crop. Check totals and dependencies in code. Route ambiguous methods, inconsistent readings and disputed decisions to the teacher. Corrections are recorded and can be applied to similar cases after review.
4. Reproduce the existing report format from an approved redacted sample. Generate the marked paper, pupil feedback, class question analysis and optional spreadsheet from one approved mark record. Recalculate reports after an override without re-reading scans. No automatic distribution.
5. Pilot against independently marked examples. Measure wrong pupil matches, missing pages, per-part agreement, missed valid alternatives, review time and report accuracy. Require zero unresolved identity or page exceptions and teacher sign-off before final reports.

## Inputs for a future pilot

Obtain a fictional roster, a known-readable barcode sample and the marker's input specification, a blank PDF, a redacted handwritten scheme, sample answers and an approved example report. Decide which processing must remain entirely offline and which content may be published. No live pupil records are needed to design the pilot.
