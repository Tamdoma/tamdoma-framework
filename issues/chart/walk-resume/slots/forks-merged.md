# walk-resume forks, merged A and B (2026-10-17, HEAD e5c0d452d)

Inputs: A's fork files (Question, Carries, Findings, written before B's notes) and [forks-B.md](forks-B.md). Tags name the slots that wrote each line.

## Facts
- F1: a rerun on the same handoff key replaces the active record and its `failure_evidence`, and the old attempt is kept in `attempt_records` (`hook-state-tracking.ts:112-127`, `:216-243`). `blueprintPhaseRecords` reads only the active map, so it returns one record per key (`advance-phase.ts:134-152`). #261's literal explanation does not repeat at this HEAD, but triage problems keyed to the handoff outlive the replacement (B). A had left this open.
- F2: neither a last phase nor `invokes_blueprint` has a checked close. advance-phase needs a completed dispatch (`advance-phase.ts:760-775`), and no hook reads `invokes_blueprint` (`blueprint-call.md:12`) (B, A's open question). The call runbook already expects a "caller return checkpoint" after the callee finishes (`blueprint-call.md` Drive Rule step 8) (A).
- F3: `loadDeclaredArgTypes` ignores a variant's `when` (`subroutine-registry.ts:174-215`), so it says which keys have a type, not which a route supplies (B).

## Residue verdicts
- Pick: one evaluation that admission, completion, recheck and phase close all read (A,B). A finished run of the same gate for the same work replaces the earlier active findings, pass or fail, and history is kept (A,B). A finished failed retry is still a failure and clears nothing (B).
- Work identity (B, A agrees): the phase entry, the skill and the gate, plus the unit for unit-scoped phases. Never the gate id or the handoff path alone.
- Acceptance is current only for its own evidence, phase entry, bindings and artifacts. An acceptance stamped with a null entry time is not current, which closes the bypass at `residue-triage.ts:443-446` (B).
- Hard breaks: a still-live hard break is never acceptable (A,B, accepted-residue lock). `isStaleHardBreak` (`advance-phase.ts:535-541`) clears a hard break when the window lacks failure evidence even with no completed replacement, so the shared rule must require a completed replacement (B).
- Completion keeps the failing gate result as evidence and decides blocking from the shared evaluation, not from the exit code alone (B, `skill-completion.ts:1174-1198`, `:1526-1535`).
- Rejected: patching each reader separately (A,B).
- Differ: none.

## Phase reconcile
- B: an explicit checked operation the orchestrator runs on resume. It resolves the saved name in the effective sequence including extensions (`phase-actor.ts:540-545`), fixes the index and every index-bearing reference in one `withProgression` transition (`hook-state-checkpoint.ts:553-589`), keeps the entry time for an index-only fix, and refuses a removed or ambiguous name with the candidates. `enter-blueprint --at` is not reused, because it deletes walk records (`:828-830`).
- B: a missing entry time is a fresh entry of the same phase with fresh verification. Old acceptances do not carry over, and no entry time is backdated.
- A agrees with B and adds one link: the refusal that detects a stale tuple names the reconcile command, so the sensor points to its actuator. C's automatic reconcile on read is dropped because other state carries phase indexes too (B, R5).
- Differ: none.

## Phase zero
- Q1, B: delete project-init from the four blueprints, after moving its business-input setup into info-gathering (`advertising-landing-page.md:415-443`), with reconcile delivered first and an explicit migration for parked walks. Rejects a nominal dispatch (A,B).
- Q1, A (new option): keep project-init and set `checkpoint: true`, so it closes on the operator's existing approval path. Precedent: technical-seo-fix `deliverable-discovery` is `skill: manual`, `checkpoint: true`, `actor: system`. No index shift, no setup move, no reconcile dependency. Phase 0 prose drops only commands proven to run before entry (B's E9 shows the rest is real work).
- Q2, A: one blueprint check that every `skill: manual` phase has `checkpoint: true`, so every manual phase has one close path, the operator's approval. It flips the six other cases: `fixture-setup`, `pr-final-review`, `consumption-finalize` and the three `seo-audit-call` phases, where the approval is the runbook's caller return checkpoint.
- Q2, B: a check is right only after the terminal and call-return closes are settled, with no position or prose allowlist. A's rule settles them with the existing approval path.
- Differ: Q1 delete (B) against checkpoint (A).

## Gate inputs
- Pick: the static option, corrected by B (A concedes the runtime option). A test proves that each active gate has a typed binding source for each reachable route and phase, where the source is a required input of the receiving procedure, a declared output of the same dispatch, or a derived binding such as `dist_root`. It evaluates variants with their `when`, never the unioned type map (B, F3). The runtime unbound failure stays (A,B, D5 lock).
- Rejected: adding gate placeholders to admission at run time, because admission validates the receiving procedure's manifest (`validate-handoff-schema.ts:1434-1473`) and a second input contract would sit beside it (B). Rejected: drafting a fake `design_system_path` for create runs (A,B).
- token-contrast splits by route with the existing `routes` field: default checks `output_path/tokens.yaml`, satellite `output_path/05-design-system/tokens.yaml`, targeted the bound `design_system_path`. A missing file fails with its path, and no other candidate stands in (B, A agrees). `verification-gates.test.ts:370-372` changes with a `Test-Change:` trailer (A,B).
- dev-build-astro: for each route whose gates bind `project_path`, the gate placeholder and the receiving manifest name the same field, and the plan records one choice per route. No resolver guesses between `output_path` and `project_path` (B's Q4, A's rule).
- Route-split gates get new ids, so old wildcard findings must clear through the residue-verdicts rule (B, R14).
- Differ: none left.

## Forked decisions
- Pick: keep both skills forked, collect choices and approvals in the parent before dispatch or read a current approval record, drop AskUserQuestion from both tool lists, and replace asking prose with a report or HALT the parent recovers from (A,B). Secrets stay in their holder and only names travel (B).
- The doctor readiness report is completed work, not a HALT. A mutating step with a missing input or approval stops before mutation (B).
- One frontmatter check: a skill with `context: fork` cannot list AskUserQuestion in `tools` or `allowed-tools` (A,B). No word ban in procedure text (B).
- Legacy 0.3.0 new-mode purchase: the fork shapes the matrix (`prep/operator-approve.md`) and HALTs with it. The parent records the operator's answer naming each site's domain, account, price, currency and the caps, and the re-dispatched fork refuses a missing or mismatched record before any billable call. The record's file and shape are the plan's, and the 0.4.0 `purchase_approval` schema is not reused without that check (B's Q5, A's rule).
- Rejected: running the skills inline (A,B).
- Differ: none.
