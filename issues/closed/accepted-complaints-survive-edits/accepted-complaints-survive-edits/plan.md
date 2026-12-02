# Plan: accepted-complaints-survive-edits

## Decisions

- **D1 — The manifest binding stops at the write and is ignored at the read.** In `.claude/hooks/infrastructure/verification-gates.ts` delete the `ctx.manifest` assignment inside `problemRecordContext` (the `ctx.evaluator` computation inside the same manifest-path branch stays), delete the `manifest` copy in `bindingsFor`, and delete the `manifest?: { path: string; sha: string }` field on the in-memory `ProblemRecordContext` type. In `.claude/hooks/infrastructure/residue-triage.ts` delete `manifestCurrent` and its call in `bindingsCurrent`. The optional `manifest` field on the stored `TriageBindings` type in `hook-state-core.ts` stays so pre-change complaints still parse; a stored `bindings.manifest` entry stays in the stored object (so `bindings_sha` values computed at recording still match) and is never read for currency. Confirmed by grep: the only production readers of a triage `bindings.manifest` are `manifestCurrent` and the `bindingsFor` copy — no other reader exists (the other `manifest` hits are workspace/browser-pack/input manifests, a different concept).
- **D2 — `applyAnswerToState` refuses a `good enough` answer the answer cannot cure.** After the existing kind refusals (hard-break, unrun check) and before writing anything, it tests `artifactCurrent(problem)` and then the existing per-binding checks in the order `artifactsCurrent`, `attemptCurrent`, `evaluatorCurrent`, `buildCurrent` (the build check skipped when no build binding, as in `bindingsCurrent`). The first failure returns the existing refused shape `{ refused: true, problem_id, reason }` with reason `problem <problem_id> cannot be accepted: <name> no longer matches`, `<name>` one of `artifact`, `attempt`, `evaluator`, `build` — both artifact checks name `artifact`. Re-entry and `bindings_sha` mismatch are not tested because the answer itself re-stamps `entered_at` and `bindings_sha`. `fix` answers skip the chain and route as before. No refusal when every check passes. `record-residue-acceptance.ts` already carries the `{problem_id, reason}` refusal shape, already skips the `pending_verification_gates` delete for a refused result, and needs no classification change; only its header comment is updated to mention the currency refusal. Answers to open questions in the design: (1) the refused return shape is the existing `{ refused: true, problem_id, reason }` — the CLI's `refused` output keys are unchanged; (2) no other reader of `bindings.manifest` exists beyond the two deleted sites.
- **D3 — Orphan checker complaints retire on unit coverage alone.** Extract the unit-coverage tail of `runCoversFinding` in `residue-triage.ts` into an exported helper `unitScopeCovered(runUnitIds, scopeUnits)`; `runCoversFinding` delegates to it and is otherwise unchanged (the pending-finding path keeps its exact semantics). In `.claude/hooks/infrastructure/hook-state-tracking.ts` `consumeGateRunSideEffects`, when the checker problem has no pending record, replace the `runCoversFinding(run, scopeUnits, null)` call with `unitScopeCovered(run.unit_ids ?? null, scopeUnits)`: no entry-window clause and no date check. Retirement still requires `gateRunCurrent(run, attempt)`, same skill/gate/phase, and the key absent from `producedKeys` (structurally guaranteed — a produced key is always pending in the same consume). Retirement keeps stamping `retired_at` and deleting the acceptance, which is what criterion 5 requires.
- **D4 — `residue-triage.md` gains the operator-visible lines**: input-manifest edits no longer void an acceptance; a `good enough` answer on a complaint whose artifact or attempt/evaluator/build binding no longer matches is refused naming the check (and a stale answer can never silently overwrite); re-answering an acceptance voided only by phase re-entry records and reads accepted; a completed rerun also retires complaints that have no pending record. No other doc mentions this surface (`advance-phase.ts` header, `invoke-contract.md`, `docs/*` checked); `residue-close-docs.test.ts` pins only recheck-command references, which are untouched.
- **D5 — Test placement.** Criterion tests extend four existing files: `residue-gate-runner.test.ts` (criterion 1, full production dispatch→gate→complete→answer→admission chain), `residue-triage.test.ts` (criterion 2, disposition unit boundary), `check-residue-acceptance.test.ts` (criteria 3 and 4, the real CLI subprocess), `residue-verdicts.test.ts` (criterion 5, consume-side retirement). Two existing manifest-coupled expectations are flipped with cited brief criteria: the manifest mutation block in `residue-triage.test.ts`'s `bindings void on changed unit artifact, manifest and attempt inputs` (now asserts voids do NOT follow manifest edits) and the orphan expectation in `residue-verdicts.test.ts`'s `B-F2 A-F1` test (now expects retirement). The manifest entries in `bindings skip missing manifest and attempt files but void on missing artifact` are dropped as vacuous (an ignored binding proves nothing either way) and the test renamed.

