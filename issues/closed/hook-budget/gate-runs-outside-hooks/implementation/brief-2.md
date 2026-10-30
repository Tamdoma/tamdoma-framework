# Unit 2 — Runner command

## 1. Goal

New CLI `.claude/hooks/scripts/run-verification-gates.ts`: the worker-run gate executor that executes missing gates and stamps attempt-bound `GateRun` records. Plan decision D9. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` (Decisions D9, D4, D2 are binding for you).

## 2. Numbered acceptance criteria

1. Form 1 `--handoff <path>` resolves `state.skill_dispatches[normalizeRepoRelative(path)]`: missing record → `refused: no live dispatch record for <path>`, exit 1; `claimed_at` set → `refused: record already claimed; recheck with <replayCommand>` naming `recheck-completion.ts`, exit 1.
2. Form 2 `--step <name> --session <s> --window <p> --opened_at <ms>` requires no live record (retained selector for recordless/claimed/direct recovery); skill resolves from `--step`; handoff parsed at `--window` for phase/arg binding. Malformed args → exit 2.
3. Execution uses `executeVerificationGates` from `.claude/hooks/infrastructure/verification-gates.ts` with attempt `{session, window_key, opened_at}` (live mode from the record's `session_id`/`window_key`/`opened_at`; selector mode from args). No lease lock anywhere.
4. Exit semantics: applicability errors (`{ok:false}`) or gates still unrecorded for the attempt after execution → exit 1; every applicable gate holding a fresh attempt-bound record (pass or fail) → exit 0.
5. `gate_runs` entries written carry `session`, `window_key`, `opened_at`, `outcome`, `artifacts`, `at`, `phase`, `skill`, `gateId`.
6. Criterion tests green on your worktree: t2-runner, t2b-runner-refusals, t3-resume, and the runner halves of t5b-own-attempt and t9-selector (the selector run) in `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`. Other reds (U3-dependent: t7, t8a, t8b, and t9's reconcile half) are expected — report them, never fix them.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — D9 and Interfaces.
- `.claude/hooks/infrastructure/verification-gates.ts` — the executor you call (exists after unit 1; your HEAD includes it).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `GateAttempt`, `SkillDispatch`, `normalizeRepoRelative` usage.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `replayCommand`, `resolveDispatchByWindowKey`/`claimDispatch` for the claimed-record error string.
- `.claude/hooks/scripts/recheck-completion.ts` — CLI arg-parse + refusal style to copy.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — the contract (do not edit).
- `ponytail.md` in the skill folder.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/scripts/run-verification-gates.ts` (new file). Nothing else.

```ts
// From infrastructure/verification-gates.ts (unit 1):
executeVerificationGates(input: { skillName: string; handoff: ParsedHandoff | null; phase: string;
  attempt: GateAttempt; origin?: SignalOriginContext }): { ran: string[]; error: string | null };
type GateApplicability = { ok: true; gates: Record<string, unknown>[]; dispatchRoute: { route: string } | null }
  | { ok: false; gateId: string; detail: string };
resolveGateApplicability(skill, skillName, handoff, phase): GateApplicability;
interface GateAttempt { session: string; window_key: string; opened_at: number }
```

`--step` in direct mode resolves the skill name (criterion 9); the handoff at `--window` supplies `outputs.log_path` and arg binding; `phase` comes from the record's phase or `direct-mode` when recordless — follow the contract: seeded runs in the tests use `phase: 'direct-mode'` for these fixtures. If `--step` names a blueprint step in future callers, resolve phase from the dispatch when a record exists; keep recordless selector mode on `direct-mode` for direct skills.

## 5. Do-not, reasons and exceptions

- Do NOT edit `gate-runs-outside-hooks.test.ts` or any test file — the contract stands; a red you believe is wrong is a mismatch.
- Do NOT touch `recheck-completion.ts`, `effort-evidence-reconcile.ts`, `pretool-skill.ts` (unit 3), the residue/verification test files (unit 4), or core/tracking/skill-completion (unit 1, landed — report interface gaps as mismatches).
- Do NOT acquire the session lease or any lock beyond what the state's own mutation API does internally.
- Restated: own only the new script; interface gaps and failing expectations return as mismatches with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read plan.md, `verification-gates.ts`, `recheck-completion.ts` arg parsing, the test file's runner assertions.
3. Write `run-verification-gates.ts`: arg parse (exit 2 malformed), `--handoff` record resolution + refusals, `--step` selector mode, `executeVerificationGates` invocation, post-run attempt-bound completeness check → exit 0/1.
4. `bun run hooks:typecheck` → clean.
5. Run the criterion file; confirm the t2/t3/t5b/t9-selector-runner asserts green.

Advisory size: 1 file, under 40 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first).
- `bun run hooks:typecheck` — clean.
- `akrogon run-check --name 'u2-gates' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — record results; do not edit the file.

## 8. Done-when, evidence and report

Criteria 1–6 hold; commit `feat(hooks): run-verification-gates command` (no Test-Change trailer — no test files touched). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
