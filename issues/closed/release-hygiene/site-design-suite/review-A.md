# Review A: site-design-suite

Base `867f672f9`, reviewed head `b4b52bc50`. Diff: `site-design.test.ts` (+/- contact case rename + action assertion, obsolete case deleted), `verify-aliases.test.ts` (+79: `listTrackedFiles`, `unwiredNewTests`, closure `unwired` key, scratch-repo guard test), `package.json` (test:homepage-design arg list).

## Criterion checks

- C1: `test:homepage-design` names both files under one step; `check c1-homepage-design: 0 .../check-c1-homepage-design-1793222075770-1995242.log` (85 pass / 0 fail, 11 files, on `b4b52bc50`). One-step reach guarded by the existing `no test file is reached twice` closure test (green in `check c4-verify-aliases: 0 .../check-c4-verify-aliases-1793222060553-1994322.log`).
- C2: case asserts `SITE_PACKAGE_CONTACT_FORM` on the `action` detail; validator line `site-design.ts:483` produces `form must have no action attribute`. Break-red evidence recorded in plan.md and cited in report.md.
- C3: real-input cover present and green — "the committed packages pass the save check silently" (site-1/site-2 staged roots) inside the wired `check-site-design.test.ts`; deleted synthetic case correctly removed with named cover.
- C4: `unwiredNewTests` refuses tracked-new-unwired files, exempts `allowedOrphans`, no-ops on null base; scratch-repo test exercises real `git ls-files`/`git ls-tree` (untracked file correctly invisible). Live `unwired: []` green on this leaf (no new test files added). Design correction honored: `.claude/` + `integrations/` scope, `isTestFileName` includes `.spec.`, `AKROGON_BASE` unset → no-op (guarded by `=== undefined`; akrogon sets it on run-check/verify, bare `bun run` stays inert as designed).
- Checks: `akrogon verify` on `b4b52bc50` → `verify leaf ...: green`. `Test-Change` trailers present on `2d288cbf6` citing brief criteria and the named cover.
- Docs: no documented behavior changed — `.claude/skills/AREA.md` site-design line still accurate (validator/CLI descriptions untouched); no AREA.md names the deleted case or the old script arg list.

## Findings

- N1 (nit): the closure test computes `baseTree(sourceRoot, akrogonBase)` twice — once for `baseCoverage`, once inline in the `unwired` call. One redundant `git ls-tree` (~tens of ms) inside a test that runs in selftest. Deferred: pure simplification, no behavioral consequence today; promotes to a Fix only if the guard's runtime becomes material or the two calls diverge.
- No Fixes. No operator actions.

Verdict: nits.
