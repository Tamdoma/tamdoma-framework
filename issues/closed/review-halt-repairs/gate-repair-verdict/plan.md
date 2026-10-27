# Plan: gate-repair-verdict

Slot A plan.synthesis, 2026-10-25. Source: brief.md + design.md in this folder.

## Scope

Stop `rendered-variant-review.md` and `composition-slot-audit.md` (test-audit-design-impeccable) from writing `HALT: VALIDATION_FAIL: anti-ai-design-smell` when a review completed with findings. A completed review now ends with done execution status, complete coverage, a fail review verdict, and a non-empty `repairs.json` so `skill-completion.ts` accepts the log and `batch-lane.ts repair` emits repair handoffs. All other HALT lines stay. Instruction text only; no consumer code changes.

## Decisions

- D1: On the `rendered-variants` and `composition-slots` routes the fail outcome line becomes `VALIDATION_FAIL: anti-ai-design-smell` (no `HALT:` prefix) written into the execution log beside the findings/repairs paths. The `HALT Conditions` list in both subroutines drops `HALT: VALIDATION_FAIL: anti-ai-design-smell`. Kept HALT lines, exhaustively: `MISSING_INPUT`, `VALIDATION_BLOCKED` (incl. `BROWSER_UNAVAILABLE`), `VARIANTS_CONVERGED`, `SITE_MEDIA_DERIVATIVE_MISSING`.
- D2: SKILL.md scopes `HALT: VALIDATION_FAIL: anti-ai-design-smell` to the `default` route: Process step 9 gains the `default`-route qualifier and the shared HALT Conditions entry is annotated `(default route only)`. `whole-skill-default.md` keeps its HALT verbatim — it emits no repairs.
- D3 (design "Open for the plan" — reader inventory, resolved): nothing functional reads the removed line.
  - `batch-lane.ts repair` (`.claude/skills/_shared/scripts/batch-lane.ts:441`): reads `HALT:`/`status: failed` then log facts; the new shape has no `HALT:` so the receipt check passes and the bound non-empty `repairs.json` drives handoff emission. No edit.
  - `skill-completion.ts` (`haltOrFailedMatch` on the worker's terminal evidence): the new outcome line carries no `HALT:` and the log facts are DONE/complete, so the dispatch completes. No edit.
  - `advance-phase.ts --gate-handoff`: binds only `repairs.json`; refuses while it is non-empty, accepts `repairs: []`. No edit.
  - `posttool-core.ts checkedProgression`: `repairs_with` phases return `repairs` status — normal completion never advances them. No edit.
  - `gate-repairs.ts emit`: consumes findings `verdict`, not log text; fail emits, halt writes nothing. No edit.
  - `parallel.md` Repair Lane: documents `GATE_LOG_HALTED` for halted logs and `repairs: []` acceptance; already consistent — it never names `VALIDATION_FAIL`. No edit.
  - `whole-skill-default.md`, `quickref.md`: `quickref` only names the `anti-ai-design-smell` halt-code token, still true. No edit.
  - Convergence handling: `HALT: VARIANTS_CONVERGED` stays a HALT (kept line); `batch-lane repair` still refuses it via `GATE_LOG_HALTED`. A failing set can never read as pass through this path.
  - Committed recordings/fixtures carrying the old line or embedded old instruction text (`fixtures/image-slot-assignment/recordings/audit/{log.md,transcript-child.jsonl}`, `motion-probe-judgment/recordings/*/child-transcript.jsonl`, `recordings/variant-count-proofs/cases/*/transcripts/review-child.jsonl`, `fixtures/log-facts/slot-audit-142.md`, homepage-chain s5 transcripts): no test replays any of these through a HALT-refusing reader — media-intake-spine reads only `findings.json`/`repairs.json`, motion-probe reads `verdict.json`/meta, variant-count-proofs re-derives from `evidence.json`, slot-audit-142 is a pass-shaped log-facts fixture. They stay verbatim as provenance; per the design, hand-patching a log to pass is banned and none blocks a consumer.
  - Unmappable-finding case (`gate-repairs emit` exit 1, no `repairs.json` written): the log now ends `VALIDATION_FAIL` instead of `HALT: VALIDATION_FAIL`. `batch-lane repair` then refuses `GATE_RECEIPT_UNBOUND`/`repairs.json` absent rather than `GATE_LOG_HALTED`; the phase still cannot close (advance-phase: "no repairs.json bound to gate handoff") and the repair lane still cannot run. Same blocked outcome, same operator path. Consistent.
- D4 (design "Open for the plan" — `repairs_with` presence, confirmed): every blueprint that runs the two review routes binds `repairs_with`: `mockups-impeccable-audit` → `design-variant-batch`, `composition-maps-impeccable-audit` → `design-compose-batch` in `local-business-website`, `advertising-landing-page`, `ecommerce-website`, `national-brand-website`. The `default`-route audits (`design-system`, `design-components`) carry none, matching the kept HALT. No new guard is built.
- D5: Proofs are regression guards for criteria 1–3 and 5 (both consumers already accept a completed log without the HALT line; this leaf changes no consumer). Only criterion 4 is red-first. A route-specific `batch-lane repair` acceptance test is added because existing adapter tests exercise a `write-batch` gate, not the two audit routes.
- D6: Accepted cost, restated: gate logs already written with the old line still get `GATE_LOG_HALTED`; each affected consumer repo re-runs the gate once. Model compliance with the new instruction text is unproven (no paid run); the report must say so.

## Read-first

- `issues/open/review-halt-repairs/gate-repair-verdict/{brief.md,design.md}` — contract.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — Step 8 verdict bullets, HALT Conditions.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — Step 3 verdict bullets, HALT Conditions.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md` — kept-HALT reference shape.
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — Process step 9, HALT Conditions.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` + `test-verify/SKILL.md` Step 4 Repairs epilogue — precedent: fail verdict in log body, `result: DONE` facts, `repairs.json`, no HALT.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` gate-log checks (L415–453).
- `.claude/hooks/posttool/skill-completion.ts` — outcome evaluator (L255–400).
- `.claude/workflow/scripts/advance-phase.ts` — `repairs_with` close rule (L508–592).
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` `repairs` status (L425, L525).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — harness patterns (`createScratchRepo`, `boundRepairs`, `runRepair`) to reuse.
- `.claude/hooks/tests/completion-result-notice.test.ts` — `completeDispatch` in-process harness to reuse.
- `.claude/hooks/tests/posttool-progression.test.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts` — existing C3 proofs.
- `.claude/workflow/orchestrator/parallel.md` Repair Lane — acceptance contract.

## Needed interfaces

None new. `gate-repairs.ts` `ROUTE_KINDS` already carries `mockups-impeccable-audit` (`functional`, `distinctness`) and `composition-maps-impeccable-audit` (`missing_slots`); `batch-lane.ts repair`, `skill-completion.ts`, `advance-phase.ts` need no change.

## Waves

| Wave | Unit | Owned paths | Needs first | Shared resource |
|---|---|---|---|---|
| W1 | U1 | `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`, `.claude/skills/test-audit-design-impeccable/SKILL.md` | — | none |

Single unit → serial-solo: A implements the plan itself, no workers.

## File/criterion checklist

- U1 edits Step 8 (rendered-variant-review) and Step 3 (composition-slot-audit) so the fail bullet writes `VALIDATION_FAIL: anti-ai-design-smell` (no `HALT:`), drops the line from both `## HALT Conditions` lists, and keeps every other HALT. SKILL.md scopes `HALT: VALIDATION_FAIL: anti-ai-design-smell` to the `default` route in Process step 9 and the HALT Conditions list. Proves criterion 4 and supplies the log shape criteria 1, 2 and 5 verify.

Docs affected (one line each):
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — edited (D2).
- `.claude/skills/test-audit-design-impeccable/kit/quickref.md` — no edit: its `anti-ai-design-smell` halt-code note stays true.
- `.claude/workflow/orchestrator/parallel.md` — no edit: `GATE_LOG_HALTED` refusal text stays true for kept HALTs.
- `.claude/skills/test-verify/SKILL.md` — no edit: the Repairs epilogue already describes fail/halt verdicts correctly.
- No other agent or human doc names the removed line.

## Criterion proofs

| # | Criterion | Boundary | Before → after | Failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | Completed-review fail log accepted by `skill-completion.ts`; `batch-lane.ts repair` emits repair handoffs for both routes | real `completeDispatch` (in-process) and real `batch-lane.ts repair` CLI in a scratch repo, fed the new log shape plus a bound non-empty `repairs.json` staged via the real `gate-repairs.ts emit` | before: not exercised on these routes; after: `completeDispatch` yields `passed`, `repair` exits 0 and writes handoffs whose units carry `repair.kind` (`functional`/`missing_slots`) | a HALT reappearing in the fail path or the receipt/facts check refusing a completed review log (bug #392 regression) | `akrogon run-check --name gate-repair-verdict -- bun test ./.claude/hooks/tests/gate-repair-verdict.test.ts` (new file) | seconds | any edit to `batch-lane.ts`, `skill-completion.ts`, `gate-repairs.ts`, `repairs-envelope.ts`, or the three owned docs |
| 2 | A log ending in a kept HALT line is refused by both consumers | same two real boundaries | `completeDispatch` on `HALT: VALIDATION_BLOCKED …` → `blocked`/HALT; `batch-lane repair` on a `HALT: VARIANTS_CONVERGED` log → exit 1 `GATE_LOG_HALTED` | a regression that whitelists HALT outcomes into the repair lane | same command (kept-HALT cases in the new test file; existing `gate-repairs-adapter` halted-log and `completion-result-notice` HALT cases cover the generic mechanism) | seconds | same as C1 |
| 3 | Fail verdict with pending repairs never closes the phase by normal completion or `advance-phase.ts`; `repairs: []` closes it | `checkedProgression` `repairs` status; `advance-phase` gate close on bound `repairs.json` | before: already enforced; after: unchanged | a `repairs_with` phase auto-advancing on a completed gate log, or advance ignoring a non-empty envelope | `akrogon run-check --name gate-repair-verdict-c3 -- bun test ./.claude/hooks/tests/posttool-progression.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts` (existing tests: `repairs_with phase returns without advancing`, `repairs_with … under the batch skill never advances`, `refuses a gate close when the bound repairs list is non-empty`, `advances a gate phase on a clean bound repairs.json`) | seconds | edits to `posttool-core.ts`, `advance-phase.ts`, blueprint `repairs_with` bindings |
| 4 | The two subroutines and shared SKILL.md text no longer tell a completed review to write `HALT: VALIDATION_FAIL`; `whole-skill-default.md` keeps its HALT; SKILL.md scopes the line to `default` | the three owned instruction files + `whole-skill-default.md` read literally | before: `HALT: VALIDATION_FAIL: anti-ai-design-smell` present in all three files; after: absent from the two repair routes, scoped to `default` in SKILL.md, kept in `whole-skill-default.md` | instruction text reintroducing the HALT on a repairs route or deleting it from the default route | `akrogon run-check --name gate-repair-verdict-c4 -- bun test ./.claude/hooks/tests/gate-repair-verdict.test.ts` — new test file, text pins only (commands/codes, per repair-rule-text precedent). **Red on current main**: `HALT: VALIDATION_FAIL: anti-ai-design-smell` is present in `rendered-variant-review.md`, `composition-slot-audit.md` and SKILL.md — the fail-fast assertion names `rendered-variant-review.md`. | seconds | edits to the three docs or `whole-skill-default.md` |
| 5 | Every reader of the removed line or fail verdict still reads a failing set as failing | D3 inventory + the C1/C2 proofs + `advance-phase` non-empty refusal (C3) | before: fail reviews halted (read as cannot-review); after: fail reviews complete with a non-empty `repairs.json` that cannot close the phase | a consumer treating the new completed fail shape as a pass | same command as C1 (asserts emitted repair units carry the findings verbatim) plus the D3 inventory as evidence | seconds | any new reader of gate logs or the repairs envelope |

## Tests committed this pass

- New: `.claude/hooks/tests/gate-repair-verdict.test.ts` — C1 (complete-fail log accepted by `completeDispatch` → `passed`; `batch-lane repair` emits route-correct repair handoffs for `mockups-impeccable-audit` and `composition-maps-impeccable-audit` through the real `gate-repairs.ts emit`), C2 (kept-HALT refused at both boundaries), C4 (instruction-text pins).
- Run results: `gate-repair-verdict` — red at plan time exactly on the three C4 pins (`HALT: VALIDATION_FAIL: anti-ai-design-smell` still present in `rendered-variant-review.md` and `composition-slot-audit.md`, SKILL.md VALIDATION_FAIL lines unscoped); all C1/C2 cases green (10 pass, 3 fail). `gate-repair-verdict-c3` — green, 101 pass 0 fail (pre-existing behavior). Committed on the leaf branch as `9cfda9628`.

## Limitations

- Model compliance with the rewritten instruction text is unproven; every criterion is judged by deterministic consumers fed the log shape, per the design. Report must state this.
- Historical gate logs carrying `HALT: VALIDATION_FAIL` still refuse `GATE_LOG_HALTED` and require one fresh gate run each (accepted cost).
- No `merge_checks` or whole-suite run is required by the brief; only the planned criterion tests run.
