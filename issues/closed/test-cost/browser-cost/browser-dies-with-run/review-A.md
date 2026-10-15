# review-A — browser-dies-with-run

Base: `e4a0ce854` (origin/main). Reviewed head: `8720bfab4` (14 commits on leaf branch).

## Evidence gathered

- Read plan.md (+ implementation notes), design.md, brief.md, implementation/result.md.
- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` → 6/6 pass (recorded in implement pass; re-verified green in `framework:verify:cheap` run, exit 0, log `/tmp/cheap2.log` equivalent captured at 04:3x — see result.md).
- `bun run skills:typecheck` → 0. `bunx biome lint` on touched files → warnings only.
- `bun run test:changed-reads` → ok after map regen + `test:offer-tracking` marked always.
- Mechanism walk: `ensureRunOwner`/`ensureBrowserOwner`/`browserEnvTags`/`launchTestBrowser`/`reaper.mjs` traced end to end; playwright `use.launchOptions.env` verified empirically to REPLACE the browser environ (probe `X_PROBE` + `--x-probe-flag` reached the browser cmdline/environ).
- Repo-wide greps: `chromium.launch`, `playwright test` spawns, `{ page }` fixture specs, `playwright.config.ts` inventory.

## Findings

### F1 — Fix — `record-mockup-bundle.ts` spawns an untagged playwright lane

- Location: `.claude/workflow/scripts/record-mockup-bundle.ts:962-965` — `Bun.spawnSync(['npx','playwright','test',specPath,'--trace=on','--output=...'], {cwd: ROOT})` with **no `--config`**.
- The spec it runs, `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs`, drives the `{ page }` fixture (line 79, `test('delivery folder …', async ({ page }) => {`), so the browser is launched by playwright's built-in `browser` fixture with the worker's ambient env — no `TAMDOMA_BROWSER_*` tags anywhere.
- Realistic source: this is a real code path — `media-intake-spine.test.ts`, `recorder-proof-isolation.test.ts`, `recording-driver-cleanup.test.ts` and the mockup-bundle recording flow all invoke the recorder today. If the recorder process dies (SIGKILL, harness timeout kill) mid-playwright, the `page`-fixture chromium survives; conversely the playwright lane itself is outside the owner's coverage.
- Consequence today: a browser process leaks past process death — the exact defect this leaf exists to remove — on a still-live launch path inside the leaf's own scan area (`.claude/`).
- Criterion: brief done-criterion 2 ("adoption must catch new leaking paths"; "one playwright-test lane"). Both the path and the guard miss it.
- Fix shape: add `--config .claude/workflow/scripts/e2e/playwright.config.ts` to the spawn args (spec `*.spec.mjs` matches that config's `testMatch`; no `TAMDOMA_BROWSER_HELPER` needed since the config resolves `_shared` via `__dirname`), and extend the adoption scan to flag `playwright test` spawns lacking `--config`.

### F2 — Fix — adoption test's playwright-config list is a fixed 10-dir allowlist

- Location: `browser-owner.test.ts:373-382` — `configDirs` hardcodes the 10 known dirs; a `playwright.config.ts` added anywhere else under `.claude/` is never checked, and a configless `playwright test` spawn (F1's exact defect) has no detection at all.
- Plan mismatch: D6 says the scan greps ".claude/ for unwrapped `chromium.launch(` and configs missing `launchOptionsEnv`" — an open scan, not a closed list.
- Consequence today: a future playwright lane (or the F1 class of spawn) ships untagged with a green adoption test — the guard proves less than criterion 2 claims.
- Fix shape: replace the fixed list with a recursive `playwright.config.ts` discovery under `.claude/` (same walk already used for the chromium.launch scan), keep the `launchOptionsEnv` content check, and add a scan for `playwright'?, 'test'`/`` `playwright test` `` spawns lacking `--config` (excluding the test file itself and fixture copies).

### N1 — Nit — four near-identical CJS reaper preambles in playwright configs

- The same ~15-line direct-reaper block is duplicated across formspark, emdash-kit, dev-build-emdash/test, and workflow/scripts/e2e configs. DRY argues for a shared CJS helper, but each config must be self-contained (formspark fixture copies ship without `_shared`), so duplication is load-bearing. Promote to Fix only if a fifth config duplicates it — then a `reaper-spawn.cjs` in browser-owner/ becomes the smaller diff.

### N2 — Nit — reaper polls `/proc` every 250 ms while the owner lives

- O(procs) environ scan 4×/sec per owner; measured negligible, but on a 200+ chrome host each scan reads ~1k proc entries. Deferred: 1 s poll still beats the 10 s bound by ~8×; promote if reaper CPU shows in profiles.

## Verdict: `fix`

F1 and F2 both hit done-criterion 2 on a live path; each has a realistic source (the recorder flow is invoked by existing hook tests), a concrete consequence (leaked chromium outside the owner's coverage), and a small in-scope repair.
