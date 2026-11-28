# Leaf-draft review B: satellite-batch-state (2026-11-24)

Read as the implementer. Disagreements only. Paths are under `.claude/`. Facts marked (agent) came from my lookup agents and I did not re-read them. I ran nothing. Evidence tier is better-than-training (repo code, 2026-11-24) unless a line says otherwise.

EPIC.md and both ISSUE.md files: none. Blocked-by: none missing or wrong on any leaf.

## satellite-pages-derive-currency

### C1. Criterion 1's "page file edited without assembly" has two answers

- `checkPageEvidence` never reads the page file. It receives the hash of the page body, which is the text after the frontmatter (agent: `skills/_shared/libraries/page-evidence.ts` `checkPageEvidence`, `skills/_shared/scripts/unit-outcomes.ts` `evaluateUnits`).
- A hand edit of the body fails `body_hash_mismatch`. A hand edit of the frontmatter only (title, meta description) passes every check.
- Consequence if built as written: an implementer who edits the title in the fixture gets a test that cannot pass. The leaf also changes a state it does not name: a complete page whose frontmatter was edited by hand reads pending today and reads current after the change.
- Correction: the criterion says "body edited without assembly". State changes names the frontmatter case as current by design.

## assembly-brief-recorded

### A1. Criterion 1's last clause cannot fail and names another leaf's file

- Satellite `check-review-edit.ts check` reads no brief and runs no assembly. It compares link sentinels, link targets, titles and missing pages (agent: `skills/write-review-copy/scripts/check-review-edit.ts`).
- The clause "the satellite `check-review-edit.ts check` passes" is therefore true on main and stays true whatever this leaf does. The file belongs to copy-review-record.
- Consequence if built as written: one clause proves nothing, and it reads as a dependency on a leaf this one is not blocked by.
- Correction: drop the clause. The first two clauses (`ASSEMBLY_OK` through the returned brief, red first, and `assertBodyBindings`) hold the proof.

## copy-review-record

### R1. Criterion 4 names a test file

- "Proof: the satellite cases of the existing `check-review-edit.ts` test file."
- Evidence: practitioner, `chart-issues/assets/shapes.md` Preflight and validation: the audit refuses a criterion naming a test file.
- Correction: "Proof: one deterministic test at the CLI boundary".

### R2. The seal has no stated way to be run without a review session, and leaf 4 promises ten callers that need one

- The seal needs a before record, a review log reading `DONE` with complete coverage, and a handoff. Its CLI is "Open for the plan".
- verify-reviews-repairs promises that four harnesses "run the seal for the review they skip". At the skip point none of the three inputs exists (agent: zero matches for `write-review-copy`, `check-review-edit` or `.before.json` in `run-satellite-update-replay.ts`, `record-fixture-weave.ts`, `record-satellite-write-stage.ts`).
- Consequence if built as written: the two leaves are planned apart and the harness side finds a seal it cannot call.
- Correction: Interfaces fixes three things now. The inputs are plain files. A handoff with no `unit_ids` seals the whole lane. The order a caller without a session runs is `record`, `check`, write the log, seal. See V4 for the callers.

## verify-reviews-repairs

### V1. Criterion 1 cannot pass: a handoff `route` does not get a second skill past the route checks

- The design says "`phaseRouteForSkill` gives the second skill no route, so the handoff carries `route: satellite`".
- `hooks/validation/validate-handoff-schema.ts` `validateRouteContracts` adds `phase-route-required` when the phase gives the skill no route and the skill has a routes map. That condition does not read the handoff's `route`.
- `hooks/infrastructure/verification-gates.ts` returns "declares no route; add route: to the phase" on the same condition, before it reads the handoff's `route`.
- `write-review-copy` has a routes map and no `batch:` block (agent). `write-satellite-batch` has `batch:`, which is why `repairs_with` passes today.
- I read both route checks myself. This error came from my own review-loop notes (K2).
- Consequence if built as written: every review handoff under `content-verify` is refused, with a route or without one. Neither file is in the owned surfaces.
- Correction, two options:
  - O1: the phase declares the review's route and `phaseRouteForSkill` returns it for the `reviews_with` skill. That is one function with five callers (agent: `subroutine-registry.ts`, `handoff-resolver.ts`, `context-build.ts`, `verification-gates.ts`, `validate-handoff-schema.ts`). The handoff needs no `route`, and the "refuses one without a route" clause goes away. L1 and L2 change wording.
  - O2: both checks honor the handoff `route`. Two files join the owned surfaces.
- I recommend O1. It keeps the route in the blueprint, where the phase's own route already lives.

### V2. Criterion 7's harness half has no test to live in

