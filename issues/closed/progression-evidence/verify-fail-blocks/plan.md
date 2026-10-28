# Plan: verify-fail-blocks

`gate-repairs.ts run-dir` resolves the handoff's effective phase through `resolveHandoffPhaseDetailed` (the `parseEffectivePhases` reader `advance-phase.ts` shares via phase-actor) and prints the run dir only when that phase declares `repairs_with`, else `NOT_REPAIRS_GATE` with exit 0. test-verify runs `run-dir` first on every route: `NOT_REPAIRS_GATE` writes only the log (`result: FAILED` + `coverage: complete` on FAIL, `result: DONE` on PASS); a run dir runs the Repairs epilogue as today. The "DONE whatever the verdict" sentence is deleted.

## Decisions

- D1 — `gate-repairs.ts` `run-dir` gains phase resolution: `resolveHandoffPhaseDetailed(handoff, handoff.skill)` from `.claude/hooks/infrastructure/handoff-route.ts` (same family import `context-build.ts` already makes from skills code). Any non-`resolved` status fails `gate-repairs: <reason>` on stderr, exit 1 — never `NOT_REPAIRS_GATE` (unresolvable phase is loud by design). `handoff.skill` is optional in the handoff schema; a missing skill resolves the name match only. `GateHandoffLike` gains optional `mode`, `blueprint`, `skill`, `scope` (the `HandoffRouteCarrier` shape). `gateHandoffIdOf` still validates `id` first so the existing bad-id refusal is unchanged. `ROUTE_KINDS` stays the finding-kind table; `emit`/`write-findings` unchanged.
- D2 — A repair gate is `parsed.repairs_with !== undefined` on the resolved phase, nothing else. Blueprint truth, not the route table: a blueprint declaring `development-render-verify` with no `repairs_with` (the shape `_template.md`'s fenced example shows) prints `NOT_REPAIRS_GATE` even though the phase is a `ROUTE_KINDS` key; `website/local-business-website`'s `development-render-verify` (`repairs_with: dev-assemble-batch`) prints the run dir — the deliberate-break probe. Verified at plan time: `_template.md`'s frontmatter declares only placeholder phases; its `development-render-verify` lives in a fenced yaml example `parseEffectivePhases` cannot see, so the test seeds a `test-vfb-gate` blueprint fixture mirroring that shape instead of using `_template`.
- D3 — `run-dir` state reads: `readEffectivePhases()` reads `.spec/orchestrator/state.md` (or the workspace state under `workspace:`), honoring `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`. No workspace-state fallback to handoff.blueprint alone: a missing state or blueprint mismatch is a loud refusal, matching the reader `advance-phase.ts` uses for the same handoff.
- D4 — `test-verify/SKILL.md` Step 4: the "completed run is `result: DONE` ... whatever the verdict" sentence is replaced by: a completed run is `result: DONE` on PASS; on FAIL it is `result: FAILED` with `coverage: complete` when the run is not a repairs gate (the `readLogFacts`/`skill-completion.ts` `LOG_RESULT_FAILED` boundary enforces it). The "#### Repairs epilogue" section gains a first step: run `bun .claude/skills/_shared/scripts/gate-repairs.ts run-dir "$ARGUMENTS"`; `NOT_REPAIRS_GATE` writes neither `findings.json` nor `repairs.json` and ends the epilogue; a printed dir continues the epilogue verbatim. The epilogue header no longer keys applicability on `ROUTE_KINDS`; it states the phase's effective declaration (`repairs_with`) decides, which `run-dir` answers.
- D5 — `check-gate-run-receipts` fixture: the receipt keeps the epilogue hash its recorded run consumed (corrected in check.fix after review B-F1: re-pinning it to the live hash would falsify provenance). The epilogue edit is declared in the new sidecar `receipt.epilogue-drift.json` (`declared_sha256` = live `epilogueSectionSha()`, reason, `recorded_sha256`); `check-gate-run-receipts.ts` accepts a declared drift by sidecar and still returns `epilogue-changed` for an undeclared edit. A future re-record through `run-gate-receipts-live.ts` refreshes receipt and sidecar together.
- D6 — Existing `run-dir` callers' fixtures gain the fields the resolution needs (`skill: test-verify`, `mode: blueprint`, `blueprint`, `phase`) plus a seeded `.spec/orchestrator/state.md` in blueprint mode, because `resolveHandoffPhaseDetailed` requires live-state resolution: `gate-repairs-adapter.test.ts` (existing `run-dir` assertions use `content-writing-verify`, a repairs gate) and `foundation-split-acceptance.test.ts` (comp lane uses the real `development-foundation-data-verify`/`development-foundation-component-verify` phases of `website/local-business-website`). One new blueprint fixture: `test-vfb-gate` under `.claude/workspaces/global/blueprints/` (written inside the scratch `.claude` symlink, removed in `afterAll`) declaring `development-render-verify` without `repairs_with` — the `_template` frontmatter cannot serve as the no-repairs `ROUTE_KINDS` case (D2).
- D7 — `parallel.md` unchanged: the direct-dispatch repair lane already calls `run-dir` only on `repairs_with` gates, so the printed dir is identical there. No other script calls `run-dir` (grep: SKILL docs, the two test files, `parallel.md`).

Open limitation preserved: `run-dir` on a non-blueprint-mode walk or a stale handoff still errors loudly per D1; `NOT_REPAIRS_GATE` covers only a resolvable phase.

## Read-first

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `runDir`, `gateRunDir`, `gateHandoffIdOf`, `GateHandoffLike`, `ROUTE_KINDS`.
- `.claude/hooks/infrastructure/handoff-route.ts` — `resolveHandoffPhaseDetailed`, `HandoffRouteCarrier`, status/reason shapes.
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `readEffectivePhases`, `phaseAdmitsSkill`, `ParsedPhase.repairs_with`.
- `.claude/hooks/posttool/skill-completion.ts` — `LOG_RESULT_FAILED` failure class, `completeDispatchResult`, `processVerifiedSkillCompletion`.
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression`: `repairs_with` → orchestrator close; else `advanceFromChecked`.
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule`, `recordSuperseded`, `blueprintPhaseRecords`.
- `.claude/skills/test-verify/SKILL.md` — Step 4 line 235 (`result: DONE` sentence) and "#### Repairs epilogue".
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — scratch-repo `run-dir` cases.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — spawned-hook `admit`/`forkedReceipt`/`stopAgent`/`advance` harness.
- `.claude/hooks/tests/foundation-split-acceptance.test.ts` — real-CLI comp lane + blueprint state seeding.
- `.claude/workflow/scripts/check-gate-run-receipts.ts` — `epilogueSectionSha`, receipt validator.
- `learnings/LESSONS.md` — read; the 2026-09-13 `./`-prefix bun-test rule and the 2026-10-05 leaf-worktree `bun install` rule apply; no mechanism-matching lesson.

## Interfaces

```ts
// gate-repairs.ts — widened handoff input (HandoffRouteCarrier-compatible)
export interface GateHandoffLike {
  id: string;
  mode?: string;
  blueprint?: string;
  skill?: string;
  phase?: string;
  scope?: string;
  outputs?: Record<string, unknown>;
  inputs?: Record<string, unknown>;
}

// run-dir <handoff>: prints NOT_REPAIRS_GATE or the resolved run dir; exit 0.
// exit 1: gate-repairs: <resolution reason | id/output error>; exit 2: usage.
```

Reused, not rebuilt: `resolveHandoffPhaseDetailed`, `gateRunDir`, `gateHandoffIdOf`, `readLogFacts`, `checkGateRule`, `advance-phase.ts` CLI, `completeDispatchResult`, `decideSkillOutputPath` (unchanged log-lane contract), `epilogueSectionSha`.

## Waves

Every wave holds one unit → serial-solo: A implements the plan itself, no workers.

- W1 U1 — "verify-fail-blocks". Owns `.claude/skills/_shared/scripts/gate-repairs.ts`, `.claude/skills/test-verify/SKILL.md`, `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json`, `.claude/hooks/tests/gate-repairs-adapter.test.ts`, `.claude/hooks/tests/foundation-split-acceptance.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`, `.claude/hooks/tests/verify-fail-blocks.test.ts` (new). Shared test resource: none (each test owns its temp root). Depends on: nothing.

Plan-seat note: the test half of this plan is already written and committed (`dd83b88`) with the red/green evidence below; W1's remaining work is the implementation commit only.

## Criterion proof map

One file per proof, run through the repo's configured runner:

- `akrogon run-check --name 'gate-repairs-adapter' -- bun test --isolate --timeout=60000 ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `akrogon run-check --name 'foundation-split-acceptance' -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/foundation-split-acceptance.test.ts`
- `akrogon run-check --name 'verify-fail-blocks' -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/verify-fail-blocks.test.ts`
- `akrogon run-check --name 'phase-advance-replays' -- bun test --isolate --timeout=240000 ./.claude/hooks/tests/phase-advance-replays.test.ts` (C3 plus regression on the sibling gate cases)

No live run, no model call, no paid action; no `merge_checks` or whole-suite addition the brief does not name.

### Criterion 1 — `run-dir` prints `NOT_REPAIRS_GATE` for non-`repairs_with` phases and the same run dir for repair gates

- Test: new `describe('verify-fail-blocks: run-dir')` block in `gate-repairs-adapter.test.ts` plus refit of the existing `run-dir` assertions (handoffs gain `skill: 'test-verify'`, `mode: 'blueprint'`, `blueprint`, `phase`; a blueprint-mode `.spec/orchestrator/state.md` is seeded in the scratch repo). Cases:
  - handoff on `website/local-business-website` phase `mockups-content-verify` (no `repairs_with`, not a `ROUTE_KINDS` key) → stdout `NOT_REPAIRS_GATE\n`, exit 0.
  - handoff on `test-vfb-gate` phase `development-render-verify` (`ROUTE_KINDS` key, no `repairs_with`) → `NOT_REPAIRS_GATE`, exit 0.
  - handoff on `website/local-business-website` `content-writing-verify` (`repairs_with: write-batch`) → prints `<log_dir>/<id>` dir as today, exit 0; and on `development-render-verify` (`repairs_with: dev-assemble-batch`) → same dir contract.
  - handoff whose phase is absent from the blueprint and handoff missing `blueprint`/`phase` → exit 1 `gate-repairs:` naming the handoff's resolution reason, never `NOT_REPAIRS_GATE`.
- Observation: the spawned `bun gate-repairs.ts run-dir <handoff>` CLI in the scratch repo — the real product boundary, exit code and stdout. Product failure caught: #426's DONE-on-FAIL advance class is only reachable while the writer writes the epilogue; the gate decision itself. Size: seconds. Rerun trigger: `gate-repairs.ts`, `handoff-route.ts`, `phase-actor.ts`, the test file.
- Condition checks:
  - "including a phase whose name is a key of the adapter's route table" → the `test-vfb-gate` `development-render-verify` case fails at base (base prints a dir).
  - "same run dir as today for a repairs_with phase" → `content-writing-verify` and `development-render-verify`-with-`repairs_with` cases pin every `gateRunDir` branch already covered; kept assertions unchanged except handoff fields.
  - "refusal when the phase cannot be resolved" → not-found/unavailable cases assert exit 1 `gate-repairs:` and never the sentinel (D1/D3; a `NOT_REPAIRS_GATE` here would let a writer silently skip the epilogue).
  - Deliberate break (performed at plan time): `run-dir` keyed on `ROUTE_KINDS` (`phase in ROUTE_KINDS ? dir : NOT_REPAIRS_GATE`) → both new criterion-1 tests turn red (the `test-vfb-gate` run prints the dir; unresolvable phases print `NOT_REPAIRS_GATE` instead of exit-1). Reverted; `gate-repairs.ts` untouched.
- Red at planning: `check-plan-red-adapter` — 26 refitted tests pass; the 2 new tests fail at base (`run-dir` prints a dir unconditionally).

### Criterion 2 — non-`repairs_with` FAIL completes blocked `LOG_RESULT_FAILED`; later DONE rerun advances

- Test: `vfb c2` in `phase-advance-replays.test.ts` (reuses the file's spawned-hook harness, no new TEMP_ROOT) on fixture blueprint `test-adv-vfb`: `prod` (plain `test-pa-worker` phase, no `repairs_with`) → `done`. `writeFailedFactsLog` writes the `result: FAILED` + `coverage: complete` log the new Step 4 prescribes.
  - Run 1: `writeFactsLog` with `result: FAILED` + `coverage: complete` → `stopAgent` exit 0; assert `readState().phase === 'prod'` (no advance), the dispatch record carries `failure_evidence` containing `FAILED result in log`, and `completion_outcome`/notice names `LOG_RESULT_FAILED`.
  - Run 2: fresh admit + DONE `coverage: complete` log → `stopAgent` exit 0; assert `readState().phase === 'done'` (real auto-advance through `advanceFromChecked`); the leaving-phase record retires into `attempt_records` (asserted by `dispatch_id`, since `withProgression` deletes live records on advance).
- Observation: the real `pretool-skill.ts`/`posttool-skill.ts`/`subagentstop-skill.ts` hook CLIs over a seeded walk — the real boundary: hook state records, `state.md` before and after. Product failure caught: a FAILED verify advancing the walk (#426) at the exact consumer (`LOG_RESULT_FAILED` → skip progression). Size: seconds–minutes (three spawned hooks each run). Rerun trigger: `skill-completion.ts`, `log-facts.ts`, `posttool-core.ts`, the test file.
- Condition checks:
  - "ends blocked with `LOG_RESULT_FAILED`" → assert the record's outcome names the code, not a generic HALT (a HALT-on-verdict regression would produce `HALT`, not `LOG_RESULT_FAILED`; caught by name).
  - "the phase does not advance" → assert `state.phase` unchanged after the FAIL stop (a `advanceFromChecked` regression that ignored `failureEvidence` would move it; caught).
  - "a later run with `result: DONE` advances it" → the rerun's clean record supersedes; the check runs in the same state.md so a stale-tuple refusal would also fail the assertion.
- Red at planning: `check-plan-red-replays-vfb` — `vfb c2` passes at base (the LOG_RESULT_FAILED consumer predates this leaf); the proof pins the contract the new test-verify writer must satisfy.

### Criterion 3 — `repairs_with` gate: FAIL run (`DONE`, non-empty repairs) refuses with unit count; PASS rerun (`repairs: []`) closes

- Test: new test in `phase-advance-replays.test.ts` reusing its `test-adv-par` `review` phase (`repairs_with: test-pa-worker`):
  - admit + `forkedReceipt` + `stopAgent` with the standard DONE gate log; `writeRepairs(<bound run dir>, <id>, [one unit])` → `advance --from review --gate-handoff` exit 1, stderr contains `did not accept` and `1 repair unit`.
  - second admit + receipt + stop (PASS rerun) → `writeRepairs` `repairs: []` bound to the rerun's id → `advance` exit 0, stdout `review -> done`, state advanced; the earlier failed-window record does not block (covered path: `checkGateRule` latest-opened + supersede).
- Observation: the real `advance-phase.ts` CLI exit code and refusal line plus `state.md` — the real gate boundary, not an in-process `decide` call. Product failure caught: a non-empty envelope closing the phase (the inverse of C2's silent-advance). Size: minutes (spawned hooks + two CLIs). Rerun trigger: `advance-phase.ts`, `gate-repairs.ts`, hook completion files, the test file.
- Condition checks:
  - "refuse with the repair-unit count" → stderr assertion names `1 repair unit`, not only `refused`.
  - "PASS rerun still closes" → a `repairs: []` bound to the *latest* handoff closes; binding to the stale first handoff would refuse `not the latest-opened` (kept sibling case `decide refuses --gate-handoff that is not the latest-opened record` covers; rerun bound correctly).
  - "still makes refuse / still closes" — regression on kept sibling cases: `decide refuses a gate close when the bound repairs list is non-empty`, `decide advances a gate phase on a clean bound repairs.json`, `accept: failed gate record closes after CLI acceptance`.
- Red at planning: `check-plan-red-replays-vfb` — `vfb c3` passes at base (existing `checkGateRule`/`recordSuperseded` consumer proof).

### Criterion 4 — instructions state `run-dir`-first and FAILED-on-FAIL; "whatever the verdict" gone

- Test: text pins in `verify-fail-blocks.test.ts` (the `gate-repair-verdict.test.ts` criterion-4 pattern):
  - `SKILL.md` contains `run-dir` before the epilogue's `write-findings`/`emit` commands (index order) and names `NOT_REPAIRS_GATE`.
  - `SKILL.md` states `result: FAILED` with `coverage: complete` for the non-repair-gate FAIL (a `includes('result: FAILED')` pin inside Step 4), and the sentence `whatever the verdict` is absent.
  - The old applicability line keying the epilogue on `ROUTE_KINDS` is gone (`includes('ROUTE_KINDS')` absent).
- Observation: file bytes — the writer's instruction contract, which is the only authority the model reads. Product failure caught: instruction drift that re-legalizes DONE-on-FAIL. Size: seconds. Rerun trigger: `SKILL.md`, the test file.
- Red at planning: `check-plan-red-c4` — all 3 pins fail at base (SKILL.md lacks `NOT_REPAIRS_GATE`, `result: FAILED`, `coverage: complete`; still contains `whatever the verdict` and `ROUTE_KINDS`).

## Condition tracing (decisions vs. done-criteria)

- D1 can break C1's loud-refusal: covered by the not-found/unavailable cases.
- D1/D2 can break C1's both-branch output: covered by the four handoff cases; deliberate break recorded.
- D4 can break C4: covered by text pins; the receipt SHA pin (D5) catches instruction drift in replay consumers.
- C2's "does not advance" is provable only because `stopAgent` runs the real `processProgression`; a completion that recorded `LOG_RESULT_FAILED` *and* advanced would be caught only by the state assertion — recorded beside the test.
- Nothing in the leaf retries, expires, or mutates between runs: the only state carried between the two halves of C2/C3 is the persisted dispatch record and `state.md`, asserted directly.

## Commit sequence

1. DONE at plan time — `dd83b88` `test(verify-fail-blocks): run-dir gate, FAILED-on-FAIL, and gate refit proofs` committed the new `verify-fail-blocks.test.ts`, the new criterion-1 tests + refit `run-dir` fixtures in `gate-repairs-adapter.test.ts`, comp-lane state/handoff fixtures in `foundation-split-acceptance.test.ts`, and `vfb c2`/`vfb c3` in `phase-advance-replays.test.ts`, each with a `Test-Change:` trailer.
2. Remaining — `gate-repairs.ts` + `SKILL.md` + `receipt.json` sha re-pin in one commit (the epilogue hash is a derived file of the same change).

## Verification steps for the unit

1. DONE at plan time — red runs recorded beside each criterion (`check-plan-red-*` logs under `implementation/`).
2. Implement D1–D6; run the four proof commands above → exit 0.
3. DONE at plan time — deliberate break applied (ROUTE_KINDS keying) turned both new criterion-1 tests red; reverted.
4. `bun run hooks:typecheck` + `bun run lint` on touched files via `checks.cheap` (`akrogon run-check --name 'cheap'` exists at AKROGON_BASE).
5. `akrogon verify` on the committed head.

## Docs

- `.claude/skills/test-verify/SKILL.md` — edited (Step 4 + epilogue), itself the affected human-facing doc.
- `.claude/workflow/scripts/check-gate-run-receipts.ts` header — usage text names the epilogue pin; no wording change needed (it describes the mechanism, not the rule text).
- No agent skill, guide, AREA.md or operator doc names `run-dir`'s contract or the verdict rule; `docs/reference-index.md` unchanged.
