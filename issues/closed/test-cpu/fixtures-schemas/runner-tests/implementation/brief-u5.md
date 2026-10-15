# U5: prepare-briefs.ts in-process internals (runner-tests, D2, D5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u5` (detached at leaf HEAD bb2a75dfe). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Make `prepare-briefs.ts` callable in-process and remove its three internal CLI spawns (`pool-smell`, `batch-lane fit`, `batch-lane create`), so the satellite test lane stops paying a bun process per call. Plan D2/D3/D5. The shared scripts already export in-process entries on this HEAD (commit 6551fce93).

## 2. Acceptance criteria

1. `export async function main(args: string[]): Promise<number>` takes `<network_id>` from args; `if (import.meta.main)` sets `process.exitCode = await main(process.argv.slice(2))`. Usage error returns 2; the thrown `halt()` path (Error with `PREP_<code>: <detail>`) is caught in the tail and becomes stderr + exit 1 exactly as today.
2. `smellGate` (~lines 540-578) calls `scanPools(poolPaths, providersPath)` from `../../_shared/scripts/pool-smell` (also exports `formatFailure` on this HEAD — use it for the printed lines) instead of spawning `pool-smell.ts`; the staged `pathsFile` JSON and `mkdtemp` staging dir go away. Failures still print one `POOL_SMELL_FAILED <pool>: <reason>` line each to stderr and exit 1.
3. `fitRegroup` (~lines 587-630) calls `main` from `../../_shared/scripts/batch-lane` (the fit args list) in-process instead of `Bun.spawnSync`. batch-lane's `fit` still writes refusal text to stderr and returns 1 — so capture `process.stderr.write`/`stdout.write` around the call (a small local capture wrapper, ~15 lines) and parse `reason=context-over-limit ... batch=<n>` from it, or use an exported fit helper if batch-lane already exposes one (check the file; if not, the capture wrapper is the mechanism). Exit and stderr text for refusals stays identical (`reason=unit-over-limit`, `context-over-limit`, the `batch-size-fit:` tail lines, removal of the candidate file).
4. The `create` spawn (~lines 815-828) calls the same `batch-lane` `main` in-process through the same capture wrapper, keeping stdout/stderr passthrough.
5. Every remaining `process.exit` in the file becomes a return/throw consistent with criterion 1. No spawn of `process.execPath` survives in this file.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (whole file, ~950 lines)
- `.claude/skills/_shared/scripts/batch-lane.ts` `export function main` and the `fit`/`create` subcommand signatures (~lines 580-682)
- `.claude/skills/_shared/scripts/pool-smell.ts` (`scanPools`, `formatFailure`, `PoolPaths` type from `networkPoolPaths`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot`)
- `.claude/skills/write-satellite-content/test/run-in-process.ts` (A's capture pattern — you may import or copy a minimal version)

## 4. Change list and needed interfaces

Owned path (this unit only): `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`

Interfaces you consume (already on HEAD):
- `import { main as batchLaneMain } from '../../_shared/scripts/batch-lane'` — `main(args: string[]): number`
- `import { scanPools, formatFailure } from '../../_shared/scripts/pool-smell'`
- `networkPoolPaths(artifactRoot, geo)` — already imported (returns `PoolPaths`, exactly what `scanPools` takes)

Interface you export: `export async function main(args: string[]): Promise<number>`.

Subtlety: `batch-lane.ts` `main` resolves `repoRoot()` per call — inside a real run the override absent so it resolves the checkout; under the test's `setRepoRootOverride` it binds the fixture. No action needed beyond importing it.

## 5. Do-not

- No behavior/output/ordering changes beyond removing the spawns and the staging file; keep `POOL_SMELL_FAILED` aggregation order and the fit regroup cap logic identical.
- Do not edit tests, other scripts, or `_shared` files.
- `halt()` throws today — keep that mechanism; just route it to code 1.
- Return a mismatch with evidence instead of widening scope; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. Convert exits + add exported `main(args)`.
3. Swap smellGate, fitRegroup, create to in-process calls with the stdio capture wrapper.
4. Run targeted tests.

Advisory: 1 file, ~15 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — still spawns the CLI (that's the point: CLI parity must hold byte-for-byte).
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` — same.
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green at targeted commands, commit on detached HEAD (`refactor(write-satellite-content): prepare-briefs in-process internals`), report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