## Read-first paths

- `.claude/hooks/infrastructure/residue-triage.ts` — `manifestCurrent`, `bindingsCurrent`, `applyAnswerToState`, `runCoversFinding`, `artifactCurrent`, per-binding checks.
- `.claude/hooks/infrastructure/verification-gates.ts` — `problemRecordContext` (lines ~183-223), `bindingsFor` (~225-241).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `consumeGateRunSideEffects` (~2429-2500), the orphan loop at ~2445-2468.
- `.claude/workflow/scripts/record-residue-acceptance.ts` — answer classification and the `pending_verification_gates` delete.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — admission rule the criterion-1 test exercises.
- `.claude/hooks/tests/residue-gate-runner.test.ts`, `residue-verdicts.test.ts`, `residue-triage.test.ts` and `.claude/workflow/scripts/check-residue-acceptance.test.ts` — harness patterns (`seedDispatch`, `runGates`, `seedFailedUnitOutcome`, `seedState`/`runCli`).
- `.claude/workflow/orchestrator/residue-triage.md` — the one doc page.
- `.claude/hooks/AREA.md` — test-running conventions; `learnings/LESSONS.md` read (no matching lesson; `bun test` needs the `./` path prefix, noted in the test commands below).

## Interfaces

- `unitScopeCovered(runUnitIds: readonly string[] | null, scopeUnits: readonly string[] | null): boolean` — exported from `residue-triage.ts`; true when the run is phase-scoped (`null`/empty) or every scope unit is inside the run's set; false for unattributed scope under a unit-scoped run.
- Refusal reason strings: `problem <id> cannot be accepted: artifact no longer matches` (likewise `attempt`, `evaluator`, `build`).

## Waves

One unit, serial-solo: every wave would hold exactly one unit because the behavior is one coherent change across tightly coupled read/write sites sharing `residue-triage.ts`, and the doc edit is two clauses on the same surface — wave parallelism buys nothing. Implement-issue's serial-solo rule applies: A implements the plan itself with no workers.

### U1 — code, tests flips and doc (serial-solo)

Owns: `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/infrastructure/verification-gates.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/workflow/scripts/record-residue-acceptance.ts` (header comment only), `.claude/workflow/orchestrator/residue-triage.md`, plus the expectation flips inside `.claude/hooks/tests/residue-triage.test.ts` and `.claude/hooks/tests/residue-verdicts.test.ts` that planning already committed.

- [ ] D1: delete the `ctx.manifest` write and `bindingsFor` copy; delete `manifestCurrent` and its `bindingsCurrent` call; keep `ctx.evaluator` computation and the stored-type field.
- [ ] D2: refusal chain in `applyAnswerToState` in the order artifact(`artifactCurrent`), artifact-binding(`artifactsCurrent`), attempt, evaluator, build; CLI header comment updated.
- [ ] D3: `unitScopeCovered` extraction; orphan branch in `consumeGateRunSideEffects`.
- [ ] D4: `residue-triage.md` clauses.
- [ ] Docs affected: `.claude/workflow/orchestrator/residue-triage.md` — one line each for: manifest edits no longer void; currency refusal of answers; re-answer of re-entry voids; orphan retirement. No other agent or human doc is affected.

