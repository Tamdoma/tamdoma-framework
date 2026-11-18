# Plan: unit-dispatch-signal

Scope: one exported predicate makes "this handoff dispatched batch units" mean
`work.items` non-empty array AND `inputs.manifest_path` a string; every
outcome-store read/write and manifest-comparison site routes through it. A
review handoff carrying `inputs.unit_ids` plus a domain manifest keeps its
manifest fingerprint, touches no store, and stops being compared as a unit
manifest at phase close.

## Decisions

- D1: `isUnitDispatch(handoff: Record<string, unknown> | null | undefined): boolean` exported from `.claude/skills/_shared/scripts/unit-outcomes.ts`. True iff `handoff.work.items` is a non-empty array AND `handoff.inputs.manifest_path` is a string. Reuses the module's `isRecord`; accepts nullable callers' handoff shapes. This is the only definition; the five call sites consume it, no local copies (design "One exported predicate").
- D2: `.claude/hooks/posttool/skill-completion.ts` line ~277: condition becomes `isHandoffSkill && isUnitDispatch(handoff)`. `evaluateAttempt` itself is unchanged — it still throws on a missing manifest for a predicate-true handoff, which is what criterion 2's control guards.
- D3: `.claude/hooks/infrastructure/verification-gates.ts` `unitArtifactPaths`: only the `readOutcomeUnits` block is gated by `isUnitDispatch`; the `work.items[].output_path|path` loop stays ungated (it is handoff data, not a store read).
- D4: `.claude/hooks/infrastructure/verification-gates.ts` `problemRecordContext`: `ctx.manifest` (path + sha fingerprint) stays computed for every record that names a manifest (design: "the manifest fingerprint stays for every record"); only the `readOutcomeUnits`/`ctx.evaluator` block is gated by `isUnitDispatch`.
- D5: `.claude/workflow/scripts/advance-phase.ts`: `manifestDirForRecords` picks a record's `manifest_path` only when `isUnitDispatch(entry.handoff)`; `checkManifestRule`'s `recordManifest` returns null for non-predicate records, so a review record's domain manifest counts for neither the "some record matches --manifest" check nor the "different manifest" refusal. `isRepairRecord` is unchanged (repair records stay out of generation either way). The unfinished/failed-record loop is untouched — a review record still goes through `units.length === 0` there, keeping the unfinished and failed-dispatch checks (design "stays in the unfinished and failed-dispatch checks").
- D6: `.claude/workflow/orchestrator/parallel.md`: delete the sentence "Add no `manifest_path`, because it would make the completion hook evaluate outcomes." from the rewrite Step 2 bullet. Adjacent text unchanged.
- D7: Predicate name `isUnitDispatch` (matches leaf slug); no `unit_ids` handling — `inputs.unit_ids` is a review detail, never read by the predicate, which deliberately cannot tell a review from a worker by its inputs.
- D8: Tests: `.claude/hooks/tests/unit-dispatch-signal.test.ts` (in-process `completeDispatch`, criteria 1-3) and `.claude/hooks/tests/unit-dispatch-signal-close.test.ts` (env-pinned temp root, advance-phase CLI subprocess plus direct `problemRecordContext` call, criterion 4). Both use the existing harnesses (`createTempProjectRoot`, `mutateHookStateStrict`, the `test-pa-worker`/`test-uds-*` SKILL.md pattern from `dispatch-outcome.test.ts` / `phase-close-obligations.test.ts`).

Open for the plan: none stated in design.md; no open questions.

