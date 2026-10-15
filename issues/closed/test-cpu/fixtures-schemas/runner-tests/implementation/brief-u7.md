# U7: verify-network.ts in-process entry (runner-tests, D2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u7` (detached at leaf HEAD bb2a75dfe). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Export `main(args)` from `verify-network.ts` and replace its `gate-repairs emit` spawn (~lines 1269-1282) with an in-process call. Plan D2/D3.

## 2. Acceptance criteria

1. `export async function main(args: string[]): Promise<number>` takes `<network_id> <gate_handoff_path>`; `if (import.meta.main)` awaits it and sets `process.exitCode`. Usage → 2. The final exits become returns: emit failure → its code, halt → 1, otherwise 0.
2. The `Bun.spawnSync(gate-repairs emit <findingsFile> <repairsFile>)` block calls `emitRepairs(findingsPath, repairsPath)` (exported by `gate-repairs.ts` on this HEAD, signature `(string, string): number`) — or the shared `main` equivalent — in-process; the emit's stdout/stderr prints must reach `process.stdout`/`stderr` as today (the exported emit already writes to `process.stdout.write`; check it does — if it returns text instead, forward it). `emitExitCode` semantics and the `tempFindings` halt path stay identical.
3. No `process.exit` inside `main`; no `Bun.spawnSync` remains in the file.
4. `resolveOutDir`/`resolveRepoPathField` behavior unchanged (in-process spec-root binding is the caller's concern via `TAMDOMA_TEST_SPEC_ROOT`).

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (main at ~1116-1285; tail 1285-1290)
- `.claude/skills/_shared/scripts/gate-repairs.ts` `emitRepairs`/`main` (on this HEAD)
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts:317-335` (pattern)

## 4. Change list and needed interfaces

Owned path (this unit only): `.claude/skills/write-satellite-content/scripts/verify-network.ts`
Consume: `import { emitRepairs } from '../../_shared/scripts/gate-repairs'` (verify the real export name on this HEAD — brief U2 produced `emitRepairs(findingsArg, repairsArg): number`; if absent use `main` with `['emit', findingsFile, repairsFile]` plus captured forwarding).
Export: `export async function main(args: string[]): Promise<number>`.

## 5. Do-not

- No behavior/output changes beyond the spawn removal; halt-path tempdir logic unchanged.
- Do not edit tests or other files.
- Return a mismatch with evidence instead of widening scope; exception: revised brief.

## 6. Ordered steps

1. Install deps under the flock.
2. Exported `main(args)`; exits→returns.
3. In-process emit.
4. Run targeted tests.

Advisory: 1 file, ~12 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — still CLI-driven; must stay green (parity proof).
- `bun run hooks:typecheck` if present.

## 8. Done-when

Green, commit on detached HEAD (`refactor(write-satellite-content): verify-network in-process internals`), report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
