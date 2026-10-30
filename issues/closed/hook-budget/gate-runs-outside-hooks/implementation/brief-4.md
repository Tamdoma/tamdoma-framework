# Unit 4 — Consume-semantics test updates

## 1. Goal

Adapt the six pre-existing test files to the new consume-only semantics: `recordGateRun` writes records only, retirement happens at consume, `GateRun` carries optional `session`/`window_key`/`opened_at`/`outcome`, `recordRunnerUnknown` is gone, and gate execution no longer happens inside `completeDispatch`. Plan decisions D2, D3, D12. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md`.

## 2. Numbered acceptance criteria

1. `residue-gate-runner.test.ts`: `recordRunnerUnknown` case removed or replaced; `recordGateRun`-call sites updated for the new signature (optional `work.outcome`, trailing `attempt`) — the retirement/retired-signal asserts move to `consumeGateRunSideEffects` where that is what the test actually proves.
2. `residue-verdicts.test.ts`, `residue-disposition-branches.test.ts`, `residue-repair.test.ts`: seeded gate runs and consume-side asserts match the new record shape and retirement timing; seeded runs that must be consumable carry the attempt triple matching the completion they exercise.
3. `verification-gates.test.ts`: static asserts updated — `runVerificationGates` is gone from `skill-completion.ts`; the executor lives in `infrastructure/verification-gates.ts`; completion no longer spawns gate scripts (check for `consumeVerificationGates`/`GATE_UNRUN` instead of the old spawn assertions where the test greps code).
4. `subagent-stop-completion.test.ts`: the effort-g gate-pass assertion becomes a `GATE_UNRUN` blocked assert (completion no longer executes the gate inline); keep every still-valid assert.
5. Every changed test file keeps its original coverage intent — no expectation is deleted because it went red on the new code; a red you cannot explain is a mismatch.
6. `bun run hooks:typecheck` clean; all nine files green via the section-7 command.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — D2, D3, D5, D12 and Interfaces.
- The six files you own (below) — read each before editing.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` new signature, `consumeGateRunSideEffects` (unit 1, on your HEAD).
- `.claude/hooks/infrastructure/verification-gates.ts` — the executor (on your HEAD).
- `.claude/hooks/posttool/skill-completion.ts` — `consumeVerificationGates`, `GATE_UNRUN`, `gateRecoveryCommand` (on your HEAD).
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — marker-fixture pattern for how attempt-bound runs are seeded (do not edit).
- `ponytail.md` in the skill folder.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these):

- `.claude/hooks/tests/residue-gate-runner.test.ts`
- `.claude/hooks/tests/residue-verdicts.test.ts`
- `.claude/hooks/tests/residue-disposition-branches.test.ts`
- `.claude/hooks/tests/residue-repair.test.ts`
- `.claude/hooks/tests/verification-gates.test.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`
- `.claude/hooks/tests/gate-declared-type-binding.test.ts`
- `.claude/hooks/tests/gate-route-binding.test.ts`
- `.claude/hooks/tests/gate-route-binding-live-list.test.ts`

New shapes (landed by unit 1):

```ts
recordGateRun(skill, gateId, phase, now?, artifacts?, build?, work?: GateRunWork & { outcome?: GateRun['outcome'] }, attempt?: GateAttempt): void;
consumeGateRunSideEffects(attempt: GateAttempt, produced: string[]): { retired: string[] };
interface GateAttempt { session: string; window_key: string; opened_at: number }
// runs seed attempt binding via session/window_key/opened_at fields on the record
// CompletionFailureCode += 'GATE_UNRUN'
```

Every commit that touches an existing test file carries a `Test-Change: <exact path> <what changed and why, citing consume-only semantics>` trailer — one per changed file per commit.

## 5. Do-not, reasons and exceptions

- Do NOT edit any non-test file. Product code is unit 1/2/3's; a product red is a mismatch.
- Do NOT edit `gate-runs-outside-hooks.test.ts` or `effort-evidence-reconcile.test.ts` (unit 3 owns it).
- Do NOT delete an assertion that still proves something real; adapt it. Exception: an assertion that only existed to observe in-hook gate execution (e.g. `recordRunnerUnknown`) — removal is the adaptation; say so in the trailer.
- Restated: only the six files; coverage intent preserved; unexplained reds return as mismatches with the failing output.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Run the six files once; collect every failure; map each to the semantics change causing it.
3. Edit per criterion; keep `Test-Change:` trailers on every commit.
4. Re-run until green; `bun run hooks:typecheck`.

