# Ledger U5 — thin-build trim

Written by implement U5, worktree `/home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u5`, creation commit 2b138838597f56d5968d624f2b8914faf46267af.

Owned file: `.claude/skills/dev-build-astro/test/thin-build.test.ts` — no other file touched.

## Test trim: KEEP / DROP lines (5 → 4 cases)

### KEEP (unchanged cases, byte-for-byte)

- KEEP `thin rendering: static dist HTML` / `the full member renders no thin root at all` — pipeline verdict: no thin markers in a full build.
- KEEP `thin rendering: static dist HTML` / `the single member collapses its faq into the note form on the faq root, and its features thin root holds heading, intro and item text` — data-state/data-thin-form mechanism plus copy correctness.
- KEEP `thin rendering: static dist HTML` / `the empty member renders empty thin roots for faq, features and trust, each on its own data-section root` — empty-state verdict incl. standalone-note coexistence and own-form trust.
- KEEP `thin rendering: static dist HTML` / `the prose member keeps data-state but drops the note marker on the prose root` — prose fallback verdict.

### DROP

- DROP `thin rendering: stacked notes share one surface` / `adjacent note roots collapse padding and unify onto canvas; own-form trust keeps its surface` — the case asserts visual stacking: computed padding collapse and computed background/foreground colors in a browser. That is rendering cosmetics, not a pipeline verdict (R-DETAIL-adjacent). The thin-state mechanism (data-state, data-thin-form, own-form vs note form, prose fallback) is fully exercised by the static dist markers the same build emits in the four kept cases; the Chromium case adds no pipeline signal beyond CSS computation of utilities the static cases already prove are emitted on the right roots.

## Dead machinery removed (exactly what the drop orphaned)

| item | proof nothing else uses it |
|---|---|
| `import http from 'node:http'` | `grep 'node:http'` in the file post-edit: zero hits; the http server existed only to serve dist to the browser case |
| `CANVAS` / `PANEL` color constants | file-local constants, referenced only inside the dropped case; post-edit grep zero hits |
| `server` / `baseUrl` variables, the `http.createServer` block inside `ready()`, the listen/`address` resolution, the `afterAll(() => server?.close())` hook | all referenced only by the dropped case (`page.goto(baseUrl + …)`); post-edit grep for `server`, `baseUrl` in the file: zero hits |
| dynamic imports `@playwright/test` + `../../_shared/libraries/browser-owner/index.mjs` (inside the dropped test body) | file-local; post-edit grep for `chromium`, `playwright`, `browser-owner`, `launchTestBrowser` in the file: zero hits |
| header-comment paragraph "Chromium assertions (browser-owner discipline)…" and the `Build + browser lane` section label | described machinery that no longer exists |

Shared-machinery check per criterion 2: `launchTestBrowser` and `_shared/libraries/browser-owner` are used by many other files (`git grep launchTestBrowser`: `verify-form-delivery.ts`, `migrate-to-baseline.js`, `motion-runtime-fixtures.js`, `verify-first-paint.js`, `verify-variant-parity.ts`, `dev-build-emdash/scripts/*` and more). Only the in-file dynamic import lines were dropped — the shared library itself is untouched. Nothing in the removed machinery was exported from thin-build.test.ts (the file exports nothing; no other file imports it — confirmed: all dead items above are file-local constants/variables/imports, so by construction nothing else can reference them).

Not orphaned, kept: `MEMBER_ROUTES`, `MEMBER_SLUGS`, `distHtml`, `ready()`, `makeScenario()` — all consumed by the four static cases. `parse`/`HTMLElement` still used by static cases. Note `distHtml` is populated independently of the removed server block, so the static lane is unaffected.

## JUnit diff result (criterion 1)

After-run: 4 pass / 0 fail — `check-u5-after-trim-junit-1796401279611-2378192.log` (junit variant, exit 0). Normalized `classname :: name` diff vs `implementation/baseline/thin-build.xml` (5 cases): exactly one removed, zero added:

```
- thin rendering: stacked notes share one surface :: adjacent note roots collapse padding and unify onto canvas; own-form trust keeps its surface
```

XML copied to `implementation/u5-after-thin-build.xml`.

Environment confirmation pre-trim: untrimmed file green, 5 pass / 0 fail — `check-u5-pretrim-green-1796400929170-2365932.log`.

## Planted red (criterion 3)

- `u5-red-thin` — planted in place on the fixture input the `full member` case consumes: the `full-faq` member entry in the test's `MEMBERS` record (the writer markdown `build-entry` derives the page from) had two of its three `### question` faq items removed, leaving one. Result: red exactly where predicted — `the full member renders no thin root at all` fails at thin-marker assertion line 586 `expect(distHtml['full-faq']).not.toContain('data-state')` (received HTML carries `data-state="single" data-thin-form="note"`); the other three cases pass. Exit 1 — `check-u5-red-thin-1796401392187-2385210.log`.
- Deviation note: the brief's wording "remove one item … so one faq item is missing" cannot produce red — with two of three items remaining the faq is still full (`thin = count <= 1`), no thin marker is emitted, and every assertion in the full-member case stays green. The minimum mutation producing the required thin-marker red is reducing the fixture to a single item (two items removed). Mutation stayed inside the full-faq fixture input as specified.
- Restore: mutation reversed in place immediately after capture (trim and fixture share one file, so `git checkout` would have destroyed the trim; reverse-edit applied instead and verified: diff vs the pre-plant trimmed state is zero lines for the fixture region, `git diff` shows only the 109-line trim). Post-restore green run: 4 pass / 0 fail — `check-u5-final-green-1796401524541-2390086.log`. Nothing of the plant was committed.

## Scope (criterion 4)

`git diff --stat` vs creation commit: one file, `.claude/skills/dev-build-astro/test/thin-build.test.ts`, +1/−109. No other file added or edited.
