# Review A: bun-test-exit-cleanup

Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`
Reviewed head: `6bc88ee8e17ee3db28f328dd7b9acfc84861c374`

## Diff judgment

One commit, five files, all matched to plan decisions:

- Three leaking files swap the `roots` drain to `afterAll` with unchanged bodies; `afterAll` added to the `bun:test` imports (D1). Semantics identical minus the never-firing registration; `afterAll` runs on failing runs (lesson 2026-10-15, verified on bun 1.4.4 at planning).
- `context-embed.test.ts` line 114 deleted; `afterAll(cleanup)` at the next line already covers the same function (D2).
- `validate-handoff-schema.test.ts`: line 1838 deleted; the describe's `afterAll` at :2080 calls `cleanupFixture` (D3). In the subroutine-contracts `beforeAll`, `setupTestDir()`/`writeRouteFixtureSkill()`/`writeBlueprintState()` moved inside the `try`, `cleanupRouteFixtureSkill()` added to the `catch`, dead `process.on('exit')` line removed (D4). `ROUTE_FIXTURE_DIR` is assigned before the `try`, so the `catch` arm always names a valid path; `rmSync force` and `existsSync` guards tolerate partial state. Success path unchanged.

Checked every `cleanupRouteFixtureSkill`/`writeRouteFixtureSkill` caller: all remain covered (catch arm + `afterAll` at :5447). No stray `process.on`/`beforeExit` remains in the five files (`check c2-grep`).

## Criteria

- C1: `TMPDIR` run green, zero roots after (35 before). Exit-only probe still leaks — mechanism confirmed. `check c1-post`, `check c1-probe`.
- C2: grep empty; `bun test --isolate` of the two hook files 303 pass. `check c2-tests`.
- C3: planted throw after first `mkdirSync` inside `writeRouteFixtureSkill` → intended 1 fail, fixture dir absent at exit; plant discarded. `check c3-post`. Proof covers the criterion's earliest post-write point.
- `akrogon verify` green on head. Report's wall times recorded; c1 ~75 s matches plan size.

## Docs

No `AREA.md` touched. No documented behavior changed — the diff is test-internal teardown; one line: no doc page describes per-test cleanup registration, so nothing to follow.

## Tests vs criteria

No new tests needed — standing design bars a committed cleanup test; proofs are the observed listings/diff/plant as planned. All `Test-Change:` trailers cite criterion reasons; no expectation changed. Bug fix shows before/after evidence (35 leaked roots → 0) per the fail-first rule.

## Grant/count audit

No grants, no covered operations; `check-*` logs present for every recorded command, count matches.

## Lesson

New reusable mechanism recorded: `afterAll` registered inside `beforeAll` is skipped when `beforeAll` throws (probed bun 1.4.4). Line appended to `learnings/LESSONS.md` plus `learnings/history/2026-11-18-afterall-inside-beforeall-skips.md` in the registered checkout, left uncommitted for the operator. The design's lesson line (2026-10-15) correctly stays — no mechanical guard covers new test files.

## Verdict

`ready` — no Fixes, no Nits.
