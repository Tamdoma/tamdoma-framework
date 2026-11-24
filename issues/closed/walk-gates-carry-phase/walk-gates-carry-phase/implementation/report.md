# Implementation report: walk-gates-carry-phase

Serial-solo run (one wave, one unit — every wave in plan.md holds one unit; `implement: subagents` config, serial-solo rule). No workers, no sub-briefs, no count lines (no paid launches; every check is mechanical).

## Base and head

- Base (`AKROGON_BASE`): `79ddb36cf274e794dc52a7617dc735103143c688`
- Committed head: `5a0663a86c4aa106b403679d64223e6f31d8d552`
- Refresh: `git fetch origin` + `git rebase origin/main` — branch was already on base tip; no moves, no conflicts.

## Changed files and reasons

| File | Change |
|---|---|
| `.claude/hooks/infrastructure/handoff-route.ts` | New `resolveWalkRepairsPhaseMatch(carrier, read)` + `walkSlotRefusal(phase)` beside `resolveHandoffPhaseDetailed` (D1, D3). Match: unique `repairs_with` phase whose `skill === carrier.skill?.toLowerCase()` and `route === carrier.route`; zero or 2+ → `none`. Slot via `computePhaseSlots`/`getSlotForPhaseIndex`; `null` current slot (null index, `phase: completed`, past-end index) counts every phase earlier. |
| `.claude/hooks/infrastructure/handoff-resolver.ts` | `deriveWalkRepairsIdentity` runs inside `draft` only when `mode === 'direct' && phase === undefined` (D2): earlier → `{...input, mode:'blueprint', blueprint, phase, scope, phaseInputs:{}}` (`{}` truthy → `effectivePhaseInputs` merges nothing); current-or-later → throws `walkSlotRefusal`; none → input untouched. Route precedence: `userOverlay.route ?? existingHandoff.route`, matching `applyPassThroughFields`. |
| `.claude/skills/_shared/scripts/gate-repairs.ts` | `runDir` on non-resolved + `mode !== 'blueprint'` runs the shared lookup on a fresh `readEffectivePhaseSnapshot()` (D4): earlier → `fail` naming the phase to carry; current-or-later → `fail(walkSlotRefusal)`; none → `NOT_REPAIRS_GATE` exit 0. `GateHandoffLike` gains optional `route`. |
| `.claude/hooks/validation/validate-phase-sequence.ts` | `validateResolvedTarget`: `state.phase === 'completed'` skips the saved-phase tuple check and sets `expectedNextIndex = phases.length`, so every target lands on the "Returning to phase" allow (D5). Other shapes unchanged. |
| `.claude/workflow/orchestrator/mini-blueprint-plan.md` | Plan Walking step 3: every walk phase handoff drafts through `draft --mode direct` (full resolver command named), Design Request Walk keeps its SKILL.md "Walk rules". Checkpoint line: auto-advance scoped to non-review phases; a review phase closes under `parallel.md` "Repair Lane" on a fresh run writing `repairs: []`, never `advance-phase.ts` (D6). |
| `.claude/hooks/tests/walk-gates-carry-phase.test.ts` | Harness corrections proven by the first live run (`9161cd5ac`, Test-Change trailer): `child_process.spawnSync` for stdin input; SubagentHandback receipt via `lifecycle-posttool.ts` before the stop; shared lease-scoped session across the two sequential runs; batch-lane repair args use the spec logs dir and a scratch-rooted objective file. |

## Commits

- `cb21abb9ea` — criterion tests + fixtures committed red at plan.synthesis (before product code)
- `9161cd5ac2` — test harness corrections (Test-Change trailer)
- `5a0663a86c` — product code + runbook

