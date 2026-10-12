# Brief 1 — U1: extract checkout-guard-shared.ts from run-with-root-state-guard.ts

## 1. Goal

Extract the reusable pieces of `.claude/hooks/scripts/run-with-root-state-guard.ts` into a new shared module `.claude/hooks/scripts/checkout-guard-shared.ts`, with zero behavior change to the sentinel guard. Plan decisions: D2, D4, D9.

## 2. Acceptance criteria

1. `checkout-guard-shared.ts` exists, imports only node built-ins (`fs`, `path`, `child_process`), and exports:
   - `describeChildFailure(status: number | null, signal: NodeJS.Signals | null, error: Error | undefined): string | null` — verbatim move of the current `childFailure`.
   - `runGuardedChild(command: string, commandArgs: string[], cwd: string, env: NodeJS.ProcessEnv): SpawnSyncReturns<Buffer>` — the `spawnSync(command, commandArgs, { cwd, env, stdio: 'inherit' })` call.
   - `sweepGuardLanes(consumerRoot: string, repoTempParent: string, sweep: (parentDir: string) => string[]): void` — the dedup-and-sweep loop body: `for (const parent of new Set([path.dirname(consumerRoot), repoTempParent])) sweep(parent);`. Takes `sweepAbandonedLanes` as a parameter so this module needs no consumer-lib import.
   - `snapshotIgnoredEntries(cwd: string): Set<string>` — verbatim move of the current function and its private helpers `isScratchExcluded` + `walkIgnoredDir` (they stay private inside the shared module).
2. `run-with-root-state-guard.ts` keeps its sentinel snapshot, `describeViolation`, arg parsing (`--` and `--check-scratch`), `detectRepoRoot` import, `CONSUMER_ROOT`/`sweepAbandonedLanes` imports, and its diagnostic/exit logic. It calls the shared functions instead of the moved code. Its `--check-scratch` flag and all output strings stay byte-identical.
3. `.claude/hooks/tests/run-with-root-state-guard.test.ts` `sandboxGuard` gains exactly one `.replace` so the rewritten guard file resolves the shared module: `.replace("'./checkout-guard-shared'", JSON.stringify(path.join(sourceRoot, '.claude/hooks/scripts/checkout-guard-shared.ts')))`. No existing expectation or other line in the test file changes.
4. Every test in `run-with-root-state-guard.test.ts` stays green after the extraction.

## 3. Read-first list

- `.claude/hooks/scripts/run-with-root-state-guard.ts` — the file being extracted; copy its conventions (CJS-style imports, no comments unless already present, exact error strings).
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — `sandboxGuard` (source-rewrite fixture) shows why the caller keeps the paths/consumer imports.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` stays caller-side.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Create `.claude/hooks/scripts/checkout-guard-shared.ts` with the four exports above; private helpers `isScratchExcluded`/`walkIgnoredDir` move with `snapshotIgnoredEntries`.
- Edit `.claude/hooks/scripts/run-with-root-state-guard.ts`: delete the moved functions/helpers, `import { describeChildFailure, runGuardedChild, sweepGuardLanes, snapshotIgnoredEntries } from './checkout-guard-shared';`, replace call sites (`childFailure` → `describeChildFailure`, `spawnSync(command, commandArgs, ...)` → `runGuardedChild(command, commandArgs, process.cwd(), process.env)`, the sweep `for` loop → `sweepGuardLanes(CONSUMER_ROOT, path.join(detectRepoRoot(), '.temp', 'proof-34b'), sweepAbandonedLanes)`, `snapshotIgnoredEntries(process.cwd())` → shared).
- Edit `.claude/hooks/tests/run-with-root-state-guard.test.ts`: the one added `.replace` in `sandboxGuard` (chain it after the existing `.replace` calls on `guard`).
- Owns exactly those three paths. Consumed by U2 later: the four exports' signatures are frozen — do not change them.

## 5. Do-not, reasons and exceptions

- Do NOT change sentinel semantics, output strings, exit codes or arg parsing — criterion: byte-identical behavior, pinned by the existing suite.
- Do NOT import `../infrastructure/paths` or `../../workflow/scripts/lib/context-acceptance-consumer` from the shared module — the `sandboxGuard` fixture rewrites those specifiers only inside `run-with-root-state-guard.ts`; putting them in shared would unsandbox the sweep.
- Do NOT add a sentinel helper to shared — sentinel logic stays in the guard; only what both guards need moves.
- Do NOT rename exported functions or change the signatures listed in section 2 — U2 codes against them.
- Do NOT edit any test expectation. A red test after a correct extraction is a mismatch: return it with evidence instead of changing scope.

Reasons restated: the shared module must stay built-ins-only so the existing source-rewrite fixture keeps working; signatures are frozen for U2; behavior must be identical because the old suite is the regression net. Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. Read the guard and the test's `sandboxGuard`.
2. Write `checkout-guard-shared.ts` (criteria 1).
3. Rewrite the guard's imports and call sites (criterion 2).
4. Add the one `.replace` in `sandboxGuard` (criterion 3).
5. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
6. Run `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` — all green (criterion 4).
7. Run section 7's changed-test command.
8. Commit. Message like `refactor(checkout-sensor): extract checkout guard shared module`. Trailer required (section 8).

Advisory size: 3 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts`
- `AKROGON_BASE=7100f918cd8bcc3af89b92d063aec9e89bac4ecf akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when the extraction compiles under `bun`, every `run-with-root-state-guard.test.ts` test passes, and the test_changed command exits 0.

The commit changes an existing test-file path (`run-with-root-state-guard.test.ts` is matched by the test-file rule): end the commit message with a trailer in the final block:

```
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts sandboxGuard rewrites the new './checkout-guard-shared' specifier to the real module; no existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
