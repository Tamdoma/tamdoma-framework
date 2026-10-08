# Brief 2 — U2: rendered motion probe + review wiring + consumer Playwright acceptance

## 1. Goal

Motion-coverage-probes done-criteria 4–8 partial (4–7 proven in fixture + spec; 8's review-record half): a deterministic blepsis probe stage in the initial rendered review. The reviewing agent authors a probe map per artifact (`motion-probe-map-v1`); `review-variants.mjs` runs the probe as a recorded product stage and writes `variant-NN-probe.json`; `summary.json` binds it; consumer-local Playwright proves criteria 4–6 on the same fixture pages the probe runs on (decisions D4–D8).

## 2. Acceptance criteria

1. On the reveal fixture (element `data-animate` below the fold, IntersectionObserver adds `motion-visible`), a `state:"scrolled"` item records `visible` after a real scroll and `not_visible` or `visible` correctly measured before.
2. On the accordion fixture, a `controlled` item whose content is `display:none` until its button toggles records `control {clicked:true, effect:true, aria_expanded_before/after}` and `visible` in the opened state.
3. On the drawer fixture (panel inside a `display:none` wrapper opened by a button), the item records `not_visible` initially and `visible` after the mapped control; `checks` record ancestor-hiding as the pre-open cause.
4. On the disconnected fixture (button with no handler), the item records `control_no_effect` and stays `not_visible`/`visible` as actually observed — never `visible` by fiat.
5. A fresh `emulate_media reduced-motion` load and a fresh `set_script_enabled false` load each produce per-item visibility in `loads`, naming any item not visible in either load.
6. An `unmapped:true` map entry records `status:"unknown"` + `next_action` verbatim and never counts as pass evidence.
7. `variant-NN.json` gains `motion_probe: "variant-NN-probe.json"`; `summary.json` variants gain `probe` (path string or `null`); `check-review-summary.ts` accepts `null`, requires the file reference when the field is present, and its self-test still passes.
8. `bun run test:motion-probe` runs: consumer-local Playwright spec (headless chromium, `trace:'on'`, `video:'off'`) asserting the states in criteria 4–6 on the fixture pages, then the blepsis probe over the same served pages, then asserts each mapped item's probe-recorded states equal the Playwright-observed states. Exit non-zero on mismatch.
9. `review-variants.mjs --self-test` gains probe cases (at minimum: mapped reveal pass, `control_no_effect`, `unknown` item) and still passes all existing cases.

## 3. Read-first list

- `plan.md` D4–D8 + Implementation notes; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/page-measure.mjs` whole file — exports `openPage`, `closePage`, `setViewport`, `evalOnPage`, `navigateTab`, `openBlankTab`, `bcOk` internals pattern, `launchIsolatedBrowser`, `VIEWPORTS`, `EXPR_HIDDEN`; note `checkVisibility({checkVisibilityCSS:true})` comment at ~:127 and `captureMenuOpen` as the click+eval pattern.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` whole file — `run()`, `reviewVariant()`, self-test table; serves variants via `serveStatic`+`probeTransform`, launches one `launchIsolatedBrowser`.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts` + `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` (EXPR module pattern).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (Step 1 measure, Step 2 P1 bullets, Step 6 summary).
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/` (existing `pass/`, `reduced-motion-hidden/`, `_variant-assignments*.yaml`).
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (`playwright.config.ts` + `run.js` pattern: fixture-local server + `bunx playwright test`); `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` (simpler variant).
- `blepsis` ops actually available: `open_tab`, `navigate`, `click <selector>`, `eval`, `scroll <sel|x,y>`, `press_key`, `emulate_media reduced-motion|none`, `set_script_enabled true|false`, `reload`, `stop`.

## 4. Change list and needed interfaces

- New `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`:
  - `export async function runMotionProbe(browser, url, map)` — drives blepsis ops only via `page-measure.mjs` helpers + `bcOk`-style calls (reuse/export what's needed from page-measure; extend its exports rather than duplicating spawn glue).
  - Map schema `motion-probe-map-v1`: `{schema, artifact:{path,sha256}, items:[{id, source, target?, state:'initial'|'scrolled'|'controlled', controls?:[{selector, kind:'toggle'|'modal', close?:selector}], unmapped?:true, next_action?}]}`
  - Record schema `motion-probe-v1`: `{schema, artifact:{path,sha256}, items:[{id, source, status:'visible'|'not_visible'|'unknown'|'control_no_effect', checks:{}, controls:[], loads:{initial,reduced_motion,js_off}, next_action?}]}`
  - Visibility eval = `checkVisibility({checkVisibilityCSS:true})` AND computed opacity !== '0' AND no zero-scale transform AND no `display:none`/`visibility:hidden` ancestor AND positive-geometry rect intersecting viewport. `controlled`: measure, `click`, measure; `control_no_effect` when no observable state change (aria-expanded/class/visibility). `modal` additionally checks `document.activeElement` inside dialog on open and focus return to the trigger after `close` selector or Escape.
  - Fresh loads: open new tab (or reload) under `emulate_media reduced-motion`, measure; `set_script_enabled false` + `reload`, measure; restore after.
  - CLI mode: `motion-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>` using `serveStatic` from `_shared/libraries/static-http.mjs` + `launchIsolatedBrowser` — needed by the `test:motion-probe` stage and U3's recorded runs.
- `review-variants.mjs`: after `reviewVariant` per artifact, when `<outDir>/probe-map-<stem>.json` exists (the reviewing agent wrote it during the measure window) run `runMotionProbe` and write `<stem>-probe.json`; set `motion_probe` on the evidence JSON. Missing map → `motion_probe: null` + the doc instructs the agent to write one for single-artifact/required coverage; never crash the review on a malformed map — record `items:[{id:'<map>',status:'unknown',next_action:'fix probe map: <parse error>'}]`? No — fail-closed: malformed map JSON throws and fails the run; that's observable.
- `check-review-summary.ts`: optional `probe` field per variant — `null` allowed; non-empty string when present; self-test cases extended.
- `rendered-variant-review.md`: new Step 1.5 "Probe" between Measure and Judge — inventory from the variant's `section_ids`/`hard_requirements`/content requirements and the variant's own markup; write `probe-map-<stem>.json`; rerun the Step-1 command (it reruns measure+probe cheaply) or add `--probe` invocation; P1 additions per plan D7 (`visible`-required item not visible in its reachable state → fail; `control_no_effect`/`unknown` judged, named in findings items); Step 6 schema + doc gains `probe`.
- `test/variant-review-fixtures/probe/`: `reveal.html`, `accordion.html`, `drawer.html`, `disconnected.html`, each with `probe-map.json`; `_variant-assignments.yaml` variants entries for self-test use.
- `review-variants.mjs` SELF_TEST_CASES: `probe-pass` (map declares scrolled reveal → record shows visible), `probe-no-effect` (disconnected → `control_no_effect`), `probe-unmapped` (→ `unknown` + next_action). Reuse an existing fixture page or add `probe/` dir — your call, keep it small.
- `package.json`: add `"test:motion-probe": "bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js"` and wire it into `test:variant-review` or leave standalone — wire it into `framework:verify:core` line too (append `test:motion-probe` to that long list).
- `test/motion-probe/` consumer fixture: `package.json` (devDeps `astro`? No — static pages, just `@playwright/test` pinned `1.63.0`), `playwright.config.ts` (formspark shape: `webServer` serving the fixture dir, `trace:'on'`, `video:'off'`, workers 1), `motion-probe.spec.ts`, `run.js` (serves `test/variant-review-fixtures/probe/` via stdlib http, runs `bunx playwright test`, then `bun motion-probe.mjs` CLI per page+map, then a compare step asserting probe record statuses match the spec's observations — simplest honest comparison: spec writes `.temp/motion-probe-playwright-states.json`, runner diffs it against probe records).

## 5. Do-not, reasons and exceptions

- Do not touch `motion-vocabulary/` (U1's files) or anything under `.claude/hooks/` (U3 + checksums).
- Do not make the probe map deterministic/DOM-derived — the design assigns mapping to the agent; DOM-suggestion helpers are scope creep.
- Do not record probe evidence for refine rounds — exemption is locked; nothing in your diff should reach `check-refine-freshness.ts`.
- Do not weaken P1 bullets or summary validation; extend only.
- Do not invent `blepsis` ops beyond the listed set; if `scroll <selector>` doesn't scroll an element into view, use `eval` `scrollIntoView` + `scroll` delta as needed.
- Multi-viewport probing is NOT required — probe at 360 only unless a mapped item needs wider; keep `VIEWPORTS` untouched.
- Return a mismatch with evidence rather than adding ARIA-relationship auto-mapping or a second review pass.

## 6. Ordered steps

1. Write the four probe fixture pages + maps first; this is the contract everything tests.
2. `motion-probe.mjs` runner + visibility eval; drive it by hand against `reveal.html` (fail-first on disconnected fixture proves `control_no_effect` exists).
3. `review-variants.mjs` integration + `check-review-summary.ts` field + self-test cases; run `review-variants.mjs --self-test` and `check-review-summary.ts --self-test`.
4. `rendered-variant-review.md` Step 1.5 + P1 bullets + Step 6 schema line.
5. `test/motion-probe/` consumer: config, spec asserting criteria 4–6 states (scroll-reveal visible, accordion opened visible, drawer hidden-until-open), `run.js` comparing records; `package.json` script + `framework:verify:core` line.
6. `bun run hooks:parity && bun run contracts:verify` and `bun run test:motion-probe` end-to-end.

Advisory: ~10 files, under 60 turns.

## 7. Commands

`bun install` first. Then `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test`, `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test`, `bun run test:motion-probe`, and `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=01f44f41d15b7fbd22e5726208a6c3e16d6678c0`.

## 8. Done-when, evidence and report

All nine criteria pass with pasted outputs incl. `test:motion-probe` green tail. Commits touching `test/`, `fixtures/`, `*.spec.ts` or `check-review-summary.ts` self-test changes carry `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
