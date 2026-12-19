# Starting a Luisa task without previous chats

Give the agent the repository, the desired outcome and an issue number if there is one. For example,

> Read AGENTS.md, HANDOFF.md and the relevant entries in docs/requirements/register.json. Review the Shell Equation of a line trial against IGC-297A through IGC-297D. Report gaps by pathway. Keep the sources private. This is a local review only.

## Find the applicable decisions

1. Check the branch and working tree, [handoff](../../HANDOFF.md), [release metadata](../../release.json) and the assigned GitHub issue including later decisions. A historical issue can still be open after its code has shipped. Verify the affected feature before starting work.
2. Find IDs in the [searchable index](REQUIREMENTS.md). Read the full entries in the [register](register.json), especially acceptance, scope and evidence. This page routes work. The register remains the single editable requirements source.
3. Follow [AGENTS.md](../../AGENTS.md) and the [lead rules](../agentic/LEAD-RULES.md). Current explicit owner decisions take precedence. Record any change under OPS-063 and OPS-297. A previous prototype, check or deployment does not authorise a new release.

| Task | Start with | What to check before continuing |
|---|---|---|
| IGCSE, including Further Maths | IGC-297A, IGC-297B, IGC-297C | Get the current scheme entry, plan, notes, practice sheets and keys through the private authoring route. Preserve the entire question in every medium. Record sources and exceptions privately. |
| Shell Graphs and Equation of a line | NAV-093, NAV-094, NAV-095, IGC-297D | The course entrance and earlier Graphs work have release records. The separate four-period trial supersedes the three-period draft. Review the latest private teacher map, pathway booklets and discrepancy record before extending it. The trial awaits owner feedback. |
| Hundred revision | HUN-297, [#108](https://github.com/vyr66mbzmh-debug/Luisa/issues/108) | Estimation and pilot scoping only. Check the tracking sheet against the proposed sample. |
| A Level slides, activities and booklets | RES-083, RES-229, RES-273, P140-01, P143-01, [#160](https://github.com/vyr66mbzmh-debug/Luisa/issues/160) | Use current editions for reprints. Check source, maths, reveals and both print editions. Keep the recorded Pearson exceptions. |
| Curriculum mapping | MAP-297, FR-001, FR-002, FR-004, CV06 | Preserve the scheme links and reference editions. Check skill-to-paper and paper-to-skill navigation. |
| Papers and skills | PAP-297, PAP-061, [#133](https://github.com/vyr66mbzmh-debug/Luisa/issues/133), [#45](https://github.com/vyr66mbzmh-debug/Luisa/issues/45) | Preserve wording and the full solution method. Check existing question identity, skill and chapter links before adding a copy. |
| Question collections | PAP-075-5, PAP-078-1, PAP-089, PAP-090, NAV-104-IM, PAP-107-IM | Look up the corresponding source and book entries, including the other IM imports. Reconcile duplication, difficulty, mark schemes and role visibility against the current catalogue. |
| Filters, paper generation and history | PAP-091, PAP-092, NAV-091, NAV-092, P130-17 | Read the P130 series for later history and combined Questions behaviour. Check role, saved selection, explicit links, reset and print separately. |
| Finance | P140-04 and FIN-297 | Distinguish the existing companion from the separate private lesson pilot. The pilot awaits design and rights decisions. |
| Releases, devices and operations | OPS-063, OPS-066, OPS-067, DEV-004, P127-07, UI-142, PWA-142, QA-142 | Use the [runbook](../agentic/RELEASE-RUNBOOK.md) for release work. Distinguish automated checks from physical hardware evidence. See [#257](https://github.com/vyr66mbzmh-debug/Luisa/issues/257) for connection recovery. |
| Private assessment | OPS-297 and [efficiency scope](EFFICIENCY.md) | Use the separate private assessment workspace. Only generic product behaviour and synthetic tests belong here. Never use a real submission as a public example. |

To inspect just the relevant entries from the repository root, replace the example IDs as needed.

```sh
python3 - IGC-297B IGC-297D <<'PY'
import json, sys
from pathlib import Path
rows = json.loads(Path('docs/requirements/register.json').read_text())['requirements']
by_id = {row['id']: row for row in rows}
for key in sys.argv[1:]:
    print(json.dumps(by_id[key], ensure_ascii=False, indent=2))
PY
```

## What needs private access

The repository holds decisions, acceptance checks and public status. Original materials, attribution, source maps, unpublished corrections and local trial assets stay in approved private storage. If an original is unavailable, identify the specific missing input and continue independent work. Do not reconstruct it from a chat or publish it to make it accessible.

At handoff, record what changed, what was actually tested, outstanding decisions and the next step. Put private evidence in the appropriate private record. Update the GitHub issue, register and handoff together, then regenerate the index as described in the [register guide](README.md).