## Commands run

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name walk-gates-tests -- bun test ./.claude/hooks/tests/walk-gates-carry-phase.test.ts` | `5a0663a86` | 5 pass / 0 fail, check 0 — `implementation/check-walk-gates-tests-1795358849909-2178348.log` |
| `akrogon run-check --name walk-gates-runbook -- bun test ./.claude/hooks/tests/mini-blueprint-entry.test.ts` | `5a0663a86` | 6 pass / 0 fail, check 0 — `implementation/check-walk-gates-runbook-1795358867009-2191224.log` |
| `akrogon run-check --name resolver-regression -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts` | `5a0663a86` | 141 pass / 0 fail, check 0 — `implementation/check-resolver-regression-1795358856905-2180805.log` |
| `akrogon run-check --name gate-repairs-regression -- bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` | `5a0663a86` | 36 pass / 0 fail, check 0 — `implementation/check-gate-repairs-regression-1795358871069-2192561.log` |
| `akrogon run-check --name phase-seq-regression -- bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts` | `5a0663a86` | 48 pass / 0 fail, check 0 — `implementation/check-phase-seq-regression-1795358875940-2198759.log` |
| `bun run hooks:typecheck` | `5a0663a86` | clean |
| `akrogon verify` (committed head, fresh checkout) | `5a0663a86` | `verify leaf 5a0663a86c4aa106b403679d64223e6f31d8d552: green` |

## Criterion → evidence

1. `walk-gates-carry-phase.test.ts` criterion 1: spawned draft derives `mode:'blueprint'`, `blueprint:'website/local-business-website'`, `phase:'development-render-verify'`, `scope:'render'`; inputs exactly the overlay's (no `page_mockups_path`); `run-dir` prints the dir; `write-findings`+`emit` write the envelope; `batch-lane repair` emits `dev-assemble-batch` handoffs each passing `validateHandoffSchema` + `validatePhaseSequence`.
2. criteria 2+3 test: two drafted handoffs of the same gate complete admission → receipt → handback receipt → stop → `run-dir` → `write-findings` → `emit` in sequence; both `claimed_at` set.
3. Same test: workspace `state.md` byte-identical after both completions.
4. criterion 4 test: `phase: completed` fixture derives the same identity; validators admit the handoff and repair handoffs.
5. criterion 5 test: draft exits 1 naming `development-render-verify` at the current slot and at `development-build-verify`; `dev-build-astro`/`apply-change` stays direct with no `blueprint` key. Existing resolver suite: 141 green.
6. criterion 6 test: `run-dir` on the committed `83a62e88` copy exits 1 naming the phase under `site-client-review`, exits 1 with the slot refusal at/after the gate slot, prints `NOT_REPAIRS_GATE` exit 0 with no state.
7. `mini-blueprint-entry.test.ts` runbook case: 6/6 green.

## Implementation notes

- `detectRepoRoot`'s env/cwd checkout guard (`repo-paths/index.ts:75`) refuses `CLAUDE_PROJECT_DIR != cwd` in-process, so the test file's in-process calls (`readHookState`, `validateHandoffSchema`, `validatePhaseSequence`, `blueprintPhaseIndex`) run inside an `inScratch` wrapper (`resetRepoRootCache` + `setRepoRootOverride(TEMP_ROOT)` + `resetWorkspaceCache`); spawned children carry the env. Draft assertions run through the spawned resolver CLI, not in-process `draft()`.
- `test-verify` is lease-scoped (`argument-kind: handoff` + handoff arg): sequential walk runs share one session id in the test, as a real walk's orchestrator session holds the lease through sequential dispatches.
- `batch-lane.ts repair` resolves its `<objective-file>` and `<log-dir>` args against the repo root and lane-checks the log dir against the skill's `development` category; the test passes scratch-rooted paths.

## check.fix round (2026-11-22, repairs handed from B's check.repair)

B's check.repair repaired A's F1 (`3972951e31` repro + `13fe061f95` fix — completed+in-range stays under phase checks) and B's own F1 (`69a40e8509` — Repair Lane close scoped to repairs-carrying reviews), then handed B's F2 and F3 to A as test-expectation corrections on the existing runner.

- **B F2 (criteria 2+3):** `runGateHandoffCycle` now asserts `completed_at` set and `completion_outcome === 'passed'` on each handoff's terminal dispatch record (not just `claimed_at`), and the workspace `state.md` byte-compare runs after each completion, not only after both.
- **B F3 (criterion 6):** the earlier match now asserts the carry instruction (`carry mode "blueprint"`), and at the current and later slots the test compares `run-dir`'s stderr to `draft`'s thrown refusal modulo the `gate-repairs: ` prefix (byte-identical text, adapter prefix ignored).

Both corrections were shown red on the head with temporary product breaks before commit (the sanctioned deliberate break): `hook-state-tracking.ts` recording `'blocked'` for every outcome failed the new outcome assertion (`Received: "blocked"`), and `gate-repairs.ts` printing `diverged: ` before the refusal failed the prefix-modulo comparison — `check walk-gates-tests: 1 implementation/check-walk-gates-tests-1795359559083-3248260.log`. Breaks restored uncommitted; green rerun `check walk-gates-tests: 0 implementation/check-walk-gates-tests-1795359565766-3249747.log` (6/6).

Commits: `9be2216d9` test-only, `Test-Change:` trailer cites B's findings and the red run. Refresh: rebase onto origin/main after the commit — branch was on base tip, no moves.

Post-repair proofs on `9be2216d9`:

| Command | Result |
|---|---|
| `akrogon run-check --name walk-gates-tests -- bun test ./.claude/hooks/tests/walk-gates-carry-phase.test.ts` | 6 pass / 0 fail — `implementation/check-walk-gates-tests-1795359565766-3249747.log` |
| `akrogon run-check --name walk-gates-runbook -- bun test ./.claude/hooks/tests/mini-blueprint-entry.test.ts` | 6 pass / 0 fail — `implementation/check-walk-gates-runbook-1795359578597-3256201.log` |
| `akrogon verify` (committed head) | `verify leaf 9be2216d94ceaae0e45ee525c0dd57e335c0cb11: green` — `implementation/check-cheap-1795359610748-3257526.log` |

Regressions keep B's green runs on the same head (resolver 141, gate-adapter 36, phase-seq 48 — `check-resolver-regression-1795359408910-3162388.log` etc.); B's F1 product commit `13fe061f95` was already proven on that head. Only the criterion file and runbook inputs changed since.

## check.fix pass 2 (2026-11-22, red-merge handoff from B's check.repair)

- Recorded reproducing command (B's narrow run, `review-B.md`): `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-history-free.test.ts -t 'test:satellite-content exits 0'`.
- Recorded failing output: `check merge-red-history-free: 1` — `implementation/check-merge-red-history-free-1795372715012-1392571.log`; rejected run `bbb2990b-b423-4aed-b578-e654ead11cfe` on head `19ccf4968834c7cecf51f71bf1100f8ba576b0fb`, verify base `8329b7b2daf3413e91c9735d261da86992b1ca29`.
- Opening refresh: main had moved (base now `b9c7bef498deb85a31b466c386bd13a986a584ae`); 7 leaf commits rebased clean, head `932b857249`. Prior base/head: `79ddb36cf` / `19ccf49688` → handed-off base/head `b9c7bef49` / `932b857249`.
- Two tool-timeout kills of the reproducing command left an abandoned scratch (`/var/tmp/akr-1000/6855/95a54389`); recovered per the run-check rule — discovery, delete, absence read — `implementation/cleared-verify-history-free-31e182ad.md`.
- Rerun on `932b857249`: `check merge-red-history-free: 0` — `implementation/check-merge-red-history-free-1795375650924-3325582.log` (`test:satellite-content exits 0` pass, 63s). Green → no repair needed; no code commits in this pass.
- Proof reruns on `932b857249` (base changed): `check walk-gates-tests: 0` (6/6 — `check-walk-gates-tests-1795376264669-290985.log`), `check walk-gates-runbook: 0` (6/6 — `check-walk-gates-runbook-1795376875162-820690.log`).
- `akrogon verify` on `932b857249`: first run ended `framework:verify:cheap` exit 137 — a SIGKILL under host contention, not a test verdict; the retry rule applied, retry green (`verify leaf 932b857249d535dc908e5e2ae5b3c576ea724179: green`). First run recorded `inconsistent`.

Wall time: reproducing command ~63s (first two attempts killed at 300s/480s by tool timeout under lock contention); verify ~14 min incl. the killed attempt.

## Known limitations

- `walkSlotRefusal` wording is asserted only for the phase name (per plan: behavior, not prose).
- `phase: completed` with an in-range `current_phase_index` keeps today's tuple-check behavior (out of scope per D5).

## Grant use

No paid or live launches. Count lines: none needed beyond this record — every check listed above is a local mechanical run through `akrogon run-check`; prior use: 0 paid (readiness env_names empty).
