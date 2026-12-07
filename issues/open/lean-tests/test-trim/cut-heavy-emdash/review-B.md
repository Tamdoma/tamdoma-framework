# Slot B review: cut-heavy-emdash

Date: 2026-12-07. Phase: check.review. Verdict: **fix**.

Base: `b7a05dd315b7bc43bbf438f284f68a254d2379e9`.
Reviewed head: `9c774a9225fa601168f0df7cb8d8a43be2f50557`.
Mode: inline, B is the sole reviewer. No branch file edited or committed in this review.

## Findings

### F1 — Fix: an unrelated 21 ms preflight case was deleted

Location: `test/launch-preflight.test.ts`, deletion immediately before the surviving `AC3 review absent` case. All test paths here are relative to `.claude/skills/dev-build-emdash/` unless otherwise qualified.

The deleted `AC3 complete: deploy.yaml byte-identical, preflight.json reports config, prints callback and verified-email note` case calls `setupCompleteFixture` and `runLaunchPreflight`, then checks the result, unchanged config and evidence. Neither the case nor its setup runs write-profile. The nominated land log, `verify-area-lanes/implementation/check-verify-1796593982300-3904682.log:7090`, records this exact title at **21.35 ms**. In contrast, `implementation/report.md:51` says this case ran a conversion and cost 42 s. This is a contradicted fact in the recorded deletion decision, not a different keep preference.

Real source and consequence: the skill's `launch-preflight` route writes `preflight.json` for a prepared static project with an existing review block. Removing this case loses the checks of that branch's reviewMode, callback, config preservation and secret-free evidence. The surviving review-absent case does not cover the review-present branch. The leaf is authorized to cut heavy work and cases of at least 5 s, and design's Leaf architecture explicitly excludes rejudging fast cases that build, boot and browse nothing. The `Test-Change` source calling this a conversion case is false.

Required: redo this recorded classification against the code and actual timing, restore the fast case, correct the report/trailer source, and keep a current green run. No product change or heavy run is needed.

### F2 — Fix: the separate entry-ID-file data-loss catcher has no replacement

Location: `test/add-offer-publish.test.ts`, deleted base lines 126–160 (`entry id` describe), especially `a changed id is ENTRY_ID_CONFLICT and writes nothing`.

Real source: the skill's `add-offer-routes` route calls `applyOfferRoutes`, which calls `writeOfferEntryId` (`scripts/add-offer.ts:715`). That function protects an existing `src/emdash/entry-ids.json` mapping from replacement by a different receipt ID (`:652–665`). The old case calls this function and checks the file stays byte-identical on conflict. No surviving test calls `writeOfferEntryId`. The new similarly named `ENTRY_ID_CONFLICT` case calls **createDraftEntry**, which checks a different condition at `scripts/add-offer.ts:571`, before a REST create. It cannot catch overwriting the on-disk ID mapping.

Consequence today: this diff removes the only automated catcher of a named data-loss refusal, despite criterion 4 requiring a fast same-diff replacement for each risk-area only-catcher. The report's three receipt mock cases do not answer this removed failure. This needs only a tiny file, a receipt and the existing exported function, not a hub boot.

Required: add the equivalent fast conflict/no-write proof in an existing wired area test, name it in the report, and show it green and red under a plant of the actual file-conflict guard. Audit the removed risk checks against their actual called function rather than sharing a failure-code label.

### F3 — Fix: the import secrets replacement does not cover receipt/output hygiene

Location: `test/import-validators.test.ts:48–83` and `implementation/report.md:64–67`.

Real source: the skill's import route runs `scripts/import.ts` and writes `import-receipt.json`. The removed `test/import.test.ts` case `CLI success writes import-receipt.json with both argvs and no token` checks both token and EMDASH_HEADERS secret absence from CLI output and the persisted successful receipt. The design explicitly identifies import's secrets catcher and requires keeping tokens out of receipts. The replacement only obtains two early errors, before package validation/analyze/confirm/receipt construction, and checks their messages. It never produces or reads a receipt or invokes the successful CLI path. `launch-sequence` stubs the import dependency and is not equivalent coverage of import.ts.

The claimed plant is also unrelated to the secrets property: `check-plant-import-guard-1796602786405-1938351.log` shows the token-titled case red solely because `guardMessage` is `IMPORT_FAILED: package not found...` instead of `TARGET_NOT_EMPTY`. No secret leak is planted or caught. Two failed cases under one guard deletion do not prove both properties.

Consequence today: the named secrets only-catcher is deleted without the equivalent replacement or causal plant required by criterion 4 and the design's Only-catchers item 3. This is missing criterion proof, not a demand for a fresh end-to-end import.

Required: use existing runner/fixture facilities for a small proof of the successful receipt/output secret boundary, covering token and header values, and show a causal leak plant red plus the intact behavior green. Keep the existing guard proof separately. Do not retain or restore a booting import test.

### F4 — Fix: the nomination is incomplete and its post-cut output is not reproducible

Location: `implementation/nominate-heavy.ts:384–445`, `heavy-cases.json`, `heavy-cases-postcut.json`, report criteria 1, 6 and 8.

Criterion 1 asks for each heavy case with call evidence and each case of at least 5 s with title and seconds. The artifact contains file totals and a few manually named trim lists, not the parsed per-case rows. For example, launch-preflight gets one file-level conversion verdict, even though its actual write-profile refusal is a different case and its deleted AC3 case is fast (F1). `fast_over_5s` compares the sum of all cases in a file against 5 s. This cannot establish which individual cases the rule nominates. The report gives deleted file counts instead of the required count and summed seconds of deleted cases, and it lacks per-case before/after values for reduced work.

