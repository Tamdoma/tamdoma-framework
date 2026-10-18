# Fork map A: test-paths-with-spaces (autopilot, 2026-10-17, origin/main 4df23a318)

## System
- Inflow of the defect: `new URL(rel, import.meta.url).pathname` returns a percent-encoded path. 37 sites on main (`git grep "import.meta.url).pathname"`). Several are production, not test: `dev-build-emdash/scripts/run-upgrade.ts:770`, `:843`, `:1092`, `:1123` use it raw, so a consumer path with a space breaks the upgrade itself. Others wrap it in `decodeURIComponent` (`add-offer.ts:83`, `build-seed.ts:84`, `lib/convert-fit.ts:40`, `spine.ts:74`), which fixes spaces but not every character a path may hold.
- Wrong sensor: tests and verify ran only from space-free checkouts, so the class stayed invisible until a consumer path had a space (#190). Nothing mechanical refuses the pattern. Biome 2.5.13 runs in `framework:verify:cheap` (`package.json:172`, `biome.json`).
- Preload: `BUN_OPTIONS` splits on whitespace. A, probe 2026-10-17 on bun 1.4.3 in the scratchpad: an unquoted spaced path fails with `Script not found "ace"`. A double-quoted spaced path runs the script with no error but skips the preload. A space-free path preloads. Fixture roots come from `os.tmpdir()` (`network-fixture.ts:98`), and Claude Code's TMPDIR holds the project path, so the consumer path reaches the preload.
- The quoted form is the worse failure: the offline Cloudflare transport would silently not load (`offline-cloudflare/index.ts:15-16`).
- The deploy scripts spawn only `wrangler` (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:24`, `:96`), resolved through PATH from `bin_dir`. So only the direct bun child needs the preload, and argv `["bun", "--preload", path, script]` carries any path.
- #275: the upgrade test answers every Wrangler call with `bookmark: bk-1` (`dev-build-emdash/test/upgrade.test.ts:407-415`). run-upgrade sends two Wrangler calls: `d1 time-travel info <db> --json` (`run-upgrade.ts:743`) and `d1 export <db> --remote --output <path>` (`:746`). Both are recorded (`dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/cases.json:12`, `:14`). The shared replay helper exists (`_shared/scripts/recording-replay.ts`) and admin-emdash-fleet already uses it (`admin-emdash-fleet/test/helpers/fake-runner.ts`).

## Forks
- Q-pathname: replace every file-URL `.pathname` with `fileURLToPath` (or `import.meta.dir`), production and test, plus a mechanical check in verify:cheap that refuses the pattern. A harness-only fix leaves `run-upgrade.ts` broken in production and leaves the inflow open.
- Q-preload: pass the preload as spawn argv in both sites, not through `BUN_OPTIONS`. A guard that refuses a whitespace preload path in `BUN_OPTIONS` would only move the failure.
- Q-replay: the upgrade test runner answers from the recorded cases through the shared replay helper. An unrecorded argv fails. `p3-d1-export` and `p3-d1-export-fts5` share one argv pattern, so the test names its case.

## Pitfalls
- The check must not flag `new URL(...).pathname` on http URLs. It targets `import.meta.url` only.
- emdash-fleet-snapshot may change how exports run. The upgrade export stays its own call and its replay case is named.
- Proof of the space case: run the two affected suites from a copied checkout whose path holds a space, `#` and `+`. That is local and needs no grant.

## Proposed leaves
1. file-url-paths (#190): all sites plus the check. One leaf, since the check and the fix land together.
2. preload-argv (#190): the two preload sites.
3. upgrade-replay (#275).
