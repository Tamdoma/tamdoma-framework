# Unit 3 — Recovery callers

## 1. Goal

The two unbounded recovery scripts and the pretool reconcile path execute missing gates themselves under the retained attempt identity — outside the lease lock — and drain only when evidence exists. Plan decisions D7 (reconcile half), D8. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md`.

## 2. Numbered acceptance criteria

1. `reconcileOneInline` (both branches in `pretool-skill.ts`) passes the entry's retained `gate_attempt` via `CompleteDispatchContext.gateAttempt` plus `gateRecovery: 'reconcile'`; on a `GATE_UNRUN` completion it re-stores the drained entry when `gate_attempt` exists (identity-less legacy entries stay taken and the notice names `rerun skill`).
2. `effort-evidence-reconcile.ts` calls `executeVerificationGates` under the retained identity before each `takePendingInlineCompletion`/`takeDeferredProgression` drain when `entry.gate_attempt` exists (deferred: `{session: deferred.session_id ?? dispatchId-prefix, window_key: deferred.handoff_path, opened_at: deferred.opened_at}`). On `GATE_UNRUN` the entry stays for the next sweep.
3. `recheck-completion.ts` resolves selector/candidates and `replayKind` read-only BEFORE `withLeaseLock`, calls `executeVerificationGates` for the resolved attempt identity, then re-resolves inside the lock and completes as today. Gates never execute inside the lease lock.
4. `.claude/hooks/tests/effort-evidence-reconcile.test.ts` updated only where the new semantics require (commit carries `Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts <what changed and why>` trailer).
5. `bun run hooks:typecheck` clean. Criterion tests green on your worktree: t7-retained, t8a-recheck, t8b-effort-reconcile, t9-selector in `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`. (If the runner script from unit 2 has not landed when you run, t9's selector-run half may still fail — report it, do not fix it.)

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — D7, D8 and Interfaces.
- `.claude/hooks/pretool/pretool-skill.ts` — `reconcilePendingInline`, `reconcileOneInline`, `takePendingInlineCompletion` usage.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `reconcilePendingEntry`, deferred drain.
- `.claude/hooks/scripts/recheck-completion.ts` — selector resolution, `replayKind`, `withLeaseLock` ordering.
- `.claude/hooks/infrastructure/verification-gates.ts` — `executeVerificationGates` (unit 1, on your HEAD).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `PendingInlineCompletion.gate_attempt`, `DeferredProgression.session_id`, `GateAttempt`, `CompleteDispatchContext` additions (on your HEAD).
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — the contract (do not edit).
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts` — the one test file you may update.
- `ponytail.md` in the skill folder.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/hooks/pretool/pretool-skill.ts`
- `.claude/hooks/scripts/recheck-completion.ts`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts` (semantic updates only)

Interfaces you consume (landed by unit 1):

```ts
interface GateAttempt { session: string; window_key: string; opened_at: number }
executeVerificationGates(input: { skillName: string; handoff: ParsedHandoff | null; phase: string;
  attempt: GateAttempt; origin?: SignalOriginContext }): { ran: string[]; error: string | null };
CompleteDispatchContext += { gateAttempt?: GateAttempt; gateRecovery?: 'reconcile' };
CompletionFailureCode += 'GATE_UNRUN';
PendingInlineCompletion { gate_attempt?: GateAttempt }
DeferredProgression { session_id?: string }
```

## 5. Do-not, reasons and exceptions

- Do NOT edit `gate-runs-outside-hooks.test.ts`, `residue-*.test.ts`, `verification-gates.test.ts`, `subagent-stop-completion.test.ts` (unit 4 owns those).
- Do NOT touch `skill-completion.ts`, `hook-state-*`, `verification-gates.ts`, `run-verification-gates.ts` (units 1/2) — interface gaps return as mismatches.
- Do NOT execute gates inside `withLeaseLock` — criterion 8's core invariant.
- Do NOT weaken `effort-evidence-reconcile.test.ts` expectations beyond what new semantics require; keep every still-valid assert.
- Restated: own the three scripts plus the one named test file; gaps and unexpected reds return as mismatches with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read plan.md + read-first files; trace `reconcilePendingInline` → `reconcileOneInline` → `completeDispatch`.
3. `pretool-skill.ts`: `gateAttempt`/`gateRecovery` ctx wiring + `GATE_UNRUN` re-store.
4. `effort-evidence-reconcile.ts`: executor call under retained identity pre-drain; update the test file for new drain semantics.
5. `recheck-completion.ts`: pre-lock resolve + executor + re-resolve + existing completion.
6. `bun run hooks:typecheck` → clean; run the criterion file.

Advisory size: 4 files, under 50 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first).
- `bun run hooks:typecheck` — clean.
- `akrogon run-check --name 'u3-gates' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — record results; do not edit the criterion file.
- `akrogon run-check --name 'u3-ee' -- bun test --timeout=180000 ./.claude/hooks/tests/effort-evidence-reconcile.test.ts` — must be green.

## 8. Done-when, evidence and report

Criteria 1–5 hold; commits land on your worktree; any commit touching `effort-evidence-reconcile.test.ts` carries its `Test-Change:` trailer. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