Criterion 6 asks for the nomination rerun after the cut. Replaying a temporary copy of the preserved script on the reviewed head produces **34 files, 8 with heavy hits**, then fails its own validation with obsolete add-offer-publish:90 and static-parity:166 references. The stored post-cut JSON instead sets the verdicts to `fast-postcut` and clears heavy evidence, but the preserved generator has no code producing that verdict. Its `mode` value does not change the scan/verdict logic. The separate structural name scan is useful evidence but does not reproduce the required post-cut nomination or follow the surviving imports/spawns case by case. The claimed validation log `check-validate-artifacts-1796605438998-470460.log` actually contains `VALIDATION FAILED` for those two paths.

Kept reproduction, after copying the generator into an automatically cleaned fresh TMPDIR folder, without modifying either saved artifact:

`check review-b-nomination-replay: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-nomination-replay-1796606466443-812341.log`

Real source/consequence: the nominated land-log cases and the current owned files are the inputs used to decide this cut. The preserved evidence cannot establish completeness or reproduce the claimed clean post-cut result, and F1 demonstrates a wrong deletion from the current file-level attribution. This blocks criteria 1 and 6, with criterion 8's accounting incomplete too. This is a leaf-caused red criterion proof, not an unrelated configured-check red.

Required: retain the parsed case titles/times and reviewed call traces, correct the affected classifications, preserve an invocation that actually produces the current reviewed post-cut output, validate both artifacts against their respective revisions, and derive the requested case/count/time report from those records. Keep classification as a recorded reviewer judgment. No new permanent checker, test file or heavy rerun is requested.

## Verification and accepted scope

- V1: Read brief, design, plan, report, both nomination artifacts, generator, affected docs/index, installed standing design, lifecycle rules and test-file path rules. Judged gap decisions against brief/design. D1's full first-leg land source, D3's whole spine removal, D6/D7's surviving sitemap/pagination catchers and D8/D9's product-script/L1 boundaries are accepted. D4's general replacement approach is valid, with the concrete omissions F2/F3. No new test file was added.
- V2: Inspected the recorded post-rebase lane run `check-post-rebase-lanes-1796605952829-533354.log`: light 192 pass, serial 142 pass, zero failures, no case at least 5 s. Accepted the recorded robots and receipt plants for the properties their assertions exercise. The import guard plant proves the nonempty-redirect guard only (F3).
- V3: Read `check-post-rebase-wiring-1796605972461-535066.log`: both ownership/serial pins pass with nonzero case counts, and both typechecks exit 0. Read the recorded cheap run `check-cheap-1796606006458-536599.log`. The reported verify receipt is green at ea11260603. `git diff --exit-code ea11260603 HEAD` is empty: the final commit carries trailers only, so these runs remain current. No reason to repeat the configured full check set.
- V4: Filled the missing current run for the three surviving on-demand files without changing their wiring. Ran `akrogon run-check --name review-b-unwired-survivors -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/end-offer.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts'`. Result: **57 pass, 0 fail**, 3 files, 226 assertions, 2.52 s total, slowest case 942.66 ms. `check review-b-unwired-survivors: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-unwired-survivors-1796606420798-809628.log`. Both review logs read back with `akrogon log`.
- V5: No product behavior changed. The quickref's removed spine line matches deletion of the proof runner. No AREA.md changed. The owned package script edits preserve lane lines, remove deleted-file tokens, and leave emptied runner names as true. No remaining live import of the deleted helpers/spine found. Keeping the three surviving on-demand entries is within criterion 7 and does not expand this leaf into the collapse leaf.
- V6: Commit order is replacement group, heavy deletion group, final timeout strip, trailer-only completion. All 109 changed paths classified as tests/fixtures by installed src/test-files.ts have at least one trailer among the 111 lines below. The sources resolve to this leaf's rule/report. Heavy file/fixture/runner deletion sources fit the authorized cut in a batch, subject to F1–F3's concrete semantic exceptions. No ledger waiver is claimed. No paid launch or covered external operation was made in review. Existing spine/browser timing evidence is local and is not a paid model session.

## Routing

B has doable proof-only repairs F2 and F3 using the existing Bun runner and ordinary temporary fixture setup, with product code unchanged. Request check.repair, not a direct check.fix move. F1 is a recorded classification contradicted by its source, so A must redo that choice. F4's case attribution/current heavy judgments also need A's corrected record after the mechanical inventory is repaired. No proof machinery is absent and no other leaf's unmerged implementation is required.

## Handed to A

- F1: recorded model choice, the false heavy classification/deletion of the fast AC3 case.
- F4: recorded model choice portion, corrected per-case classification and current post-cut judgment. B may repair the mechanical extraction/report proof, but must not substitute a new classification for A's recorded choice.

## Operator actions

None.

## Nits

None retained.

## Test-Change trailers reviewed

Listed verbatim by commit from the reviewed base..HEAD range. The path coverage is complete. Sources for F1, F2 and F3 need semantic correction as described above, rather than extra trailer-only entries.

### 2673fa8416070132667a822b037aa418fd890276

```text
Test-Change: .claude/skills/dev-build-emdash/test/convert-fit.test.ts cut-heavy-emdash criterion 5: cases added, no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/import-validators.test.ts cut-heavy-emdash criterion 5: cases added, no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/add-offer.test.ts cut-heavy-emdash criterion 5: cases added, no existing expectation changed
```

