# check.review — slot A

- Base: 8e93f3da2 (origin/main at review time; leaf rebased onto it)
- Reviewed head: 53f647f49
- Diff scope: page-measure.mjs (+d.mts), playback-probe.mjs/.test.ts, review-variants.mjs header, site-nav-e2e-run.ts, run-fixtures.ts, prereq-fails.test.ts, page-measure.test.ts, page-measure-full-id.test.ts, satellite-site-capture.test.ts
- Debate: no — no positions/rebuttal artifacts expected.

## Done-criteria vs evidence

1. No desktop extensions in test browsers: `--disable-extensions` added to the page-measure spawn args (page-measure.mjs:352); `page-measure.test.ts` asserts it in `spawnargs`; Playwright-direct lanes launch with no extensions by construction. GREEN.
2. No user cache path; runs without desktop Chromium; names the missing Playwright browser: resolution is `CDP_BROWSER_BINARY` → `CHROME_PATH` → `managedChromiumPath()` which asks `require('@playwright/test').chromium.executablePath()` — no literal path in test code (grep: only `PLAYWRIGHT_BROWSERS_PATH` redirects to empty mkdtemp dirs, naming no cache path). Restricted-PATH launch test (node+blepsis only on PATH) proves the launch never consults PATH. `BROWSER_UNAVAILABLE` names the managed path; the test asserts `ms-playwright-missing-e2e` appears in stderr. GREEN.
3. playback-probe = real-Chrome codec lane: `cli()` calls `preferRealChrome()` before launch; test file pins `CDP_BROWSER_BINARY=google-chrome-stable` when nothing resolves and asserts `basename(binaryPath)` matches `google-chrome(-stable)?` per launch. 5/5 playback-probe tests green on real Chrome (`check-test_changed-1791962122991-2064897.log`). GREEN.
4. `test_changed` and `cheap` pass: test_changed GREEN on final head (98/98 selected leaf scripts, 0 fail); cheap GREEN (`check-cheap-1791962924319`); selftest GREEN 3744/0 (`check-selftest-1791948626415`). Earlier reds classified in compare-test-changed-{1,2,3}.md — each a different suite timing out under host contention, all browser lanes green in every run; the final admitted run confirms the classification.

## Test-judgment pass

- The changed assertion (restricted-PATH test asserts status+stdout, not empty stderr) carries a `Test-Change:` trailer on 5ccee03c0 citing page-measure-full-id.test.ts, which does assert the stderr lines — the expectation is real and still covered. Cited source exists and supports it.
- Removed `/usr/bin/chromium` fallbacks and `CHROME` existence gates were contract-forbidden by the brief (criterion 2); the old behavior contradicts a cited brief outcome.
- `e2e:emdash-kit` and sibling map/read-set checks unaffected post-residue-cleanup: `test:changed-reads: ok`.
- No AREA.md in the diff.
- Doc check: page-measure.mjs header, review-variants.mjs header and the MISSING_PREREQ text in run-fixtures.ts all state the new resolution; `browser-automation.md` documents the blepsis CLI (unchanged behavior), not page-measure. No other doc describes this behavior.

## Findings

### Nit 1 — playback-probe CLI silently falls back to managed Chromium
- Reproduction/concern: on a machine with no Chrome on PATH and no `CDP_BROWSER_BINARY`, `playback-probe.mjs` CLI runs codec checks on the Playwright-managed Chromium; only the record's binary attribution reveals the swap.
- Why deferred: plan D3/design explicitly chose this posture ("record's reason fields report honestly"); the test lane pins real Chrome so the CI proof can't ride Chromium; changing it is a design decision, not a defect fix.
- Promotion evidence: a consumer run where a codec record was misread because the binary field was ignored — then it becomes a Fix on `preferRealChrome`/CLI posture.

## Lessons recorded

- `learnings/LESSONS.md` + history file: a test runner killed mid-flight can leave `.e2e-evidence/` residue that flips `test:changed-reads`'s disk-dependent path resolution (map key `emdash-kit/` ↔ `emdash-kit/.e2e-evidence/`) into a red `cheap` with no diff cause.

## Verdict

**ready**
