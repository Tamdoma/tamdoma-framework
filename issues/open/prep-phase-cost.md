# Seeded Issue

## Observed Behavior

`content-writing-prep` (extract-unit-specs plus init-manifest) for 188 units cost two runs:

| run | minutes | turns | tool calls | cache_read | max context | result |
|---|---|---|---|---|---|---|
| prep r1 | 27.2 | 153 | 108 | 18.4M | 212k | killed (pending-log and window hooks, see learnings L1/L16) |
| prep r2 | 10.2 | 60 | 39 | 4.5M | 222k | DONE |

Output: 190 spec YAML files totalling 240k words (1.2k to 1.6k per spec) plus `internal-links.yaml` at 15,300 words, `_batch-assignments.yaml`, and a 188-entry `manifest.yaml`. The prep worker generated the specs with scripts, so output tokens were only 98k in r1 and 44k in r2. The cost was context: r1 read the IA (9,249 words), the wireframe notes, the full business tree, the reference IA (127k bytes) and the libraries sidecar (141k bytes), several of them more than once through spill files (see `tool-result-spill-files-double-cost.md`). r1 also produced the 34 MB spill file.

The specs themselves embed the business facts, SEO fields, internal links and constraints per page, which is the right shape, but each execution worker then re-read the same sources anyway (see `execution-worker-context-load.md`). The prep output is not trusted downstream.

The manifest written by prep is a single 4,867-word file that every execution worker reads and edits concurrently.

## Expected Behavior

Prep runs once, within one context window, and its output is the only input the execution phase needs.

## Where It Happened

Consumer project D & R Maintenance, handoffs `2026-09-08T16-20-00Z__content-writing-prep` and `2026-09-08T17-40-00Z__content-writing-prep-r2`.

## Reproduction Context

Dispatch `write-content` with `subroutines: [prep/extract-unit-specs, prep/init-manifest]` on a 188-page IA.

## Urgency

Medium. One-off per project, but 23M tokens for a scripted transformation is out of proportion.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`
- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv`