### 5757d1aeb9c44e316ee4b57f3ee4af3942b52cc5

```text
Test-Change: .claude/skills/dev-build-emdash/test/spine.test.ts cut-heavy-emdash criterion 1: boot runner deleted with its only-catchers replaced by fast cases landed in the first commit
Test-Change: .claude/skills/dev-build-emdash/test/e2e.spec.ts cut-heavy-emdash criterion 1: browser spec deleted with playwright config
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts cut-heavy-emdash criterion 1: boots a production server per route crawl
Test-Change: .claude/skills/dev-build-emdash/test/import.test.ts cut-heavy-emdash criterion 1: boots the booted-hub import path; TARGET_NOT_EMPTY guard replacement in import-validators.test.ts
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts cut-heavy-emdash criterion 1: full conversion spawns per case
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts cut-heavy-emdash criterion 1: boots the converted site per fidelity case
Test-Change: .claude/skills/dev-build-emdash/test/simple-banner.test.ts cut-heavy-emdash criterion 1: boots the fixture banner server
Test-Change: .claude/skills/dev-build-emdash/test/fill-local.test.ts cut-heavy-emdash criterion 1: boots the local EmDash fill target
Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts cut-heavy-emdash criterion 1: conversion build spawns per case
Test-Change: .claude/skills/dev-build-emdash/test/client-acceptance.test.ts cut-heavy-emdash criterion 1: boots the acceptance harness
Test-Change: .claude/skills/dev-build-emdash/test/content-fix-flow.test.ts cut-heavy-emdash criterion 1: boots the content-fix server
Test-Change: .claude/skills/dev-build-emdash/test/content-update.test.ts cut-heavy-emdash criterion 1: boots the content-update server
Test-Change: .claude/skills/dev-build-emdash/test/content-update-lock.test.ts cut-heavy-emdash criterion 1: boots the lock-contention servers
Test-Change: .claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts cut-heavy-emdash criterion 1: boots the json-ld serving server
Test-Change: .claude/skills/dev-build-emdash/test/acceptance-labels.test.ts cut-heavy-emdash criterion 1: conversion label harness
Test-Change: .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts cut-heavy-emdash criterion 1: boots the rest-route server
Test-Change: .claude/skills/dev-build-emdash/test/export.test.ts cut-heavy-emdash criterion 1: conversion export spawns
Test-Change: .claude/skills/dev-build-emdash/test/removal-persistence.test.ts cut-heavy-emdash criterion 1: conversion rerun spawns
Test-Change: .claude/skills/dev-build-emdash/test/route-buckets.test.ts cut-heavy-emdash criterion 1: conversion bucket spawns
Test-Change: .claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts cut-heavy-emdash criterion 1: boots the offer sitemap server; P11 sitemap half already caught by gates/sitemap-emdash.test.ts
Test-Change: .claude/skills/dev-build-emdash/test/add-offer-publish.test.ts cut-heavy-emdash criterion 1/3: hub-booting cases deleted, fast refusal cases kept
Test-Change: .claude/skills/dev-build-emdash/test/static-parity.test.ts cut-heavy-emdash criterion 1/3: server parity cases deleted, the one fast conversion-input case kept
Test-Change: .claude/skills/dev-build-emdash/test/add-offer.test.ts cut-heavy-emdash criterion 1/4: hub describes deleted, port-0 mock receipt guards kept
Test-Change: .claude/skills/dev-build-emdash/test/end-offer.test.ts cut-heavy-emdash criterion 1: endSuite hub boots deleted, pure and in-process capture cases kept
Test-Change: .claude/skills/dev-build-emdash/test/first-boot.test.ts cut-heavy-emdash criterion 3: 5 s-plus polling cases deleted, timeouts above 10000 stripped
Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts cut-heavy-emdash criterion 3: slow first-boot CLI case deleted (in-process coverage in first-boot), timeouts stripped
Test-Change: .claude/skills/dev-build-emdash/test/served-page-proof.test.ts cut-heavy-emdash criterion 3: 10 s polling cases deleted, timeouts stripped
Test-Change: .claude/skills/dev-build-emdash/test/launch-preflight.test.ts cut-heavy-emdash criterion 3: conversion-running AC3 case deleted
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts cut-heavy-emdash criterion 1/3: production-server gate case deleted
Test-Change: .claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts cut-heavy-emdash plan D3: spine import replaced by the test-owned argv derivation, behavior unchanged
```

### ea1126060314a42cc417a1dc705848ebb86bdec6

```text
Test-Change: .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts cut-heavy-emdash criterion 3: timeout overrides stripped, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts cut-heavy-emdash criterion 3: timeout override stripped, no expectation changed
```

### 9c774a9225fa601168f0df7cb8d8a43be2f50557

