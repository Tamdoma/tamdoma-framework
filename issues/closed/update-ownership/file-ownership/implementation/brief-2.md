# Brief 2: test entry, harness, replay (plan steps 2-4)

## 1. Goal

Add the test-only genesis entry, migrate the harness from top-level to file-level ownership, and migrate replay-consumer. Plan decisions D6, D12 and notes N1, N6. Outcome: fixtures can drive markerless adoption on synthetic chains, and every ownership assertion is exact-path.

## 2. Numbered acceptance criteria

- B1: `.claude/skills/admin-factory-update/test/run-with-genesis.ts` exists with usage `run-with-genesis.ts --genesis <sha> [--check] [--overwrite] [<ref>]`, imports `runUpdateWithGenesis` from `../scripts/run-factory-update.ts`, and `bun run framework:update` still invokes only `run-factory-update.ts` (paste the package.json script line to prove it).
- B2: harness exports `ownedFiles(dir, installed, incoming): string[]` using (installed union incoming) intersect (HEAD union incoming) minus protected paths (rel equal `.claude/installed-release`, top `.spec`, top `issues`); both asserts use exact paths; `rg -n "ownedTops|unionTops" .claude/skills/admin-factory-update/` returns no match. `topOf` stays exported (replay still uses it).
- B3: harness exports `runRunnerWithGenesis(cwd, args, genesis, opts?): RunResult` spawning the new entry; `replay-consumer.ts` uses `ownedFiles` at both former `ownedTops` sites.
- B4: `package.json` `skills:typecheck` lists the new entry (N1). Paste the line.
- B5: `untouched`, `lifecycle-noop`, `collisions` each exit 0 singly; `check-mode` still fails only on stat wording; `lifecycle-first-adoption` still fails only on diverged exit. Paste all six results.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (full file, ~380 lines)
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` lines 1-60 and the two `ownedTops` sites (grep them)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` the `runUpdateWithGenesis` export (brief 1 return names it)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` D6, D12, N1, N6
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: harness `runRunner` (env scrubbing, spawnSync, timeout) for `runRunnerWithGenesis`; `release-publisher.ts` for git-in-tmp discipline. Open the index only on a gap.

## 4. Change list and needed interfaces

- New `test/run-with-genesis.ts` (~30 lines): parse required `--genesis <40-hex>`, pass remaining args (`--check`, `--overwrite`, `[ref]`) through to `runUpdateWithGenesis(genesis)` after setting argv-equivalent state. If U reads `process.argv` directly, the entry rewrites `process.argv` to `[bun, run-with-genesis.ts, ...rest]` before calling. Missing or non-hex genesis exits 1.
- Harness: add `ownedFiles` (three `git ls-tree -r --name-only` reads plus set ops plus protected filter); add `runRunnerWithGenesis` (same env scrubbing and timeout as `runRunner`, genesis passed as `--genesis <sha>` plus args); migrate `assertOutsideOwnedUnchanged` and `assertOwnedMatchesRelease` from `topOf` to exact-path set membership (keep the `:(exclude).claude/installed-release` diff guard; keep status-without-pathspec filtered by exact path); delete `ownedTops` and `unionTops`.
- `replay-consumer.ts`: swap both `ownedTops(` calls to `ownedFiles(` with identical arguments; fix imports; leave `topOf` uses alone.
- `package.json`: append `.claude/skills/admin-factory-update/test/run-with-genesis.ts` to the `skills:typecheck` file list.

## 5. Do-not, reasons and exceptions

- Do not edit U beyond reading it (brief 1 owns it; if `runUpdateWithGenesis` is missing or shaped differently, return a mismatch, do not reshape U). Exception: a revised brief from B.
- Do not touch any `*.fixtures.ts` file (briefs 3-8 own them; they are red by design until brief 8). Exception: none.
- Do not change `RUNNER_PATH`, `setupPair`, or `publishRelease` semantics (fixtures depend on them). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because brief order and fixture stability depend on them; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, replay sites, U export, plan D6/D12/N1/N6 (all criteria).
2. Write `run-with-genesis.ts`; verify `--genesis` missing exits 1 and `--help`-free passthrough shape (B1).
3. Add `ownedFiles` and `runRunnerWithGenesis` to the harness; migrate the two asserts; delete the two top helpers (B2, B3).
4. Migrate replay imports and both call sites (B3).
5. Append the entry to `skills:typecheck` (B4).
6. Run the B2 rg check; fix until clean.
7. Run the six B5 fixtures singly; paste results. Failures outside the two predicted ones are this brief's bugs.
8. Run section 7 commands.
- Advisory: 4 files, under 16 turns; beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-noop.fixtures.ts
bun .claude/skills/admin-factory-update/test/collisions.fixtures.ts
bun .claude/skills/admin-factory-update/test/check-mode.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts
```

## 8. Done-when, evidence and report

Done when B1-B4 hold with pasted proof, B5 shows three green plus the two predicted failures, and section 7 run. Name the exact `runRunnerWithGenesis` signature in the report (briefs 6-7 depend on it).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
