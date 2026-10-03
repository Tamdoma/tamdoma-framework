# Review B: emdash-conversion

Verdict: **fix**. Initial blind review, 2026-10-01.

Base: `3ba38d7d8c563f033026a14cf6dba91110c9dcc7`.
Reviewed head: `63199cb94105b78da90cf3886186d74236930943`.
Worktree was clean before and after verification. Debate is off, so B positions and rebuttal are absent as expected. No peer review was read.

## Verification

- Reviewed plan, design, implementation report, skill routes, affected kit and gate code, registration, tests, and live framework contracts. No AREA.md is changed or deleted in this diff.
- `bun run test:e2e:emdash-conversion`: 3 passed in 51.2 seconds. Log: `review-B-evidence/e2e.log`. Trace generation was enabled, but the output directory was unavailable when collecting evidence, so no retained trace is claimed.
- `bun test ./.claude/skills/dev-build-emdash/test/export.test.ts`: 1 passed, 98 assertions, 19.47 seconds. Log: `review-B-evidence/export.log`.
- `bun run framework:verify`: exit 1. Hooks selftest passed 1995 tests and parity passed 17 tests, then mojibake scanning failed on the nested EmDash kit fixture's installed `node_modules/iconv-lite/README.md:112`. Log: `review-B-evidence/framework.log`.
- `bun run skills:typecheck`: exit 2, reproducing the report's two errors at `dev-cf-workers-deploy/test/access-gate.test.ts:109` and `emdash-profile.test.ts:243`. Log: `review-B-evidence/typecheck.log`. These files have no base-to-head diff.
- On a scratch copy of the committed static fixture, write-profile exited 0, deleted `src/pages/about.astro`, and a second identical invocation exited 1 with `MIDDLEWARE_EXISTS`. `computeWrittenPaths` excluded the deleted route. Scratch files were removed.
- Real build-seed on that converted fixture exited 0. Log: `review-B-evidence/seed.log`. Its primary menu loses the source dropdown grouping and CTA type, as detailed in F3.
- The implementation report's 148 passing conversion tests, passing spine, kit suite and contract checks are accepted as existing evidence. They were not all repeated without a specific concern.

## Fix findings

### F1: C1 remains failed

**Check and consequence:** C1 explicitly requires `bun run framework:verify` to pass. Both the implementation report and this review record non-zero results. The current verification run stops before completing the remaining framework checks. The independent skills typecheck also reproduces the report's failures.

**Trace:** `review-B-evidence/framework.log` and `typecheck.log`. The report's attribution to base does not satisfy the unchanged acceptance criterion. Resolve the blocking check or explicitly settle the criterion through the lifecycle. This finding does not authorize unrelated cleanup of the failing areas.

### F2: The documented conversion cannot locate the real shared registry

**Source:** The framework deploy contract stores the registry at `.spec/shared/infrastructure/deploy-accounts.yaml` and each project config at `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`. See `dev-cf-workers-deploy/SKILL.md:37` and `scripts/deploy-core.ts:1392-1395`.

**Trace:** `write-profile.ts:105-112,322-325` only searches beside the project deploy config unless `--registry` is supplied. `subroutines/convert.md:44-48` supplies no registry flag, and the skill declares no registry input. The spine and tests supply a fixture-only sibling registry explicitly, so they miss the production path.

**Consequence today:** Calling the advertised convert route with ordinary framework paths halts `INVALID_CONFIG` before conversion. This breaks C1's usable route contract and C2's account/agency configuration lookup. Use the established shared registry location or pass the resolved registry through the route.

### F3: Menu conversion destroys supported navigation structure

**Source:** The committed fixture's real navigation has a `Locations` dropdown with the non-clickable `Towns` group and two links, plus a `Contact` CTA. The unchanged `typed-header-template.astro` renders these distinctions.

**Trace:** `build-seed.ts:663-679` flattens group links directly into children and records no CTA/mega-menu rendering intent. All copied page routes retain `NAV_PANELS = {}`. Passing the actual generated primary menu through the live `menuToNavigation` adapter produces two clickable groups named `North Town` and `South Ville`, each with zero items, and changes `Contact` to `type: link`. The original `Towns` group disappears.

**Consequence today:** A site using the framework typed header loses its dropdown contents/grouping and CTA treatment, causing C5 navigation/structure comparison to fail. Mega-menu categories are also not traversed. The fixture header treats CTA as an ordinary link and does not render dropdown children, which hides the defect. Preserve the supported navigation shape and rendering intent through the real menu IDs, and test it with the existing typed renderer.