```text
Test-Change: .claude/hooks/tests/verify-on-demand.txt implementation/report.md criterion 7: deleted heavy emdash files lose their on-demand lines in the same diff
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.env.development implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.gitignore implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.indexability-intent.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.page-bindings.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/.page-map.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/astro.config.mjs implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/build-origin.cjs implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/csp-policy.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/.build-origin.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/.page-map.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/404.html implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/404.astro_astro_type_script_index_0_lang.BC5dnDeR.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/client.svelte.Dc2KktVu.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/motion-observer.BVPJ5otb.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/gtm.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/images/brand/favicon.svg implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/images/brand/logo.svg implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/index.html implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/locations/north-town.html implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/sitemap.xml implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/analytics-config.yaml implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/approved-redirect-map.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/composition-maps/custom/homepage.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/composition-maps/templates/locations.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/deploy-registry.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/deploy.yaml implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/package.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/page-map-writer.cjs implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/public/gtm.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/public/images/brand/favicon.svg implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/public/images/brand/logo.svg implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/site-url.cjs implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/sitemap-finalizer.cjs implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/Footer.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/Header.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/MobileNav.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/comp-hero.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/comp-section-body.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/analytics.public.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/locations/north-town.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/pages/home.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/shared/navigation.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/shared/site-chrome.json implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/layouts/BaseLayout.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/pages/404.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/pages/index.astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/pages/locations/[slug].astro implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/scripts/motion-observer.js implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/scripts/page-url.ts implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/styles/app.css implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/wrangler.jsonc implementation/report.md criterion 7: fixture read only by the deleted simple-banner and acceptance-labels boot suites, deleted with them
Test-Change: .claude/skills/dev-build-emdash/test/helpers/content-fixture.ts implementation/report.md criterion 7: test-only boot helper no surviving tracked test, product script or skill reads
Test-Change: .claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts implementation/report.md criterion 7: test-only boot helper no surviving tracked test, product script or skill reads
Test-Change: .claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts implementation/report.md criterion 7: test-only boot helper no surviving tracked test, product script or skill reads
Test-Change: .claude/skills/dev-build-emdash/test/helpers/offer-hub.ts implementation/report.md criterion 7: test-only boot helper no surviving tracked test, product script or skill reads
Test-Change: .claude/skills/dev-build-emdash/test/live/README.md implementation/report.md criterion 1: live real-deploy runner, not part of verify, deleted under the runner cut; L1 governs future first-time proofs
Test-Change: .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts implementation/report.md criterion 1: live real-deploy runner, not part of verify, deleted under the runner cut; L1 governs future first-time proofs
Test-Change: .claude/skills/dev-build-emdash/test/live/cache-proof-report.ts implementation/report.md criterion 1: live real-deploy runner, not part of verify, deleted under the runner cut; L1 governs future first-time proofs
Test-Change: .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts implementation/report.md criterion 1: live real-deploy runner, not part of verify, deleted under the runner cut; L1 governs future first-time proofs
Test-Change: .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts implementation/report.md criterion 1: live real-deploy runner, not part of verify, deleted under the runner cut; L1 governs future first-time proofs
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/BLOCK_RENDERER_MISSING/delete.txt implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_FILE_MISSING/delete.txt implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/LOSSY_MARKDOWN/files/src/data/pages/home.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/METADATA_IN_CONTENT/files/src/data/pages/home.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/REDIRECT_CHAIN/redirect-map.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/REDIRECT_DUPLICATE_SOURCE/redirect-map.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/REDIRECT_LOOP/redirect-map.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/ROLE_UNMAPPED/files/inputs/composition-maps/custom/bad.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/build-seed/SEED_OPTION_NOT_STRING/files/src/data/pages/home.json implementation/report.md criterion 7: negative fixture read only by the deleted build-seed conversion suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/import/ENTRY_ID_MISSING/files/src/emdash/entry-ids.json implementation/report.md criterion 7: negative fixture read only by the deleted booted import suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/import/IMPORT_BLOCKED/bogus.emdash implementation/report.md criterion 7: negative fixture read only by the deleted booted import suite
Test-Change: .claude/skills/dev-build-emdash/test/negative/import/TARGET_NOT_EMPTY/redirect.json implementation/report.md criterion 7: negative fixture read only by the deleted booted import suite
Test-Change: .claude/skills/dev-build-emdash/test/playwright.config.ts implementation/report.md criterion 1: playwright config of the deleted browser spec
Test-Change: .claude/skills/dev-build-emdash/test/preload/ssr-family-as-collection.ts implementation/report.md criterion 1: preload fixture read only by the deleted browser spec
```

## 2026-12-07 check.repair — routing before edits

Starting head: 9c774a9225fa601168f0df7cb8d8a43be2f50557. F2 and F3 are missing criterion-4 cases on the existing Bun runner and ordinary temporary fixture setup. B repairs those proofs with product code unchanged, adds no test file, and runs each whole affected test file, intact and with its causal plant in a fresh scratch worktree. F1 remains handed to A as a recorded classification. F4 extraction can retain per-case mechanical evidence now, but A must redo the classification and post-cut decision and finish the dependent report accounting. No external operation or paid call is needed.

### F2 repaired

Commit: `0b30e5a8c9` (`test(emdash): restore entry-ID conflict proof without a hub`). Added one case in the existing wired `test/add-offer.test.ts`, using its `scratchDir`, `codeOf` and cleanup helpers. The old proof was absent for the file guard, while the existing ENTRY_ID_CONFLICT mock exercised createDraftEntry. The new proof calls writeOfferEntryId with a different receipt ID and verifies ENTRY_ID_CONFLICT and byte-identical file content. Source: brief criterion 4, the deleted add-offer-publish entry-id conflict case, and the live add-offer-routes → applyOfferRoutes → writeOfferEntryId flow. Product code is unchanged.

Intact command: `bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer.test.ts`, preceded by the configured locked install. `check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f2-green-1796606740926-843653.log` — 15 pass, zero failures, new case 1.42 ms.

