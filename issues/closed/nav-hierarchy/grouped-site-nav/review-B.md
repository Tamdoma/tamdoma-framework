# Review B — grouped-site-nav

Date: 2026-11-03
Slot: B
Phase: check.review (initial, blind)
Base: d9519ff4b7046774bfde500876a60b8e3f531afc
Reviewed head: 5a7718a4b0c7c5cddc6fe27320f816171ab024b2
Verdict: fix

## Fixes

### F1 — Measure each panel while its group is open

Location: `.claude/skills/_shared/libraries/page-measure.mjs:1436` and `:1411`.

Source: homepage-chain seed site-1 loaded through `loadSiteInputs`, then rendered with the actual `packageNavLinksHtml(packageNav(site))` emitter, including its sanctioned exclusivity script. A package styles both group panels as ordinary absolute-positioned 210px lists. `captureNavGroupsOpen` runs at 1024×800 through the real browser/serveStatic boundary.

Observed: `{ "groups": 2, "overflow_px": 0, "hidden_links": 2 }` on the fitting page. The operation opens both groups in separate browser calls and only then measures every panel. Opening the second group closes the first, so the first group's two otherwise-visible links are counted as hidden. `measuredStateFailures` consequently fails a valid grouped menu, and its capture cannot show every panel open as intended.

Criterion: brief criterion 7 requires a fitting panel to pass. Plan D5 requires each group to be opened and its panel measured. The committed capture test omits the emitted script, so it misses this integration failure.

Repair: open and measure each group in its own active state, aggregate its measurements, and preserve evidence of each opened panel. Add a regression using the real emitter and script. Do not disable the required one-open behavior to make capture pass.

Evidence: `check review-b-live-groups: 0 implementation/check-review-b-live-groups-1793667635324-1920449.log` (diagnostic command succeeded and printed the wrong product result). Read back with `akrogon log`.

### F2 — Preserve child order when children straddle their parent in nav_routes

