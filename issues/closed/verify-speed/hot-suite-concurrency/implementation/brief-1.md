# Brief-1: variant-review self-test concurrency (U1, wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hot-suite-concurrency-u1` (detached at leaf HEAD).

## 1. Goal

Run the 15 self-test cases plus missing-browser as async `spawn` children under a pool cap of 4, replacing the serial `spawnSync` loop. Plan decisions: D1 (pool cap 4, own plan/outDir/env per child), D2 (120 s / 60 s deadlines kept, group-kill + awaited exit), D3 (summary in case order, log in completion order, per-case elapsed + slowest-case line), D4 (failure semantics unchanged), D9 (no new committed test files; lane runs + pasted reds are the proof).

## 2. Numbered acceptance criteria

- AC1: `selfTest()` in `review-variants.mjs` runs at most 4 case children at once via async `spawn` (a Promise around `spawnSync` is not concurrency); every child result is awaited; every failing case is listed and the run exits non-zero; `expectFail` stderr matching and missing-browser (`BROWSER_UNAVAILABLE`, empty out dir) behavior are unchanged.
- AC2: `bun run test:variant-review` exits 0 with 16 PASS lines (15 cases + missing-browser), each with elapsed seconds, plus a slowest-case line.
- AC3: Deliberate break (uncommitted, reverted): one case forced to fail turns the run red with that case named; red output pasted in the report.
- AC4: Forced timeout (uncommitted, reverted): one case forced past its deadline fails, and a process/port listing after exit shows no Chrome with that case's temp profile and no server on its port; outputs pasted in the report.
- AC5: Exactly one repo file is committed: `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (self-test loop ~340-460; `run()` 163-209 with its `finally` server+browser close)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`launchIsolatedBrowser` spawns Chrome as the child's child, i.e. the self-test's grandchild; `closeBrowser`/`stopBrowser`)
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic`: ephemeral loopback port, `close()`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `page-measure.mjs` async `spawn` + timeout-kill (`bc` helper ~251-285). Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- `review-variants.mjs` only. Replace the `for (const c of SELF_TEST_CASES)` + `spawnSync` body and the missing-browser `spawnSync` with one async `runCase` helper using `spawn(process.execPath, [...same argv...], { detached: true })`, collecting stdout/stderr, enforcing the deadline with `process.kill(-child.pid, 'SIGKILL')` then awaiting exit. Drive all 16 cases (15 + missing-browser spec) through a pool of 4. Keep per-case `setup()`/`casePlanPath()`/`outDir` creation before spawn and `rmSync` of setup dirs after; keep the `check()`/`expectFail` evaluation on the captured output.
- Child contract (unchanged): exit 0 + json/pngs; expected-failure exit non-zero + stderr token; missing-browser exit 3 + `BROWSER_UNAVAILABLE` with empty out dir.
- Output: PASS/FAIL lines in case-list order with elapsed seconds; `self-test.log` in completion order; final slowest-case line. No consumer reads the log (verified).
- Owned paths: the one file above. Shared test resource: none. Lands first: none. No consumed worker output.

## 5. Do-not, reasons and exceptions

- Do not touch `run()`, `reviewVariant()`, or any non-self-test code path: the leaf changes the runner, not the review. Exception: none.
- Do not add a committed test file: timing-based committed assertions are flaky; AC2/AC3/AC4 runs are the proof per D9. Exception: none.
- Do not change `package.json` or any other file: U2 owns the one `package.json` line; anything else widens the diff and collides at cherry-pick. Exception: none.
- Do not keep `spawnSync` anywhere in the self-test path: blocking spawn serializes the pool. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: one file changes so the pick is conflict-free; review logic stays untouched so no audit behavior shifts; proofs are runs not files so nothing flaky is committed; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the self-test loop and the `run()` finally (AC1).
2. Implement `runCase` + pool of 4 with group-kill deadline (AC1).
3. Run `bun run test:variant-review`; confirm 16 PASS lines, exit 0, slowest-case line (AC2).
4. Force one failure uncommitted; paste red output; revert (AC3).
5. Force one timeout uncommitted; paste failure + post-exit process/port listing; revert (AC4).
6. Run the section 7 command; commit per section 8 (AC5).

Advisory size: about 1 file and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root with the base exported:

```sh
export AKROGON_BASE=c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted proof runs use `bun run test:variant-review` (~2-8 min with concurrency; wait on its exit, never sleep-then-read).

## 8. Done-when, evidence and report

Done when AC1-AC5 hold, section 7 is green, and only `review-variants.mjs` is committed as one commit:

```
feat(variant-review): run self-test cases with bounded concurrency
```

No co-author line and no `Test-Change` trailer (not a test file). The report links C1/C2 to the AC2/AC3/AC4 runs with pasted outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
