# Review B — package-desktop-nav

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`
Reviewed head: `fabc7ace52b99e90a941a3d6b695179da35c61f5`
Verdict: **fix**

## Findings

### F1 — Two distinct visible nav lists pass as inline

Location: `.claude/skills/_shared/libraries/page-measure.mjs:493`.

Source and trace: criterion 5 expressly requires both visible forms to fail. The frozen 1.13.4 renderer emits the committed site-1 package with both bindings. Apply desktop CSS that reveals the disclosure list, hides its summary, and leaves nav.site-nav visible. This is the same CSS mechanism already used by the pooled browser fixture (`::details-content { content-visibility: visible }`). Both distinct lists render, but form depends only on toggleVisible, not the count of distinct visible lists.

At **1024 and 1440**, the live browser returned:
`{form:"inline",wrapped:false,broken_labels:0,overflow_px:0,links:18,rows:18}`.

Consequence today: duplicate visible navigation passes measuredStateFailures and desktop review. The locked design's Measure definitions explicitly require two distinct visible list elements to produce both. This is also criterion 5's both-forms failure outcome.

Fix: derive form from the locked distinct-list/disclosure relationship, retaining element deduplication. A summary and a list inside that same disclosure are not the separate desktop form the design calls both. Add the reproducing case at the existing rendered boundary.

Evidence: `check b-geometry-probe-live: 0 implementation/check-b-geometry-probe-live-1793298976507-3030942.log`. Zero is the diagnostic process exit, not a passing acceptance result. Reproduction: `akrogon run-check --name b-repro-geometry -- python3 <leaf>/implementation/review-B-geometry-probe.py`.

### F2 — Left overflow is no longer measured

Location: `.claude/skills/_shared/libraries/page-measure.mjs:454-462`.

Source and trace: criterion 5 requires a link past its nav container or viewport to fail overflow_px. On the frozen rendered site-1 package, hide the disclosure and display nav.site-nav as a rail with an 800px container starting 100px into the page. Translate its block links left by 200px, putting them outside the viewport, or by 30px, putting them outside the nav container while still inside the viewport. Both are package CSS variants of the criterion's named overflow scenario, allowed by the design.

At **1024 and 1440**, both variants returned:
`{form:"inline",wrapped:false,broken_labels:0,overflow_px:0,links:9,rows:9}`.

Consequence today: off-screen or container-overflowing links pass desktop review. The old code compared both left and right boundaries. The replacement compares only r.right with boundRight. Plan P-D5's right-only formula does not satisfy the brief or locked design's container-and-viewport overflow rule.

Fix: measure overflow against both sides of the nav container and viewport. Keep the existing rendered-boundary runner and reproduce both left-container and left-viewport cases.

Evidence: the same b-geometry-probe-live log and retained reproduction as F1.

### F3 — Variety judgment never names each site's nav treatment

Location: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md:51,62`.

Source and trace: the live desktop-chrome review prompt now lists measurement fields at line 51, but its judgment at line 62 still asks only for shells, logos and favicons. Neither it nor the composition reason at line 67 asks the reviewer to name either site's desktop nav treatment.

Consequence today: the variety lane can follow its instructions completely while omitting the bar/rail/collapsed treatment comparison that this leaf was meant to add. Network-plan and site-design now describe the treatment, but the rendered judgment does not carry it through.

This fails criterion 9's explicit instruction outcome, locked Q3, and W1-U3 step 6. Fix the desktop-chrome judgment to name each site's rendered treatment in its composition reason. This is a semantic prompt correction, not a request for a wording test.

Evidence: `check b-contract-and-evidence: 0 implementation/check-b-contract-and-evidence-1793298892562-2998337.log` and `check b-area-context-paths: 0 implementation/check-b-area-context-paths-1793299073392-3064247.log`.

### F4 — An unrelated header list substitutes for missing navigation

Location: `.claude/skills/_shared/libraries/page-measure.mjs:432-434`.

Source and trace: criterion 5 requires neither visible form to report none. Stage the committed site-1 package with a normal contact list (`<ul><li><a href="tel:5550100">Call us</a></li></ul>`) inside its header, render through the frozen bundle, and hide both .site-nav and .site-menu. The contact list has no renderer nav hook. The implementation nevertheless adds every header ul to its candidates.

