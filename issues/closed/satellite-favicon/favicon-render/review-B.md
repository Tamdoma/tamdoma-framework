# Review B: favicon-render

Date: 2026-10-13. Phase: check.review. Verdict: fix.
Base: 5870a83d16328d25fd878834351dea6dce837eb6
Reviewed head: f2ee6a31d0151c554b6866261ba05ce5f3f98729

Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. Read brief, design, plan, implementation report, reference index, renderer skill, quick reference and run subroutine before judging the implementation. No peer review read. No code edited or committed.

## Fixes

### F1: Upgrade intent is written before the favicon preflight

Location: `.claude/skills/dev-render-satellite/scripts/render-sites.ts:477`, before `planFavicons` at line 512.
Source: the supported explicit renderer-upgrade operation on a network whose held marks exhaust the target letter pool. The real fixture runner exercises this operation with `--sites site-1 --favicon-exhausted site-1 --upgrade <json>` where the JSON is `{ "to_version": "1.7.0", "site_ids": ["site-1"] }`.
Trace: run exits normally with a recorded product halt `FAVICON_MARKS_EXHAUSTED`, naming site-1 and T=0, but its before/after snapshots differ at `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/ledger.json`. The upgrade block appends an operator intent before allocation can halt. Evidence: `implementation/review-B-upgrade-exhaustion.json` and `.log`.
Consequence today: a refused upgrade changes the ledger despite the required read-only exhaustion halt. The same ordering also affects invalid reassignment when an upgrade is supplied.
Contract: brief criteria 4 and 5, plan D7, and design's plan phase before any write, including upgrade intent.
Repair: move the intent write after successful favicon planning. Add a reproduction covering exhaustion with an actual upgrade. Existing exhaustion cases omit upgrade and do not catch this.

### F2: Multiple reassignments exchange marks that are still held

Location: `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts:221` deletes every reassigned site's old mark from the global held set.
Source: the supported repeatable `--favicon-reassign` operator operation naming two held sites with the same first letter. Real runner: `--sites site-1,site-2 --rerender --favicon-reassign site-1 --favicon-reassign site-2`.
Trace: both renders pass. Before: site-1=`roundel:ring:T`, site-2=`roundel:dot:T`. After: site-1=`roundel:dot:T`, site-2=`roundel:ring:T`. Evidence: `implementation/review-B-multi-reassign.json` and `.log`.
Consequence today: allocation reuses another held site's recorded mark rather than an unused network mark. As sites commit sequentially, the first reassignment also duplicates the second site's still-current mark until the second commit. If that later render fails, the duplicate persists.
Contract: brief criterion 4 requires an unused network mark. The design requires a candidate that no held site has recorded and additionally excludes the site's own old mark. Only archived sites release marks.
Repair: retain all held recorded marks during planning and reserve each newly picked mark as today. Add a two-site reassignment reproduction. Existing one-site coverage does not catch this.

### F3: Character code is used as a glyph ID, so favicons draw the wrong letter

Location: `.claude/shared/favicon-marks/draw.ts:142`, `font.getGlyph(codePoint)`.
Source: ordinary fresh fixture sites and committed spine records whose business name starts with T. Read the actual committed site-1 favicon record and passed it to `drawFaviconSvg`, then compared its emitted path with the committed font's character mapping.
Trace: record letter T has Unicode code 84. `getGlyph(84)` is glyph q, while `glyphForCodePoint(84)` is glyph 55 (T). The emitted SVG contains q's outline and lacks T's outline. Evidence: `implementation/review-B-glyph.json`. Installed `fontkitten/dist/index.d.ts:71` declares `getGlyph(glyphId, ...)`, and `dist/index.js:5959` implements `glyphForCodePoint` using the cmap lookup before `getGlyph`.
Consequence today: shipped PNGs show q for recorded T, contradicting the recorded first-letter identity. Redrawing through the same wrong implementation passes, so the byte-equality tests conceal this defect. Re-recorded spine PNGs also contain the wrong glyph.
Contract: plan D3/D6 and design Q5 require the persona's first letter as an outlined glyph.
Repair: use the dependency's Unicode mapping API and prove the glyph from a real fixture letter. Refresh generated favicon records and PNGs affected by the drawing correction so their hashes agree. Existing determinism/distinctness tests do not check that the requested letter is actually drawn.

## Verification

- Dependency setup: ran the printed frozen-lockfile install under the checkout install lock, exit 0.
- Ran `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts ./.claude/skills/dev-render-satellite/test/favicon-marks.test.ts` on the reviewed head: 16 pass, 0 fail, 469 assertions. Log: `implementation/review-B-favicon-tests.log`.
- Ran `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`: exit 0. 8 pass, 0 fail. Log: `implementation/review-B-photo-gate.log`.
- Ran `bun run test:renderer-expectations`: exit 0. Frozen versions through 1.7.0, current-source parity, old-pin byte stability and removed-module scenario all pass. Log: `implementation/review-B-renderer-expectations.log`.
- Reviewed current implementation check logs for test_changed, selftest and cheap cited in report.md. Their last successful runs cover code head 4b9eacef40d6f1ac546c85c252bf490ea0927064. `git diff --quiet 4b9eacef40d6f1ac546c85c252bf490ea0927064 HEAD` exits 0: subsequent commits only add trailers, so those runs remain current. No planned runner was skipped, filtered or disabled in the diff. No full check rerun needed for this review's unchanged code.
- The planned criterion coverage passes but misses F1/F2/F3. Catalog test checks fixed order, not an actual append-and-rerender. Draw failure coverage exercises an existing record, not a first commit. Neither observation is a separate speculative product finding here.
- No external service calls, live mutations, credentials, grants or cleanup required. Probe roots created under the system temp directory were deleted on completion. Evidence files retained in the leaf. No red check requiring comparison or base-run.

