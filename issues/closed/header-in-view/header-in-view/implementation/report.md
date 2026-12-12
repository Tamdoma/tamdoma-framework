# Implementation report: header-in-view (slot A, phase=implement)

Mode: `inline` (akrogon config), so A implemented directly, no workers or sub-briefs.
Plan holds `## Gap decisions` (D1-D10); implementation follows them in code.

- Base (`AKROGON_BASE`, origin/main): `aeea01d5023987b1b1029787079bda73d999b634`
- Committed head: `1cfbf453f80533807606a1105776d7cfc2983477` (`feat: measure anchor cover and first-screen menu fit in the save check`)
- Refresh: fetched before the first unit and again after the commit; `origin/main` stayed at `aeea01d502`, so no rebase moved the branch and `AKROGON_BASE` was unchanged both times.

## Changed files

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_HEADER_FIT`: `overflow_px` now also counts the viewport top and bottom edges with 1px slack on those two only (D5), and a visible `details.site-menu > summary` contributes the same vertical edges plus exact horizontal viewport edges (D6). `EXPR_SCROLLED_STATE`: `pinned_visible` follows a menu item or closed-menu summary contained in the pinned header when one is visibly held (any part on screen counts, D8), otherwise the pinned box decides as before (D7).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — markdown-byte ranking extracted as exported `rankedSitemapPages`; `longestSitemapPage` is its first entry, unchanged in result (D1). `firstHeadingId` exported for reuse.
- `.claude/skills/_shared/libraries/pinned-renderer-check.ts` — inside the existing save-check measure block, the anchor cover measure walks the ranking to the first preview page carrying an `h2` id and runs `captureAnchor` at 390 and 1440 (800 high); a covered target refuses as `SITE_PACKAGE_HEADER_FIT` prefixed `<width>: ` (D1-D4). No such page, or an invisible target, prints a stderr `not measured` line and never refuses; the stub line now names the anchor cover too (D3).
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_HEADER_FIT` rule text states both rules (scroll-padding-top at every sticky width, anchor refusal at 390/1440, not-measured acceptance; desktop menu fully on the first screen at 1024/1440, 800 high).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — designer unit states the same two rules.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — `header` bullet (overflow includes a menu off the first screen, links or closed button) and `scrolled` bullet (`pinned_visible` follows the menu inside the pinned header).

No test files changed, so no `Test-Change:` trailer applies. No kept test or new test file was added (plan D9): the probe below is the recorded run.

## Proof

Red first (from `plan.md` `## Red run`, at base `aeea01d502`): probe 15/33 pass, log `implementation/check-criteria-red-1796933128824-2485078.log`, failing on the missing fit/scrolled/fixture/docs behavior.

Green, on the worktree content committed as `1cfbf453f8` (no code changed after the commit):

- `akrogon run-check --name criteria-green -- bun /home/ivan/Work/infra/tamdoma/framework/issues/open/header-in-view/header-in-view/probe-header-in-view.mjs` — `PROBE RESULT: 33/33 pass, failed=[]`, exit 0, wall time 32s. Log: `check criteria-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/header-in-view/header-in-view/implementation/check-criteria-green-1796933371800-2518400.log`
- Per-group runs of the same probe before the full run, all exit 0: docs 5/5 (`check-probe-docs-1796933290613-2510151.log`), scratch-fit 10/10 (`check-probe-fit-1796933297091-2510304.log`), scratch-scrolled 5/5 (`check-probe-scrolled-1796933301969-2511144.log`), scratch-anchor 8/8 (`check-probe-anchor-1796933308909-2512184.log`), fixture 5/5 (`check-probe-fixture-1796933334987-2513008.log`), all under `implementation/` beside this report.
- Decisive lines: `fit-inline-low-1024` overflow_px 164 with a `measuredStateFailures` failure; `fit-collapsed-low-1024` overflow_px 95 from the summary line; `fit-collapsed-right-1024` overflow_px 6; `scrolled-menu-gone-1440` and `scrolled-button-gone-1440` read `pinned_visible:false` while `scrolled-stays-1440`, `scrolled-brandonly-1440` and `scrolled-straddle-1440` read true; `fixture-covered-refused` exits 1 printing `SITE_PACKAGE_HEADER_FIT: 390: anchor target #start-with-what-the-work-is-about on why-you-should-consider-plumbing-as-a-career covered by pinned header` and the 1440 twin; `fixture-walk-past-longest` refuses on `#services-summary on home`; `fixture-noheading-not-measured` prints `check-site-design: anchor cover not measured (no preview page carries an h2 id)` with no refusal.
- `akrogon verify` on committed head `1cfbf453f8`: `verify leaf 1cfbf453f80533807606a1105776d7cfc2983477: green`, exit 0. Logs: `implementation/check-setup-1796933391272-2528373.log`, `implementation/check-cheap-1796933399870-2528373.log`.

Criterion mapping: criterion 1 = anchor-* and fixture-* cases; criterion 2 = fit-* cases plus `measuredStateFailures` on the real measured objects; criterion 3 = scrolled-* cases; criterion 4 = docs-* cases (floor) plus the three edited files for B's reading.

## Known limitations

- Per-width `target_visible` false reading not-measured, and the 1px slack boundary (801px bottom passes, 802px refuses), are traced in code per plan D3/D5; no probe case exercises them.
- The stub branch wording change is exercised only by the stubbed suite inside `akrogon verify` (green), not by the probe.
- Scratch pages carry no renderer menu script (plan D10); criterion 1's refusal cases run the real renderer on the staged fixture package.
- The 2026-10-26 shared-detector lesson is followed by sharing the ranking and heading pick with the review; its active line is left in place (judgment lesson, still applies to other detectors).
