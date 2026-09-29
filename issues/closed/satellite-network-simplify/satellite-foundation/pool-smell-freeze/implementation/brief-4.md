# Brief-4: fixture smell assertion in pools-test (unit U4)

## 1. Goal

Implement plan D7: `pools-test.ts` `runPhase` asserts the fixture's frozen pools pass `pool-smell.ts`, failing `POOLS_C5` otherwise. Serves AC5. Runs inside `test:satellite-fixture-network`, which is in `framework:verify:core`.

## 2. Numbered acceptance criteria

1. `pools-test.ts` gains `assertPoolSmell(ctx)`: per distinct site geo (dedup `city|region|country`, copying the `prepare-briefs.ts` `smellGate` pattern), writes per-geo pool-paths JSON via `networkPoolPaths(artifactRoot, geo)`, spawns the real `bun .claude/skills/_shared/scripts/pool-smell.ts <paths> <artifactRoot>/00-network/providers.json`, and fails `POOLS_C5` on nonzero exit or any `POOL_SMELL_FAILED` line (including the CLI output in the failure detail).
2. `runPhase` calls the assertion after the existing asserts (so `POOLS_TEST PASS` implies smell-clean) and the standalone `bun phases/pools-test.ts` run is green on the re-recorded fixture (U3 landed).
3. No file outside `pools-test.ts` changes. Fail-first is shown by a temp-copy red proof: copy artifact pools to temp, inject one `top-5-...` slug, run the same CLI invocation, observe exit 1 plus `POOL_SMELL_FAILED`.

## 3. Read-first list

- `issues/open/satellite-network-simplify/satellite-foundation/pool-smell-freeze/plan.md` (D7, AC5)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts` (pattern to copy: `assertNameTopics`/`assertPaths` + `fail('POOLS_Cx', ...)` style, `freshCtx` + `runSteps` + `stepsThrough('per-site-ia')`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `smellGate` (pattern to copy: `city|region|country` dedup + `Bun.spawnSync` of `pool-smell.ts`)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`networkPoolPaths`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts`. Chunks that must land first: U1 (gate/CLI exports), U2 (docs), U3 (clean re-record for green proof). Shared resources: none.

Needed interfaces: `networkPoolPaths(artifactRoot: string, geo: {city, region, country}) => PoolPaths`; `configSites(): FixtureSite[]` (already imported); CLI `bun <repo>/.claude/skills/_shared/scripts/pool-smell.ts <pool-paths-json> <providers-path>` exiting 0 clean / 1 smell / 2 usage; `fail('POOLS_C5', detail)`; temp dir via `mkdtempSync(join(tmpdir(), 'pools-smell-'))` with `rmSync` cleanup.

## 5. Do-not, reasons and exceptions

- Do not copy ban values, patterns, or threshold into the test. Reason: ban file is the single source; the test shells to the CLI that reads it live. Exception: none.
- Do not invent a new fail code. Reason: D7 fixes `POOLS_C5`. Exception: none.
- Do not touch fixture data, build scripts, or subroutine docs. Reason: owned by U1/U3/U2. Exception: none.
- Do not run the full `test:satellite-fixture-network` suite as proof. Reason: workers run targeted checks only; B runs the full suite. Exception: the standalone `bun phases/pools-test.ts` run is the targeted proof.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from B authorizing that change.
- Restated: no ban copies because single source; no new code because D7; no sibling files because ownership; targeted run only because B owns the suite; mismatch back because scope changes need B.

## 6. Ordered steps

1. `pools-test.ts` (criterion 1): add `assertPoolSmell(ctx)` following the `smellGate` dedup + spawn pattern (use `Bun.spawnSync` or `node:child_process` matching repo style; include `city|region|country` dedup, per-geo temp paths file, providers path `<artifactRoot>/00-network/providers.json`). Wire into `runPhase` after `assertPaths`. Advisory size: about 1 file, under 8 turns.
2. Fail-first (criterion 3): build the temp-copy red proof (copy one slug-pool file to temp, set one slug to `top-5-leak-detection-tools`, run the CLI, paste exit 1 + `POOL_SMELL_FAILED` line), then delete temp.
3. Green proof (criterion 2): run standalone `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts`, paste `POOLS_TEST PASS` with the new assertion active (temporarily break the assertion to confirm it runs, or log a smell-checked count; remove the temp break before committing).
4. Run section-7 commands; commit only `pools-test.ts`.

## 7. Commands

Run `bun install` once in the worktree first. Then:

```bash
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted red-proof output, green `POOLS_TEST PASS` output, and section-7 green. No other artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
