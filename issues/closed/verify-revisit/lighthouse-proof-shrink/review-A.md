# Review A: lighthouse-proof-shrink

Base `448d255fe`, reviewed head `c1c52adaf` (`448d255fe..c1c52adaf`, 5 files).

## Diff judgment

- `verify-lighthouse-floor.js`: `selectPages` and `evaluatePage` extract the exact former inline logic; print order preserved (route line → score-missing fail → floor + blocking lines). `module.exports` + `require.main === module` guard; CLI, exit codes, `verification-gates.json` unchanged. `skill-completion.ts:1593` spawns the gate as a direct script, so the guard holds in production; verified empirically under bun entry/import/test and node require.
- `lighthouse-floor.test.ts`: launch counter sums per-page verdict lines (`route=`, RUN_FAILED, REPORT_MISSING, SCORE_MISSING) across both spawned gate runs — covers every spawn exit path; `afterAll`-style ordering test asserts exactly 2.
- Fixtures: real captured LHRs (scores 100 and 56, render-blocking URLs present in the 56 report), self-describing per criterion 5.
- `capture-fixture.mjs`: reuses the gate's own resolution (`frameworkRequire`, `@playwright/test` chromium, `static-http.mjs`) and flags — the recorded `captured.command` reproduces the fixture.

## Criteria coverage

All five brief criteria have tests that catch their failure; deliberate breaks shown red for selection (`check-lh-break-selection-1792865982962-1861563.log`) and floor compare (`check-lh-break-floor-1792865985173-1862434.log`); no criterion is test-less. Verify green at `c1c52adaf` (`check-cheap-1792866081850-1875810.log`).

## Docs

No `AREA.md` covers `dev-build-astro` test internals; `.claude/skills/AREA.md` has no lighthouse mention; `SKILL.md` unchanged and unaffected. `browser-default.md` documents the gate's real Chromium launch — still true (two real launches remain). No documented behavior changed; nothing stale.

## Findings

- **Nit**: `capture-fixture.mjs:7` imports `execFileSync`, never used. Reproduction: `grep execFileSync` — declaration only. Deferred: dead import with no runtime effect; removing it would touch the frozen path and add a trailer commit for zero behavior. Promoted to Fix if B's review treats committed dead code as blocking.

## Verdict

`ready` — all criteria proven on `c1c52adaf`, no blocking finding.