### F4: Conversion replaces approved analytics and consent behavior

**Source:** Static builds produced by `dev-build-astro/subroutines/analytics/gtm.md:151-169` and `analytics/consent-lifecycle.md:147-175` include the GTM initialization event, configured consent defaults, and a grant path for banner/CMP modes.

**Trace:** `write-profile.ts:392-408` replaces the complete layout and only extracts a GTM ID. The changed EmDash layout at lines 49-58 always emits `analytics_storage: granted`, adds a fixture-local `/gtm.js` script, and omits the standard `gtm.start`/`event: gtm.js` initialization and the existing consent lifecycle. Direct GA4 and other approved layout scripts are also not copied.

**Consequence today:** Converting an ordinary deny-first GTM build removes its configured consent behavior and fails script equality/consent gates. The shipped replacement also overgrants analytics if used. The fixture deliberately has consent mode `none`, default `granted`, and a local GTM stub, so its passing chain cannot catch this. Hits C5's script equality, C6's consent/runtime gates, and the design requirement that tracking stays in code. Preserve the approved implementation rather than emitting fixture-specific tracking into the shared kit.

### F5: The convert route omits gate inputs

**Source:** The advertised `subroutines/convert.md:76-77` runs `run-gates.ts --project <project_path>` despite the handoff supplying analytics and composition paths.

**Trace:** `run-gates.ts` substitutes absent values with empty strings. `verification-gates.json` uses these inputs for nav-closure, consent, analytics ID and script execution. The real fixture's consent verifier without the analytics path exits 1 with `CONSENT_MISSING_CONFIG`. `gate-script-execution.ts` with the same missing input exits 0 with `script-execution: noop (no analytics config)`. Nav closure also skips when its navigation spec cannot be found. The spine passes both flags and therefore exercises a different invocation from the documented route.

**Consequence today:** The ordinary analytics-enabled convert route stops at gates, while some gates falsely count a skipped check as passing. Hits C1's route and C6's required gate run. Forward the existing handoff inputs and prove the route's actual command sequence.

### F6: Receipts and the page map are written outside their declared output locations

**Source:** The normal convert and import routes in the new skill, followed by the targeted route or a downstream receipt consumer.

**Trace:** `SKILL.md` declares all three outputs beneath `/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/`. The convert/import instructions pass no evidence destination. `export.ts:194` and `import.ts:345-347` default receipts to `<project>/.emdash`; `fill-local.ts:495` writes the map at the project root and has no evidence-path argument. The targeted route checks for import receipt only in the declared deliverables folder.

**Consequence today:** Following the routes creates none of the declared deliverables where consumers look. After a successful CLI import, the targeted guard also misses its receipt and tries a pre-import conversion instead of returning `IMPORTED_USE_UPDATE_MODE`. Hits C1, C4, C8 and C9 and the accepted L8/L9 output contracts. Resolve and pass the evidence location consistently, including the map and guard.

### F7: The commit receipt omits the route deletion

**Source:** The committed fixture conversion removes its old data-backed `src/pages/about.astro` at `write-profile.ts:531-533`.

**Trace:** The scratch run confirmed the deletion. `export.ts:127-185` does not list this path and filters all receipt paths by existence. The live `commitExactFiles` helper commits only declared paths (`repo-provision.ts:184-200`). The export test at lines 164-170 only iterates the after snapshot, so deleted paths are never checked.

**Consequence today:** Launch's accepted receipt-driven commit leaves the old route in the repository. The deployed specific `/about` route still imports static data and takes precedence over the new CMS `[slug]` route, so edits cannot reach that page. Hits C8's exact conversion path receipt and the L8 commit contract. Include deletions in the operation receipt and verify both additions/changes and removals.

### F8: Conversion time and step evidence cover only export

**Source:** The six-step convert route and the real passing spine.

**Trace:** `export.ts:189,232-239` starts its clock when export starts and creates `steps` containing only `site-export`. The previous five script invocations have already finished and contribute neither elapsed time nor step results. The spine records command arrays separately but does not repair the conversion receipt.

**Consequence today:** A slow production conversion reports only export time, preventing the design's ten-minute conversion threshold from detecting a slow run. The receipt also cannot establish completion of the full step sequence. Hits C8 and the binding verification 1a timing decision. The passing export test only asserts the single process's timing and export argv. Record elapsed time and results across the real conversion sequence.

### F9: Pre-import targeted changes cannot rerun conversion

