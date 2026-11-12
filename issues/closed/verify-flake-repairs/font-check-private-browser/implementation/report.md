# Implementation report: font-check-private-browser

Slot A, implement pass, serial-solo (one unit in the plan). No workers, no sub-briefs.

## Base and head

- Reviewed/started base: `a791482f02` (AKROGON_BASE at pass start)
- Refreshed base: `8f33da9f14` (rebase during pass; upstream diff touched site-1 committed dist + `ranked-window.ts`, not this leaf's inputs)
- Committed head: `ff949b245` (test commit `cb8f883559` + fix commit `ff949b245`)

## Changed files and reasons

- `.claude/workflow/scripts/capture-chain-evidence.ts` — `assertSiteFonts` and `chromeVersion` now take `launchIsolatedBrowser()`/`closeBrowser(owned)` per call (private runtime + port), pages open inside the private browser via Playwright `newPage`/`goto` (`timeout: 120_000`, the nav bound covering a whole check under load), `connectOverCDP`/launch failures map to `CHAIN_FONT_REFUSED`, version-read failures to `CHAIN_VERSION_DISCOVERY`; `chromeVersion` exported for the tests and reads `<binaryPath> --version` while the browser is alive; the only surviving `blepsis` call is `['--version']`; header comment updated (D12).
- `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` — mechanics repair commit `ff949b245` (Test-Change trailer): gate serves the dist tree directly, `hold-kill` mode observes `DevToolsActivePort` before the navigation refusal, concurrent rejection captured manually because `expect().rejects` spins a nested loop freezing outer continuations.
- `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` + `chain-font-fixture.ts` — fixture extraction (committed in the plan pass).

## Commands run (kept logs under `implementation/`)

- `akrogon run-check --name setup-install` → 0 (`check-setup-install-1794414502433-975961.log`)
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts`:
  - `private-browser-head` → 1 (nav-failure port unobserved; `check-private-browser-head-1794415388282-2140628.log`)
  - `private-browser-head-retry` → 1 same result (not flaky: `check-private-browser-head-retry-1794415518054-2372605.log`)
  - `private-browser-head3` → 1 (upstream-fetch ECONNRESET cascaded; `check-private-browser-head3-1794416172120-3457562.log`)
  - `private-browser-head4` → 0, 5 pass/91 s (`check-private-browser-head4-1794416620191-3983066.log`)
  - `private-browser-rebased` → 0, 5 pass/61 s on `ff949b245`+rebase (`check-private-browser-rebased-1794416769557-4179521.log`)
- `bun test --isolate .../chain-capture-font-gate.test.ts .../chain-capture-refresh.test.ts` → 0, 10 pass/36 s on head (`check-kept-font-cases-head-1794416659194-4085903.log`)
- `bun test --isolate .../chain-evidence.test.ts` → 0, 6 pass/3 s on head (`check-chain-evidence-head-1794416673132-4135314.log`) — the `captureRepo` live-collection test now exercises the real private launch.
- `bun run test:satellite-network` → first run 1 fail (held `goto` hit the 30 s default nav timeout under suite load; `check-satellite-network-suite-1794417068787-116391.log`); after `timeout: 120_000` → 0, 198 pass/37 files/268 s (`check-satellite-network-suite2-1794417414196-672019.log`)
- `akrogon verify` → **green** on `ff949b245` (`verify leaf ff949b2453138dbcb907b918deba94e9fe2025c9: green`)

## Done-criteria proof results

- **C1** (overlap, two intact cases + shared-owner break): test 1 of the new file, green on head; break observed at planning on the shared-owner code (`base-private-browser` log, `Target.createTarget failed: Failed to open a new tab`).
- **C2** (bystander survives font check + version read): test 2, green on head; red at planning (`bystander after font check: false`).
- **C3** (own browser + runtime gone after every ending incl. version read): test 3, green on head (acceptance, font refusal, launch failure, navigation failure, version read each observed live-then-gone); red at planning (`one private runtime minted: 0`).
- **C4** (launched binary is the recorded version; helper order; never PATH): tests 3–4, green on head; red at planning (`chromeVersion(): 156.0.8078.79, marker: false` under `CHROME_PATH` shim).
- **C5** (kept refusals): existing 10 cases green on head; new `CHAIN_CHROMIUM_MISMATCH` unit case green.
- **C6** (no unscoped close/start/tab): reading-verified — `blepsis(` appears only as `['--version']` in the file; backed by C1/C2 red-before.

## Known limitations

- `expect().rejects` nested-loop behavior cost three test-mechanics iterations; the final test uses manual settle capture where the outcome must be awaited while a check is held.
- A held-check hold is bounded by the product nav timeout (now 120 s); a check slower than that under extreme load would show as a `CHAIN_FONT_REFUSED` navigation refusal — same verdict class as the old code's navigation failure, no verdict change.
- Criterion 6 has no executable case by design (code-shape criterion); verified by reading + C2 red-before.
- No env/credential requirements; no paid or live operations; no grants consumed.

## Lessons

- None written: the `expect().rejects` nested-loop freeze is a Bun-runner behavior, localized to this test file's mechanics repair; not generalized into `learnings/` (no reusable repo mechanism — the lesson rule's match bar).

## check.fix entry (2026-11-11, slot A)

- Prior reviewed base/head: `8f33da9f14` / `ff949b2453`. Handed-off base/head: `46f03ccc3a` / `690ca46038`.
- Refresh: rebased onto `origin/main` (`8f33da9f14` → `46f03ccc3a`); no conflicts, upstream diff did not touch leaf inputs.
- Slot B repaired review-A F1 in `c9c1ac5279` (page-open failures classified `CHAIN_FONT_REFUSED … browser navigation failed`), reproduction `fa53bfff26`, green on `check repair-planned-font-proofs`.
- Handed to A (review-B F1, criterion 3): added the missing cases to `chain-capture-private-browser.test.ts` on the existing gate/`RuntimeCapture`/`watchPort`/shim machinery B named — chromeVersion launch failure (`CHAIN_VERSION_DISCOVERY`, no runtime), post-launch failing `--version` observed live at the private port then closed with its runtime (`writeFailingVersionShim` sleeps through `--version` then exits 2), and the font-refusal case now observes the private port alive at a `hold` gate before asserting it closed. Incidental: corrected the `CHROME_PATH`→`CDP_BROWSER_BINARY` comment above the version-read case (review-A N3).
- Red evidence (deliberate breaks on `c9c1ac5279` + the new tests):
  - `check c3-break-version-launch: 1` — swallowing the launch error resolved `chromeVersion` instead of refusing (`check-c3-break-version-launch-1794418167446-2282967.log`).
  - `check c3-break-no-closebrowser: 1` — dropping `closeBrowser` leaked every minted runtime, `assertAllGone` red (`check-c3-break-no-closebrowser-1794418174468-2334119.log`).
- Green on committed head `690ca46038`:
  - `check c3-added-cases-green: 0` — 6 pass/90 s (`check-c3-added-cases-green-1794418272609-2344961.log`).
  - `check satellite-network-suite3: 0` — 199 pass/37 files/347 s (`check-satellite-network-suite3-1794418626981-2507773.log`); includes the expanded file plus all C5 cases.
  - `akrogon verify` → green on `690ca46038c609a7901c3954be28f18c47ee769b`.
- Commits this pass: `690ca4603` (test cases, `Test-Change:` trailer citing criterion 3). Criteria C1–C6 all carry current green proof on the committed head.