At **1024 and 1440**, the live browser returned:
`{form:"inline",wrapped:false,broken_labels:0,overflow_px:0,links:1,rows:1}`.

Consequence today: a page with no visible navigation passes because an unrelated contact link is mistaken for a nav list. This recreates the missing-nav false pass criterion 5 addresses and violates the locked hook-only candidate definition.

Fix: collect the documented pooled selectors at document scope, followed by nav.site-nav and details.site-menu lists, then deduplicate by identity. Do not admit arbitrary header lists.

Evidence: `check b-hook-scope-probe: 0 implementation/check-b-hook-scope-probe-1793299048741-3061462.log`, read back with akrogon log. Reproduction: `akrogon run-check --name b-repro-hook-scope -- python3 <leaf>/implementation/review-B-hook-scope-probe.py`.

## Verification and scope

- Read the brief, locked design, full plan, report, reference index, affected documentation and skill references. No peer review was read and no peer was contacted. No product file or commit changed.
- Browser probes use the existing package-desktop-nav test's staging, frozen render invocation, static server and page-measure harness, at both required desktop widths. Temporary roots and scripts are disposed on completion, servers closed, and both browser runtime-removal messages are present. No external mutation, paid stage, grant or operator action is involved.
- Setup completed under the configured install lock: `check b-setup-proof-read: 0 implementation/check-b-setup-proof-read-1793298928434-3012021.log`.
- Existing full planned proof logs were reused instead of rerunning unchanged suites. Readbacks confirm sweep-render-2 ran the configured render test command (230 pass), sweep-audit ran run-fixtures plus all audit tests (87 pass), sweep-design ran the configured design lanes (105 pass), w1-measure ran all 33 page-measure cases, and w1-libs ran the capture tests (63 pass across its four files). The post-rebase targeted suite passed 150 tests. Their assertions do not catch F1/F2/F4.
- Evidence readback inventory: `check b-proof-log-audit: 0 implementation/check-b-proof-log-audit-1793299019637-3053788.log`. Original green logs: `check-sweep-render-2-1793297235716-2205382.log`, `check-sweep-audit-1793297327627-2219413.log`, `check-sweep-design-1793297341783-2233330.log`, `check-w1-measure-1793296792721-2071353.log`, `check-w1-libs-1793296810130-2083986.log`, and `check-post-rebase-1793296962483-2145900.log`, all under implementation/.
- The latest page-measure/capture test edits precede their green runs. The rendered test's d725852 correction precedes desktop-nav-2 and sweep-render-2. No runner/config/lockfile change skips or filters a planned suite. No proof-command substitution needs the equivalence exception. The optional helper-export step was not needed by the committed tests, as the plan allows.
- The report's verified head predates documentation and trailer-only commits. The later cheap logs `check-cheap-1793298741302-2843672.log` and `check-cheap-1793298816167-2870120.log` are green. The earlier cheap reds were followed by the recorded successful evidence recapture and green verification. No new red check was encountered in this review. A fresh full check run would not resolve the proven geometry failures.
- Only the new 1.13.4 renderer directory differs from the target. All earlier frozen directories, including the intervening upstream 1.13.3, are untouched. The next-free-version change follows the locked design.
- Renderer item sharing, binding limits, save-time ancestor validation, missing-body precedence, recordless resolution, pin preservation, frozen byte comparison, desktop verifier dispatch, old-shape recapture, stub shape and instruction agreement have current passing evidence. F3 remains an unmet instruction outcome.
- AREA.md paths were listed from the repo root with existence results in one command: `check b-area-paths: 0 implementation/check-b-area-paths-1793298983381-3034718.log`. Explicit repository pointers exist. Site-relative/generated paths such as 03-ia/sitemap.json, pools/ and 00-network/ are contextual, not repository-root pointers. The write-research-voc relative script paths resolve under that named skill, confirmed by b-area-context-paths. No dead-pointer Fix is raised.
- `git diff --check` passed and the worktree remained clean: `check b-final-source-inventory: 0 implementation/check-b-final-source-inventory-1793299101245-3067262.log`.

## Test-Change judgment

