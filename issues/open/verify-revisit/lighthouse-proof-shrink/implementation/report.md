# Report: lighthouse-proof-shrink

Base `448d255fe` (origin/main at implement; refreshed from `22bd7438b` at pass start, 7 new commits, clean rebase replaying `da67a37d0`→`d64a4b571`). Head `c1c52adaf`.

## Changed files

- `d64a4b571` (synthesis commit, test-first): `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` rewritten — selection and floor verdict proven below the runner, launch-budget counter test, fixture provenance test; `.claude/skills/dev-build-astro/test/lighthouse-floor/` added — `capture-fixture.mjs`, `pass-index.json` (score 100), `below-floor-index.json` (score 56). `Test-Change` trailer carried.
- `c1c52adaf` (this pass): `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — extracted `selectPages`, `routeFor`, `evaluatePage` as pure functions, exported behind `require.main === module`; CLI output, exit codes, `verification-gates.json` unchanged.

## Criterion evidence

1. **Two real launches.** `launches exactly two` test counts every real spawn across the suite (`route=`/RUN_FAILED/REPORT_MISSING/SCORE_MISSING lines) = 2, green at `c1c52adaf`. **Proof-command correction** (plan-issue plan.synthesis rule; fixes B F1): old `bun test … -t 'launches exactly'` — wrong because the `-t` filter skips the two real-run tests that feed `realLaunches`, so the command fails on the correct implementation (exit 1, received 0, `check-review-b-launch-proof-1792866166991-1986503.log`). New `bun run test:lighthouse-floor` — same file, same budget test plus all producer tests. Equivalence guard: identical case set runs (superset: all 7 tests vs 1); deliberate break shown red — a planted third `runGate` call gave Expected 2 Received 3 (`check-lh-plant-extra-launch-1792866354264-2098532.log`), reverted uncommitted. Wall: **before 161 s** at rev `22bd7438b`, loadavg 14.58/27.13/31.65, 2026-10-24 20:08, `check-lighthouse-floor-before-1792865468041-538377.log` (pre-leaf suite). **After 42 s** at `c1c52adaf` (loadavg 19.15/33.28/34.10 at completion, 20:20), `check-lighthouse-floor-after-1792866037696-1866019.log`, command `bun run test:lighthouse-floor`. Full-run before: kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); full-run after: this leaf's merge verify, read by the door.
2. **Selection without Lighthouse.** `selection` test drives `selectPages` on tmp dist trees: index-first + four sorted others with 404 excluded at root and depth; no-index → first sorted path; empty → null (LIGHTHOUSE_NO_ROUTES). Green at `c1c52adaf` (`check-lh-sel-1792865979596-1860305.log`). Deliberate break `slice(0, PAGE_LIMIT - 2)` → red (`check-lh-break-selection-1792865982962-1861563.log`), reverted.
3. **Floor verdict on captured real output.** `floor verdict` test: `evaluatePage` on `below-floor-index.json` (real, 56 < 85) emits `LIGHTHOUSE_FLOOR:/:score=56:lcp_ms=<report-derived>`, `LIGHTHOUSE_FLOOR_BLOCKING` lines naming `big.css` and `blocking.js`; `pass-index.json` (100) emits no floor lines; synthetic missing-score → `LIGHTHOUSE_SCORE_MISSING:/x/:runtimeError=NO_LCP`. Green (`check-lh-verdict-1792865979594-1860307.log`). Deliberate break `!(rawScore*100 < FLOOR)` → red (`check-lh-break-floor-1792865985173-1862434.log`), reverted.
4. **Real runs.** Pass page: exit 0, `lighthouse-floor: ok`, `version=12.8.2`, HeadlessChrome UA, `throttling=simulate`, `lighthouse=` contains `node_modules`. Runner failure (never-paints page): non-zero, `LIGHTHOUSE_RUN_FAILED`, `NO_FCP` in stderr, version pins printed. Green in the after-run log.
5. **Fixture provenance.** Both JSONs carry `captured{page, distRecipe, lighthouseVersion, date, command}`; test asserts all fields and that version equals installed `lighthouse/package.json`. Green (`check-lh-fixture-1792865979736-1860437.log`).

## Commands

- `bun run test:lighthouse-floor` — 7 pass / 0 fail, 42 s wall (`check-lighthouse-floor-after-1792866037696-1866019.log`; same invocation, run via `bun test --timeout=240000 ./…` in the logged line).
- `akrogon verify` at `c1c52adaf` — **green** (receipt in `check-cheap-1792866081850-1875810.log`; verify log line `verify leaf c1c52adaf…: green`).

## check.fix (2026-10-24)

F1 (B): proof-command correction above; no code commit (plant reverted; plan.md updated in registered checkout). No refresh needed — branch already at current origin/main (ahead 2). No proof inputs changed since `c1c52adaf`; existing green suite (`check-lighthouse-floor-after-1792866037696-1866019.log`) and `akrogon verify` receipt stand.

## Notes / limitations

- Full-run (merge verify) after-wall is read by the door per chart C X1, not asserted here.
- Red at synthesis on missing exports: `check-lh-selection-red-…1764064.log`, `check-lh-verdict-red-…1764066.log`; suite-level red run `check-lh-suite-guarded-…1793509.log` (5 pass / 2 intended fail, 43.7 s).
- No known-red retries needed; no docs changed (plan's doc audit: `browser-default.md` and `default-browser-policy.ts` still describe the real launch path).
