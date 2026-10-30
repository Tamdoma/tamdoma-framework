# implementation/report.md — package-desktop-nav

## Base and head

- Base at implement start: `bdea35f0c6`. Mid-pass refresh: `origin/main` moved to `bee577fdb5` (attribution leaf); rebased with one conflict on `renderers/1.13.3/` resolved by skipping my 1.13.3 freeze and re-freezing as **1.13.4** (plan's next-free-version rule).
- Final base: `bee577fdb5`; committed head: `6aa3a31af3`.

## Waves and worker commits

| Unit | Worker commit (cherry-picked) | Result |
|---|---|---|
| W1-U1 binding + SITE_PACKAGE_HEADER | `5547307fc7` | landed; 2 test-staging mismatches returned, corrected by A |
| W1-U2 measureHeaderFit | `267424b9db` | landed; 3 fixture-CSS mismatches returned, corrected by A |
| W1-U3 verifier + stub + rubric | `90423c06c4` | landed clean, all targeted tests green |
| W2-U4 freeze | `7f96d84daf` → superseded | 1.13.3 freeze conflicted post-rebase; A re-froze as 1.13.4 |

## A-side corrections (test file, `Test-Change:` trailers)

- `f6f51fbffc`→`9da72adc10` check-site-design: passing leg's classless `<body>` tripped SITE_PACKAGE_CARRIER (worker-verified).
- `a96c0544e1`→`f956b6b6e3` design-instructions: pre-existing chrome staging emitted `{{{nav}}}` flat; wrapped in `<header>` (new rule correctly fired).
- `125ec0e08b`→`dd18373497` page-measure: rail selector specificity (0,1,2 vs 0,2,2), wrapped `ul` missing `flex-wrap:wrap`, dedup `@media (all)` inert → `min-width: 1rem`. Worker-verified in Chromium.
- `d7258520c5` package-desktop-nav: `links: 9` (site-1's seeded menu has 9 items, verified against rendered dist); wrapped leg `.site-nav{max-width:6rem}` produced a 1-link-per-row rail by definition → `40rem` multi-link rows.

## Changed files (product + docs)

- `site-design.ts`: `nav_links` chrome binding; at-most-once count; `SITE_PACKAGE_HEADER` ancestor check gated on exactly-one `{{{nav}}}`; rule line added.
- `site-package-render.ts`: `packageNavItemsHtml` extracted; `packageNavLinksHtml` → `<nav class="site-nav"><ul>…</ul></nav>`; `navLinks` through contexts/map.
- `page-measure.mjs`: `measureHeaderFit` → `{form, wrapped, broken_labels, overflow_px, links, rows}`; document-scope hooks deduped.
- `verify-rendered-review.ts`: `measuredStateFailures(state, measured, width)`; desktop header judged at all widths; phone subset deleted.
- `satellite-site-capture.ts`: stub measure new shape.
- `render-sites.ts`: `RENDERER_VERSION` `1.13.3`→`1.13.4`; `renderers/1.13.4/` + `expectations/1.13.4.json` + `runtimes.json` (`["1.4.4","1.4.3"]` — pinned Bun appended via record-expectations verify); audit-evidence manifest re-captured.
- `.md` rule blocks repasted (`site-design.md`, `site-design-repair.md`); `network-plan.md` directions line; `rendered-satellite-review.md`/`rendered-satellite-variety.md` rubric fields; `skills/AREA.md` refreshed.

## Commands run (selected)

- `check w1-cli/design-instr/measure/libs/runfixtures: 0` — all wave-1 targeted suites green on lane.
- `check post-rebase: 0` — 150 tests across 15 files.
- `check post-rebase-fixtures: 0` — including `gate-desktop-oldshape-2026-q2` recapture case.
- `check freeze-1134: 0`, `check record-143: 0` (1.4.3 appended to runtimes).
- `check desktop-nav-2: 0` — 6/6 rendered-boundary cases (after the links/wrapped corrections).
- `check sweep-render-2: 0` (230 tests), `check sweep-audit: 0`, `check sweep-design: 0` (105 tests).
- `check chain-evidence-3: 0` — two earlier attempts failed on a leftover blepsis headless Chrome (pid killed, retried green; not a leaf red).
- `akrogon verify` leaf `d7258520c5`: **green** (pre-AREA.md head; AREA.md is doc-only).

Wall times: `test:render-satellite` ~19s; page-measure ~109s; run-fixtures ~70s; chain-evidence capture ~25min (browser stalls on first two attempts); `akrogon verify` ~6min.

## Done-criterion → proof

1. nav_links renders site-nav — `package-desktop-nav.test.ts` case 1 + `package-freeze.test.ts` 1.13.4 case: green.
2. nav_links chrome-only, ≤1 — `site-design.test.ts`/`check-site-design.test.ts`: green.
3. SITE_PACKAGE_HEADER — same suites + CLI case: green.
4. Frozen byte-identity — `package-freeze.test.ts` 1.13.2-vs-1.13.4 dist diff: green.
5. New measure shape — `page-measure.test.ts` (33) + `package-desktop-nav.test.ts` variants: green.
6. 1.13.2 collapsed form — `package-desktop-nav.test.ts` 1.13.2 case: green.
7. Captures + stub new shape — `satellite-site-capture.test.ts`, 68 restamped JSONs, `.d.mts`: green.
8. Instruction agreement — `design-instructions.test.ts` (67): green.
9. Rubric/verifier judge — `verify-rendered-review.test.ts` + `run-fixtures.ts` gate case: green.

## Limitations

- `rows`/`links` are unjudged diagnostics by design.
- `broken_labels` on `fitWide` reads 1 under the straddle rule (asserted loosely; documented at synthesis).
- Two chain-evidence attempts failed on a stale blepsis browser (host issue, not leaf); third run green.

## Unverified criteria

None.