The trailers below were enumerated from target..HEAD and judged against the diff and their cited sources, using src/test-files.ts's path rule. The criterion-test trailers cite the brief's requested new behavior. The 68 exact capture-path supplements implement plan P-D8's synthetic fixture-shape update. Their numeric criterion references are transposed in places, but their stated behavior is supported by the brief. No past regression assertion was removed without replacement.

The subsequent CLI carrier correction cites the actual SITE_PACKAGE_CARRIER output. The header-staging correction follows the new header contract. The page-measure CSS corrections repair fixture specificity, missing wrapping and an inert media query without weakening assertions. The rendered-case correction cites the actual nine-link output and changes the width to produce the required multi-link wrapped rows. These preserve the tested outcomes. The generated expectations and audit manifest cite their real recorder commands, and the diff matches the version/evidence refresh.

The .d.mts trailer is extra: that source path does not itself match the test-file rule. The wildcard capture trailer has exact per-file supplements. No Test-Change defect is held.

## Nits and operator actions

None held. The four findings above are Fixes tied to explicit done outcomes or locked behavior.

## Test-Change trailers in target..HEAD



```text
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts — new desktop header_fit shape assertions plus rail/wrapped/broken-label/both/dedup variants; package-desktop-nav leaf criterion 5
Test-Change: .claude/skills/_shared/libraries/page-measure.d.mts — HeaderFitMeasure declared shape for the new measure contract; criterion 7
Test-Change: .claude/skills/_shared/libraries/satellite-site-capture.test.ts — stub header_fit expectation restated in the new shape; criterion 7
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts — desktop nav contract cases (header ancestor, nav_links membership and count); criteria 2-3
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts — save-check CLI cases for SITE_PACKAGE_HEADER and nav_links; criteria 2-3
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts — nav_links expansion and identical <li> markup; criterion 1
Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts — frozen nav_links expansion and 1.13.2 byte-identity; criteria 1, 4
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts — new rendered-boundary measure cases incl. the 1.13.2 collapsed form; criteria 1, 5, 6
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts — measuredStateFailures desktop cases and rubric token list; criteria 5, 9
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts — one old-shape desktop header recapture case; criterion 9
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/**/home-{1024,1440}-header.json — committed captures restamped to the new header_fit shape (68 files); criterion 7
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-1/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-1/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-10/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-10/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-11/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-11/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-12/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-12/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-13/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-13/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-14/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-14/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-15/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-15/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-2/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-2/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-3/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-3/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-4/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-4/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-5/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-5/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-6/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-6/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-7/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-7/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-8/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-8/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-9/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/files/seo/satellite-network/u6-review-net-2026-07/site-9/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/sites/u7-judge/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/sites/u7-judge/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/sites/u7-peer/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/sites/u7-peer/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1024-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1440-header.json — desktop header_fit restamped to the form/wrapped/broken_labels/links/rows shape (package-desktop-nav P-D8, criterion 7)
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts — staged chrome body gained class="bg-surface-base text-role-body"; real output SITE_PACKAGE_CARRIER showed the classless body contradicts the carrier rule
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts — chrome staging puts {{{nav}}} inside <header>; brief requirement is the new SITE_PACKAGE_HEADER rule this case predates
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts — three fixture corrections per worker-verified browser behavior (rail selector specificity, wrapped ul flex-wrap, dedup media query); no expectation semantics changed
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts — real rendered output showed 9 links and a rail-only wrap; corrected per implement-issue wrong-expectation rule
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json — re-captured by bun run chain-evidence:capture after the 1.13.4 bump (renderer_version input hash + captured_at); generated evidence, same writer as upstream's 1.13.3 bump
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.4.json — recorded by freeze-renderer.ts via record-expectations --record (generated expectations for the new frozen version; same writer as every prior version file)
```


## 2026-10-29 check.repair — B

Input reviews: A and B on `fabc7ace52b99e90a941a3d6b695179da35c61f5`.
Repair head: `265d01cc356cd4e765c5836a25e7654a87113c68` (see exact HEAD in the final receipt).
All four B Fixes and the overlapping A F1 are repaired. No item is handed to A and no operator action is open.

### Repairs

