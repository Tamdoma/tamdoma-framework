# Evidence-draft fields missing from batch context (#879)

## Question

1. How should batch writers get the evidence-draft fields?
   - 1a (recommended) The batch context renders the writer-facing fields from `page-evidence.schema.json` in `context-build.ts`, omitting script-stamped fields; the hand-copied lists in write-satellite-batch SKILL.md, kit/quickref.md and repair-page-procedure.md are deleted; the two inline `bun -e` hash one-liners become one committed command reusing the assembly contract functions.
   - 1b Let the worker read the schema file.
   - 1c One prose line plus an agreement test.

### Carries

- Signposts and operator words as in forks/required-facts-landable.md `### Carries`.
- Related closed: #519 (invented stamped ids), #634 (`generation` overwrite).

## Findings

Map and rebuttal sources as in forks/required-facts-landable.md. Main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code this repository, 2026-11-25):
- `write-satellite-content/data/page-evidence.schema.json` `$defs.anchor_judgment` holds `anchor_text`, `target_url`, `verdict` (YES|NO), `rationale`; `assemble-page.ts` validates against the schema (A,B,C).
- write-satellite-batch SKILL.md § Work restates `claim_bindings` but not `anchor_judgments`, and forbids reads outside `work.items` (A,B,C).
- Drift already exists: repair-page-procedure.md § Refusals lists 7 of 8 required fields (no `page_slug`) under `additionalProperties: false`; quickref hand-copies `topic_bindings` (B).
- `context-build.ts` already injects `renderLogFactsContract()`, a precedent for rendering a contract from its source (B).
- 1b costs a read per batch, contradicts § Work and exposes stamped or retired fields (`_schema_version`, `slug`, `generation`, `session_id`, `tool_use_id`) (B rebuttal).
- The inline `bun -e` hash one-liners drive workers to write helper scripts (A,B,C, also #880); placing their replacement here keeps #880 off this SKILL.md (B rebuttal).

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: one executable contract every side imports, and the copies it makes redundant are deleted, fixing the drifted refusal list too (signposts 1a, 3a). Rejected: 1b, exposes stamped fields and breaks the read rule; 1c, a fourth copy beside the drifted ones.
- Standing dissent (C): no schema renderer exists yet, new machinery for four field names. A's answer: the renderer replaces three hand copies and one already broke.

Binding mechanisms carried into the leaf:
- One renderer reads the schema and prints the writer-facing fields of each draft array (`claim_bindings`, `anchor_judgments`, `applied_ideas`, `refusals` and the rest), omitting fields scripts stamp.
- Hand copies of those fields in write-satellite-batch SKILL.md, kit/quickref.md and repair-page-procedure.md are deleted.
- The hash step is one committed command (an `assemble-page.ts` submode or a script beside it) printing the hash assembly accepts; the `bun -e` blocks are deleted.
- The batch-size fit still passes on the existing fixtures with the rendered block.

Correction 2026-11-25 (A's, after slots/final-shape-B.md D5): the rendered block lives in `_shared/scripts/context-build.ts`, which #880's leaf also edits; that file sets merge order only.

Correction 2026-11-25 (A's, after slots/leaves-review-C.md R1 and R2-render and slots/leaves-review-B.md R1 and R2-evidence):
- The schema carries shapes only. The meaning that today lives only in prose (what `dossier_ref.key` must be per kind, `topic_bindings` `passage` equal to the printed text) moves into `description` keys in `page-evidence.schema.json`, and the renderer prints them with the fields, so the schema is the one home. Prose that only restates shape is deleted.
- The hash command has two modes, draft (re-injects the brief's client link, honoring `client_anchor_text`) and swap repair (hashes the published body as is), matching `assemble-page.ts` `finalBodyFor`; both are proven.
- `context-build.ts` injects the block only for write-satellite-batch handoffs carrying a page unit or page repair, and the renderer reads the schema file directly with no `.claude/workspaces/` import.
