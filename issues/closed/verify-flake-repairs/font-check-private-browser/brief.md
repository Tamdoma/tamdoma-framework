# Brief: font-check-private-browser

## What

In `.claude/workflow/scripts/capture-chain-evidence.ts` the font check (`assertSiteFonts`) and the Chrome version read (`chromeVersion`) each run in a browser they own. The browser comes from the existing helper `launchIsolatedBrowser` and is released with `closeBrowser` (`.claude/skills/_shared/libraries/page-measure.mjs`). The file no longer closes, starts or opens a tab in a browser it did not launch.

Observable outcome: two font checks that overlap in time both finish with their own verdict, and a browser some other owner started is still running after a font check.

The browser is the one the helper picks: `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium. On a machine without `CDP_BROWSER_BINARY` this moves the font check from the desktop Chrome found on PATH to the pinned Chromium. The committed capture manifest keeps its recorded `versions.chrome`, and this leaf re-records nothing. (A,B)

Kept as they are: every font refusal, the refusal at recapture, the halt codes (`CHAIN_FONT_REFUSED`, `CHAIN_VERSION_DISCOVERY`, `CHAIN_CHROMIUM_MISMATCH`, `CHAIN_CHROMIUM_MISSING`), the font evidence the check reads and `blepsisVersion`.

Not covered: the unscoped `blepsis launch` in `run-formspark-build-wiring-proof.ts`, and the storefront evidence tests that flaked in the same red runs.

## Why

Five font-gate cases and the recapture refresh case went red and green again 13 times between 2026-10-28 and 2026-11-08. The red log reads `CHAIN_FONT_REFUSED ... browser navigation failed: Error: CDP connection refused: ws://127.0.0.1:33409/devtools/browser/...`.

`assertSiteFonts` runs `blepsis quit` before and after its work and `blepsis launch` in between, with no runtime folder of its own. `chromeVersion` does the same. When two of these overlap, one ends the browser the other is using.

## Done-criteria

1. Two font checks whose browser lifetimes are held overlapping both finish with their own verdict. This is shown twice: both accept, and the first refuses a font while the second, still open, then accepts. The same overlap with both checks sharing one browser owner ends with the held check failing on a lost browser (the deliberate break).
2. A browser the font check did not launch, running in the blepsis runtime the check's process uses, still answers after a font check and after a Chrome version read. Against the code before this leaf the same case loses that browser.
3. After a font check ends, by acceptance, font refusal, launch failure or navigation failure, its own browser no longer answers and its private runtime folder is gone. The same holds for the Chrome version read.
4. The Chrome version a capture records (`versions.chrome` in its manifest) is the version of the binary its own private launch used, picked in the helper's order. With `CDP_BROWSER_BINARY` set that binary is used, and without it the pinned Chromium is used, never a browser found on PATH. (A,B)
5. Every font fault the browser-boundary cases refuse today, and a changed package font at recapture, is still refused with `CHAIN_FONT_REFUSED`. A Lighthouse run on another Chromium major is still refused with `CHAIN_CHROMIUM_MISMATCH`.
6. No path through the font check, the version read or their failure handling closes, starts or opens a tab in a browser that call did not launch.