Plant: a fresh detached scratch worktree at the pre-repair head, plus the same whole test file, with only writeOfferEntryId's `if (existing !== undefined) { throw ... ENTRY_ID_CONFLICT ... }` guard removed. Same command, same 15 cases. `check repair-b-f2-plant: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f2-plant-1796606808990-934662.log` — 14 pass, only the new case fails because the conflicting write succeeds. Both logs read back with akrogon log. The scratch worktree and command-script temporary directory were removed in finally/context cleanup.

An earlier run `check-repair-b-f2-plant-1796606762557-878386.log` was empty because run-check did not forward heredoc stdin to python; it created no scratch worktree and is not proof. Retried using a temporary script file, producing the real plant result above. A shell rm-cleanup formulation was denied by the harness before execution, and the same cleanup was performed by Python's temporary-directory context instead.

### F3 repaired

Commit: `e391651632` (`test(emdash): prove successful import credential hygiene without a boot`). Added one case in the existing wired import-validators.test.ts. It drives the real import.ts CLI asynchronously with a port-0 target, verifies credential headers are sent, stubs only the external EmDash child responses through a temporary preload, reads the actual persisted import-receipt.json and checks both receipt and stdout/stderr for token and header-value absence. The preloader checks that the real wrapper passes the credentials in the child's environment. Product code is unchanged. No case was removed, skipped, filtered or widened. This closes brief criterion 4/design only-catchers item 3's missing successful receipt/output proof.

Current intact command: `bun test --isolate ./.claude/skills/dev-build-emdash/test/import-validators.test.ts`. `check repair-b-f3-final-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f3-final-green-1796606966367-1169634.log` — all 4 cases pass, 23 assertions, new case 222.28 ms. The earlier preliminary green had one additional success-output assertion that was removed before the plants and final green.

Two fresh detached scratch worktrees at 0b30e5a8c9 plus the same whole current test file, each installed under the configured lock and removed in finally:

- Receipt plant: replace CLI serialization `JSON.stringify(receipt, null, 2)` with `JSON.stringify({ ...receipt, token, headers }, null, 2)`. `check repair-b-f3-receipt-plant: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f3-receipt-plant-1796606922342-1111812.log`. Exactly the new case fails at the receipt's secret-exclusion assertion, with a successful CLI and real written receipt.
- Output plant: append token and headers to the existing import-success console.log. `check repair-b-f3-output-plant: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f3-output-plant-1796606926873-1117718.log`. Exactly the new case fails at stdout/stderr secret exclusion.

In both plants the old early-error secret case still passes, demonstrating the old proof's missing boundary. All four cases run in each plant, 3 pass and 1 fails. Logs read back with akrogon log. No real service, credential or browser is used, only named synthetic test credentials. The ordinary temporary fixture and preload are cleaned by the test.

### F4 mechanical evidence repaired; classification still handed to A

The preserved generator now retains each parsed case's file, title, milliseconds, lane and land-log line as case_timings, with a slow_cases list. fast_over_5s now tests individual case milliseconds against the operator's 5000 ms rule instead of a file total. No reviewed heavy/fast verdict or evidence was changed.

Re-ran a temporary copy of the updated generator on a fresh detached pre-cut 6d6d14c107 worktree, validated its output against that tree, and confirmed every existing model verdict/evidence is identical before replacing the pre-cut artifact with the enriched output. `check repair-b-f4-case-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f4-case-evidence-1796607021571-1252462.log` — 58 files validate, 603 timing rows retained. AC3 is explicitly 21.35 ms at source line 7090. run-gates is 6.11354 s as a file, but its cases are 2920.96 and 3192.58 ms, so slow_cases is empty and fast_over_5s is false. This is mechanical extraction of the named log, not a model-quality gate. The source worktree and all command/scratch directories were cleaned.

The post-cut artifact is intentionally not rewritten by B, because its per-case heavy judgments are the recorded choices A must redo. F4 remains open for corrected case attribution, the reproducible current nomination and dependent deleted/reduced-case accounting. It is not marked green by this extraction result.

### Repair trailers

```text
Test-Change: .claude/skills/dev-build-emdash/test/add-offer.test.ts brief.md criterion 4 and review-B.md F2: add the writeOfferEntryId conflicting-file no-write case replacing the deleted add-offer-publish catcher. No existing expectation changed.
Test-Change: .claude/skills/dev-build-emdash/test/import-validators.test.ts brief.md criterion 4, design.md only-catchers item 3 and review-B.md F3: add the successful CLI receipt/output token-and-header exclusion case with real import code and external child responses. No existing expectation changed.
```

### Final proof and handoff

Head: e3916516322fae52666fc1683efce89965b1ea6f. Starting review base remains b7a05dd315b7bc43bbf438f284f68a254d2379e9, prior reviewed head 9c774a9225fa601168f0df7cb8d8a43be2f50557. The repair diff contains only the two criterion-4 cases and their needed imports, in separate commits. No product file, wiring, helper, configuration or lockfile changed. Git worktree status and diff --check are clean. No repair scratch worktree remains registered.

Re-ran changed criterion proof C3 with `akrogon run-check --name repair-b-area-lanes -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run test:emdash-conversion && bun run test:emdash-conversion:serial'`. `check repair-b-area-lanes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-area-lanes-1796607053376-1280134.log`. Read back using akrogon log. No cases were skipped or filtered beyond the unchanged planned lane wiring. Earlier robot plants and wiring proof remain valid because their product/tests/inputs did not change. The two updated tests' green and causal plant evidence is current. No configured checks or merge_checks were run: this move is to check.fix with outstanding A items, not merge.