Advisory size: 6 files, under 60 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first).
- `akrogon run-check --name 'u4-tests' -- bun test --timeout=300000 ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/residue-verdicts.test.ts ./.claude/hooks/tests/residue-disposition-branches.test.ts ./.claude/hooks/tests/residue-repair.test.ts ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/gate-declared-type-binding.test.ts ./.claude/hooks/tests/gate-route-binding.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` — must be green.
- `bun run hooks:typecheck` — clean.

## 8. Done-when, evidence and report

Criteria 1–6 hold; commits carry the `Test-Change:` trailers. Report:

Changed files and reasons:
- `.claude/hooks/tests/residue-gate-runner.test.ts` — every gate-executing completion now calls `executeVerificationGates` (attempt triple from the dispatch record) before `completeDispatch`; `recordRunnerUnknown` import/test removed (symbol deleted by D13); skipped-check unknown evidence asserts `unrun:` + an executable recovery command (D6); per-root cache resets added so the skill registry resolves this file's temp root.
- `.claude/hooks/tests/residue-verdicts.test.ts` — same executor-before-consume pattern; the three direct-`recordGateRun` retirement asserts now pair the record with `consumeGateRunSideEffects` on a bound attempt (D3 moved retirement to consume).
- `.claude/hooks/tests/residue-disposition-branches.test.ts` — added `resetRepoRootCache()` + skill-registry `invalidateCache()` in `beforeAll`. Fixes a pre-existing isolation bug (reproduced identically at base `b386e62e2b`): a stale cached repo root from a prior file left `uncoveredRequiredGates` resolving skills against a deleted temp root and returning none.
- `.claude/hooks/tests/residue-repair.test.ts` — retirement assert moved from `recordGateRun` to an attempt-bound record + `consumeGateRunSideEffects`.
- `.claude/hooks/tests/verification-gates.test.ts` — satellite-route test now asserts `GATE_UNRUN` binding on the spawned completer, and a new test drives the real executor in-process/spawned to assert per-route recorded outcomes (satellite passes both gates; default/targeted record token-contrast failed, never vacuously pass); static asserts on `skill-completion.ts` re-pointed: `consumeVerificationGates`/`GATE_UNRUN`/no-`runVerificationGates`, `spawnSync`/`process.execPath`/evidence-type checks now read `infrastructure/verification-gates.ts`; `runDesignSystemGatePhase` pins `CLAUDE_PROJECT_DIR` so the spawned completer binds this file's temp root.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — effort-g asserts the `GATE_UNRUN` notice/`failure_evidence` queued on the dispatch record instead of inline `verification-gate-pass` stderr (consume-only: the completion never executes the gate).
- `.claude/hooks/tests/gate-declared-type-binding.test.ts`, `gate-route-binding.test.ts`, `gate-route-binding-live-list.test.ts` — `runCompletion` executes gates via `executeVerificationGates` under the dispatch attempt triple before `completeDispatch`; per-root cache resets added.

Tests run:
- Baseline (unit-1 head, unedited tests): 48 fail / 72 pass — all failures mapped to the consume-only move, the `recordRunnerUnknown` deletion, or the pre-existing cache bug above. Log: `check-u4-tests-1793265697722-3108028.log`.
- After edits: `akrogon run-check --name 'u4-tests' -- bun test --timeout=300000 <nine files>` → 141 pass / 0 fail (141 vs 120 baseline because residue-gate-runner's import error previously counted the file as one error). Log: `check-u4-tests-1793266782010-3636742.log`.
- `bun run hooks:typecheck` → clean.
- Commit: `64f8eb165d` with one `Test-Change:` trailer per changed file.

Known limitations:
- The executor outcome probe in `verification-gates.test.ts` spawns `bun -e` importing `infrastructure/verification-gates.ts` and parses its JSON; a signature change on `executeVerificationGates` breaks it loudly (fail-closed).
- `recordSkippedUnknowns` still mentions `runVerificationGates()` in its internal evidence string; the test asserts the user-visible outcome (`unrun:` + executable command), not that phrase.

Unverified criteria: none