## Read-first

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `handoffUnitItems` (work.items reader), `evaluateAttempt` (throws `carries no inputs.manifest_path`), `withOutcomeLock` (creates `unit-outcomes.json.lock` — the store-touch observable), `requestManifestFor`.
- `.claude/hooks/posttool/skill-completion.ts` — lines 93-95 (untyped `evaluateAttempt` require; add `isUnitDispatch` to it), ~277 (the gate), 509 `recordDispatchSkillFailure`.
- `.claude/hooks/infrastructure/verification-gates.ts` — 80 `readOutcomeUnits`, 95 `unitArtifactPaths`, 182 `problemRecordContext`, 43 (require block).
- `.claude/workflow/scripts/advance-phase.ts` — 74-90 (`OutcomesApi` typed require; add the predicate there), 207 `isRepairRecord`, 367 `manifestDirForRecords`, 463 `checkManifestRule`, 182 `handoffUnitIds`.
- `.claude/workflow/orchestrator/parallel.md` — line 108 (warning sentence).
- `.claude/hooks/tests/dispatch-outcome.test.ts` — harness pattern for `completeDispatch`.
- `.claude/hooks/tests/phase-close-obligations.test.ts` — advance-CLI harness (seedRecord, blueprintHandoff, seedManifest, advance()).
- `.claude/hooks/tests/fixtures/outcome-spine/stage-7/worker-handoff.json` — the no-manifest control handoff (items, `inputs: {}`).
- `learnings/LESSONS.md` lines 24-25 — outcome store idempotency: retry attempts need a distinct attempt id / log fingerprint.

## Checklist

### Wave 1 — U1 (serial-solo; every wave holds one unit)

Owns: `.claude/skills/_shared/scripts/unit-outcomes.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/infrastructure/verification-gates.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/orchestrator/parallel.md`, `.claude/hooks/tests/unit-dispatch-signal.test.ts`, `.claude/hooks/tests/unit-dispatch-signal-close.test.ts`.

1. Export `isUnitDispatch` from `unit-outcomes.ts` (D1).
2. Gate `evaluateAttempt` in `skill-completion.ts` (D2).
3. Gate the two store reads in `verification-gates.ts` (D3, D4).
4. Gate `manifestDirForRecords` + `recordManifest` in `advance-phase.ts` (D5).
5. Delete the `parallel.md` warning sentence (D6).

Doc checklist: `.claude/workflow/orchestrator/parallel.md` is the one human doc touched (sentence deletion). No agent doc affected.

## Criterion proofs

Each new test is shown red at plan time for the legs broken on the old code,
green legs recorded as controls. Proof runner: `bun test` directly on the test
file (repo runner: `bun run hooks:selftest` wraps `bun test`; per-file
`bun test <file>` is the same runner narrowed and exists at base).

| C | Test | Boundary / observable | Command | Size | Rerun trigger |
|---|------|----------------------|---------|------|----------------|
| 1 | `unit-dispatch-signal.test.ts` "non-batch manifest_path writes/reads no store" | `completeDispatch` on `test-uds-crawl` (argument-kind handoff) + handoff with `inputs.manifest_path` and no `work` (and an `items: []` variant). Observes `<manifest-dir>/unit-outcomes.json` and `.lock`: absent with no store; byte-identical store and still no lock beside a seeded store; no `unit-outcomes eval error` in `failure_evidence`. Catches: the #652 stray store/lock in a crawl folder. | `akrogon run-check --name uds-c1 -- bun test .claude/hooks/tests/unit-dispatch-signal.test.ts` | seconds | any change to the three source files |
| 2 | same file, "items without manifest records no failure" | `completeDispatch` with the fixture `outcome-spine/stage-7/worker-handoff.json` content (items, `inputs: {}`), log present. Observes stored `failure_evidence` is undefined. Catches a predicate that forgets the manifest conjunct — `evaluateAttempt` would throw `carries no inputs.manifest_path` into `failure_evidence`. | same command | seconds | same |
| 3 | same file, "single/rewrite/repair dispatches record units" | Three `completeDispatch` calls: single-item batch → `unit-outcomes.json` beside manifest has `u1` `complete`; rewrite round (manifest gains top-level `rewrite:` mark, new attempt id/log) → same request, second attempt recorded; repair handoff (`inputs.manifest_path` → repairs envelope) → store beside the envelope records the repair unit. Plus `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` green. | `akrogon run-check --name uds-c3 -- bun test ./.claude/hooks/tests/unit-dispatch-signal.test.ts`; `akrogon run-check --name uds-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` | seconds; ~minutes for spine | same plus unit-outcomes.ts evaluator changes |
| 4 | `unit-dispatch-signal-close.test.ts` | `advance-phase.ts` CLI: batch records `h1`/`h2` cover manifest m1's units; review record `r1` carries `inputs.unit_ids` + domain manifest m2. Asserts (a) `advance --manifest m1` exits 0 (red before: `record r1 names manifest m2`); (b) adding batch `h3` naming manifest m3 refuses naming m3; (c) `r1` with `failure_evidence` refuses the close; (d) `problemRecordContext(r1)` returns `manifest` fingerprint set and `evaluator` undefined even beside a seeded store, and neither `unit-outcomes.json` nor `.lock` exists in the m2 dir. | `akrogon run-check --name uds-c4 -- bun test .claude/hooks/tests/unit-dispatch-signal-close.test.ts` | seconds | same plus advance-phase |
| 5 | stands in via criterion 4's file | No dedicated C5 assertion: a prose-wording check on the runbook decides pass/fail on model-written text, which the brief's standing-design instruction forbids as a proof. Criterion 5 is proven by criterion 4's functional legs (the review record closes with no manifest comparison or evaluator binding — the behavior the deleted sentence warned about), and the sentence deletion is in the diff itself. | same command as C4 | seconds | parallel.md edits |

