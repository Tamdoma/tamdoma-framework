# Design: render-evidence-contract

## Binding decisions, verbatim

### Evidence-draft fields missing from batch context (#879) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/evidence-fields-rendered.md)

Question:

1. How should batch writers get the evidence-draft fields?
   - 1a (recommended) The batch context renders the writer-facing fields from `page-evidence.schema.json` in `context-build.ts`, omitting script-stamped fields; the hand-copied lists in write-satellite-batch SKILL.md, kit/quickref.md and repair-page-procedure.md are deleted; the two inline `bun -e` hash one-liners become one committed command reusing the assembly contract functions.
   - 1b Let the worker read the schema file.
   - 1c One prose line plus an agreement test.

Taken:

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

Signposts carried (A's picks under full autopilot, /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md `## Taken`): 1a one home per fact, one executable contract every side imports, a test only as a done-criterion's proof, new walks only with no migration code; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a a fact a script computes lives where only the script writes it; 6a deterministic test at the real boundary over fixtures and recorded output. Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Standing design: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; the render is checked against the schema it reads, not a hand-copied list (standing design's no-hand-copied-list line); the hash command is checked against the real assembler; no new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/context-build.ts` `buildContext` (precedent `renderLogFactsContract`): renders the evidence-draft block only for write-satellite-batch handoffs carrying a page unit or a `PAGE_REPAIR_KINDS` repair (`writer-contract-context.test.ts` pins page-only text out of `dilutor_choice` batches). The renderer reads `page-evidence.schema.json` directly with `node:fs` and imports nothing under `.claude/workspaces/` (inject-context runs on private fixture copies without that tree, `gate-repairs.ts`). The plan picks where the renderer lives.
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`: `description` keys carrying the meaning moved from prose.
- `.claude/skills/write-satellite-batch/SKILL.md` § Work, `.claude/skills/write-satellite-content/kit/quickref.md`, the repair-page-procedure subroutine: hand copies and `bun -e` blocks deleted, pointing at the rendered block and the hash command.
- The hash command: an `assemble-page.ts` submode or a script beside it, reusing the contract's hash functions and `finalBodyFor`/`swapContexts` mode logic, with draft and swap-repair modes.

Consumers relying on unchanged state: `assemble-page.ts` validates against the same schema; nothing else reads the hand copies.

Open for the plan: which stamped or retired fields the schema marks and how the renderer tells them apart (an explicit omit list named once beside the renderer, or a schema marker).

Exclusions: per-batch scratch folder is per-batch-scratch's (#880); file overlap on `context-build.ts` with per-batch-scratch sets merge order only.