| Finding | Reproduction commit | Fix commit | Result |
| --- | --- | --- | --- |
| B F1 | `3030c4711f` | `5769cb1c29` | Two distinct visible lists report both. A visible summary counts as the second form only for a list outside its disclosure. The rubric carries the same rule. |
| A F1 / B F2 | `a2bb46f32e` | `27278e999f` | Overflow compares both left and right edges against the nav container and viewport. |
| B F3 | Documentation-only | `c00688d53b` | Desktop-chrome judgments name each site's rendered bar, rail or collapsed-toggle treatment in the composition reason. |
| B F4 | `e094e33fc6` | `265d01cc35` | Document-scope pooled, nav.site-nav and details.site-menu selectors are tried in the design's order and deduplicated by element. Arbitrary header lists are excluded. |

Each product defect has one new reproduction test in the existing frozen-package browser test file, committed red before its separate fix. No old test assertion or expectation changed. All three new cases run at 1024 and 1440. F2 includes both container-only and viewport overflow. F4 adds a contact list to the package chrome and reruns the real frozen renderer before measuring, so the input is a validated package render.

The plan's P-D5 formulas omitted parts of the locked Measure definitions. Before the product repairs, one dated implementation note was added to plan.md naming those existing requirements. No brief or design text changed.

### Red and green evidence

All paths below are under this leaf's implementation/. Logs were read back with akrogon log, including `check br-evidence-readback-exact: 0 implementation/check-br-evidence-readback-exact-1793299514632-3165669.log`.

- B F1 red: `check br-f1-red: 1 implementation/check-br-f1-red-1793299285178-3080413.log`, expected both, received inline. Green: `check br-f1-green: 0 implementation/check-br-f1-green-1793299321054-3082395.log`.
- A F1 / B F2 red: `check br-f2-red: 1 implementation/check-br-f2-red-1793299369462-3087845.log`, expected overflow above zero, received zero. Green: `check br-f2-green: 0 implementation/check-br-f2-green-1793299390078-3089227.log`.
- B F4 red: `check br-f4-red: 1 implementation/check-br-f4-red-1793299412745-3092490.log`, expected none, received inline. Green: `check br-f4-green: 0 implementation/check-br-f4-green-1793299431219-3100889.log`.
- B F3 before/after: `check br-f3-doc-commit: 0 implementation/check-br-f3-doc-commit-1793299422619-3093535.log`. The prior desktop-chrome instruction named only shells, logos and favicons. It now also requires: "Name each site's rendered desktop nav treatment (inline bar, side rail or collapsed toggle) in the composition reason." This is judged against criterion 9 without a prose-wording test.

The targeted -t invocations above establish individual red/green reproductions only. The full planned commands below supply acceptance evidence on the final repair head, including the original planned tests B did not author.

### Planned proofs on the committed repair head

| Planned command | Kept result |
| --- | --- |
| `bun run test:render-satellite` | `check br-render-suite: 0 implementation/check-br-render-suite-1793299474626-3104364.log` — 233 pass, 0 fail, including all original six frozen-package cases and the three reproductions. |
| `bun run test:audit-satellite-network` | `check br-audit-suite: 0 implementation/check-br-audit-suite-1793299521986-3105379.log` — fixture flow passes, then 87 pass, 0 fail. |
| `bun run test:homepage-design` | `check br-design-suite: 0 implementation/check-br-design-suite-1793299479049-3120245.log` — 105 pass, 0 fail. |
| `bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts ./.claude/skills/_shared/libraries/page-measure.test.ts` | `check br-shared-suite: 0 implementation/check-br-shared-suite-1793299574831-3106492.log` — 41 pass, 0 fail. |

The shared source changes were treated as inputs to every planned consumer proof, so all four planned lanes were rerun. No command was substituted, no case was skipped in the acceptance runs, and no assertion was weakened. The existing planned cases independently pass on B's repairs.

No frozen renderer source or build input changed in repair. The chain audit recordings collect Lighthouse, contrast and Exiftool output for the rendered dist, not header_fit. Inspection of capture-chain-evidence.ts's actual collectors and chainEvidenceInputs confirms these repair files do not alter their recorded inputs. The design explicitly has no model or outside stage for these instruction outcomes, so no model call or new recording was needed. The audit fixture flow and configured verification exercise the consumers.

