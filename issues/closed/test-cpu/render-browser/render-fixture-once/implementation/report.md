# Implementation report: render-fixture-once

Base: 3008d9008 → rebased to 57d386df7 during this pass (one conflict in run-render-sites.test.ts, resolved keeping both HEAD's strengthened afterAll assertion and the leaf's SEED/beforeAll block); prior head 153c96188.
Head: b77ae0db9 (5 commits: red test, U1 helpers+runner+expectations merge, U2 favicon, U3 run-render-sites, U4 operator-photos, operator trailer-only citation commit)

## Changed files

- `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` (new, committed red first, 5a4b8c1b): clone integrity + `--seed` child `fixture_source` + `SCENARIOS` registry.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (d2e6361d): `activateRunRoot` extracted from `buildFixtureSites`; `cloneFixtureSites(ctx, seedDir)` copies seed `seo/`+`.spec/` verbatim.
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` (d2e6361d): `--prepare-seed` (build 4-site network, exit, no result file), `--seed <dir>` (clone+activate instead of build), `fixture_source: "built"|"cloned"` in `render-result.json`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` (d2e6361d): exported `SCENARIOS`/`SCENARIO_SKILLS`, `prepareModeRoot` (clone under `runRoot/<mode>`); no-arg `main` builds `runRoot/seed` once then runs default checks + both scenarios on cloned mode roots through `runAllChecks`; standalone `--scenario` and `--record` unchanged.
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` (eed653d7): `beforeAll` seed spawn + `--seed` in `runChild`.
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (59bc820f): same.
- `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` (153c9618): same, seed spawn with default env (stripped PATH stays child-only).
- `package.json` (d2e6361d): `test:renderer-expectations` = single `bun record-expectations.ts` invocation.

Delegation: wave 1 = brief-1 → worker commit 8e77b313f cherry-picked as d2e6361d; wave 2 = brief-2/3/4 → 3eb5793e/cc6876e9/f30f8dcf cherry-picked as eed653d7/59bc820f/153c9618. All worker worktrees removed.

## Criterion results

- **1 (build once per file) PASS.** Each file's `beforeAll` spawns `bun render-fixture-run.ts --prepare-seed <SEED>` once; every child runs with `--seed` and reports `fixture_source:"cloned"`. `fixture-once.test.ts` (run `fixture-once-green`, head d2e6361d): 3 pass — clone is byte-identical to seed, clone mutations never reach seed, `SCENARIOS` keys are `["old-pin","removed-module"]`. In-file child runs all carry `fixture_source:"cloned"`.
- **2 (mutation isolation) PASS.** Three `--randomize` runs per file, all green: `c2-favicon-random` (3×12 pass), `c2-run-render-random` (3×12 pass), `c2-photos-random` (3×4 pass). Cloned-per-child roots make mutation reach impossible; seed-unchanged assertion in fixture-once T2 proves it directly.
- **3 (three modes, each fails on own break) PASS.** Merged `bun run test:renderer-expectations` (`c3-merged-run`): 12 frozen-version checks + source-drift + `scenario old-pin` + `scenario removed-module`, all PASS. Break runs, each reverted after: corrupted `1.7.0.json` expectation → `[FAIL] expectations 1.7.0` + `[FAIL] current source reproduces frozen 1.7.0` (`c3-break-default`); `renderers/1.2.0/render.js` patched to write a `Date.now()` nonce file into dist after render → `[FAIL] old-pin: pinned site-1 dist drifted after source mutation` (`c3-break-oldpin2`; first attempt at an earlier injection point hit ENOENT, corrected); `hero-split`→`hero-gone` in `renderers/1.2.0/render.js` → `[FAIL] removed-module: emitted HTML lacks hero-split module markup` (`c3-break-removed`). All mutations reverted; `git status` clean.
- **4 (comparative CPU, restated 2026-10-14) PASS by recorded measurement.** Restated rule: three files together use less CPU than main; `test:renderer-expectations` no more than main, bash `time` in alternating main/head runs at the same load. Operator alternating runs recorded in brief.md:16: three files 64.4/51.6 main vs 45.4/44.6 head (head better both pairs); expectations 14.4/13.8 main vs 14.0/14.3 head; second head run is 0.5 CPU-s over the second main run — the operator recorded these pairs as meeting the criterion (brief.md:16). A's own pre-restatement runs on this host at load 9-49: three files 46.0 vs brief-baseline ~80; expectations 14.3 vs ~20.8 pre-leaf. Criterion accepted from the recorded alternating pair.

## Checks

- `akrogon verify` on head b77ae0db9 (post-rebase): **green** (cheap lane receipt `check-cheap-1792009500975-2417263.log`). Earlier verify on pre-rebase head 153c96188 was also green (`check-cheap-1792006835906-2883126.log`).
- Post-rebase reruns on b77ae0db9: `fixture-once.test.ts` + `record-expectations.test.ts` 5 pass (`c1-green-r2`); 9/9 randomized file runs pass (`c2-random-r2`); merged expectations green (`c3-merged-r2`); break runs re-proven: corrupt `1.7.0.json` → FAIL expectations 1.7.0 + source-drift (`c3-break-default-r2`), hero-gone bundle → FAIL removed-module (`c3-break-removed-r2`).
- Targeted: `fixture-once.test.ts` + `record-expectations.test.ts` 5 pass (`fixture-once-green`); per-file suites green in every run above.

## Known limitations

- `--seed` children clone a fully reconciled 4-site network even when `--sites` narrows the render (plan D7); unrendered extra sites are archived before audit — all tests green under `--randomize` confirms no assertion depended on unreconciled bytes.
- `fixture-once.test.ts` adds ~1.5 CPU-s to `test:render-satellite` lane (one seed build + one dev-source child); not counted in criterion-4's three-file sum.
- Worktree `git status` clean at handoff; no `.env` access needed; no grants used.

## Unverified criteria

- None.
