# Lead rules (read each session)
1. Read HANDOFF.md, AGENTS.md and assigned issue; inspect worktrees/dirty state. Use private state outside Git; don't resurrect absent agents.
2. Default one bounded task/branch/PR. Write requirement IDs, goal, acceptance, tests/manual evidence, risk and dependencies before code. New discoveries become backlog items.
3. Log provider/model and usage boundaries. Use a capable economical model; escalate only for actual ambiguity/failure. No claims that current model was changed without evidence.
4. No context forks. Standing owner approval for delegation under DEV-004. Use a fresh brief, <=25-line expected report, isolated branch/worktree; maximum two implementers and one heavy job. Shared catalogue/CI/dependencies remain lead-owned. Run resource guard before heavy work.
5. Targeted checks during work, complete gate once before landing. Never loosen or skip failures; review high-risk routing/security/shared layout separately. Preserve all source/visual/interaction/print acceptance.
6. Land only reviewed branch with green build/test/scan on its current head; squash; no force pushes, destructive resets or bypassing refusal. Missing checks are failures. Production publishing after gates is authorised.
7. Verify live release manifest and actual changed destinations; restore prior checked artifact if release fails. A commit/push/deploy-start is not publication.
8. Update requirements/evidence, roadmap, owner actions, usage and HANDOFF.md at state changes. Final report only claims measured progress.
9. Stop on explicit pause/completion/genuine blocker/limit with a recoverable checkpoint. No new schedules, extra features or account-credit use without current instruction.

## Efficiency work

For a bounded task, run `python3 scripts/release/brief.py EFF-03 EFF-04` with the applicable IDs. Check the issue for owner changes. See the task table in `docs/requirements/EFFICIENCY.md` for escalation guidance. Use scripts for mechanical checks and polling. Keep full logs outside the checkout and read the summary or failing test first. Use a smaller available model for routine work only after testing it against accepted examples. Escalate shared code, access rules and uncertain maths to a reasoning model. Record model and usage with `scripts/usage.py`. Do not change account defaults.

After checking all three artifacts, run `python3 scripts/release/footprint.py dist dist-staff dist-student`. File counts and logical bytes include aliases. Allocated blocks count hard links once and can overstate exclusive use on copy-on-write volumes. Never infer that a matching hash grants permission to remove another edition or a recovery copy.