**Source:** The advertised targeted/apply-change action after a first successful conversion, before import.

**Trace:** `subroutines/targeted/apply-change.md:36` reruns the convert scripts on the same project. `write-profile.ts:313-315` rejects any existing middleware, including its own generated file. The scratch fixture's first profile run passed and the second exited 1 with `MIDDLEWARE_EXISTS`. The original layout's required `siteTitle` and `dist/` have also been replaced/moved, so simply removing the middleware guard would not restore the required rerun behavior.

**Consequence today:** The promised bounded src/data update halts before seed/fill, leaving the converted package stale. Hits C1's targeted route and the design's pre-import content authority. Provide a supported rerun path and exercise the actual converted project, preserving rejection of genuinely hand-written middleware.

## Nits and unresolved concerns

- **N1: TLS resolve pin.** `crawl-compare.ts:112-134` replaces the URL hostname with the IP and sets only HTTP Host. That does not preserve hostname-based TLS verification/SNI and ignores the declared port. Deferred because this pass has no real domain/IP-pinned crawl evidence. A failure against the actual supported HTTPS launch origin promotes this to a Fix against C5 and the accepted `--resolve` interface.
- **N2: Canonical origin is baked into route code.** `write-profile.ts:212-217` substitutes the source build origin for `Astro.site?.origin`, including static product routes. A later site URL/domain change cannot affect these canonicals. Deferred because domain cutover is excluded from this leaf and no deployed cutover was run here. A real preview-to-domain launch retaining preview canonicals promotes this to a Fix of the consumed route contract. The report's stated deliberate choice does not establish correctness after cutover.
- **N3: Conversion generality is unproven.** Route replacement specifically removes only `about.astro`, and the block registry selects the first component for each role and a single hero across collections. Existing build patterns allow other custom pages and distinct family components. Deferred because this pass did not run an actual generated client build with those differences. A supported client build that hits `DATA_IMPORT_REMAINS` on another custom route or loses a distinct component's output promotes this to a Fix against C2/C5. The hand-maintained fixture dist and intentionally identical page/location heroes cannot supply that proof.

## Documentation and test assessment

Changed behavior is documented by the new skill, routes and quickref. F2, F5, F6 and F9 are concrete mismatches between these live instructions and execution. Registration/catalog additions and the script-lane audited-set update otherwise match their live paths. No changed AREA file requires a path inventory.

The passing tests establish the fixture chain, not the broken scenarios above. Missing coverage for F2-F9 is material because it misses realistic failures or named criteria. Repair checks should include the production path layout, typed navigation, approved analytics behavior, actual route arguments/output destinations, deletion-aware receipt consumption, whole-run timing, and targeted rerun. No exact prose assertion is requested.

Reusable receipt-deletion lesson recorded in the registered checkout's learnings, outside this worktree, for the operator to commit.


## Repair recheck 1

Prior reviewed head: `63199cb94105b78da90cf3886186d74236930943`.
Repaired head: `5ca806541c03309f1389f6300d01f8d8d4a5b52f`.
Verdict: **fix**. Reviewed only the repair diff and the contracts needed to assess it. No peer review was read. Worktree remained clean.

### Verification

- Focused write-profile, step-record and menu-adapter tests: 29 passed, 0 failed, 158 assertions in 9.70 seconds. Evidence: `review-B-evidence/repair-1/focused-tests.log`.
- Real scratch conversion steps before and after a pre-import source edit: all six write-profile/build-seed/fill-local invocations exited 0. A live fetch then proved the old content was still served. Evidence: `repair-1/targeted-rerun.log`, `live-page.log`, and `rerun-result.md` beneath `review-B-evidence`.
- Accepted the repair report's combined 158 passing conversion tests, 3 passing spine tests, 113 kit tests, 1995 hooks selftests, 17 parity tests and passing contracts. Its framework verification remains exit 2. Broad checks were not repeated without a new concern.
- No AREA.md changed in the repair. The revised route commands and output paths match the corrected gate/evidence plumbing. The targeted rerun claim remains contradicted by live execution below.

### Previous findings

