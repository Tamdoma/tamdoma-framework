# Implementation report: design-tokens

Base: `409eb0264` (fixture-network check.fix r2). Head: `23b3740c6`. Branch: `design-tokens`.
Three sequential workers (briefs 1-3); B ran the full chain, committed, wrote this report.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (+99/-1):
  D1/D2 pair table (`SATELLITE_COLOUR_PAIRS`, 32 rows), `SATELLITE_CONTRAST_MARGIN=0.5`,
  `checkSatellitePairs`, `PairFinding`, exported `YamlValue`. The one deletion is the
  `export` keyword addition; no existing body touched (C5).
- `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts`
  (new, ~530 lines): D3/D4/D7/D8/D9/D10 pure generator + network-root CLI + `--self-test`
  (repeatability, loaders, 5 negatives, 1200-seed sweep).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: D5
  `per-site-design-system` script/real via CLI spawn + `D13_SITE_PATHS` entry.
- Deleted 8 recorded files: `sites/site-{1,2,3,4}/05-design-system/{tokens.yaml,chosen-ds.json}`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (-1 line): D6
  drops `chosen-ds.json` from `requiredInputPaths` (plan conflict note; fallback
  `ds-<siteId>` keeps uniqueness green).
- `test/fixture-network/README.md`: step-table row script/real + producer paragraph.
- `package.json`: `test:satellite-tokens` script + `framework:verify:core` chain entry.

## Commands run with results

- `bun .../generate-satellite-tokens.ts --self-test` -> exit 0, 23 PASS.
  `sweep: seeds=1200 combos=36/36 modes=both,dark,light hue-yellow=65 hue-cyan=90 smallest margin over WCAG min = 0.680`.
  Red/green: sabotaged margin 0.5->0.1 fails at 4.86<5.0 exit 1; restored green.
- `bun run test:token-contrast` -> `[PASS] token-contrast fixtures verified` (unmodified).
- `bun run test:satellite-fixture-network` -> exit 0; step row
  `per-site-design-system script/real pass`; determinism `files_compared=338 mismatches=[]`;
  all four sites `theme_mode: light`; CONTRACT/BOUNDARY/NEGATIVE suites PASS.
- `bun run hooks:parity` (AKROGON_BASE set) -> 17/17 pass. `bun run contracts:verify` -> ok.
- `bun run framework:verify` -> fails at `lint` (8 errors in unrelated files, e.g. unused
  `GateClearOn` import). Reproduced identical failure on stashed clean base; zero lint
  diagnostics mention changed files. Pre-existing red baseline, out of scope to fix.
- Remainder of `framework:verify:core` with only `lint` excised -> all green, including
  `hooks:verify:core` (typecheck/selftest/parity), typechecks, contracts, scans,
  validators, and every `test:*` through `test:satellite-vocabulary-enums`
  (full log `/tmp/dtok-verify-full.log`; tail `/tmp/dtok-tail.log`).
- `test:legacy-scoped-style` initially failed on missing astro binary (worktree had no
  install); `bun install` fixed it, then 10/10 cases passed. Environmental, not code.
- `bunx tsc --strict` on the new generator file -> clean (worker 2).

Artifacts: runner report `.temp/fixture-network-runs/report.json` (worktree);
worker logs `.temp/brief3-*.log`, `.temp/selftest-*.log` (worktree, gitignored).

## Known limitations

- `PairFinding` carries no reason field, so a translucent-background finding reads like a
  low-ratio one (worker 1; interface fixed by design).
- Both scheme blocks are always emitted and solved (schema requires `light`); only the
  declared mode's schemes are enforced (worker 2).
- Solver guarantees ratios, not palette beauty; `text.inverse` is a neutral passing all
  surfaces (worker 2).
- `audit-core.ts:661` still reads `chosen-ds.json` when present; only the required-input
  line was removed per the authorized one-line scope (worker 3).
- `framework:verify` stays red at `lint` from the pre-existing baseline (see above).

## Unverified criteria

None. C1-C7 all verified; C7's `framework:verify` verified modulo the pre-existing-red
`lint` step, with the identical failure reproduced at clean base.
