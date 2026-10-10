# Review A: page-measure-full-id

Base: 5cb74c3c6002f12a5d463e5728dd5763cd828188 · Reviewed head: 56c0e4534
(A implements this leaf; this is the blind initial review of the landed diff.)

## Scope checked

Diff = `page-measure.mjs` (+9/-1) + new `page-measure-full-id.test.ts` (+103). Verified against plan D1-D7, brief criteria 1-4, and live contracts:

- `openBlankTab` is the sole `open_tab` call site (openPage/captureAnchor/measureOnce funnel through it) — the assert covers every tab.
- No other caller/stub produces `open_tab` output for page-measure: `verify-script-execution` uses its own adapter loop (not openBlankTab) with `(\S+)` parse — format-agnostic; `page-measure-mock.ts` stubs the module functions, not blepsis output; `playback-probe.test.ts` launches a real browser.
- `browser-automation.md` remains accurate (`open_tab` "prints the new targetId"; prefix notes describe interactive use, still supported by blepsis for prefixes). No AREA.md pointer names page-measure internals — no doc goes stale.
- Stderr-only logging can't corrupt stdout parsing; `BROWSER_UNAVAILABLE` already uses stderr.
- `checks`: parity, contracts, test_changed all green (report.md). Criterion proofs T1-T3 green; deliberate breaks recorded.

## Findings

### Fix

**F1 — `hooks:selftest` fails on `C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency` (`.claude/hooks/tests/video-intake-optimizer.test.ts:625-637`).**

- Blocking check: `selftest` is a configured `checks` command; failed checks block per the review rules.
- Defect: the test hides `node_modules/ffmpeg-static` and `node_modules/ffprobe-static` by renaming them inside the test's checkout (`NODE_MODULES = import.meta.dir/../../../node_modules`), then asserts the spawned optimizer exits non-zero. When the checkout sits under `issues/worktrees/`, module resolution walks parent directories and finds the same packages in the **repo root's** `node_modules` (`/home/ivan/Work/infra/tamdoma/framework/node_modules`), so the spawn exits 0 and the expectation fails.
- Realistic source: real Bun/node module resolution on any leaf worktree nested in the repo (`issues/worktrees/<slug>`); every leaf run of `selftest` reproduces it — reproduced here on both the leaf head and pristine base.
- Consequence today: `selftest` is red for every worktree-nested run; this leaf's pass ended `failed`, and sibling merge-gate leaves will hit the same wall.
- Evidence: leaf run log (3490 pass / C8 fail, 7m05s); base run green in `/tmp` (`/tmp/akrogon-1000/page-measure-full-id-6a4b16bfb662/selftest-base.log`, 3491 pass); base run red at leaf-equivalent nesting (`/tmp/akrogon-1000/page-measure-full-id-6a4b16bfb662/selftest-base-nested.log`, C8 fail, `Expected: not 0` at :635). `git diff 5cb74c3c6...56c0e4534` touches only the two leaf files — no plausible cause.
- Criterion/check hit: `checks: selftest`. The expectation itself contradicts real module resolution, so it is a wrong expectation on base; per the base-run rule a test whose expectation contradicts a real source is a Fix, not a `failed` handoff.
- Suggested repair (B or A per protocol): make the hiding complete under nested checkouts — e.g. point the spawned optimizer at a spec/script tree outside any ancestor carrying a resolvable `node_modules` with these packages, or isolate resolution (`bun run` in a spawned env) — sized small; a test-only change. Brief clause (B) permits an in-branch repair of another leaf's bug with a fail-first test and no lock/feature/acceptance change.

### Nits

None.

## Verdict

`fix` — one Fix (F1) whose defect lives in base test code but blocks the configured `selftest` check this leaf must pass. All four done-criteria are green and evidenced in `implementation/report.md`; nothing else blocks.