## Handed to A — remaining after B repairs

- F1 remains open: redo the recorded false heavy classification against the preserved 21.35 ms case row and actual code, restore the fast AC3 case, correct the source/report, and keep a current green run.
- F4 remains open for its recorded judgment: use the newly retained per-case timings and actual import/spawn call traces to correct case attribution, regenerate a reproducible current post-cut nomination, and finish the dependent deleted/reduced-case count/time report. The mechanical timing extraction is repaired, not a substitute for this choice.

F2 and F3 are repaired, with their two commits and green/red evidence above. Operator actions: none. No Nits retained. Requested next phase: check.fix, slot A.

Final lane results: 193 pass across 22 files and 143 pass across 9 files, both zero failures. Maximum case time 4034.39 ms, zero cases at least 5000 ms. New import case 248.05 ms and new file-conflict case 18.26 ms in this lane run.

## 2026-12-07 check.review re-check after A's repair

Verdict: **fix**, F4 accounting remains open. F1, F2 and F3 are repaired. No branch files edited or committed during this review.

Prior reviewed base/head: b7a05dd315b7bc43bbf438f284f68a254d2379e9 / 9c774a9225fa601168f0df7cb8d8a43be2f50557. B's handed-off repair head was e3916516322fae52666fc1683efce89965b1ea6f. Current base/head: cc5e416bf2a96ded1fd7b2559888bc9ea3f73729 / 4d52ebbd539dba56b9652517440e4fb1c6df9168. The repair report names the rebased B commits but leaves its earlier Refresh section on the old base, so B reconstructed the current anchors from Git and compared them directly.

`akrogon run-check --name review-b-repair-range -- git range-diff b7a05dd315b7bc43bbf438f284f68a254d2379e9..9c774a9225fa601168f0df7cb8d8a43be2f50557 cc5e416bf2a96ded1fd7b2559888bc9ea3f73729..4d52ebbd539dba56b9652517440e4fb1c6df9168` produced `check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-repair-range-1796608872393-2392330.log`. All four original commits are identical replays. Only the two B proof commits and AC3 restoration are added. B's two rebased test files match their pre-rebase contents exactly. Main's commits were not reviewed as repairs.

### F1 closed

Commit 4d52ebbd53 restores the exact original launch-preflight.test.ts content: no diff against the current base for that file. Its classification correction now weighs the actual case and source timing, withdrawing the false conversion claim. The restoration has its Test-Change trailer and a current green AC3 record. The unchanged launch-preflight doc still requires reporting review mode without editing deploy.yaml. No product documentation changed.

### F2 and F3 remain closed

Rebased commits a62ba5e919 and 8140ceb61c are byte-identical to B's 0b30e5a8c9 and e391651632 test changes. Their causal plant evidence remains applicable. There is no new test file, product change, altered expectation, filtered planned lane or new outside operation in this repair.

### F4 partly closed: reproducible post-cut artifact

The generator now produces the saved post-cut artifact itself and records its exclusions. B replayed a temporary copy against the current head, validated it, and compared the full generated JSON with the saved artifact: exact equality, 34 files and zero heavy hits. `check review-b-postcut-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-postcut-replay-1796609049175-2398457.log`. Both leaf artifacts were left untouched, and temporary directories were cleaned by context managers. The actual recorded shim/string exclusions agree with their source. The earlier stale-reference/reproducibility failure is resolved.

### F4 still Fix: the new deletion totals omit real cuts and include a surviving test

Affected files are leaf artifacts `implementation/nominate-heavy.ts` (parseLog, parseBunLog and counts, particularly lines 445–448), heavy-cases.json, counts.json and the new report repair section.

Real source: the nominated first-leg land log, the real removed test bodies in the reviewed cut, and current surviving tests. The new counts implementation uses absence from the two area-lane logs to skip a surviving file entirely. That is not evidence that no cases were removed from it. Both add-offer-publish and end-offer survive but lost large test sections in this leaf. For example, the nomination records `entry id > a changed id is ENTRY_ID_CONFLICT and writes nothing` in add-offer-publish at land-log line 11725, 1.81 ms. Its body was deleted, yet counts.json excludes the whole file under unwired_surviving_files and includes none of its removed cases in either deleted_files or reduced_files. The three surviving on-demand files' current wiring is correctly unchanged, but their removed cases must still count under criterion 8. This does not ask to change their wiring.

The report also says first-boot lost seven cases. Its seventh alleged deletion, `criteria 2 and 6: every route has the documented method, path, body and headers`, is still present in unit/emdash-api.test.ts:87. It is an API case wrongly attached to the latest first-boot file header while parsing interleaved parallel output. counts.json calls it a deletion from first-boot because that misplaced before-row cannot match the API file's after-row. The source binding is wrong in the pre-cut nomination too. Per-case evidence must identify the actual test file, not just whichever file header printed last.

Kept audit: `check review-b-counts-audit: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-counts-audit-1796609013774-2397190.log`. It reads the saved nomination/counts and actual current files, prints both contradictions, then fails the function check that a still-present API case must not be listed as deleted. This is a leaf-caused red criterion proof, not an unrelated configured-check red. No retry or known-red cover applies.

Consequence today: the report's claimed 186 deleted cases / 1759 s, per-file reductions and source citations are not the complete or accurate accounting criterion 8 requires. This is an unresolved part of F4 with new concrete evidence from the repair's added counts path. It is not a request to revisit the cut's unrelated keep decisions. The new round2 conversion also divides millisecond inputs into seconds while writing fields named *_ms and printing "ms", so the corrected accounting must keep units consistent.