- **F1 remains blocking.** The repair report records `framework:verify` exit 2 after removing the dependency residue. Lint and the two skills type errors remain. C1 still requires this check to pass. Attribution to base is not a settled change to that criterion. This does not authorize unrelated cleanup.
- **F2 fixed.** Shared-registry lookup now supports the established `.spec/shared/infrastructure/deploy-accounts.yaml` location from the workspace deploy config. The production-shaped lookup test passes.
- **F3 fixed.** The seed preserves nested groups and CTA/mega/featured intent through cssClasses. Installed EmDash seed and menu-loader code persist and return cssClasses; the real adapter restores these distinctions. The passing focused tests cover the repaired mapping.
- **F4 remains blocking for simple_banner.** The granted-default replacement was removed and approved common scripts are copied. However, `write-profile.ts:208-243` selects only `script,noscript` from the approved output. The supported `simple_banner` build contract in `analytics/consent-lifecycle.md:167,193,208` includes visible accept/reject controls and reachable consent updates. Those ordinary banner elements disappear when the complete layout is replaced. The retained click-handler script has no controls to trigger it, so an approved deny-first banner build loses its grant/reject flow and fails C5/C6. The repair fixture exercises external_cmp, which does not test this source. Preserve the complete supported consent behavior and verify a simple_banner conversion.
- **F5 fixed.** The documented gate invocation now passes analytics and composition inputs, and route-fidelity verification runs the actual route commands.
- **F6 fixed.** The routes resolve and pass the declared evidence directory. Fill writes the map there as well as at the internal project location. Import and targeted guard use the same destination.
- **F7 fixed on the first conversion.** The receipt now exposes explicit removed_paths including the deleted route. A separate removal field satisfies the functional deletion contract. The repair introduces a rerun regression recorded as F10 below.
- **F8 fixed.** Step records and receipt elapsed time now span the conversion scripts rather than only export. The focused step-record tests pass.
- **F9 remains blocking.** Profile generation now tolerates its generated middleware, layout and moved dist. But the advertised pre-import source edit still does not reach the CMS. The real committed fixture was converted, its home hero heading edited in src/data, and profile/seed/fill rerun successfully. The live page returned 200 with the old heading and without the edited one. Trace: dev-bypass applies the new seed with `onConflict: "skip"` (`node_modules/emdash/src/astro/routes/api/setup/dev-bypass.ts:67-71`); `fill-local.ts:405-434` reads existing entry data and writes that data back with media/SEO patches rather than replacing it from the regenerated seed. Thus targeted/apply-change's real user action leaves stale content for export/import. This remains a C1 targeted-route and pre-import content-authority failure. The new profile-only rerun test cannot catch it.

### New repair finding

**F10: Targeted rerun erases the conversion's deletions.**

**Source:** The documented targeted/apply-change action reruns conversion on an already-converted project before import. The same real fixture sequence used for F9 records the original about-route deletion on the first run and an empty removal list on the second.

**Trace:** `write-profile.ts:601-637` records only paths removed by the current invocation. The old route and dist are already absent on a rerun. `step-record.ts:106-111` overwrites the persisted list, and `export.ts:248` reads that empty list into removed_paths. Evidence: `review-B-evidence/repair-1/rerun-result.md` and `targeted-rerun.log`.

**Consequence today:** After a normal targeted edit, the receipt loses the pending tracked route deletion. Receipt-driven exact commits omit it, leaving the old static `/about` route in the repository ahead of the CMS route. This breaks C8 and the accepted L8 commit contract. Preserve pending removals through reruns and verify the deletion receipt after the supported targeted sequence.

### Deferred concerns

N1-N3 are unchanged and remain deferred under the original evidence limits. **N4:** The new common-script extraction also copies application/ld+json while the generated layout separately emits SITE_GRAPH (`pattern-emdash-layout.astro:87,92`). A shared graph could therefore be emitted twice. This pass has not converted a real static build whose graph is identical across all pages, so this remains a Nit. A supported generated build showing duplicate JSON-LD after conversion would promote it to a C5/structured-data Fix.

The receipt-deletion mechanism is already recorded in the registered checkout's learnings. No duplicate lesson was added. Scratch projects and iteration logs were removed after preserving review evidence.


## Repair recheck 2

Prior reviewed head: `5ca806541c03309f1389f6300d01f8d8d4a5b52f`.
Its rebased equivalent is `9d464b1f6`; upstream base is `653e3c604`.
Repaired head: `1a46548a17d14bf693b7f26033c12104dbdda680`.
Verdict: **nits**. All blocking findings are resolved. N1-N4 remain deferred under their existing evidence limits.

Reviewed the repair commits after the rebased equivalent of the prior head, including the lint correction and kit-test dependency cleanup. Upstream main changes were distinguished from the leaf's repair rather than treated as new leaf implementation. No peer review was read. Worktree was clean before and after verification. No AREA.md changed in the repair.

