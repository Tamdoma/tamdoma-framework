# Design: gate-repair-verdict

## Binding decisions, verbatim

From chart `issues/chart/mockup-lane-false-stops`, fork `review-verdict`, picked by A under autopilot on 2026-10-25 (operator values: simplicity, function over form, removing over adding, systems thinking, speed and price).

### Taken (review-verdict)

A's pick under autopilot (2026-10-25), round 3 answer `1a`:

- Only the `HALT: VALIDATION_FAIL: anti-ai-design-smell` line goes, in `rendered-variant-review.md` and `composition-slot-audit.md`. A review that completed writes a done execution status with complete coverage and a fail review verdict with findings and `repairs.json` (B). Kept HALT lines, exhaustively: `MISSING_INPUT`, `VALIDATION_BLOCKED` (incl. `BROWSER_UNAVAILABLE`), `VARIANTS_CONVERGED`, `SITE_MEDIA_DERIVATIVE_MISSING` (C). Phase acceptance stays a fresh gate run with `repairs: []` (`parallel.md` Repair Lane).
- Readers of the HALT string and of the envelope verdict (SKILL.md, `whole-skill-default.md`, recordings, fixtures, convergence handling) are inventoried and re-pointed so a failing set never reads as pass: Open for the plan with that constraint. `whole-skill-default.md` changes only if it emits repairs.
- Proof: the log the new text describes, fed to the real `skill-completion.ts` and `batch-lane.ts repair`, is accepted and repair handoffs are emitted for rendered-variant and composition routes; a log with a kept HALT is still refused by both; a fail verdict with pending repairs closes its phase neither by normal completion nor by `advance-phase`; a fresh accepted rerun closes it. Local bun test, no model run. Model compliance with the new text is unproven and stated in the design.
- Cost accepted: gate logs already written with the old line still get `GATE_LOG_HALTED`; each affected consumer re-runs the gate once (C).
- Rejected: exempt `VALIDATION_FAIL` in repair (skill-completion still blocks); any HALT with a repairs file (stale receipts); parsed facts in both consumers (changes the completion rule every skill uses).
- Standing dissent: none.

Excluded: the other two G1 forks (path-identity, visible-measurement) belong to their own standalone issues and bind nothing here.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the fix changes model-facing subroutine text, but every criterion is judged by deterministic consumers (`skill-completion.ts`, `batch-lane.ts repair`, `advance-phase.ts`) fed the log shape the new text describes, so the cheapest sufficient proof is bun tests at those consumers, red first on current main only for the instruction criterion (4); the consumer criteria are regression guards, because both consumers already accept a completed log without the HALT line and this leaf does not change them (B,C). No paid model run: agent compliance with the new text is unproven and the report says so. Recordings or fixtures carrying the old HALT line are re-recorded or corrected with their reason, never hand-patched to pass.

## Leaf architecture

- Owned surfaces: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` and `composition-slot-audit.md` (outcome lines and their emit steps), `.claude/skills/test-audit-design-impeccable/SKILL.md` lines naming the removed HALT, `subroutines/phases/whole-skill-default.md` is excluded: it emits no repairs and keeps its HALT (B,C), and tests under `.claude/hooks/tests/` (`gate-repairs-adapter.test.ts` and neighbours).
- Execution vs verdict: a completed review writes done execution status and complete coverage; the fail lives in the review verdict, findings and `repairs.json`. Execution failures stay failures (B).
- Consumers relying on changed state: `batch-lane.ts` `repair` (rejects `HALT:`, `status: failed`, `FAILED` outcome, residue coverage); `.claude/hooks/posttool/skill-completion.ts` HALT precedence and `completeDispatchResult`; `.claude/workflow/scripts/advance-phase.ts` repair-record detection and `--gate-handoff`; `.claude/workflow/orchestrator/parallel.md` Repair Lane (acceptance is a fresh gate run with `repairs: []`). Existing mechanism, bound (B,C): `.claude/hooks/posttool/posttool-core.ts` `checkedProgression` stops normal progression of a `repairs_with` phase (`repairs-gate-pending`), and `advance-phase.ts` refuses while the bound `repairs.json` is non-empty; criterion 3 proves both, and no new guard is built. Open for the plan: confirm both review phases carry `repairs_with` in every blueprint that runs them.
- Open for the plan: inventory every reader of `HALT: VALIDATION_FAIL: anti-ai-design-smell` and of the envelope `fail`/`halt` verdict (SKILL.md, `whole-skill-default.md`, convergence handling around `HALT: VARIANTS_CONVERGED`, recordings, fixtures) and re-point each so a failing set never reads as pass.
- Accepted cost: gate logs already written with the old line still get `GATE_LOG_HALTED`; each affected consumer repo re-runs the gate once.
- Exclusions: no exemption for HALT in `batch-lane.ts repair`; no change to the global completion rule in `skill-completion.ts`.
- Shared file: `controlled-probe-visibility` (issue hidden-tab-probe) also edits `rendered-variant-review.md`; whichever lands second rebases, no blocked-by.