Required repair: bind every retained source timing row to its actual owning test, reconcile every deleted case in surviving files including on-demand files using the already existing runner/logs/source, and regenerate both the count artifact and its report numbers with explicit units. Search the complete attribution/omission mechanism rather than dropping this one API title or special-casing one file. Preserve the accepted product/test diff. No new test, product change, live action, or proof machinery is requested.

### Verification read

Re-read the skill and references, brief/design/plan/report. Read the updated generator, both artifacts, counts and repair diff only. Both saved artifact validations pass in check-run-1796608693623-2351171.log. The recorded lane logs show 194 light and 143 serial cases pass, and the standalone AC3 log executes one non-filtered-in case successfully. The registry's completed receipt 0dd0355f-5265-4ebc-b0f1-f864f6b30f29 is green on the exact current head, setup 0 and cheap 0, with check-cheap-1796608795220-2362238.log read back. No reason to repeat configured checks.

The ad-hoc check-run-1796608599273-2249001.log is a failed command formulation (`env: wiring pins: No such file`), superseded by check-run-1796608738673-2356436.log's actual ownership/serial pins and hook typecheck. check-run-1796608693447-2252720.log's broad hooks run ended by SIGTERM and is incomplete evidence, not used as a passing criterion proof. Neither is the configured cheap receipt.

No AREA.md changed. No lesson edit, paid model call or external covered operation appears in the repair. All newly cited run-check logs read back through akrogon log. No Nits retained and no operator action required.

### Repair Test-Change trailers reviewed

The earlier original-range trailer list remains applicable to the identical replayed commits. The added repair trailers below cover all three added repair test changes and cite the actual corrected criterion/finding.

```text
Test-Change: .claude/skills/dev-build-emdash/test/add-offer.test.ts brief.md criterion 4 and review-B.md F2: add the writeOfferEntryId conflicting-file no-write case replacing the deleted add-offer-publish catcher. No existing expectation changed.
Test-Change: .claude/skills/dev-build-emdash/test/import-validators.test.ts brief.md criterion 4, design.md only-catchers item 3 and review-B.md F3: add the successful CLI receipt/output token-and-header exclusion case with real import code and external child responses. No existing expectation changed.
Test-Change: .claude/skills/dev-build-emdash/test/launch-preflight.test.ts review-B.md F1: the AC3 complete case was wrongly deleted under a conversion classification; it never ran write-profile and cost 21.35 ms in the land log (check-verify-1796593982300-3904682.log line 7090). Restored verbatim from the nomination tree. No existing expectation changed.
```

### Routing for this reviewed head

F4's remaining accounting/source-binding correction is B-owned mechanical proof repair, with product code unchanged and existing runner/source captures sufficient. The earlier model-choice handoff is settled. Request check.repair with verdict fix. Latest Handed to A: none.

Current-head lane confirmation: because the repair report supplied plain lane captures without their exact current run-check receipt, B supplied the missing kept observation. `akrogon run-check --name review-b-current-area-lanes -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run test:emdash-conversion && bun run test:emdash-conversion:serial'` produced `check review-b-current-area-lanes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-current-area-lanes-1796609075524-2399207.log`. Read back with akrogon log: 194 light plus 143 serial cases pass, zero failures, maximum 4003.43 ms, no case at least 5000 ms. Thus the product/test repairs and the current C3 observation pass. Only F4's case attribution/accounting remains blocking. Git worktree remains clean.

## 2026-12-07 check.repair — F4 accounting, routing before edits

Head/base: 4d52ebbd539dba56b9652517440e4fb1c6df9168 / cc5e416bf2a96ded1fd7b2559888bc9ea3f73729. Only the remaining mechanical proof correction F4 is open. It is B-owned: generator/artifacts/report corrections on existing source/log inputs, no product or test changes, no live or paid operation, and no new proof machinery. No Handed to A or operator action remains.

Why the earlier repair missed: it retained case rows but parsed the repeated fail row in Bun's final failure summary as a new case after the last first-boot header. The new counts then compared that false first-boot row against current API-file output, inventing a deletion. A whole-source sweep found one such misattributed row among all 603 recorded timing rows, zero ambiguous static titles, and five dynamic titles that need their defining expressions read (end-offer test.each, upgrade template literals, launch-recovery string composition). `check repair-b-f4-source-sweep: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f4-source-sweep-1796609252162-2414534.log`. The literal land-log trace shows the alleged seventh deletion at its final summary, not a second actual API execution. The repair removes the summary-reading mechanism, not this title.

The other repeated cause is treating absent lane captures as evidence of no deleted cases in surviving on-demand files. The existing recorded three-file run supplies their current cases, so the complete accounting can include those files without altering their wiring or adding tests. The known red-before audit is check-review-b-counts-audit-1796609013774-2397190.log. It will be repeated after regenerating the corrected accounting, with the same outcome checks.

## 2026-12-07 check.repair — F4 closed

Head/base remain 4d52ebbd539dba56b9652517440e4fb1c6df9168 / cc5e416bf2a96ded1fd7b2559888bc9ea3f73729. This is a proof-command/artifact correction with no branch-file change and therefore no commit or Test-Change trailer. F1, F2 and F3 remain closed on the already reviewed commits. Product code, suite cases, fixtures, helpers, dependencies and wiring are unchanged in this pass.

