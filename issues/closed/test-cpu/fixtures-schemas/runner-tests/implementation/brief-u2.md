# U2: shared scripts get in-process entries (runner-tests, D3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u2` (detached at leaf HEAD 01873484a). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Also read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Make the three `_shared` CLI scripts callable in-process, so satellite tests (and the satellite scripts themselves) can call them without spawning a second bun process. Plan decisions D2/D3.

## 2. Acceptance criteria

1. `batch-lane.ts` exports `main(args: string[]): number` (or Promise<number> if needed) that runs `create|rewrite|repair|fit|sync` from `args`, returns the exit code, and never calls `process.exit`; `if (import.meta.main)` sets `process.exitCode`. All `process.exit` inside the file become `return` values or thrown `Error`s that `main` maps to the same code/streams as today.
2. `batch-lane.ts` resolves the repo root lazily: the module-level `const REPO = execFileSync('git', ...)` (line ~55) is gone; every `REPO` use resolves `repoRoot()` at call time. CLI behavior unchanged when run in a checkout.
3. `gate-repairs.ts` exports the `emit` operation so a caller can run `emit <findings.json> <repairs.json>` in-process (e.g. `export function emitRepairs(args: string[]): number` or an exported `main(args)` dispatching `emit|run-dir|write-findings`); its `git rev-parse` inside `emit` is replaced by `repoRoot()`; `import.meta.main` guards the CLI.
4. `inject-context.ts` exports `run(args: string[]): number` wrapping today's top-level argv dispatch; `fail`/`usage` still write the same stderr text but the function returns 1/2 instead of `process.exit`. `emit()`'s mid-function `process.exit` paths must surface as the return code (convert `fail`/`usage` to throw or return codes through `run`). `if (import.meta.main)` sets `process.exitCode`.
5. Stdout/stderr text and exit codes are byte-identical to today for every subcommand and error path (existing tests pin several).

## 3. Read-first

- `.claude/skills/_shared/scripts/batch-lane.ts` (whole file; note `REPO` uses at ~55,64-66,70,89,203,209 and `main` at ~661-682)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`emit` at ~253-335, `main` at ~323-338)
- `.claude/skills/_shared/scripts/inject-context.ts` (whole file, 90 lines)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot`, `resolveRepoPathField`)
- Pattern to copy: `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts:317-335` (`export function main(args): number` + `process.exitCode = main(process.argv.slice(2))`).

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/_shared/scripts/batch-lane.ts`
- `.claude/skills/_shared/scripts/gate-repairs.ts`
- `.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/skills/_shared/scripts/pool-smell.ts` (one exported formatter only)

New interfaces other units consume (keep these names):
- `batch-lane.ts`: `export function main(args: string[]): number` — argv without argv[0..1].
- `gate-repairs.ts`: `export function main(args: string[]): number` plus `export function emitRepairs(findingsPath: string, repairsPath: string): number` (the emit subcommand's body; the `absPath` repo resolution uses `repoRoot()`).
- `inject-context.ts`: `export function run(args: string[]): number`.
- `pool-smell.ts`: needs one addition — an exported way to print the `POOL_SMELL_FAILED` lines, i.e. `export function formatFailure(failure: PoolSmellFailure): string` (or reuse an existing shape; keep `POOL_SMELL_FAILED <pool>: <reason>` byte-identical). Nothing else changes there.

batch-lane internals: its subcommands (`create`, `rewrite`, `repair`, `fit`, `sync`) currently `process.exit(2)` on bad args and `process.exit(1)` via `fail`. Convert `fail` to `throw new Error(msg)` (the existing `main` catch already prints `err.message` to stderr and exits 1) and usage exits to `return 2`. `fit` writes refusal lines to stderr and exits 1 — keep the exact `reason=` stderr lines because `prepare-briefs.ts` `fitRegroup` will parse them after it stops spawning.

For `emitRepairs`: `gate-repairs.ts` `emit` currently exits 0 printing `WRITTEN <path> <count>` or `HALT_NOOP` — keep those prints via `process.stdout.write` so in-process capture sees the same text.

## 5. Do-not

- Do not change behavior, output text, ordering or exit codes. This is a mechanical interface change only.
- Do not edit any test file (planned-test edits are not yours; a red test returns a mismatch).
- Do not touch `prepare-briefs.ts`, `verify-network.ts`, `finalize-network.ts`, `assemble-page.ts` — other units own them.
- Do not remove `execFileSync` imports if other code still uses them (check before deleting the import line).
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from me.

## 6. Ordered steps

1. `bun install` under the flock (above).
2. `batch-lane.ts`: lazy repo root + exported `main(args)` + exit→return/throw conversion.
3. `gate-repairs.ts`: same + `emitRepairs` export.
4. `inject-context.ts`: `run(args)` export.
5. `pool-smell.ts`: exported `formatFailure`.
6. Run targeted tests below; fix drift you caused.

Advisory size: 4 files, ~20 turns.

## 7. Commands

Targeted (run in your worktree):
- `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`
- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` (if present; else skip)
- `bun test ./.claude/hooks/tests/context-delivery.test.ts ./.claude/hooks/tests/context-page-cli.test.ts` (inject-context consumers; if absent, `bun test ./.claude/hooks/tests/` is NOT yours to run — name what you ran instead)
- `bun .claude/skills/_shared/scripts/batch-lane.ts` and `bun .claude/skills/_shared/scripts/gate-repairs.ts` (usage paths, expect exit 2)
- `bun run hooks:typecheck` if it exists in package.json scripts.

## 8. Done-when

All four criteria green at your targeted commands, commit on the detached head with a conventional `refactor(shared-scripts): ...` message, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
