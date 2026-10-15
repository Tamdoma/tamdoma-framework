# U6: finalize-network.ts in-process entry (runner-tests, D2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u6` (detached at leaf HEAD bb2a75dfe). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Export `main(args)` from `finalize-network.ts` and replace its `batch-lane sync` spawn (lines ~347-356) with an in-process call, so tests stop paying a bun process per run. Plan D2/D3.

## 2. Acceptance criteria

1. `export async function main(args: string[]): Promise<number>` takes `<network_id>` from args; `if (import.meta.main)` awaits it and sets `process.exitCode`. Usage returns 2, `fail()` throws → stderr + code 1 as today.
2. The `Bun.spawnSync(batch-lane sync <manifestPath>)` block becomes an in-process `main(['sync', manifestPath])` call on the batch-lane module, with the sync's stdout forwarded to `process.stdout` and stderr→stderr on nonzero → return 1, exactly matching the current passthrough. The simplest faithful shape: keep capturing the child's stdio by wrapping `process.stdout.write`/`stderr.write` for that one call (~15-line helper or reuse the pattern from `test/run-in-process.ts`), OR if batch-lane exposes a lower-level sync function you may call it and write its printed output yourself — but the printed output must stay identical.
3. No `process.exit` remains inside `main`'s body; no `Bun.spawnSync` remains in the file.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (whole file, ~430 lines; `fail` at ~67, `main` at ~336-430)
- `.claude/skills/_shared/scripts/batch-lane.ts` exported `main` (`sync` subcommand semantics)
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts:317-335` (exported main pattern)

## 4. Change list and needed interfaces

Owned path (this unit only): `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
Consume: `import { main as batchLaneMain } from '../../_shared/scripts/batch-lane'`.
Export: `export async function main(args: string[]): Promise<number>`.

## 5. Do-not

- No behavior/output changes beyond the spawn→call conversion; sync failure still exits 1 after forwarding its stderr.
- Do not edit tests or other files.
- Return a mismatch with evidence instead of widening scope; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. Exported `main(args)`, exits→returns.
3. In-process batch-lane sync with captured forwarding.
4. Run targeted tests.

Advisory: 1 file, ~10 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` — CLI parity is pinned by its spawn calls; must stay green.
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD (`refactor(write-satellite-content): finalize-network in-process internals`), report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