F4 source and correction: brief criteria 1 and 8 require actual per-case source attribution and complete removed-case accounting. The real land output repeats the failed API case after `1 tests failed:` at lines 30500–30501. The genuine execution is at line 30308 in unit/emdash-api, where its source still exists at :87. The parser now ends case collection for that lane's failure summary, instead of treating summary output as another execution under first-boot. The earlier repair missed this because it retained timed rows without distinguishing execution output from the runner's recap. This is not a special-case exclusion of an API title.

The complete source search found the one summary duplicate among the old 603 timed rows and seven real executions with no displayed duration, all in end-offer. One is the deleted gone-mode sitemap case, six are kept parseEndTarget parameter cases. Both Bun log readers now accept the runner's absent-duration form, recording zero at its display precision. The updated sweep finds 609 unique correctly attributed executions, 280 light and 329 serial, exactly their source run counts. Every source line is traced to its lane/file header and title. Static ownership and all five dynamic title definitions were read in the prior source sweep; the new optional-duration rows were traced through the same end-offer declarations. No ambiguous ownership remains.

The other missed mechanism was treating a surviving file absent from the area-lane capture as unaccounted rather than supplying its actual existing-runner observation. Counts now require a current header for every surviving file, and the complete unfiltered on-demand capture supplies add-offer-publish, end-offer and launch-sequence. This captures the previously omitted deletions without changing wiring. Within each file, test-name multiset comparison preserves repeated parameterized executions while allowing the three publish refusal cases to lose their removed describe wrapper. Playwright's three already-recorded runner cases supply their separate before rows. A single milliseconds unit is used throughout the JSON and console, with report conversion to seconds. No timing is inferred for the unmeasured live runners.

Old and new values: 186 claimed deleted cases / about 1759 reported seconds, with seconds stored in fields labelled milliseconds, becomes 227 removed cases / 1839664.85 milliseconds (1839.66485 seconds). First-boot is 59 real before cases, six removals, 53 after, rather than a false 60/seven/53. The missing on-demand reductions are publish 20→3 (17 removed) and end-offer 44→22 (22 removed). The three Playwright removals are counted separately from their 47-second runner wall. Whole-file deletions total 162 cases; reduced-file deletions total 65. Before 612 executions minus 227 removed plus nine new replacements equals 394 current cases. Runner walls and case sums are reported separately, with no double count.

Kept evidence, all under implementation/ and read back with akrogon log:

- E1 source sweep: `check repair-b-f4-source-sweep: 0 implementation/check-repair-b-f4-source-sweep-1796609252162-2414534.log` and final accounting sweep `check repair-b-f4-accounting-sweep: 0 implementation/check-repair-b-f4-accounting-sweep-1796609924059-2700932.log`.
- E2 unchanged audit red before: `check repair-b-f4-before: 1 implementation/check-repair-b-f4-before-1796609855667-2539553.log`. All three checks fail: API case falsely deleted, on-demand deletion absent, milliseconds disagree with source.
- E3 generation and validation: `check repair-b-f4-nominations: 0 implementation/check-repair-b-f4-nominations-1796609857655-2449768.log`; `check repair-b-f4-counts: 0 implementation/check-repair-b-f4-counts-1796609866979-2696870.log`. Final replay `check repair-b-f4-final-replay: 0 implementation/check-repair-b-f4-final-replay-1796610067731-2705581.log` regenerates both nominations in fresh/current trees, validates paths and all evidence, and compares saved data with generated output. Counts inputs and values are unchanged by that replay.
- E4 same audit green after: `check repair-b-f4-after: 0 implementation/check-repair-b-f4-after-1796609874305-2698996.log`, all three checks true. No check, source case or accepted outcome was dropped or widened.
- E5 deliberate break: `check repair-b-f4-plant: 1 implementation/check-repair-b-f4-plant-1796609904333-2700167.log`. A scratch copy of the corrected generator re-enables summary parsing and runs the same pre/post/count commands and the same three outcome checks. Only the API-not-deleted check fails, with 228 invented deletions rather than 227. The unchanged product has no behavior repair to plant here; the broken mechanism is the proof generator's accounting. Scratch directories and worktrees are removed in finally/context cleanup on both outcomes.
- E6 missing current on-demand observation: `check repair-b-f4-on-demand: 0 implementation/check-repair-b-f4-on-demand-1796609537956-2439413.log`, 57 pass, zero failures, 226 assertions, 2.56 s, maximum 965.85 ms. Exact setup and three-file unfiltered Bun command are in report.md. The already accepted current-head lane capture remains valid because no inputs changed: check-review-b-current-area-lanes-1796609075524-2399207.log, 337 pass, zero failures, maximum 4003.43 ms. Combined, 394 pass in all 34 surviving files.

The report is rewritten to the current accepted state, with corrected reduced-file counts/seconds, separately measured runner walls, all nine replacement outcomes and causal evidence, retained mock timings, commit scopes and final receipt. No new tests, live actions, paid calls or proof machinery were introduced. No AREA.md or lesson change. No Nits retained, Handed to A items or operator actions.

Verification: `akrogon verify` on unchanged committed HEAD returned `reuse receipt 0dd0355f-5265-4ebc-b0f1-f864f6b30f29 tree=700808ad2d3a2f1c27fa0a18958b0ad5566315be`, exit 0. The exact-head receipt has setup 0 and cheap 0, already read in the prior review. No merge_checks run by this seat. Worktree clean. Verdict: ready. Request merge as slot B.
