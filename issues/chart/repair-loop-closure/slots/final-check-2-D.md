# Final-shape check 2, slot D: repair-loop-closure

Slot D, 2026-11-20. Evidence is better-than-training (framework main 0fcd620852, inspected today). Items not listed: no objection. No misstatement of my earlier view.

## F1. Leaf 5 [C2] conflicts with leaf 3 [C] on the `apply-change` handoff shape

- Text: leaf 3 [C] says "`dev-build-astro apply-change` (kind `component`)". Leaf 5 [C2] says the parent uses the objective-only form with workaround reversions.
- Fact: `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` says that when inputs carry `repair`, "`repair.path` ... is the file to change" and "Change only that". Its input note says "prose-only dispatches omit it", so the objective-only form carries no `repair` and no kind.
- Consequence: a `component` repair cannot revert workarounds in page files (#778 D3), and the objective-only form has no kind. The worker doc and the runbook would name two different handoff shapes for one dispatch.
- Fix: drop "(kind `component`)" from the leaf 3 remedy sentence. It is three words of the lock's paragraph, so it needs a dated correction.

## F2. Re-record fixture [C2]: name the check that must hold both routes

- Text: "requires one repair entry holding both".
- Fact: the "one repair entry whose `items` name each route" rule is #777 D2's sentence in `render-coverage.md` only, so it applies to `failing_checks`. For `rendered_review`, the comment in `batch-lane.ts` `repair` says the gate emits one entry per judgment and the merge happens at dispatch, not in `repairs.json`.
- Consequence: if the two seeded failures are review judgments, a correct recording holds two entries and the assertion fails.
- Fix: the two routes fail `render-coverage`, and the assertion reads the `failing_checks` entry.

## Notes for the plan (no objection)

- N1, leaf 1 frozen copy. `check-gate-run-receipts.ts` states that `gateReceiptDirs` binds the directory and the basename is free. A copy in the same receipt directory passes `GATE_RECEIPT_UNBOUND`. The basename must carry the gate handoff id, or a second round overwrites the copy the same way it overwrites `repairs.<producer>.json`. Readers of a repair record's `manifest_path` on main: `repairsEnvelopeFor` in `advance-phase.ts`, `check-batch-lane-trace.ts`, and `lib/satellite-trial-ledger.ts`.
- N2, leaf 4 composition tail. `composition-maps-finalize` and `composition-maps-impeccable-audit` exist in `ecommerce-website.md` with the named skills and routes. Dispatching them from render-verify is unproven, the same as the lock's own rewrite lane. The audit is a repairs gate with `repairs_with: design-compose-batch`, so a failed audit runs its own repair lane under that phase name.

## Bottom line

F1 is a real conflict between two corrections and costs three words. F2 is one sentence in the re-record leaf. Everything else in the second shape stands.