### Decision-condition check (each condition a decision can break)

- D2 could evaluate for `work: {}` or `items: []` → C1 asserts both no-`work` and empty-`items` legs write nothing. Red shown via the no-`work` leg on old code; the empty-items leg is a guard on the new predicate's strictness.
- D2 could evaluate for items without manifest → C2's assert on `failure_evidence === undefined` fails only if evaluation ran (evaluator throws) — direct break case.
- D4 could drop the fingerprint with the evaluator block → C4(d) asserts `ctx.manifest` set while `ctx.evaluator` undefined beside a store that would fill it; on old code `evaluator` is present.
- D5 could keep comparing non-predicate manifests → C4(a) red before (refusal `names manifest m2`); C4(b) proves predicate-true different manifests still refuse; C4(c) proves the record still sits in the failed-dispatch loop.
- D1 predicate could be duplicated with drift → one export, all call sites use it; C1-C4 exercise all five call sites (the `unitArtifactPaths` read is proven by C4(d) counting `fs.readFileSync` calls against `unit-outcomes.json` around the real `problemRecordContext` — the review handoff has no `work.items`, so perUnitArtifacts alone cannot distinguish a read; corrected per review F2).
- Time-dependent expectations: none — all assertions are structural/presence.

## Verification

Red recorded at plan time (runner `bun test <file>` — a path arg needs `./`):

- `check uds-c1r2: 1 .../check-uds-c1r2-1794959233900-2083332.log` — C1 all three legs red: `unit-outcomes.json` and lock created (no items, empty items, seeded store mutated with a new empty-units request). C2 green, C3 both legs green (controls).
- `check uds-c4: 1 .../check-uds-c4-1794959237104-2089245.log` — C4 test 1 red: `advance-phase: refused: record .spec/testing/handoffs/r1.json names manifest /.spec/testing/manifests/review-domain.yaml, not /.spec/testing/manifests/m-uds.json`. C4 test 4 red: `ctx.evaluator` present (`unit_revisions: {}` over the seeded store). The C5 sentence assertion that also ran red is deleted as a prose-wording check (review F1); C5's functional proof is unchanged.

## Implementation notes

- 2026-11-18 check.fix (reviews F1/F2): C5's proof is criterion 4's functional legs, not a prose-substring assertion on `parallel.md` — a wording check on an agent-written runbook decides pass/fail on model-written text, which standing-design's model-choice line and the check-issue rules forbid. The sentence deletion stays in the diff. C4(d)'s store-read proof is corrected: `unitArtifactPaths` would read `unit-outcomes.json` but produce an empty map for the review handoff (no `work.items` units), so the assertion counts `fs.readFileSync` calls ending in `unit-outcomes.json` around the real `problemRecordContext` call — it must see zero. This detects either gated call site reading the store.
- After implementation: rerun `bun test ./.claude/hooks/tests/unit-dispatch-signal.test.ts`, `bun test ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts`, `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` (green requirement), each via `akrogon run-check`. `checks` (`bun run framework:verify:cheap`) is not required by the brief and is not added.

## Blockers

None. `akrogon status` shows `env_names: []` and no `Missing:` lines; no credentials named by the design.
