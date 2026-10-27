# G1 merged notes (A, B, C), 2026-10-25

Blind inputs: slots/map-A.md, slots/map-B.md, slots/map-C.md (opening map briefs asked each slot for forks, options, evidence and pitfalls; used as the blind fork notes).

## path-identity (#390)

- Pick: normalize once where output_dir is resolved (`batch-lane.ts` `resolveOutdir`), and make "already rebased" detection in `unit-outcomes.ts` (`unitPathOf`, and `resolveDeclaredPath` which uses the same `resolve(x) === x` test) compare resolved paths instead of string spelling, with unit-outcomes using the same resolution rule instead of its own copy. (A,B,C) Reason: two copies of one rule already drifted; reader tolerance also heals handoffs already written with `//` (B F1, C R4). Cost: touches both scripts.
- Rejected: strip the slash only (A,B,C: next spelling `/./`, mid `//` fails the same way; old handoffs stay broken); refuse a trailing slash at create (A,B,C: refuses an input with one obvious meaning, every planner must remember it).
- Evidence: batch-lane.ts resolveOutdir 87-92, batch-size-fit.ts batchItems `outdirRel + '/' + path` (C), unit-outcomes.ts unitPathOf 211-225 and resolveDeclaredPath (C), all lanes share loadDeclaredBatches and repair (B Q1, C F2). better-than-training.
- Pitfalls: repo-absolute `/.spec/...` must not be passed to node `resolve` as a host path (B D1) — removed by keeping the existing repo-absolute vs filesystem-absolute convention explicit in the shared rule. `requestIdFor` hashes manifest inputs, so normalization must not change persisted request identity for an unchanged manifest (B R2) — Open for the plan with that constraint.
- Proof: trailing-slash manifest through create, a synthetic done worker output/log and unit-outcomes gives `complete`; relative, empty and repo-absolute output_dir keep working; an already written `//` handoff resolves. Local bun test. (A,B,C)

## visible-measurement (#391)

- Pick: visibility becomes a measured fact. Each snapshot records `document.visibilityState`; measurement activates the tab in the shared measurement path right before measuring (after the click, not only before it); a snapshot still hidden after activation is a harness status distinct from `not_visible`, never a design finding. (A, C O2; B agrees on verifying visibility rather than trusting `activateTab`, which swallows errors, B F2/C F3.) Reason: removes the false-P1 class for every state branch, current and future (C R2). Cost: one new harness status the judgment side must treat as evidence, not verdict.
- Rejected: activateTab only in the controlled branch (B O1 lean, C O1): same unverified call, several ops per controlled item, regresses on the next branch. Activate on every evalOnPage (B O2): broadens cost across unrelated probes. Fast-forward animations (C O3): changes what is proven and misses rAF-driven reveals.
- Second cause (B F3/D3): `clickSnapExpr` stops on visible OR stable geometry, so an opacity-only transition can stop early with stable geometry. Not decided as a mechanism; carried as the done-criterion below, which must pass whichever cause applies.
- Evidence: motion-probe.mjs probeItem scrolled branch activates (comment 463-465), probeControls/loadState do not; page-measure.mjs activateTab is a `/json/activate` PUT swallowing errors; openBlankTab activates and enables focus emulation at creation (B). Chrome background-tab rAF/timer behaviour: https://developer.chrome.com/blog/background_tabs/ (B F5, 2017; supports, does not prove CSS-transition stall).
- Proof: existing Playwright/kit motion-probe tests (`test/motion-probe/motion-probe.spec.ts`, C) with a local fixture: a toggle revealing its target through a 150-200 ms opacity transition records `visible`; a control that does nothing still records its failure; a forced hidden document records the harness status, not `not_visible`. Local headless browser only. (A,B,C)

## review-verdict (#392)

- Pick: a review that completed and found defects does not HALT. `rendered-variant-review.md` and `composition-slot-audit.md` write a completed fail verdict with findings and repairs.json, reserving HALT for could-not-review (harness/input failures), the pattern `test-verify/.../finished-site-review.md:69` already states ("no review finding ever halts"). (B D4 O1, C O1; A leaned this once phase close was confirmed.) Reason: `skill-completion.ts` also vetoes HALT, so a repair-only exemption would still leave the gate's own completion blocked (C F4) — the exemption cannot fix the bug. Phase close stays guarded: `parallel.md` Repair Lane says acceptance is a fresh gate run with `repairs: []`, closed via `advance-phase.ts --from <phase> --gate-handoff`. Cost: model-facing subroutine text changes.
- Rejected: exempt `HALT: VALIDATION_FAIL` in batch-lane repair (A b, B O2, C O2): leaves skill-completion blocking, two meanings of HALT. Allow any HALT with a repairs file (B O3): admits stale receipts. Parse facts instead of regex in both consumers (C O3): touches the completion rule every skill uses, larger than the bug.
- Evidence: batch-lane.ts repair 441-449; rendered-variant-review.md 233/238; composition-slot-audit.md 137/142; skill-completion.ts HALT precedence 390-403 (subagent) and completeDispatchResult (B); parallel.md Repair Lane "repairs: [] only on acceptance, no file on HALT"; gate-repairs-adapter.test.ts:328 halted log refused.
- Pitfalls: readers keyed on the literal `HALT: VALIDATION_FAIL: anti-ai-design-smell` (SKILL.md 150/196, recordings, fixtures, convergence around `HALT: VARIANTS_CONVERGED`, whole-skill-default.md 88/134) must be inventoried and re-pointed at the verdict, so a failing set never reads as pass (C O1 risk, B R1) — Open for the plan with that constraint; whole-skill-default is not a repair route (B Q3) and changes only if it emits repairs. Model compliance with the new text is not asserted by a fresh paid run: the deterministic consumers are the proof, and what stays unproven is stated in the design.
- Proof: a completed fail-verdict gate log with non-empty repairs.json passes skill-completion and `batch-lane.ts repair` emits handoffs for rendered-variants and composition routes; a log with a real HALT (missing input, browser unavailable) is still refused by both; a fail verdict with repairs pending does not close the phase. Local bun test. (A,B,C)

## Split

Three independent standalone issues, one leaf each, run side by side, no blocked-by: each report closes when its own fix lands. (A)

## Where slots differ

- #391: B prefers per-path activation after state-changing ops (O1) and keeps shared-library change contingent on a reproduced failure; A and C pick the measured-visibility status.
- #391: B's stable-geometry stop (F3) is carried as a criterion, not a mechanism decision.