Setup ran under the configured install lock. Browser runtimes were removed after each reproduction and suite, with fixture/server cleanup in finally blocks. No command was interrupted and no grant, paid call, live mutation or permission was needed.

No reusable Nit is held. A's N1 is subsumed by the required two-distinct-list refusal, N2 is outside the renderer's plain-text anchor output, N3 does not gain an unjudged path in these repairs, and N4 is a test-internal duplication concern without a present consequence. No lesson write is required for a Nit B does not hold.

### Repair Test-Change trailers

```text
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts Review B F1, criterion 5: frozen site-1 with the pooled details-content CSS shows both lists but reports inline.
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts Review A F1 and Review B F2, criterion 5: frozen package CSS shifts links left of their nav container or viewport while overflow_px stays zero.
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts Review B F4, criterion 5: a frozen package with a header contact list and both navigation forms hidden incorrectly reports inline.
```

### Final repair verification

akrogon verify run 4ac05bbf-ff56-436c-917e-00738298c330 completed with exit 0: verify leaf 265d01cc356cd4e765c5836a25e7654a87113c68: green. Configured checks only, no merge_checks were run. Kept cheap log: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-nav-contract/package-desktop-nav/implementation/check-cheap-1793299599022-3180910.log, read back with akrogon log.

All planned proof logs were read back after completion. The final code diff passes git diff --check and the worktree is clean. The saved plan note and this appended review are the pass artifacts. Final repair result: ready for merge, no handed-to-A item, operator action or held Nit.

## 2026-10-29 merge — solo attempt 7a82afe2-fa53-4ef4-9464-cd4995e3ad53

Rebase target: 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3 (origin/main). Prior reviewed/repaired head: 265d01cc356cd4e765c5836a25e7654a87113c68. Prior base: bee577fdb5bfda10a32803dfddd0fd693988f3e2. Resolved head: 089c7546e6a169155ebb84d0e667559eb224183b.

The sole conflict was the generated homepage-chain audit-evidence manifest. Main's package-chrome hashing fix and its recorder-produced evidence were retained during replay. The leaf's renderer 1.13.4 bundle and all nav changes were retained. The manifest will be regenerated through its original capture command to bind both changes before verification. No assertion or recorded expectation was hand-edited.

Evidence: check bm-rebase: 1 implementation/check-bm-rebase-1793299725781-3202815.log; check bm-resolve-manifest: 0 implementation/check-bm-resolve-manifest-1793299750138-3205998.log. The required git range-diff bee577fdb5bfda10a32803dfddd0fd693988f3e2..265d01cc356cd4e765c5836a25e7654a87113c68 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3..089c7546e6a169155ebb84d0e667559eb224183b is kept in check bm-range-diff: 0 implementation/check-bm-range-diff-1793299760302-3207722.log. It shows only the old manifest refresh dropped from the replayed freeze commit, with every other commit equivalent.

Retired-lesson removal returned none: check bm-retired-lessons: 0 implementation/check-bm-retired-lessons-1793299760009-3207630.log.

The original recorder refreshed all three states successfully: check bm-capture-evidence: 0 implementation/check-bm-capture-evidence-1793300234890-3210232.log, read back with akrogon log. Only manifest metadata, renderer-version inputs and evidence keys changed; the new package chrome hashes from main remain intact. The raw audit recordings are unchanged. Scoped regeneration commit: 3f6e2e05cdbd7913f02826aeadf97e237b8aa610. Its Test-Change trailer cites the recorder command and the combined rebase inputs. Merge verification is running on this committed head.

### First merge verification and mechanical repair

Invocation: akrogon verify --attempt 7a82afe2-fa53-4ef4-9464-cd4995e3ad53. Run: 98153637-4a38-4a85-a6ad-2c6b72f84f12. Rebase target: 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3. Tested head: 3f6e2e05cdbd7913f02826aeadf97e237b8aa610. Result: red; verify verify: 1 implementation/check-verify-1793300522854-3254776.log, read back through akrogon log. The only failing unit was hooks:selftest with ten failures in unit-outcome-spine.test.ts, each caused by seeded file sha mismatch for desktop header capture JSONs changed by this leaf. This is causal to the leaf, so no unchanged-head flake retry or base-red filing applies.