### Verification

- Reran the simple-banner chain, fill-local tests (including edited-content live fetch), removal-persistence chain and step-record unit tests: **12 passed, 0 failed, 182 assertions, 123.73 seconds**. Evidence: `review-B-evidence/repair-2/focused-tests.log`.
- The simple-banner conversion ran profile, seed, fill, crawl comparison and all 16 gates successfully, with the accept/reject controls present on its three rendered pages. The real targeted rerun served the new home heading and omitted the old one. Export retained the original removal list after rerun.
- Retained A's full framework verification log and result: **exit 0, wall 901 seconds**, on the rebased pre-repair lane. Evidence: `repair-2/framework.log` and `framework-result.txt` beneath `review-B-evidence`. Accepted the post-repair report's 25 passing touched-file tests, skills typecheck exit 0, error-level lint exit 0, parity 17 passed and contracts passed. No new concern warranted another full framework run.

### Remaining finding dispositions

- **F1 fixed.** C1 was not waived. Rebase incorporated the upstream framework repairs, and framework:verify now passes. The leaf also removes dependency trees installed by the two kit tests, addressing the reported scanner residue, and removes its assignment-in-expression lint failure.
- **F4 fixed.** `extractConsentBanner` preserves the subtree containing the supported data-consent-accept marker and sibling controls. Banner scripts are detached with that subtree before collecting other scripts, avoiding duplicate emission. The generated layout renders the preserved banner. The new simple_banner chain passes comparison and consent/script gates with visible accept/reject controls, while the existing external_cmp path remains covered by A's regression evidence. The consent contract now explicitly documents the marker used for extraction.
- **F9 fixed.** Fill now indexes the regenerated seed data by collection/slug, reads the current _rev, writes the seed content with media/SEO patches and publishes it. The real rerun test reproduces the previous source edit and verifies that the served page contains the edited heading without the old heading.
- **F10 fixed.** Removal persistence now unions prior and current deletions and removes paths that exist again. The real conversion/rerun/export test retains about.astro and the dist removals in the receipt. Unit tests also cover adding later removals and dropping recreated paths.

F2, F3, F5, F6, F7 and F8 remain resolved. No repair-introduced blocking defect was established. No new lesson was needed beyond the existing receipt-deletion lesson. The focused tests cleaned their scratch projects, and the review's temporary test log was removed after preserving evidence.


## Merge verification (2026-10-01)

Prior reviewed head: `1a46548a17d14bf693b7f26033c12104dbdda680`. Rebase target and refreshed AKROGON_BASE: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`. Rebased head: `06cde9415b72ef9dbb8ff74bbd6c6b04c2d0bddf`. Rebase completed without conflicts. Range comparison preserved all 26 commits; evidence in `review-B-evidence/merge/range-diff.txt` (environment files excluded). No scoped outstanding changes required a commit.

Every configured checks command and merge_checks command ran on the rebased head with the refreshed base:

```text
parity: exit=0 wall_seconds=0.92
contracts: exit=0 wall_seconds=0.21
test: exit=0 wall_seconds=1.12
test_changed: exit=0 wall_seconds=1.12
selftest: exit=0 wall_seconds=85.75
framework_verify: exit=0 wall_seconds=893.08
```

Logs are retained in `review-B-evidence/merge/`. No advisory commands are configured. No blocking findings remain. N1-N4 retain the evidence limits recorded in review. The reusable TLS hostname concern from N1 was recorded under the registered checkout's learnings for the operator to commit. Completion-owner leaf briefs were gathered before any lifecycle folder move.


### Push retry 1

First push was rejected non-fast-forward because main advanced to `4bedc680fbdc4b6d9c917165fe953f417607949e`. Rebased without conflicts to `27827b928e2781cbdd8afd4a8c354464123a72a9`. Refreshed AKROGON_BASE to that new main head; all 26 commits compare unchanged. Refreshed configuration has an empty merge_checks map. All currently configured checks were rerun successfully:

```text
parity: exit=0 wall_seconds=0.94
contracts: exit=0 wall_seconds=0.20
test: exit=0 wall_seconds=1.15
test_changed: exit=0 wall_seconds=1.14
selftest: exit=0 wall_seconds=87.60
```

Evidence: `review-B-evidence/merge-retry-1/`. The prior full framework verification remains retained as additional evidence.

Confirmed fast-forward push: origin/main advanced from `4bedc680f` to `27827b928e2781cbdd8afd4a8c354464123a72a9`.