## Criterion verification

All tests run from the worktree root. `./` prefixes are required (`bun test` treats a bare path as a name filter). Each proof command is run through `akrogon run-check --name <label> -- <cmd>`; red outputs recorded below.

### Criterion 1 — acceptance survives manifest byte edits; other skills admitted

Test (new): `c1: accepted complaint survives input-manifest byte edits and admits other skills` in `.claude/hooks/tests/residue-gate-runner.test.ts`.
Shape: mirror the existing `checker binds evaluator request scope` flow — unit handoff with `manifest_path`, `seedFailedUnitOutcome`, failing gate, `runGates` + `completeDispatch`; assert `problems[0].bindings?.evaluator?.request_id === rid` (D1's note-B guard: evaluator binding still written), assert `problems[0].bindings` has no `manifest` key (stopped write); `recordAnswer` with `{ phase: 'direct-mode', enteredAt: null }`; append a YAML comment line to the manifest file (byte change, same parse tree, so the evaluator request id and unit revisions are untouched and the evaluator cannot mask the manifest mechanism); assert `residueDisposition` reads `accepted`; run the `verification-gate-failure` rule in-process for `skillName: 'other-skill'` and assert zero blocks.
Mechanical behavior proven: disposition recomputation and Skill admission at the real boundary (production chain, not a mock). Product failure caught: #957 — manifest edit voids the acceptance and blocks every other skill. Size: minutes (spawns gate subprocesses). Rerun trigger: any change to the owned surfaces.

### Criterion 2 — stored manifest entry with matching bindings_sha reads accepted

Test (new): `stored manifest binding is ignored: manifest byte edits never void a stored acceptance` in `.claude/hooks/tests/residue-triage.test.ts`.
Shape: seed unit artifact + manifest + handoff files, build a problem whose `bindings` carries `artifacts`, `manifest`, `attempt`; `recordAnswer` (so `bindings_sha` is computed over the stored object including `manifest`); assert acceptance `bindings_sha` equals the sha256 of `canonicalJson(problem.bindings)`; overwrite manifest bytes → assert `accepted`; overwrite handoff inputs → assert `void` (remaining bindings still void); restore → `accepted`.
Red demonstration: natural red at base — `manifestCurrent` voids on the byte edit, which is exactly the defect #957 reported (the violation is the missing feature; both coincide).
Product failure caught: every pre-existing accepted complaint in every consumer repo voiding after an unrelated manifest edit. Size: seconds. Rerun trigger: changes to `residue-triage.ts` currency functions.

### Criterion 3 — refused re-answer names the first failing check, writes nothing, keeps the pending entry

Tests (new) in `.claude/workflow/scripts/check-residue-acceptance.test.ts`, each case reseeding state (the file's `seedState` overwrites the whole state file, so sequential cases in one test are isolated):

1. `refusal chain: artifact drift names artifact first, never-accepted complaint` — leftover problem whose evidence file bytes changed AND whose attempt binding drifted; CLI answer `good enough` → `refused` entry with reason containing `artifact`, `recorded` empty, no acceptance written, `pending_verification_gates` entry intact. The joint artifact+attempt drift proves the order clause (first failing check) in one case.
2. `refusal chain: attempt drift names attempt` — checker complaint (artifact checks pass trivially) with a pending gate; handoff file inputs edited after recording; answer → refused naming `attempt`; pending entry intact; no acceptance.
3. `refusal chain: evaluator drift names evaluator` — bindings carry a fabricated evaluator scope whose manifest file holds different units (`requestIdFor` mismatch fails before the store read); answer → refused naming `evaluator`.
4. `refusal chain: build drift names build` — bindings carry a build binding whose dist tree hash mismatches; answer → refused naming `build`.
5. `refusal chain: re-answer of a voided acceptance stays refused and keeps the original acceptance` — complaint accepted first (no drift), then the attempt handoff drifts; CLI re-answer → refused naming `attempt`; state still holds the original acceptance object unchanged; pending entry intact.

Red demonstration: natural red at base — base `applyAnswerToState` records the answer instead of refusing (the violation is the missing feature). Product failure caught: the #957 re-answer that reported `recorded` while the complaint stayed void. Size: seconds-minutes (CLI subprocess per case). Rerun trigger: changes to `applyAnswerToState` or the CLI.

### Criterion 4 — re-answer of a re-entry-only void records and reads accepted

Test (new): `re-answer of a re-entry-voided acceptance records and reads accepted` in `check-residue-acceptance.test.ts`.
Shape: checker complaint accepted through the CLI with `--entered-at 100`; re-answer `good enough` with `--entered-at 200` (phase re-entry simulation, nothing else changed) → `recorded` contains the id; acceptance `entered_at` is 200; `residueDisposition` with `{ phaseEnteredAt: 200 }` reads `accepted`.
Red demonstration: this guard behavior already holds at base (the answer re-stamps `entered_at`), so the red is shown against the intentional break the design correction names: temporary edit in `residue-triage.ts` making `applyAnswerToState` refuse when `residueDisposition(state, problemId, { phaseEnteredAt: entry.enteredAt }).status === 'void'`, run red, edit discarded. This is exactly the naive implementation the leaf-review correction forbids, so the test demonstrably catches it.
Product failure caught: a re-entry void becoming unrecoverable (the operator-blocked state of #957 under the naive fix). Size: seconds-minutes. Rerun trigger: changes to `applyAnswerToState`.

### Criterion 5 — completed rerun retires complaints with no pending record

Test (new): `orphan checker complaints retire on a current completed run covering their unit scope` in `.claude/hooks/tests/residue-verdicts.test.ts`.
Shape: seed two checker problems with no pending records, one with an evaluator binding for `['u1']` (the orphan-scope fallback the retire loop already reads); `recordAnswer` `good enough` on both so the acceptance removal is observable; record a run with `entered_at: ENTERED_AT` at attempt `ENTERED_AT + 10` — an entry time later than the complaints' recording — covering `[u1]`; `consumeGateRunSideEffects(attempt, [])` → both problems carry `retired_at` and both acceptances are gone. Control case: a run covering `[u2]` retires neither.
Flip: the orphan expectation in the existing `B-F2 A-F1` test flips from `toBeUndefined()` to `toBeDefined()` — its orphan has no evaluator binding, so a phase-scoped run covers it. Brief criterion 5 is the cited source.
Red demonstrations: natural red at base for the retirement itself (base orphans never retire — the violation is the missing feature). The unit-scope guard additionally gets the intentional-break red: temporary edit in `hook-state-tracking.ts` making the orphan branch retire without regard to unit coverage (always retire), control assertion goes red, edit discarded. The violation is the design's explicit unit-coverage condition, which natural base red cannot distinguish.
Product failure caught: orphan complaints blocking admission forever with no recovery (the second broken recovery of #957). Size: minutes. Rerun trigger: changes to `consumeGateRunSideEffects` or `runCoversFinding`.

### Condition-to-case trace

| Condition (criterion) | Decision that can break it | Case | Red demonstration |
| --- | --- | --- | --- |
| Disposition stays `accepted` after manifest edit (C1) | D1 read-side deletion | C1 test | natural red (missing feature = violation) |
| Other skill admitted (C1) | D1/D3 admission path unchanged | C1 test `gateRule` zero-blocks | natural red |
| Evaluator binding still written with `manifest_path` (design note B) | D1 write-side deletion | C1 test evaluator assertion; existing `residue-gate-runner` evaluator tests | natural red (evaluator absent at base since complaint never forms) |
| `bindings_sha` computed over stored object incl. manifest (C2) | D2/D1 never strip stored bindings | C2 test sha assertion | natural red |
| First failing check named (C3) | D2 check order | refusal-chain case 1 (joint artifact+attempt drift names `artifact`) | natural red |
| Never-accepted AND previously-accepted both refused (C3) | D2 not reading disposition status | cases 1-4 never-accepted, case 5 re-answer | natural red |
| No acceptance written, pending entry kept (C3) | D2 write ordering | all refusal cases assert state | natural red |
| Re-entry void IS curable by re-answer (C4) | D2 must not refuse on disposition/status/sha/re-entry | C4 test | intentional-break red (naive void-refusal temp edit) |
| Orphan retires, acceptance removed, later entry time (C5) | D3 orphan branch | C5 main test | natural red |
| Unit coverage still gates orphan retirement (design orphan rule) | D3 must not drop scope check | C5 control case | intentional-break red (ignore-coverage temp edit) |
| Pending findings keep entry-window semantics (C5 "still reports stays unretired") | D3 must not touch `runCoversFinding` | existing `B-F2 A-F1` `previous`/`current` assertions unchanged | covered by the unchanged pending path |

## Red evidence (planning runs, all through `akrogon run-check`)

Logs live in `implementation/check-plan-*.log` beside this file.

- **C1 natural red** — `check plan-c1-red: 1` (`check-plan-c1-red-1796207570411-2397284.log`): `bindings.manifest` is written at base, so `expect(problems[0].bindings?.manifest).toBeUndefined()` fails with `Received: { path: "triage-c1-scope/manifest.yaml", sha: "d587d1e1…" }`. The evaluator assertion passed in the same run, confirming the chain forms.
- **C2 natural red** — `check plan-c2-red: 1` (`check-plan-c2-red-1796207575779-2397717.log`): after the manifest byte edit, `residueDisposition` is `"void"`, expected `"accepted"` — the exact #957 defect.
- **C3 natural red** — `check plan-c3-red: 1` (`check-plan-c3-red-1796207587545-2398276.log`): all 5 refusal cases fail; base `applyAnswerToState` records the answer instead of refusing. Re-answer case shows `recorded: ["c7ed933a7203719d"]` where `[]` was expected — the bug of reporting `recorded` on an answer that cannot take effect.
- **C4 green at base, intentional-break red** — `check plan-c4-green-base: 0` then `check plan-c4-red-break: 1` (`check-plan-c4-red-break-1796207615936-2399749.log`). Temporary edit: `applyAnswerToState` refuses when `residueDisposition(state, problemId, { phaseEnteredAt: entry.enteredAt }).status === 'void'` — the naive implementation the leaf-review correction forbids. Result: `recorded` empty, test fails. Edit discarded (`git checkout`, diff empty).
- **C5 natural red** — `check plan-c5-red: 1` (`check-plan-c5-red-1796207592797-2398639.log`): `retired_at` is `undefined` for both orphans after the covering consume; base orphans never retire.
- **C5 scope-guard intentional-break red** — `check plan-c5-red-break: 1` (`check-plan-c5-red-break-1796207639267-2401026.log`). Temporary edit in `hook-state-tracking.ts` making the orphan branch retire ignoring unit coverage; control case fails with `retired_at` set (`1796207639235`). Edit discarded. The same control passes at base trivially (base retires nothing), which is why the intentional break was required.
- **Flip reds at base** — `check plan-flip-triage-red: 1` (`bindings void … manifest edits are ignored` fails: base voids on the manifest edit); `check plan-flip-orphan-red: 1` (`B-F2 A-F1` fails: base leaves the orphan unretired).
- **Typecheck green** — `check plan-typecheck: 0` (`bun run hooks:typecheck`).

## Implementation notes

(append dated lines here if a named means is replaced during implementation)