Narrow reproducer: bun test --timeout=30000 ./.claude/hooks/tests/unit-outcome-spine.test.ts. check bm-spine-before: 1 implementation/check-bm-spine-before-1793300517011-3478232.log (24 pass, 10 fail). The related standalone replay command bun test --timeout=30000 ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts also exposed the stale derived-artifact rubric binding: check bm-recorded-proof-before: 1 implementation/check-bm-recorded-proof-before-1793300580678-3482421.log.

Mechanical repair 8c89b42d0: regenerate SHA-256 and byte counts for all 34 mirrored desktop header JSON entries in the two seeded-files tables, using the same file-byte hash and size derivation as run-unit-outcome-proof.ts snapshotManifest. Re-bind the already synthetic/re-derived artifact contract under the existing re_derived semantics documented by check-unit-outcome-proof.test.ts, using revision 3f6e2e05cdbd7913f02826aeadf97e237b8aa610, which contains the current rubric. Source session revisions, transcripts, logs, facts, dispositions, case expected results and test assertions remain unchanged. This completes plan P-D8 fixture migration metadata; it does not claim a new model run. The locked design names no model/outside stage, and no model call was made. Existing replay code independently re-derives and checks the same recorded outcomes under the current contract.

Generation/scope evidence: check bm-regenerate-snapshot-metadata: 0 implementation/check-bm-regenerate-snapshot-metadata-1793300648723-3484344.log; check bm-metadata-scope: 0 implementation/check-bm-metadata-scope-1793300678621-3485544.log. All four changed fixture paths have new Test-Change trailers citing the synthetic capture migration and the real replay failures. No test expectation or proof command was corrected.

After repair, the exact same narrow commands pass: check bm-spine-after: 0 implementation/check-bm-spine-after-1793300649107-3484416.log (34 pass), and check bm-recorded-proof-after: 0 implementation/check-bm-recorded-proof-after-1793300649476-3484415.log (32 pass). All four red/green logs were read back with akrogon log. Full merge verification is rerunning on the new committed head under the same attempt.

### Unrelated browser fixture red and required retry

Second invocation: akrogon verify --attempt 7a82afe2-fa53-4ef4-9464-cd4995e3ad53. Run: e4969db1-89ef-44ec-962e-a6240ab674a2. Tested head: 8c89b42d01df51938c496be6cd6f9f7867da6422. Rebase target remains 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3. verify verify: 1 implementation/check-verify-1793300949782-3485827.log, read back with akrogon log. hooks:selftest is now green (4799 pass, 0 fail). The only failing unit is test:variant-parity, invoked as bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test.

Failing output: fixture fail-fallback-never-runs: expected failure on forced-fallback:scenario:tail/reveal, got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal. The intentional negative fixture acquired an extra native-mode timing failure. Its script and fixtures are untouched by the leaf; its imports are Playwright and browser-owner, not the changed page-measure. The same fixture and unit passed in the first full run, and the only intervening changes were derived snapshot metadata. There is no plausible cause in this leaf. Evidence: check bm-parity-causal-check: 0 implementation/check-bm-parity-causal-check-1793300885151-3654122.log; check bm-parity-prior-result: 0 implementation/check-bm-parity-prior-result-1793300885373-3654264.log.

The Shared endings no-cause retry is running the exact same akrogon verify invocation once on unchanged head 8c89b42d01df51938c496be6cd6f9f7867da6422. No unrelated product code or test expectation was changed.

### Green merge verification

The required unchanged-head retry completed green: akrogon verify --attempt 7a82afe2-fa53-4ef4-9464-cd4995e3ad53, run 1ce2f775-d989-46c4-9462-e2fe29ccef23, verify verify: 0 implementation/check-verify-1793301235588-3672120.log. Tested head remains 8c89b42d01df51938c496be6cd6f9f7867da6422. Full log read back with akrogon log.

Disposition: test:variant-parity is inconsistent between implementation/check-verify-1793300949782-3485827.log (red) and implementation/check-verify-1793301235588-3672120.log (green) on identical head/config. The previously failing negative fixture passed in the retry. Per the retry rule, no base-red issue is filed. All configured merge checks now pass. No advisory checks are configured, and no product defect, operator action or repair handoff remains open. Worktree clean; git diff --check passes.