- The criterion's proof is "the checker's fixtures and the harness's cases test".
- `hooks/tests/satellite-live-replay-cases.test.ts` holds eight cases: argument parsing, the fixture-root refusal, `--print-plan` and route text. I read the case names.
- No deterministic test runs the real `runGatePhase`, `runRepairSession` or `runReplay`. Other tests replace them with mocks (agent; I confirmed the `runGatePhase` mock in `record-satellite-write-stage.test.ts`).
- The only charting proof on this part is `--print-plan`, whose limits read "plan only; no session ran; no green full replay on record".
- Evidence for the rule: practitioner, `shapes.md` Preflight and validation (a criterion may not depend on machinery missing from the default branch, and a pre-existing key part may not rest only on a proof's limits) and `standing-design.md` (no leaf builds machinery to prove its own product).
- Consequence if built as written: the leaf either builds session and gate seams for the harness, which is machinery, or merges a harness edit that nothing ran.
- Correction: criterion 7 covers the checker only. Its passing evidence and named negative fixtures exist today (agent: `check-satellite-live-replay.test.ts`). The harness edit stays in What, and the interpretation names it as unproven until the next recording, beside the lane rule.

### V3. Criterion 6 is true before and after for three of the four harnesses

- "Each named harness that skips the review runs the seal, and its existing deterministic test stays green with the record present."
- `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` and `record-satellite-write-stage.ts` have no test of their content phase flow. Their tests cover helpers, one late stage, and failure cleanup with every seam mocked (agent).
- The first two run `prepare-briefs.ts` inside a paid session (agent).
- Only `record-fixture-weave.ts` has a test that runs the real recorder with real prep, and one case with real verify (agent: `hooks/tests/fixture-weave-recorder-repair.test.ts`).
- Consequence if built as written: the criterion passes with the seal call missing or wrong in three harnesses. The cadence capture then fails on its update leg after its paid first leg.
- Correction: criterion 6 claims what is proven. Prep creates the record once. The fixture-weave recorder passes real verify with the record present, red first without its seal. The other three harness edits are named unproven until their next run.

### V4. Six test files outside the owned surfaces go red, and "run the seal" is not specified for any caller

- Once prep creates the record, every flow that runs prep and expects a clean verify sees all pages due.
- Six test files run `prepare-briefs.ts` and then `verify-network.ts` (agent): `write-satellite-content/test/verify-network.test.ts` (also `renderSites`), `hooks/tests/client-voice-spine.test.ts`, `hooks/tests/fixture-weave-recorder-repair.test.ts`, `arch-define-entity/test/editorial-identity-e2e.test.ts`, `write-satellite-content/test/content-batch-negative.test.ts`, `arch-plan-satellite-network/test/one-client-link-e2e.test.ts`.
- The design leaves the list "Open for the plan" and owns only the harness tests.
- With the four harnesses that is ten callers. Each must run `record`, `check`, write a log and a handoff, then the seal (R2).
- Consequence if built as written: the leaf branch fails five suites it does not own, and ten callers each hand-copy the same four steps.
- Correction: the six files join the owned surfaces. One helper under `workflow/scripts/lib/` runs the four steps through the real CLIs, and harnesses and tests import it. The seal stays the record's only writer.

### V5. Criterion 3's closing cycles leave out the halt this leaf adds

- The criterion lists "a failed gate, a repair, a clean review, a clean gate".
- Under L3 a review is dispatched only after a gate run halts `VERIFY_COPY_REVIEW_DUE`. The order this leaf produces is failed gate, repair, halted gate, review, clean gate.
- The halted run leaves a failed gate record. The close passes only if `recordSuperseded` clears it, and it sits among the records `repairAcceptedByGateRerun` checks after a failed repair (agent: `workflow/scripts/advance-phase.ts`).
- Consequence if built as written: the close test proves an order that never occurs, and a refusal caused by the halted record ships untested.
- Correction: both closing cycles include the halted gate record.

### V6. The review's pass returns nothing from the completion hook, not `repairs`

- The design says "`posttool-core.ts` `processProgression` returns `repairs` under a `repairs_with` phase, so the review's pass does not advance it".
- `getMatchedPhaseIndex` matches only when the completing skill is the phase's `skill`. Any other skill gets no progression result and no `repairs-gate-pending` emit (agent: `hooks/posttool/posttool-core.ts`).
- Consequence: the walk still does not advance, so the outcome holds. Nothing prompts the gate rerun after the review.
- Correction: `phases/verify.md` states the rerun as the step after the review. The design line is corrected.

### V7. Criteria 1, 5, 6 and 7 name test files

- "the admission rule's own test", "the existing render-sites test file", "the prep test and each harness's test", "the checker's fixtures and the harness's cases test".
- Evidence and correction as in R1.

## Order of weight

V1 stops the review loop from starting. V2, V3 and V4 decide whether the leaf's criteria prove its harness and fixture changes. The rest are wording fixes.