## Documentation and scope

The renderer skill now describes permanent favicon records and operator reassignment. Followed its unchanged quickref and run subroutine pointers. Reviewed the frozen 1.7.0 closure, host-only draw separation, PageContext fixtures, spine re-record, dependency/typecheck changes, and atomic-write export. No AREA.md changes, lesson removals or merge-only script checks in this diff. The published first-letter and unused-mark behavior is wrong for the real operations described in F2/F3.

## Test-Change trailers

Judgment: changed existing SiteAssets literals are justified by D11's required field. Preview assertion is justified by criterion 1. Dist/expectation snapshots and spine records are justified by D12/D13 and a real 1.7.0 re-record. Runner and sandbox changes support the planned boundary proofs. New tests need no previous-expectation citation. Trailers cite these sources and are accepted as batches. The no-photos-page trailer calls it a preview, but the actual diff correctly changes a dist fixture to the criterion-1 PNG link. No existing regression assertion was removed. The generated artifacts need correction under F3, not rejection for their intended re-record.

All trailers in base..HEAD follow verbatim:

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts (new e2e coverage for favicon plan verify commit reassign)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json (renderer expectations snapshot for frozen 1.7.0)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts (runner gains favicon flags and held-set fabrication)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/assets/site.ba211864db9d3b72.css (hash-named css from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/favicon.png (new dist artifact from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/favicon-assignment.json (new recorded favicon recipe committed by run at 1.7.0)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/assets/site.28f5148173fb3e29.css (hash-named css from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/favicon.png (new dist artifact from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/favicon-assignment.json (new recorded favicon recipe committed by run at 1.7.0)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/assets/site.8d4d3cbaf35445be.css (hash-named css from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/favicon.png (new dist artifact from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/favicon-assignment.json (new recorded favicon recipe committed by run at 1.7.0)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/assets/site.9afed692a37be369.css (hash-named css from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/favicon.png (new dist artifact from 1.7.0 re-record)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/favicon-assignment.json (new recorded favicon recipe committed by run at 1.7.0)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/no-photos-page.html (re-recorded at 1.7.0; photo-gate preview emits no favicon link)
Test-Change: .claude/skills/dev-render-satellite/test/photo-emission.test.ts (SiteAssets literal gains favicon field (renderer 1.7.0))
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts (SiteAssets literal gains favicon field (renderer 1.7.0))
Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts (SiteAssets literal gains favicon field (renderer 1.7.0))
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts (SiteAssets literal gains favicon (required field since 1.7.0))
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/404.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/assets/site.98a0ede9c31d86c7.css (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/best-shower-systems-2026/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/custom-shower-systems-and-body-sprays/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/custom-shower-systems-and-body-sprays/pie-allen/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/designer-kitchen-plumbing-upgrades/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/designer-kitchen-plumbing-upgrades/miles/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/four-amazing-health-benefits-of-a-steam-shower/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/lefroy-brooks-bathroom-faucets-heritage-design-and-timeless-craftsmanship/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/luxury-kitchen-and-bathroom-fixture-installation-and-upgrades/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/luxury-kitchen-and-bathroom-fixture-installation-and-upgrades/mitman/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/products-we-use/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/service-hours/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/service-hours/thank-you/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/steam-bath-installation/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/thermostatic-mixing-valves/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/thermostatic-mixing-valves/rita-ranch/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/what-you-should-know-about-walk-in-tubs/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/variant-assignment.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/build-record.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/404.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/assets/site.d9ff5a0903c8b583.css (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/copper-state-rooter/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/desert-line-plumbing/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/old-pueblo-drain-co/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/snaking-vs-hydro-jetting/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/acoustic-vs-infrared-leak-detection/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/catalina-pipe-services/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/cottonwood-plumbing-drain/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/sonoran-flow-works/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/mission-vision-and-values/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/our-service-areas/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/our-service-areas/thank-you/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/variant-assignment.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/build-record.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/404.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/assets/site.d48b6976bb1ebc92.css (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/awards-and-recognition/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/choosing-a-safer-drain-cleaner/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/reading-a-main-cleanout-cap/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/emergency-leak-response-hub/documenting-damage-for-insurance/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/emergency-leak-response-hub/drying-out-a-soaked-cabinet/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/emergency-leak-response-hub/finding-the-main-shutoff-fast/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/emergency-leak-response-hub/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/our-locations/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/our-locations/thank-you/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heaters-hub-extra-0/calibrating-a-heater-thermostat/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heaters-hub-extra-0/flushing-sediment-from-a-tank/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heaters-hub-extra-0/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heaters-hub-extra-0/replacing-a-worn-anode-rod/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heaters-hub-extra-0/spotting-rust-on-heater-fittings/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/variant-assignment.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/build-record.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/404.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/assets/site.a1acb149231c7397.css (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/bosque-farms/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/can-i-use-chemical-drain-cleaners/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/how-can-i-prevent-sewer-line-damage/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/is-hydro-jetting-an-effective-method-for-clearing-sewer-lines/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/what-are-signs-of-a-sewer-line-blockage/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/what-causes-sewer-line-odors/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/drain-and-sewer/what-is-a-p-trap-and-why-is-it-important/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/can-i-fix-a-dishwasher-thats-not-draining/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-do-i-prevent-a-smelly-kitchen-sink/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-do-i-replace-a-kitchen-sink-sprayer/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-can-go-into-the-garbage-disposal/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/why-does-my-kitchen-faucet-have-low-water-pressure/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-avoid-clogs-in-my-garbage-disposal/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-prevent-plumbing-leaks/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-do-i-locate-my-main-water-shut-off-valve/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-do-i-shut-off-the-water-supply-to-my-house/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-often-should-i-have-my-septic-tank-pumped/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-to-maintain-my-plumbing-system-to-prevent-issues/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/should-i-turn-off-the-water-for-vacations/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-some-tips-to-conserve-water-at-home/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-the-signs-of-a-hidden-water-leak/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-to-do-before-leaving-for-an-extended-vacation/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-best-way-to-thaw-frozen-pipes/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-importance-of-water-pressure-maintenance/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/request-same-day-service/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/request-same-day-service/thank-you/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/valencia-county/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/warranty-and-promise/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/can-i-install-a-water-heater-myself/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/how-can-i-tell-if-i-need-a-water-heater-replacement/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/how-do-i-choose-the-right-water-heater-for-my-home/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/how-often-should-i-flush-my-tankless-water-heater/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/what-is-a-tankless-water-heater/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/what-is-the-anode-rod-in-a-water-heater/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-do-i-not-have-hot-water/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-does-hot-water-run-out-fast/index.html (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/variant-assignment.json (renderer 1.7.0 re-record emits favicon link and dist/favicon.png)
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts (stub build record imports live RENDERER_VERSION (1.7.0))
Test-Change: SiteAssets gained a required favicon field in renderer
Test-Change: held-site fabrication clones renamed to schema-valid
Test-Change: dist ctx fixtures gain favicon: '/favicon.png';
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts preview assertion now requires no rel="icon" link (favicon-render criterion 1)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts new --favicon-* flags, faviconsOf/treeSnapshot held-set fabrication, favicon_reassign option forwarding
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts linkOrSandboxClaude accepts copiedSharedDirs for .claude/shared subtree copies
```

## Operator actions

None.

## Nits

None held.

## check.repair — 2026-10-13

Repair start head: f2ee6a31d0151c554b6866261ba05ce5f3f98729. Read both initial reviews. A F1 and B F1 are the same defect and are repaired once. A's Nits remain deferred and were not expanded into repairs. No operator actions are open.

### Handed to A

- B F3: wrong glyph lookup. This Fix includes correction of committed spine favicon records/PNGs/build hashes, which are recorded test expectations. The check.repair rule assigns any correction of test expectations to A. Handing over the whole Fix so its glyph correction and fixture re-record stay together. Use `glyphForCodePoint` instead of `getGlyph`; reproduce red first with the actual T fixture record, then re-record affected outputs from the real 1.7.0 runner and verify their hashes. B has left draw.ts and all recorded outputs unchanged.

### F1 repair

- Reproduction commit: 26451c7d4. Added the real exhausted-upgrade case using existing runChild and snapshot helpers. `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts --test-name-pattern 'exhausted upgrade'` failed before the fix, exit 1, because ledger.json changed. Log: `implementation/repair-B-F1-red.log`.
- Fix commit: e7929c5b9. Moved the existing upgrade-intent write after version resolution and favicon planning, preserving the intent payload and successful-run behavior. Same command passes, exit 0, 1 pass, 4 assertions. Log: `implementation/repair-B-F1-green.log`.

### F2 repair

- Reproduction commit: a01641fcd. Added the real two-site reassignment case through the existing render runner. `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts --test-name-pattern 'multiple reassignments'` failed before the fix, exit 1: a picked mark belonged to the previous held set. Log: `implementation/repair-B-F2-red.log`.
- Fix commit: d5cd6f1d5. Removed the release of reassigned sites' recorded marks from heldMarks. Only archived sites release marks, and newly picked marks remain reserved as before. Same command passes, exit 0, 1 pass, 5 assertions. Log: `implementation/repair-B-F2-green.log`.
- Repair head: d5cd6f1d5. F1 and F2 each have separate reproduction and fix commits. No new tests outside those reproductions. No plan/design or recorded fixture changes.

### Repair verification

- `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts ./.claude/skills/dev-render-satellite/test/favicon-marks.test.ts ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`: exit 0, 26 pass, 0 fail, 625 assertions. Log: `implementation/repair-B-planned-tests.log`. Covers the planned render boundary scenarios, unchanged existing draws, reassignments, exhaustion, archive release, failure halts, fontconfig independence and stamped-token colors. F3's wrong-letter defect is still open and is not claimed fixed by redraw equality.
- `bun run test:renderer-expectations`: exit 0. Frozen versions through 1.7.0, current-source parity, old-pin byte stability and removed-module scenario pass. Log: `implementation/repair-B-renderer-expectations.log`.
- Configured `cheap`: exit 0. Log: `implementation/check-cheap-1791908533658-1166868.log`.
- Configured test_changed and selftest pending. All checks invoked with the printed install/own-modules commands through `akrogon run-check`. No merge_checks invoked.

### Selftest retry record

First configured selftest completed with exit 1: 3731 pass, 1 fail. The failing unit is `.claude/hooks/tests/scratch-writer-isolation.test.ts` / `cast-satellite-status-report/test/run-fixtures.ts routes scratch through os.tmpdir()`, whose spawned unchanged report fixture fails SCALE_50_SITE. First log: `implementation/check-selftest-1791908937466-1166864.log`. Diff vs AKROGON_BASE touches neither the scratch test nor the status-report producer/fixtures. Tracing the report fixture finds no renderer/favicon imports or plausible cause in this leaf. Before retry, created `compare-B-selftest.json` containing first-run evidence, command, scope, material conditions and revision. One retry of the identical full configured selftest command is running, with output retained at `implementation/repair-B-selftest-retry.log`. No narrow standalone rerun substituted for the configured check, and no base run yet. The runner buffers output, so absence of its kept log before completion does not establish queue time.

Selftest's one retry completed exit 1: 3728 pass, 4 fail, 1 between-tests error, plus checkout-guard new ignored entries. The unchanged shallow-clone test and status-report scratch unit timed out. Chrome prerequisite and capture-evidence isolation units failed. All are tracked in `compare-B-selftest.json`; incomplete units remain unverified. Required `akrogon base-run --base 5870a83d16328d25fd878834351dea6dce837eb6 -- <same full selftest command>` has been started. Command output: `implementation/repair-B-selftest-base-command.log`.

Configured test_changed's first run completed exit 1. Favicon tests pass, while unchanged browser paths fail Chrome launch with code 21, deployment/bootstrap cases time out or lose spawned process status, and framework:verify:core is terminated after upstream failures. First log: `implementation/check-test_changed-1791909831352-1166850.log`. Created `compare-B-test_changed.json` before the one full-command retry, including 13 failed/incomplete runner units with sources and log references. No failure has yet been waived. Retry output: `implementation/repair-B-test_changed-retry.log`.

### Selftest base comparison result

Base run completed exit 1 on 5870a83d16328d25fd878834351dea6dce837eb6, 3727 pass, 5 fail, 1 between-tests error. Log: `implementation/base-bbf75247-2aff-4713-a5e3-1ac83f64c764.log`. Command wrapper log records terminal status 1 at `implementation/repair-B-selftest-base-command.log`. The shallow-clone and status-report scratch units timed out on retry and base, so their per-unit outcomes are missing/unverified, not known-red. Other retry failures were green on the first run or base and cannot be waived as known-red. `compare-B-selftest.json` now contains all three results, exact full command, revisions, log paths and per-unit disposition. The overall base run reached its terminal result and was not stopped by B. No further automatic selftest retries.

### Handed to A — verification

- V1: configured selftest remains non-green after the one allowed retry and complete base comparison. No unit meets the known-red waiver rule. A must obtain a current successful configured selftest after F3's repair, or resolve its remaining verification failures through the existing comparison path. B has not repaired unrelated hook, browser or status-report code.

### Test_changed incomplete verification

The one requested retry stayed queued for 27 minutes and never started a child test process. Recorded owned PID 3946930, confirmed its exact run-check command, stopped that PID only, observed shell terminal exit 143, and confirmed the PID absent with no child test processes. Removed only its owner-matched private run root. No other run was stopped. Kernel lock probes showed all four host run lanes held. This stopped run is incomplete evidence. `compare-B-test_changed.json` retains the first failure and incomplete retry, but has no base comparison and is not an admissible waiver. It is not passed to phase as if it were complete. No third test_changed attempt and no base-defect claim.

### Handed to A — remaining verification

- V2: configured test_changed has no successful current run. Its first completed run failed on browser/process/timing surfaces, and its one retry never obtained admission. A must obtain a current complete configured test_changed result after F3's repair. This is an incomplete-verification handoff, not a request to change unrelated code or waive the check.

### Repair pass outcome

F1 and F2 repaired in four separate commits. F3, V1 and V2 handed to A. All 26 planned boundary tests, renderer expectations and cheap pass. selftest and test_changed are not green and have no waiver. This pass does not claim the full leaf ready for merge. Test-created tracked persona deletion was restored from this repair HEAD, generated Python cache and newly reported ignored evidence outputs were removed, and the worktree is clean. No plan/design edits, no fixture expectation correction, no unrelated code changes, no operator actions, and no reusable Nit held by B. The completed selftest comparison is passed to the phase command. The explicitly incomplete test_changed record is retained as evidence without claiming a completed base comparison.

## check.review re-check — 2026-10-13

Verdict: ready.
Prior reviewed base: 5870a83d16328d25fd878834351dea6dce837eb6.
Prior reviewed head: f2ee6a31d0151c554b6866261ba05ce5f3f98729.
B repair handoff head: d5cd6f1d55583a6b35eaab96561b46cc7a586f46.
Reviewed repaired head: 10a89bdf1ecb368deb316b4eeda0f4b045ac1943.

Reviewed only the repair diff since the prior reviewed head, including B's four repair commits and A's four check.fix commits. The report records no branch refresh or rejected merge, and the prior reviewed head remains an ancestor, so there is no rebase range-diff or merge replay evidence to request.

### Finding dispositions

- F1 resolved: upgrade intent follows successful version resolution and favicon planning. The real exhausted-upgrade clean-tree reproduction passes in the current test_changed log (line 4953).
- F2 resolved: reassigned sites retain their old marks in the held set. The real two-site reassignment reproduction passes in the current test_changed log (line 4469).
- F3 resolved: draw.ts uses the installed dependency's glyphForCodePoint API, which maps Unicode through cmap before selecting a glyph. A's reproduction commit 248e797f0 precedes fix 6ce960dad, and the report records its red-before/green-after result. The current glyph test passes (line 3989). Re-record commit 263fce89d changes only all four favicon PNGs, their SVG/PNG hashes and corresponding dist_tree_hash fields. Sources are the actual recorded T letter and the corrected real 1.7.0 render output. Independent read-back confirms every SVG contains the requested character's cmap outline, SVG/PNG hashes match the records, PNG bytes equal a fresh draw, and every build-record dist hash matches its shipped tree. Evidence: implementation/recheck-B-artifacts.log, all checks true for site-1 T, site-2 T, site-3 D and site-4 F.
- V1 resolved: current configured selftest completes with 3732 pass, 0 fail. The added sys.dont_write_bytecode flag prevents the importlib-loaded verifier from leaving an untracked .pyc. This addresses the recorded checkout-guard failure without changing fixture data checks or suppressing errors. Current log: implementation/check-selftest-1791920814399-2645701.log.
- V2 resolved: current configured test_changed completes successfully, including both B reproductions, the new glyph reproduction, all favicon e2e cases, the re-recorded spine CONTRACT/POOLS/RENDERED_PAIRS checks, renderer expectations including old-pin and removed-module scenarios, and the modified Python verifier. Current log: implementation/check-test_changed-1791920486988-759246.log. Earlier failed/incomplete runs remain historical evidence and are not used as waivers.

### Verification and scope

Configured cheap is also green: implementation/check-cheap-1791920144631-759247.log. Latest source commit is timestamped 2026-10-13T19:34:17Z; cheap completed at 19:35:44Z, test_changed at 19:41:26Z and selftest at 19:46:54Z. The test_changed log explicitly includes the final modified Python script in its changed-file selection. The changed glyph test and fixtures precede these runs. No subsequent code or test changes, no skipped/filtered planned runners, no current red check and no missing proof requiring another broad rerun.

Ran the printed locked dependency setup, exit 0, then the independent four-site artifact verification, exit 0. No code edits or commits during this re-check. Worktree clean. No live calls, operator actions or new blocking defects introduced by the repair. No AREA.md changes or lesson removals. No documented behavior changed by the repair: the existing first-letter favicon contract is now satisfied. B holds no reusable Nit requiring a lesson entry.

### Repair Test-Change trailers

The new glyph assertion cites F3's actual recorded T source. Snapshot trailers cite corrected real draw output, matching the report's real runner re-record and the independent read-back. B's reproduction additions cite F1/F2's actual supported upgrade/reassignment operations. No old regression assertion was removed or weakened. All repair trailers are accepted:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/favicon.png (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/favicon-assignment.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/build-record.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/favicon.png (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/favicon-assignment.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/build-record.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/favicon.png (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/favicon-assignment.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/build-record.json (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/favicon.png (re-recorded under the corrected glyph path)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/favicon-assignment.json (re-recorded under the corrected glyph path)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts cites review-B F3 real source (committed site-1 record letter T vs emitted path)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts review-B F2, repeatable reassignment of real fixture sites must choose marks outside all previous held assignments
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts review-B F1, real renderer upgrade with exhausted held marks must leave the ledger unchanged
```

## merge — 2026-10-13, attempt 3edc6742-1562-401f-b679-64d0fdbf45dc

Applied-top form. Batch base: 48367c33341aaeb1fff0c10f069338a6e8928d8a. Recorded and observed top: 4a1e61ea8ad46a23a78a70db28eff26230bcba44. No carried members. Worktree clean at entry. Refreshed AKROGON_BASE from akrogon config. Read plan, implementation report and reviews in this session. Configured remote/default branch: origin/main. No fetch, rebase or commit performed by B on the recorded top.

Independent range-diff from the prior reviewed range to the applied range shows all 16 commits equivalent, with no added or changed patch. Evidence: implementation/merge-range-diff-3edc6742.log.

All checks are named in merge_covers (test_changed, selftest, cheap), so the filtered set is only the configured merge check verify. Full framework:verify is running through akrogon run-check with the printed locked frozen-lockfile setup and own-modules guard. Output: implementation/merge-verify-3edc6742.log. No prior green check is reused across the changed integration base. No advisory commands, live mutations, grants or secrets are required.

Completion context: satellite-favicon/ISSUE.md names favicon-render and favicon-audit. favicon-audit remains open and depends on favicon-render. This batch has only the holder, so no issue or epic owner is expected to complete yet. Broadcasts will follow actual completion lines from the final phase command only.

### Merge check result

Configured verify completed exit 0 on the recorded top. Exact command:

```text
akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: implementation/merge-verify-3edc6742.log. Batch base 48367c33341aaeb1fff0c10f069338a6e8928d8a, tested top 4a1e61ea8ad46a23a78a70db28eff26230bcba44, attempt 3edc6742-1562-401f-b679-64d0fdbf45dc. No failing or incomplete units, comparison waiver or advisory Nit. HEAD remains the recorded top and the worktree is clean. Ready to stamp and push through akrogon phase.

### Merge stamp and push result

`akrogon phase favicon-render merged --slot B --check --attempt 3edc6742-1562-401f-b679-64d0fdbf45dc` completed exit 0, output `ok`. The batch records tested_top=4a1e61ea8ad46a23a78a70db28eff26230bcba44 and tested_main=48367c33341aaeb1fff0c10f069338a6e8928d8a.

`akrogon phase favicon-render merged --slot B --attempt 3edc6742-1562-401f-b679-64d0fdbf45dc` completed exit 1: push failed and its verification fetch also failed. Both report `fatal: could not read Username for 'https://github.com': No such device or address`. No reuse/rerun line or completion line was printed. Observed state remains phase=merge, with the same attempt and tested top retained. No push retry, fetch, rebase, code commit or invented state transition by B. No completion broadcast applies.

### Operator actions: GitHub authentication

Owner: operator controlling GitHub account ivanjuras. Local execution identity: OS user ivan. Target: origin, https://github.com/Tamdoma/tamdoma-framework.git, main. Attempted operation: the command-owned push and verification fetch above. Read-only `gh auth status` exits 1 and reports failure to log in to the active github.com account ivanjuras. No credential values recorded.

Exact operator action: run `gh auth login -h github.com` to restore authentication, then `gh auth setup-git --hostname github.com` to configure its Git credential helper. Resume the merge with attempt=3edc6742-1562-401f-b679-64d0fdbf45dc and top=4a1e61ea8ad46a23a78a70db28eff26230bcba44. The command will decide whether the tested top can be pushed or must be restacked against newer main.

The installed merge-issue skill's push-error ending says: "Any other push error fails the call with its cause; report it rather than retrying." This pass ends with that unresolved authentication error, preserving the observed merge state and green check evidence.

### Merge resume — 2026-10-13

Resumed by the operator with the same attempt and recorded top. Observed HEAD and batch tested_top remain 4a1e61ea8ad46a23a78a70db28eff26230bcba44; built_on, tested_main, AKROGON_BASE and local origin/main remain 48367c33341aaeb1fff0c10f069338a6e8928d8a. Worktree clean; recorded base is an ancestor of HEAD. No code or integration change since the successful full verify. Reusing that recorded green result and existing --check stamp. No fetch, rebase or code commit by B. Parent completion context unchanged: favicon-audit is still open. Resuming only the command-owned push; its actual result determines the ending.

### Resumed push result

The operator-requested resumed `akrogon phase favicon-render merged --slot B --attempt 3edc6742-1562-401f-b679-64d0fdbf45dc` completed exit 1 with the same push and verification-fetch failure: `fatal: could not read Username for 'https://github.com': No such device or address`. Read-only gh auth status still exits 1 and reports failed login for active github.com account ivanjuras. Default credential.helper is absent; URL-specific helper availability was checked without printing helper contents or any credentials.

Operator action remains: `gh auth login -h github.com`, then `gh auth setup-git --hostname github.com`. OS execution identity remains ivan. No credential values recorded. No automatic retry after this error, no completion line and no broadcast. The pass preserves the existing attempt/test stamp and leaves the unresolved merge authentication error for the operator.

Matching origin HTTPS credential helper configured: True.

### Operator-blocked resume — 2026-10-13

Repeated resume for attempt 3edc6742-1562-401f-b679-64d0fdbf45dc. Before any new push, confirmed clean worktree, HEAD/tested_top 4a1e61ea8ad46a23a78a70db28eff26230bcba44 and existing merge stamp. Read-only gh auth status still exits 1: failed login to active github.com account ivanjuras. Local identity: OS user ivan. Prior command-owned pushes and verification fetches failed with `fatal: could not read Username for 'https://github.com': No such device or address`. No credentials or secret values read or recorded.

Owner: operator controlling GitHub account ivanjuras. Exact required operator action: `gh auth login -h github.com`, then `gh auth setup-git --hostname github.com`. Target remains origin/main at https://github.com/Tamdoma/tamdoma-framework.git. A valid authenticated identity cannot be granted by this seat. No new push attempt or check rerun because this blocker is unchanged.

Applying the merge-issue Shared context operator-only stop: record the blocker, run `akrogon phase favicon-render failed --reason "Re-authenticate GitHub account ivanjuras with gh auth login -h github.com, then gh auth setup-git --hostname github.com; see review-B.md" --slot B`, and end the pass. Earlier green full-verify evidence remains in implementation/merge-verify-3edc6742.log. No merge completion or broadcast claimed.

## merge — attempt 794caf00-8561-44a6-b088-b114194d6c1d, operator blocked

Observed clean worktree and HEAD/top 4a1e61ea8ad46a23a78a70db28eff26230bcba44, built_on/AKROGON_BASE 48367c33341aaeb1fff0c10f069338a6e8928d8a, no carried members. Prior full-verify evidence is for this identical base/head, but this new batch has no tested_top stamp yet. No new check, stamp, push, rebase or commit performed before confirming authentication.

Local identity: OS user ivan. GitHub CLI identity: configured active account ivanjuras, gh auth status exits 1 with failed login. Origin remains HTTPS github.com/Tamdoma/tamdoma-framework.git. Actual read-only Git authentication probe `git ls-remote origin refs/heads/main`, with GIT_TERMINAL_PROMPT=0, exits 128 because no non-interactive username is available. No credential values recorded. This confirms the blocker is in the Git path itself, not just GitHub CLI status.

Operator owner/action: the operator controlling ivanjuras must run `gh auth login -h github.com`, then `gh auth setup-git --hostname github.com`, and verify authenticated Git access before resuming. B cannot grant an authenticated identity. Applying merge-issue's Shared context operator-only stop to this fresh attempt: record the blocker, move failed and end the pass. Prior successful full verification remains retained at implementation/merge-verify-3edc6742.log. No merge or completion broadcast claimed.

## merge — 2026-10-14, attempt 9a83a1dc-848d-441b-af3a-1deda877dd77, solo

Observed clean worktree, HEAD 4a1e61ea8ad46a23a78a70db28eff26230bcba44, branch ahead 16/behind 36 against origin/main. Batch is solo, with built_on e4a0ce85414b1ff966860d174b7196e634d655ab; holder base 48367c33341aaeb1fff0c10f069338a6e8928d8a and holder head 4a1e61ea8ad46a23a78a70db28eff26230bcba44. Config read before rebase still reports AKROGON_BASE 48367c33341aaeb1fff0c10f069338a6e8928d8a. Integration has changed, so earlier green checks are not claimed valid for this new target. No active rebase or outstanding scoped change.

Required authenticated remote access is blocked. Actual read-only probe `git ls-remote origin refs/heads/main` with GIT_TERMINAL_PROMPT=0 completed exit 128: Git HTTPS authentication fails because a non-interactive username is unavailable. Execution identity: OS user ivan, configured GitHub CLI account ivanjuras. No credential values read or recorded. A fresh gh auth status result was checked without printing token-related lines.

Operator owner/action: restore authenticated GitHub access for ivanjuras with `gh auth login -h github.com`, then `gh auth setup-git --hostname github.com`; verify `git ls-remote origin refs/heads/main` succeeds before resuming. B cannot grant an authenticated identity. No fetch/rebase, code commit, merge check, push or completion broadcast was performed. Following merge-issue Shared context, record the operator-only blocker and move this solo pass to failed. The branch remains available for the required solo rebase after authentication is restored.

## merge — 2026-10-14, attempt a628f4c2-fee5-4306-aec7-72be282644f3, solo

Operator correction: this Codex session's D-Bus address points to a nonexistent socket; credentials in the desktop keyring remain valid. Previous authentication-blocker diagnoses are superseded by this session-configuration cause. Following the operator's explicit instruction, GitHub operations use `env DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus`. With that prefix, git ls-remote origin refs/heads/main succeeds and reports e4a0ce85414b1ff966860d174b7196e634d655ab; git fetch origin completes exit 0. No credential values read, printed or changed. Earlier operator actions requesting re-authentication are no longer required.

Entry HEAD and prior tested top: 4a1e61ea8ad46a23a78a70db28eff26230bcba44. Old AKROGON_BASE: 48367c33341aaeb1fff0c10f069338a6e8928d8a. Target origin/main and batch built_on: e4a0ce85414b1ff966860d174b7196e634d655ab. No carried members or outstanding scoped changes at entry. Rebase onto fetched origin/main started.

Conflict at feature commit 4005841ad in package.json's skills:typecheck command: main adds technical-SEO entry points while the leaf adds favicon-marks.test.ts, favicon-e2e.test.ts and favicon-draw.ts. Resolution retains every main argument and inserts all three favicon test files after variant-geometry.test.ts. The exact fontkitten 1.0.3 dependency is retained. JSON parses and all main typecheck arguments are present. No test expectation changed. Rebase continuation records this resolution in rewritten feature commit 05341f788.

### Solo rebase completion and verification

Rebase completed successfully. Rebase target: e4a0ce85414b1ff966860d174b7196e634d655ab (origin/main). Prior reviewed/tested applied head: 4a1e61ea8ad46a23a78a70db28eff26230bcba44. Resolved head: adee5774a722a3e95ffc48cd08021b114ba41fa3. ORIG_HEAD retains the prior head. Post-rebase akrogon config refresh reports AKROGON_BASE=e4a0ce85414b1ff966860d174b7196e634d655ab.

Ran `git range-diff 48367c33341aaeb1fff0c10f069338a6e8928d8a..4a1e61ea8ad46a23a78a70db28eff26230bcba44 e4a0ce85414b1ff966860d174b7196e634d655ab..adee5774a722a3e95ffc48cd08021b114ba41fa3`, retaining complete output in implementation/merge-range-diff-a628f4c2.log. Fifteen commits remain patch-equivalent; only the mark-library commit changes to preserve main's added technical-SEO typecheck entries alongside the three favicon test entries. No code behavior or test expectation was changed during conflict resolution.

Ran the installed akrogon lessons.ts re-removal helper exactly as merge-issue prescribes, comparing HEAD and ORIG_HEAD against origin/main. Output `none`: no retired lines reintroduced, no lesson-removal commit needed. Working tree clean after rebase and cleanup.

Filtered merge set remains only verify because merge_covers names test_changed, selftest and cheap. Fresh full framework:verify started on adee5774a722a3e95ffc48cd08021b114ba41fa3 through the configured frozen-lockfile setup and own-modules guard, with the operator-supplied D-Bus address on the akrogon invocation. Log: implementation/merge-verify-a628f4c2.log. No prior check reused against the new integration base.

Verification admission note: the verify invocation is waiting at akrogon's host memory gate, reporting anon+shmem about 61.8 GiB against a 48 GiB start limit. The command is active but test execution has not started, so no fresh green proof is claimed yet. This is resource admission, not GitHub authentication. No unrelated process stopped and no admission guard bypassed.

### Operator-only admission blocker and pass ending

At 2026-10-14 00:15:35 UTC, the configured verify command had waited since 2026-10-13 23:49:26 UTC without starting any check. Its admission record identified this pass as framework/favicon-render verify, PID 747261, state waiting. The observed reason remained `anon+shmem 55.5390510559082 GiB >= 48 GiB`. Eleven live-process check records were waiting across the repository. No admitted/live run record had an existing PID. The gate measures anonymous plus shared memory across the user akrogon cgroup, including other sessions. This is not a GitHub authentication failure. The real D-Bus prefix succeeded for ls-remote and fetch.

Attempted operation: full configured merge verification on base e4a0ce85414b1ff966860d174b7196e634d655ab and HEAD adee5774a722a3e95ffc48cd08021b114ba41fa3, under user ivan (UID 1000). Exact invocation:

```sh
env DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon/favicon-render/implementation/merge-verify-a628f4c2.log`. No test result exists for this rebased head. After confirming the recorded PID belonged to this pass, B sent TERM only to PID 747261. The enclosing command returned exit 143. B changed no admission settings and stopped no other session or process.

Blocker: akrogon admission memory cap. Owner: operator. Exact operator action: free enough memory from operator-managed sessions in the akrogon cgroup to bring anonymous plus shared memory below 48 GiB, then resume favicon-render merge. No credential repair is required. Rebase and conflict resolution remain saved on adee5774a722a3e95ffc48cd08021b114ba41fa3. This pass has no fresh verification stamp and has not pushed.

Ending command: `akrogon phase favicon-render failed --reason 'akrogon verify admission blocked: anon+shmem about 55.5 GiB exceeds 48 GiB, no admitted checks running; operator must free akrogon cgroup memory and resume merge; see review-B.md' --slot B`. Result: exit 0, `moved failed`.

## merge — 2026-10-14, attempt 95ebc0cd-18b2-4ada-a83f-86a3ea3aa2c1 applied top

Requested and actual HEAD: adee5774a722a3e95ffc48cd08021b114ba41fa3. Refreshed AKROGON_BASE: e4a0ce85414b1ff966860d174b7196e634d655ab. Worktree clean. Applied-top form: no fetch, rebase or commit. Configured merge_covers includes test_changed, selftest and cheap, so the filtered check set is only verify.

Exact command under user ivan (UID 1000):

```sh
env DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon/favicon-render/implementation/merge-verify-95ebc0cd.log`. Command queued at 2026-10-14T04:39:49.897Z. Admission was still denied at 04:49:03 UTC with about 50.1 GiB anonymous plus shared memory against the 48 GiB limit. Sixteen live-process check records were waiting. No admitted/live run record had an existing PID at that observation. An earlier active clean-test-browser check had finished, but the gate did not clear. Verification never started and supplies no fresh test result.

Operator-only blocker: akrogon cgroup memory admission. Owner: operator. Action: free at least about 2.2 GiB from operator-managed sessions in the akrogon cgroup so anonymous plus shared memory falls below 48 GiB, then resume merge. GitHub authentication is fine with the supplied real D-Bus prefix. No credential action is required.

B confirmed this pass's admission PID 1469093 and sent TERM only to it after 9 minutes 31 seconds of waiting. The enclosing command returned exit 143. No other process was stopped and no admission setting was changed. HEAD remains saved and no verification stamp or push occurred.

Ending: `akrogon phase favicon-render failed --reason 'verify admission blocked at about 50.1 GiB against 48 GiB with no admitted checks running; operator must free akrogon cgroup memory and resume merge; see review-B.md' --slot B` returned exit 0 and `moved failed`.

## merge — 2026-10-14, attempt f3c52850-5036-449f-875e-502280ca68cf applied top

Requested and tested HEAD: adee5774a722a3e95ffc48cd08021b114ba41fa3. Refreshed AKROGON_BASE: e4a0ce85414b1ff966860d174b7196e634d655ab. Worktree clean before the run. Applied-top form: no fetch, rebase or commit. Filtered check set contains only verify because merge_covers names test_changed, selftest and cheap.

Exact command:

```sh
env DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-favicon/favicon-render/implementation/merge-verify-f3c52850.log`. Terminal result: exit 0. Memory gate cleared, scheduler spacing admitted the run, and fresh full verification passed on the recorded top. No earlier integration result was reused and no admission guard bypassed. No advisory checks configured.

Completion context: satellite-favicon ISSUE.md and both child briefs were gathered. favicon-audit remains open and depends on this renderer, so landing favicon-render alone does not complete satellite-favicon.

`akrogon phase favicon-render merged --slot B --check --attempt f3c52850-5036-449f-875e-502280ca68cf` returned exit 0, `ok`. The subsequent same-attempt merged command returned exit 0 and printed `moved merged` and `deployed e4a0ce85414b..adee5774a722`. No issue complete or epic complete line was printed, so no broadcast was required.