Location: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:584` and `:592`; also regenerate the new frozen bundle after the fix.

Source: a writer can order selected routes freely. `chrome-copy-instruction.md` explicitly makes nav_routes authoritative for ordering, and `parseChromeJson` accepts child-before-parent order. Using real homepage-chain site-2 sitemap routes, the validated selection was:

```text
/leak-detection-services/copper-state-rooter
/leak-detection-services
/leak-detection-services/old-pueblo-drain-co
```

Observed children: `old-pueblo-drain-co`, then `copper-state-rooter`. Expected: `copper-state-rooter`, then `old-pueblo-drain-co`. Children seen after the parent are appended immediately, while earlier children are appended at the end by the pendingChildren loop. Both desktop and phone emitters therefore reverse the writer's child priority in this valid selection.

Criterion: brief criterion 1 and plan D1/D2 require panel/child order to follow nav_routes. There is no upstream parent-first invariant. The existing tree tests put every selected parent before its descendants.

Repair: attach children in one nav_routes-ordered pass after anchors exist, or use an equivalent ordering-preserving construction. Add a regression with the validated real routes above.

Evidence: `check review-b-live-groups: 0 implementation/check-review-b-live-groups-1793667635324-1920449.log`, including accepted input, expected order and actual order.

### F3 — Supply the planned unfiltered sweep evidence

Location: `plan.md` Sweep and `implementation/report.md` Proofs/Unverified criteria.

The plan requires `bun run test:render-satellite`, `bun run test:audit-satellite-network`, `bun run test:homepage-design`, the full page-measure/site-capture command, and `bun run test:satellite-network`. The retained report/logs show narrower selections instead. `final-proofs` ran 127 tests in 11 files and did not include page-measure.test.ts. `lane-navgroup-measure` ran only 2 tests with 33 filtered out. The other retained implementation logs likewise show individual files and narrow cases, not the named suite sweeps. No proof-command correction with the same-tests/cases equivalence evidence is recorded.

Consequence: the changed shared header/capture behavior, new frozen version and regenerated chain recordings lack the planned regression proof across existing measurement cases, renderer runners and chain replay. This matters because the source emitter and capture pass separately while F1 fails when wired together. The green configured cheap check does not include these planned suites.

Required action: run the planned scopes after repair and record the exact commands and kept results. If a command itself needs correction, A must document its old/new command, reason and equivalence evidence under the plan.synthesis rule. Do not substitute a filtered subset while claiming the whole planned scope ran.

Evidence: `check final-proofs: 0 implementation/check-final-proofs-1793667243983-1789238.log`; `check lane-navgroup-measure: 0 implementation/check-lane-navgroup-measure-1793666523939-1606515.log`; `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1793667684744-1922872.log`; `check review-b-log-scope: 0 implementation/check-review-b-log-scope-1793667692771-1923089.log`. Logs were read with `akrogon log`. This is missing verification, not an assertion that the unrun suites fail.

## Verification and scope

- E1: `akrogon verify` exited 0 and reused receipt `d93ecb1e-d7e2-453b-b19c-c075d38270db`, tree `8c6011b95e52085ef268752cfa8f19cb7461335b`. No configured check is currently red.
- E2: `check review-b-diff: 0 implementation/check-review-b-diff-1793667558930-1907749.log` records clean worktree, reviewed head, full file list, commits and primary code diff.
- E3: `check review-b-remaining-diff: 0 implementation/check-review-b-remaining-diff-1793667603216-1910201.log` records schema/rules/instruction/test changes and frozen closure/runtime/expectation metadata.
- E4: Live reproduction ran frozen-lockfile setup under the configured install lock before dependency use. It used the local isolated browser, no model or external service, and removed its browser runtime and served fixtures in finally. The temporary diagnostic helper was removed after capture. No grants or credentials were needed.

Read brief.md, design.md, the whole plan, implementation report, skill references, reference index, renderer SKILL.md/quickref, fixture README, writer selection contract, published designer hooks, capture rubric and verifier docs. Grouping follows the plan's explicit farthest selected top-level ancestor decision to cap depth. Flat/pinned renderer tests and existing menu tests have retained green results. No existing renderer at or below 1.13.5 is changed. No runner/config change disables planned tests. Latest changes to the criterion test files predate the final-proofs/fix-rerun logs, so those specific runs are current for their covered cases. These narrow greens do not resolve F1–F3.

## Documentation and AREA paths

The changed behavior is documented in the renderer entry point and quickref, group hooks and writer/design instructions, and the new capture rubric/verifier instructions. The affected index points to the current emitter.

`check review-b-area-listing: 0 implementation/check-review-b-area-listing-1793667656801-1921940.log` lists the paths named in changed `.claude/skills/AREA.md` from the repository root. Every explicit repository path exists. Bare symbols, commands, wildcard examples and runtime input paths are not missing repository pointers. The earlier `review-b-area-paths` capture was empty because stdin was not forwarded to python; it is not evidence and the corrected inline command above replaces it.

## Test-Change trailer review

`src/test-files.ts` from the installed akrogon release was read: path segments test/tests/fixtures and test/spec/e2e basenames are included. The full `<base>..HEAD` trailer listing is below, also retained as `check review-b-trailers: 0 implementation/check-review-b-trailers-1793667731422-1928671.log` and read back with `akrogon log`.

- T1: 014da20c66 additions and changed assertions cite criteria 1–9. New cases are permitted. Existing flat-li/no-script assertions are superseded by criterion 1's grouped disclosures and renderer-owned script. Anchor-set/class assertions remain. package-menu literals merely satisfy the changed tree type.
- T2: 396eb75536 cites actual 1.13.5 HTML for the selector assertion and criterion 6 plus measured output for 9→7 and 18→14 top-level item counts. These sources justify the changed expectations.
- T3: ae7cca6376 cites queued native toggle dispatch. Waiting for the required exclusive state retains both open/closed assertions and does not weaken criterion 5.
- T4: 5a7718a4b0 lists generated 1.14.0 expectations and all regenerated chain audit files. The source is the planned new freeze and input-bound chain recapture. No old renderer expectation file changes. Generated evidence is expected to change with the renderer input hash. Full replay proof remains F3.

```text
014da20c66
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts new file covering criteria 1-5 and 9: tree unit cases, frozen grouped render, flat-selection 1.13.5 byte-equality, Playwright group behaviours, version freeze existence
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts criterion 6/7: nav-group top-level-only header measure cases and captureNavGroupsOpen fit/overflow/hidden/none cases
Test-Change: .claude/skills/_shared/libraries/satellite-site-capture.test.ts criterion 7: nav-groups stub state entries at 1024/1440 in manifest, filenames and measured json
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts criterion 7: nav-groups measuredStateFailures cases and rubric tokens nav-groups/hidden_links/groups
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts criterion 8: SITE_PACKAGE_RULES must name site-nav-group and summary
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts criterion 8: group-styled package passes the save check and still fails a companion rule
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts criterion 8: design and writer lanes must name the nav-group hooks
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts criterion 1: flat-li equality replaced by grouped-disclosure assertions (flattened anchors, two groups, top-level order, no details in site-menu, group script)
Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts criterion 1/4: frozen nav_links test now asserts grouped disclosures and script presence
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts criterion 1/6: flattened anchor-set equality and top-level item count under the grouped emit
Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts NavEntry literals gain children: [] for the tree shape

