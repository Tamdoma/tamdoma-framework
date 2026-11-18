# Review A: wireframe-skill-revamp (check.review, initial, blind)

Base `11a141f1db77b5646006bf88af1947560c833b3c`. Reviewed head `cc820d5a41637c88ec8f228c0301abf10880c0ad`.

## Verification evidence

- `akrogon verify` on the reviewed head: `verify cheap: 0 .../implementation/check-cheap-1794916859415-2695365.log`, `verify leaf cc820d5a41...: green`.
- Criterion proofs from implement, on `9e20b9b0a3`, which differs from the head only by a lint-only block body in the capture driver that no replay reads: `check final-ia-spine: 0` (109 pass, stages 1-6), `final-reader: 0`, `final-traceability: 0`, `final-batch: 0` (1715 pass), and typecheck, contracts and scans 0. No rerun is needed, because no product code changed after them.
- C13 text-matching audit, on the head. I grepped `assemble-wireframes.ts`, `verify-section-traceability.ts`, `wireframe-scripts.ts`, `plan-units.ts`, `check-prep.ts`, `borrow-candidates.ts`, `pool-cards.ts` and `capture-wireframes.ts` for `includes(`, `.test(`, `match(`, `startsWith(`, `indexOf(` and `toLowerCase`. Every match is a key, id or reference lookup: page types, section ids, card topic join keys, the overrides ref prefix, the `#` split of a source ref, category suffix stripping on record keys, the step exit-code list, and manifest ids. None reads directive, resolution-brief, rationale or excerpt wording. The one `catch` (`wireframe-scripts.ts:253`) rethrows anything that is not a `WireframeError` or `WireframeScriptError`.
- Grant audit: 10 `check-wf-rec-*.log` files in `implementation/` match cases 1-10 in the report (Buffalo 6, national 3, e-commerce 1). There was no overrun and no paid activity the report does not explain. Every content-parsing call ran on dummy credentials, so $0 was spent.
- AREA.md: none in the diff. Index `docs/reference-index.md` names no wireframe path.
- Dangling references to the deleted subroutines (`ia-deliverable.md`, `section-referencing.md`, `compute-template-batches.md`, `page-section-intelligence.md`) outside `issues/`: one live pointer, F1. `validate-handoff-schema.test.ts:3078` uses `ia-deliverable.md` only as a placeholder filename.
- Docs describing the changed behavior: `.claude/docs/llm-context.md:55` ("section names and order only") and `.claude/workflow/orchestrator/domain-routing.md:17` still hold. The `parallel.md:274` example is illustrative. No other documented behavior changed.

## Fixes

- **F1 (docs). The browser-pack inventory recommends promoting a subroutine this leaf deleted.**
  - Source: commit `626e46192d` deletes `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`, and criterion 9 removes the competitor research it held.
  - The pointer: `.claude/docs/browser-pack-candidates.md:71` still lists it as candidate 5, verdict **promote**, "Callers today: `arch-create-wireframe`".
  - Live listing: `ls .claude/skills/arch-create-wireframe/subroutines/research` returns "No such file or directory".
  - Consequence today: pack authors are sent to this inventory by `.claude/docs/browser-pack-authoring.md:650,674`, `.claude/docs/browser-packs.md:114,123` and `.claude/browser-packs/README.md:35`. They would pick a promotion target that does not exist, for a caller that no longer browses.
  - Gap: implement-issue requires updating every doc the diff makes stale before review.
  - Repair: delete row 5, or mark it retired with the reason that wireframing no longer researches live pages.

## Nits

- **N1 (report). Report line 74 cites a log file that does not exist.** It names `implementation/check-wf-rec-buffalo-1794911663925-1638014.log` for case 4, but the folder holds `check-wf-rec-buffalo-1794911809680-1638169.log`. That file's tail is the case 4 failure the line describes.
  - Deferred because the grant count still matches the 10 logs and the case outcome is not in doubt.
  - Would promote to a Fix: a case whose cited log cannot be matched to any file.
- **N2 (design gap). `borrow-candidates.ts --evidence E` cannot see `W/overrides.yaml`.** It can list a topic an operator override bans or requires. The plan interface (AM3) passes E only, so this follows the plan, while brief-6 criterion 6 asked to keep the operator exclusions.
  - Today's guard: `pool-stems.md` tells finalize to skip such topics, and assembly and the gate refuse such a pick loudly (`unresolvedPicks` gets the overrides), so no wrong brief can be written.
  - Deferred because the worst outcome is one refused finalize round, and no recording hit it.
  - Would promote to a Fix: a recorded finalize run that picked an override-covered candidate and needed a repair round.

## Verdict

`fix` (F1).