17a97d1a7f

2a7acfccda

2816e9c581

36abae9253

b09a71e5cd

0b5173bbdf

396eb75536
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts criterion 9 assertion corrected to class="site-nav" — the literal nav.site-nav never appears in 1.13.5 output (frozen emit is <nav class="site-nav">); authored bug in the committed criterion test
Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts links 9->7 and 18->14 — criterion 6's contract counts top-level items (a group counted once by its summary); the flat counts contradicted the landed grouped emit measured on the same page

6ea0fbbfdd

ae7cca6376
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts criterion 5 waits for the queued toggle task via waitForFunction before asserting the first group closed — details toggle dispatch is async

151210c185

0733f7b3df

fb1ababe2b

ea0b4416dd

5a7718a4b0
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.14.0.json generated expectations recorded by freeze-renderer.ts for the new 1.14.0 bundle
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/lighthouse.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-2/lighthouse.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/lighthouse.json regenerated by chain-evidence:capture for renderer 1.14.0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-2/lighthouse.json regenerated by chain-evidence:capture for renderer 1.14.0
```

## Nits and operator actions

None. No lessons file was used as review input or changed. No product code or commits were written in this initial review.

## check.repair — 2026-11-03, slot B

Reviewed head: `5a7718a4b0c7c5cddc6fe27320f816171ab024b2`.
Repaired head: `f500ed422417673efd17725b712b2aea3bd39328`.
Base remains `d9519ff4b7046774bfde500876a60b8e3f531afc`; no branch refresh or conflict resolution occurred.

### Repairs

- R1 — A/F1 and B/F1: reproduction commit `8bd7fa1fc0` uses the actual site-1 emitter and its exclusivity script. `check repair-f1-red: 1 implementation/check-repair-f1-red-1793667895508-2079722.log` reproduced hidden_links 2 instead of 0 before the fix. Product commits `49ec699852` and `f500ed4224` measure each group immediately after opening it, with other groups closed for that measurement, and aggregate maximum overflow and hidden-link counts. The sanctioned menu behavior is unchanged. `check repair-f1-final: 0 implementation/check-repair-f1-final-1793668056076-2133659.log` passes the new real-emitter regression and both pre-existing planned nav-group cases. The screenshot retains the final active panel, and the aggregate measurement includes every panel. The previous proof missed the integration because its markup omitted the production script. Search found one active capture implementation/caller path, repaired at the shared function.
- R2 — B/F2: reproduction commit `7eaa774fb7` reads real site-2 sitemap routes and validates the child/parent/child selection through parseChromeJson. `check repair-f2-red: 1 implementation/check-repair-f2-red-1793667944312-2102272.log` shows the reversed sibling order before the product fix. Commit `b68e17e74a` queues every child in nav_routes order and attaches them after all top-level anchors exist. The resolved anchor invariant now uses a non-null map lookup instead of silently dropping a child. Search found one source tree builder, shared by both emitters; the new unpublished 1.14.0 bundle and closure were regenerated. `check repair-f2-green: 0 implementation/check-repair-f2-green-1793667965296-2111335.log` passes all seven grouping cases. `check repair-f2-freeze: 0 implementation/check-repair-f2-freeze-1793668000104-2114483.log` verifies frozen expectations, current-source equivalence and pinned-runtime support under Bun 1.4.3. Existing seed expectations and earlier frozen bundles did not change.
- R3 — A/F2: commit `52f475d196` corrects the rubric from “links counts the rendered nav links” to “links counts top-level items.” Before/after evidence is the single-line commit diff and the original review-A.md F2 quotation. No wording test was added.
- R4 — B/F3: ran every missing planned suite without filtering or a proof-command substitution. Renderer, audit, design and full measurement suites pass. The network suite exposes the existing flat-order expectation described under Handed to A. Thus the missing-run gap is filled, but the required network result is still red.

### Planned proof results

Exact commands and retained logs are recorded in implementation/report.md under the same dated check.repair heading. Results: renderer 254 pass; audit fixtures plus 88 tests pass; design 118 pass; full page-measure/site-capture command 52 pass; network 186 pass / 1 fail. The original planned tests were authored before B's repair and pass for the repaired behavior. The network failure is caused by the leaf's intentional grouped output, so the unrelated-base retry/known-red rule does not apply. It is not filed as a base defect.

All dependency-using proof commands first ran the configured frozen-lockfile setup under the install lock. Logs cited here were read back using akrogon log. No live grant, model call, credential or external fixture was required. Browser/server/temp fixtures were disposed by the test finally/cleanup paths. No abandoned run-check remains. `check repair-final-diff: 0 implementation/check-repair-final-diff-1793668261355-2324432.log` records the repair commits, Test-Change trailers, clean worktree and whitespace check. No existing expectation or fixture was edited by B.

### Handed to A

- B/F3 — correcting an existing test expectation is reserved for A by check-issue's check.repair rule. `.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts:69` maps nav_routes straight to expectedSequence, while navSequence at line 60 reads every nested phone-menu anchor in DOM order. Its assertion at line 95 therefore still requires a globally flat sequence. Brief criterion 1 now requires grouped parent/child lists, so real site-1 correctly places Iron Horse directly under Water Heater Services and Poets Square under Plumbing Installation. Correct this boundary expectation to preserve selection, labels, every-page coverage and the required top-level/child ordering from the fixture sitemap. Then rerun the exact planned `bun run test:satellite-network` scope. Evidence: `check repair-satellite-network: 1 implementation/check-repair-satellite-network-1793668527091-2348436.log`, test “every dist page emits the chrome.json nav_routes selection in order,” head `f500ed422417673efd17725b712b2aea3bd39328`. No product failure or new proof machinery was identified.

### Lessons and remaining state

No operator action is open. No reusable Nit from B remains. A/N2's optional map lookup was removed as part of B/F2; the queue itself is required for valid child-before-parent selections. A/N3's simultaneous-open measurement concern is removed by measuring one active panel at a time. A/N1 and A/N4 remain nonblocking future concerns and prompted no cleanup or extra tests.

A judgment lesson about fixtures omitting production state-changing scripts was written under the registered checkout's learnings/LESSONS.md and learnings/history/2026-11-03-capture-fixtures-need-live-menu-behavior.md, left uncommitted for the operator per the lesson rule. Active matching entries were checked; the event-target proof lesson concerns a different mechanism. This lesson needs judgment, so no issue was seeded.

Configured checks were not run during this handoff: check.fix runs none, and the later merge move owns verification on its committed head. Current disposition: product repairs complete; hand B/F3 to A for the stale expectation and green full network run.

## check.review re-check — 2026-11-03, slot B

Verdict: ready.
Prior reviewed base/head: `d9519ff4b7046774bfde500876a60b8e3f531afc` / `5a7718a4b0c7c5cddc6fe27320f816171ab024b2`.
B's repair handoff head: `f500ed422417673efd17725b712b2aea3bd39328`.
Handed-off base/reviewed head: `683932ea82b52073d70b9615e53b470630203fa5` / `77206757568c265027fca044f970fc0e40d700df`.

### Scope and rebase evidence

B computed `git range-diff d9519ff4b7046774bfde500876a60b8e3f531afc..5a7718a4b0c7c5cddc6fe27320f816171ab024b2 683932ea82b52073d70b9615e53b470630203fa5..77206757568c265027fca044f970fc0e40d700df` itself. All 15 initially reviewed commits are unchanged (`=`); the additions are B's six repair commits and A's expectation correction. A second range-diff, through old B handoff f500ed4224 and its rebased counterpart 998a4a8a9e, reports all 21 commits unchanged. There are no altered commits or conflict resolutions to review. Main's commits were excluded from repair review.

Evidence, read back through akrogon log:

- E5: `check recheck-b-range: 0 implementation/check-recheck-b-range-1793668889225-2387326.log` — initial-review range-diff, full current trailer listing and A's expectation diff.
- E6: `check recheck-b-repair-map: 0 implementation/check-recheck-b-repair-map-1793668916894-2387647.log` — B-repair mapping, reviewed SHA, changed paths and whitespace check.
- E7: `check recheck-b-inputs: 0 implementation/check-recheck-b-inputs-1793668945914-2388221.log` — base path inventory, repaired shared capture/tree functions, corrected rubric and clean worktree.

The original brief/design/plan, report, skill references and the latest B repair/handoff record were reread. Reviewed the new expectation at the real audited-chain boundary, its fixture sitemap/chrome inputs, writer selection contract and renderer nav documentation. No AREA.md is changed by the repair. A's expectation correction changes no documented product behavior; B's rubric repair correctly names the implemented top-level count.

### Findings disposition

- F1 (also A/F1): resolved. The rebased capture fix is byte-equivalent to B's tested repair. It closes other groups, opens and measures the current panel in one browser evaluation, then aggregates results. The real-emitter regression remains, including fit/overflow/hidden-link cases, and its earlier red/green proof remains valid.
- F2: resolved. The rebased tree builder retains B's ordered child queue and non-null anchor lookup. Both emitters share that repaired tree; 1.14.0's regenerated bundle/closure and the real-route child/parent/child regression are preserved.
- F3: resolved. A's commit 7720675756 corrects the stale flat expectation using the fixture sitemap and the required two-level grouping. It retains exact route/label comparison on every generated page for both seed sites. It neither imports/mocks packageNav nor drops/sorts away ordering assertions. The old global flat order contradicts brief criterion 1, which is an adequate source for the expectation change. The original runner, coverage and cleanup remain intact. There is no proof-command correction or filtered replacement.
- A/F2: resolved. The repaired header rubric says links counts top-level items, matching the measure.

No new defect introduced by repair was found. No Fix, operator action or handed-off item remains. No additional Nit is held. The judgment lesson recorded during B's repair is already saved under the registered checkout and remains uncommitted for the operator; no duplicate lesson was added.

### Current verification

`check fix-nav-routes-test: 0 implementation/check-fix-nav-routes-test-1793668691507-2362618.log` passes the corrected boundary test. `check satellite-network: 0 implementation/check-satellite-network-1793668835525-2362998.log` runs the exact planned `bun run test:satellite-network` command and passes all 187 tests across 36 files on the repaired expectation. Both logs were read with akrogon log. This clears the prior 186-pass/1-fail full run, preserving its scope and cases. The new green covers the latest test content; no later test/helper edit appears in A's repair.

The earlier full renderer (254), audit (88 plus fixtures), design (118) and measurement (52, exact duplicated-path command) passes remain as recorded in B's check.repair. Their repaired leaf commits are unchanged by rebase. The full network run and current configured verification use the refreshed branch.

`akrogon verify` exited 0, reusing receipt `7e21b052-b97b-4416-b01a-dff73f2bc5b6` for current tree `a5b8d2e65efb0e942c242f7fd4064f81823fa042`. Its green cheap log, `implementation/check-cheap-1793668856872-2376842.log`, was read with akrogon log. No red or incomplete configured check remains. No extra runtime proof, fixture or mutation was launched in this re-check because current completed evidence resolves the finding.

### Added Test-Change trailers

The full current base..HEAD trailer listing is retained in E5. Earlier trailer text is unchanged by rebase and retains the initial source judgments. The three additions are:

```text
5483ffea49 (old 8bd7fa1fc0)
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts review A/F1 and B/F1 reproduce the real site-1 emitter script closing earlier groups during capture

31c19b6163 (old 7eaa774fb7)
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts review B/F2 validates writer-selected site-2 routes straddling their parent and reproduces the reversed child order

7720675756
Test-Change: .claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts brief criterion 1 groups a selected child under its selected parent — the flat expectation contradicted the required grouped emit (check.repair B/F3 handoff)
```

All three paths match the installed src/test-files.ts rule, reread for this pass. The first two cite the reproduced real-emitter and validated real-route sources and add regression coverage. The third cites criterion 1's required output, preserves all-page route/label coverage and is supported by the prior flat-expectation failure plus the current whole-suite green. No source or expectation change is unaccounted for.
