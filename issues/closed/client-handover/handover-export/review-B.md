# Review B: handover-export

Date: 2026-11-12
Phase: check.review (initial, blind)
Base: `90c634004ca5a566df3af2cce4735128f874cff7`
Reviewed head: `e8cad1a170b90cc644aeea6dd643ff5638b7fec9`
Verdict: **fix**

## Fixes

### F1 — P2: The exported deploy command retains an unresolved SITE placeholder

Location: `.claude/skills/admin-client-handover/scripts/libraries/review.ts:107-110`.

Real source: the shipped `kit/deploy-guide.md` uses `{{site}}` in both its heading and its deploy command. `renderDeploy` replaces only the first occurrence. The actual criterion-8 package at `/tmp/handover-c8-hrea/clone/.temp/client-handover/c9e1e3417-2026-11-12-20-58-24Z/source.zip`, extracted by implementation into `/tmp/handover-c8-hrea/extract`, contains `SITE={{site}} bun run build`.

Consequence today: a client following the generated deploy steps passes an invalid production URL to the Astro build. The heading having the right URL does not repair the command. This misses criterion 6's SITE/build-guide outcome and plan D14.

Evidence: corrected review proof below prints `REAL_PACKAGE_DEPLOY_COMMAND SITE={{site}} bun run build`. The existing clean-package test checks only that the URL occurs somewhere in the guide, so it misses this defect. Render every occurrence of each template fact and exercise the generated command's SITE value.

### F2 — P2: Ownership cannot enter or survive the inventory

Locations: `scripts/libraries/scan.ts:9-16`, `scripts/libraries/review.ts:25-30,124-127`, relative to the new skill.

Real source: the skill's gate explicitly asks for each inventory row's owner and action. However, answers accept only a string action per row, `Row` has no owner field, and neither inventory rendering nor persisted metadata carries ownership. An owner field is rejected as an unknown top-level answer key, and a row object is rejected as a non-string action.

Consequence today: the operator cannot record which agency/client account must own or transfer a service. The real Stopsol package's INVENTORY.md has actions but no ownership. This directly misses criterion 6, the binding per-row ownership decision, and D14's owner/action inventory facts. D7 also omitted the required owner input and must be reconciled with the existing brief/design requirement.

Evidence: corrected proof prints `REAL_PACKAGE_OWNER_FIELD false`; parser/types/rendering establish the missing data path. The existing test checks row keys but never ownership. Carry the gate's ownership answer into the final review and INVENTORY.md with its action.

### F3 — P2: Agent-edit review prints only hunk coordinates

Locations: `scripts/libraries/compare.ts:19-22` and `scripts/libraries/review.ts:167-171`.

Real source: every current kit-built export needs agent edits to astro.config.mjs to remove dropped helper imports. The implementation's real Stopsol run made those edits. `diffHunks` retains only lines starting `@@` as its hunks, and `printReview` prints only that collection.

Consequence today: the operator sees line ranges but cannot inspect the added/removed code before authorizing write. The design explicitly relies on that review because edits inside scan-named files are not distinguished by the compare. This misses criterion 5's diff-hunk review and the final binding change-list correction.

Evidence: corrected proof diffs the real run's base/work config, confirms changed lines exist, and prints a review consisting of the filename and `@@` coordinates without any changed lines. The existing `toContain('@@')` assertion passes this incomplete review. Preserve and display the complete unified hunks, including changed content.

### F4 — P1: Preview never inspects the built Astro pages for media and services

Locations: `scripts/run-client-handover.ts:153-157`, `scripts/libraries/inventory.ts:129-159,278-285`.

Real source: supported Astro pages/components generate HTML from .astro files. The existing producer template `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` documents and implements absolute remote image inputs. Preview drops tracked dist, never builds an original tree, and runs its parser on work/ where it examines only .html files and src/data literals. CSS request collection and `collectRequests` are not used by preview.

Consequence today: a remote image/video rendered by an Astro component, a CSS media URL, or an external script visible only in built HTML is missing from the gate's media/service inventory. Its size is not printed, and normal answers derived from that inventory cannot approve its localization. This misses criterion 1's built-HTML media outcome and the binding built HTML/CSS discovery requirement, plan D8. The fixture stores its page as source .html, so its green run does not exercise Astro's normal output boundary.

Evidence: corrected proof traces a remote-image .astro input plus built index.html through the real materializeWork/collectMediaSeeds calls: `ASTRO_MEDIA_SEED_COUNT 0 ARCHIVED_DIST_EXISTS false`. This is grounded in the existing producer's supported remote-image input, not an invented filename-only concern. Inspect the original built output at served routes for requests/media while retaining the explicitly planned src/data/prefix parsing.

### F5 — P2: CSP contribution records are removed before inventory reads them

Locations: `scripts/run-client-handover.ts:153-156`, `scripts/libraries/archive.ts:12-15`, `scripts/libraries/inventory.ts:252-260`.

Real source: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` emits csp-policy.json with contribution records (including producer/source provenance). The exporter drops that file during materializeWork, then collectRecords looks for it only in work/. That branch is unreachable in normal preview.

Consequence today: the preview cannot name csp-policy.json as a service row's source record. A duplicate token in public/_headers may produce an origin-only row but loses contribution provenance, and contributions absent there disappear completely. This breaks the binding record-derived inventory contract and D6's explicit csp-policy.json source. Criterion 1 requires rows with source records.

Evidence: corrected proof supplies a contribution-shaped archived policy, runs the actual materialization and record collector, and prints `CSP_CONTRIBUTION_SERVICE_ROW false`. The fixture policy has an empty directives list and asserts no contribution, so it does not catch the missing path. Read this record from the recorded archive before dropping it from exported source.

### F6 — P1: CSP staging changes served routes and can miss a newly blocked request

Location: `scripts/libraries/csp-edit.ts:54-69`.

Criterion scenario: criterion 3 requires a newly blocked remaining request to appear when its needed origin is removed. For a built page dist/kontakt/index.html with a /kontakt/* CSP block, staging copies it as stage/dist/kontakt/index.html while moving _headers to stage/_headers. The shared collector therefore evaluates /dist/kontakt/ instead of /kontakt/. The route-specific policy no longer matches. Root-relative request resolution is also displaced for relative URLs, and source/public HTML/CSS is mixed into the built input.

Consequence today: apply can print no new CSP findings for a request the shipped route's policy blocks. This misses criterion 3 and D10's requirement to assemble policies at the original built routes exactly like the shared checkBuilt contract.

Evidence: corrected proof uses the required disconnected-placeholder form request under /kontakt/* with its form-action origin removed. Calling the shared assembly on the actual dist root yields one finding, while stageCheckDir plus checkBuilt yields zero: `ROUTE_CSP_FINDINGS_DIRECT 1 STAGED 0`. Read the built dist tree directly, or stage its contents at the same relative paths, with no source-tree substitutes. Cover the route-specific variant at the CLI/build boundary.

## Verification evidence

Read brief.md, design.md, plan.md, implementation/report.md, the full changed implementation/test files, affected command/skill docs, the CSP evaluator and its CLI assembly, forms schema, deployment schema, and the current policy/image producers. No peer review was read. No AREA.md changed, so the changed-area path listing rule has no applicable file. The new documented handover behavior is covered by F1-F6; command registrations and the unchanged command-table contract are consistent.

Kept implementation evidence read through `akrogon log`:

- `implementation/check-criteria-1to7-1794517030944-1129464.log`: 5 pass, 0 fail, 110 assertions, command `bun test ./.claude/hooks/tests/client-handover.test.ts`. Running the whole file includes every planned filtered criterion case without skipping/filtering any. No test/helper/fixture content changed after this run: the final e8cad1a170 commit is empty and adds only a citation in its message.
- `implementation/check-c8-package-build-1794517113639-1134822.log`: the real extracted Stopsol source built 34 routes with SITE set. The actual package/extraction still exists and was inspected. This proves the standalone build, but not that its generated guide command is usable.
- `implementation/check-cheap-1794517141874-1135197.log`: recorded configured cheap suite. Implementation reports `akrogon verify` green on 5ff3ab63c0, whose tree equals the reviewed head. No configured check was rerun because the tree is unchanged and specific concerns were checked narrowly.

Additional review evidence:

- `check b-boundary-review: 1 implementation/check-b-boundary-review-1794517348098-1158827.log`.
- `check b-boundary-review-corrected: 0 implementation/check-b-boundary-review-corrected-1794517358091-1159107.log`.

Both logs were read back with akrogon log. The first diagnostic already reproduced F1-F6 but ended on my incorrect assertion about the fixture build script's path.dirname/new URL calculation. The corrected diagnostic confirms that the fixture DOES build into site/dist, and all six defect observations pass. That reviewer assertion was not a product/test regression or a configured check failure. No finding is made about the fixture's output path. The setup command ran under the printed install lock before the first dependency-using diagnostic. Temporary diagnostic fixtures/scripts were removed after recording this evidence. These diagnostic passes assert observed defects, not that the product is correct.

No paid/model or credentialed live operations were launched. No grants/count lines or operator actions apply. Required env_names is empty. No proof process was abandoned, killed, or left without its check line.

## Test-Change trailers in base..HEAD

1. `c176444e996b2d44f4b35bf323a0919e2c4ad0c9`:
   `Test-Change: .claude/hooks/tests/client-handover.test.ts corrected mechanism, same cases: spawnSync blocked the bun test event loop so the fixture's Bun.serve could never answer the child CLI (verified: child fetch TimeoutError under spawnSync, completes under async spawn); assertions and deliberate breaks unchanged.`
   Accepted: the fixture's local HTTP server must serve the CLI's downloads for criteria 1/4; asynchronous child execution fixes the real test-runner deadlock without weakening assertions.
2. `16aae6b86e375b851899153dcff48fea0dc7281a`:
   `Test-Change: .claude/hooks/tests/client-handover.test.ts two corrections, same criteria: (1) added <video src> for /video/big.mp4 to fixture index.html — preview asserts the URL but no committed fixture file carried it, so no implementation could list it; (2) renamed a const that shadowed the file-scope write() helper (TDZ ReferenceError killed the test before apply ran).`
   Accepted: criteria 1/4 need a reachable over-25-MiB media input, and the original fixture never referenced its existing big.mp4 endpoint. The local-variable rename fixes a real runtime error. Assertions remain.
3. `5ff3ab63c06d014de1af0f7e1681448f0d067bc5`:
   `Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts added 'admin-client-handover' to the unpinned-name list (registration step); no existing expectation changed`
   Accepted: plan D15 and the binding skill-shape decision explicitly require this pin registration.
4. `e8cad1a170b90cc644aeea6dd643ff5638b7fec9`:
   `Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by scan-context-loading.ts for the new skill registration; generated file, no test expectation changed`
   Accepted source: the binding registration decision and planned context-coverage generation. This is an empty citation commit; the generated row itself landed in 5ff3ab63c0. It adds no new test content requiring another run.

The initial new test file in 4a605a5b4b has no old-test trailer obligation. The existing-test changes above match the installed src/test-files.ts rule. No planned test or runner was disabled, skipped, or removed. The missing behavioral assertions are described with the corresponding concrete Fixes above, not as separate generic coverage findings.

## Nits and operator actions

None. No reusable Nit is held and no lesson write is required.

## Phase result

Ran `akrogon phase handover-export check.repair --slot B --verdict fix`.
Actual result: `moved check.repair`.

## check.repair — 2026-11-12, slot B

Repair start: `e8cad1a170b90cc644aeea6dd643ff5638b7fec9`.
Handed-off head: `68e6c8ecc6`.
Base unchanged: `90c634004ca5a566df3af2cce4735128f874cff7`.
Read both initial reviews, brief/design/plan/report and skill references again. No locked design was changed.

### Repaired

| Finding | Reproduction commit | Repair commit | Result |
|---|---|---|---|
| B F1 | 1a1eeca3ca | f361f4ce95 | All occurrences of the deploy-template facts are filled; the actual SITE build command is checked. |
| B F3 | 9b3aa38e9d | 950d5c26e1 | The review retains complete unified hunks, including changed and context lines. |
| B F5 | 9fa951d37e | 057af6588c | Inventory reads csp-policy.json from the recorded archive while it remains excluded from work/source.zip. |
| B F2 / A Fix 3 | 54d666266e | 0c01d44d77 | Validated owners map carries agency/client/unknown ownership into the review, DEPLOY.md inventory and INVENTORY.md; omitted owners are explicitly unknown. |
| A Fix 1 | f24f3211d7 | 9a06ca9781 | A remove decision with no canonical footer literal is explicitly unresolved in the change list and export report, without adding a write refusal. |
| A Fix 2 | docs/command fix, no test change | 68e6c8ecc6 | SKILL.md documents every answers key, owner/action enums, expanded media includes/prefix rewrites, and footer/extraTerms behavior. |

Each behavior reproduction was shown red and committed before its product repair. Only those five reproduction tests were added. No prior assertion, helper, fixture, runner or expected value was changed. Each changed-old-test commit has its own final Test-Change trailer citing the finding's real source/criterion.

The owner repair fulfills an already locked requirement rather than changing it. Before that repair I appended the single dated implementation note in plan.md identifying criterion 6 and the binding ownership/gate decision that D7 omitted. No other plan text or design.md changed.

A Fix 1's literal claim that the previous code printed `footer credit removed` was not present in the reviewed implementation. The confirmed defect was the absence of any unresolved signal for a requested removal with no known literal. The chosen repair is the explicit unresolved-review option A named. The script cannot certify an arbitrary footer edit from an unrelated extraTerms entry. The skill now tells the agent to supply the actual literal and review the removal.

A Fix 2 before/after evidence: previously the skill only said `Answers land in the --answers JSON file the agent writes`; its committed replacement includes the complete JSON example and key meanings alongside that sentence. No prose-format test was added.

### Red/green evidence

All paths below are relative to this leaf and were read back with `akrogon log`.

- `check b-f1-red: 1 implementation/check-b-f1-red-1794517619523-1177428.log` → `check b-f1-green: 0 implementation/check-b-f1-green-1794517629936-1178729.log`.
- `check b-f3-red: 1 implementation/check-b-f3-red-1794517648479-1179397.log` → `check b-f3-green: 0 implementation/check-b-f3-green-1794517662450-1179866.log`.
- `check b-f5-red: 1 implementation/check-b-f5-red-1794517685425-1181142.log` → `check b-f5-green: 0 implementation/check-b-f5-green-1794517701800-1181624.log`.
- `check b-f2-red: 1 implementation/check-b-f2-red-1794517746372-1182796.log` → `check b-f2-green: 0 implementation/check-b-f2-green-1794517777220-1184508.log`.
- `check b-a1-red: 1 implementation/check-b-a1-red-1794517804888-1185534.log` → `check b-a1-green: 0 implementation/check-b-a1-green-1794517824816-1186573.log`.

The green commands included the corresponding planned proof B did not write: clean-package for F1/F2/F3/A Fix 1, preview-reports for F5, and residue/unlisted for F3/A Fix 1. Final planned proof reruns on the committed head:

- `check b-repair-criteria: 0 implementation/check-b-repair-criteria-1794517883307-1188087.log`: `bun test ./.claude/hooks/tests/client-handover.test.ts`, **10 pass, 0 fail, 130 assertions**, includes every original criterion case plus all five reproductions.
- `check b-repair-types: 0 implementation/check-b-repair-types-1794517885289-1188091.log`: `bun run skills:typecheck && bun run hooks:typecheck`, both green.
- `check b-repair-c8: 0 implementation/check-b-repair-c8-1794517951323-1190757.log`: fresh scratch clone of Stopsol, checkout c9e1e3417, current CLI preview/apply/write on website, extract source.zip, `bun install --frozen-lockfile`, `SITE=https://stopsol.rs bun run build`, **34 pages built**. The repaired guide contains `SITE=https://stopsol.rs bun run build`. The consumer clone's final git status was clean.

Criterion-8 replay used the six already reviewed agent edits from the implementation's successful real run (astro config, Analytics, InquiryForm, schema-graph, forms utility and wrangler config) and its recorded answers, with per-row ownership explicitly unknown. No new provider action or credential was needed. Original generated package path: `$TMPDIR/handover-repair-c8.g95cyu/clone/.temp/client-handover/c9e1e3417-2026-11-12-21-12-29Z`. The durable package and export report are retained under `implementation/repair-c8-package/`. The replay's clone, extracted dependencies and temporary script were removed, including cleanup on failure. The original implementation scratch was read only.

Setup ran under the configured install lock before dependency-using checks. No unexpected failing check, abandoned capture, killed process, paid/model launch, credentialed live action or grant/count obligation occurred. Public npm install and fixture localhost media requests retain the existing plan scope. No operator action is open. No configured full verify or merge_checks were run on this check.fix route. Git diff --check passed and the code worktree is clean.

### Handed to A

- **B F4**: required correction of the existing criterion-1 proof fixture/input, plus its missing built-only case. In `SITE_FILES['site/scripts/build.mjs']`, the only content copied into dist is public/. The asserted hero/video and script/form requests are in src/pages/*.html, so they never exist in the built output. The current preview proof passes by scanning those unbuilt sources. Correcting preview to inspect the actual original build immediately exposes that wrong fixture expectation. The skill reserves correction of an existing test expectation/fixture to A. Use the existing `bun test` runner, `buildFixture`, `runScript` and its dependency-free build helper to emit the criterion's HTML/CSS requests, retain the original results, and add the built-only media/service case. Then repair preview's discovery to use the original built requests, with the already planned placeholder preview base URL and separate src/data/prefix parsing. No new machinery or live action is needed.
- **B F6**: required correction of the existing criterion-3 proof fixture/input and missing route-policy case, on the same existing tools. The existing CSP deliberate-break test asserts against a source form that its fixture never emits into dist. Correctly using dist at served paths would make that proof fail for the fixture defect, so A must correct that existing input rather than B preserving a source-tree fallback. Use `buildFixture`, its build helper and `runScript` to render the form at its served route and add the criterion-3 needed-origin-removal variant under a matching route-specific _headers block. Then repair CSP checking/requested-origin collection to use the actual dist tree without a dist/ prefix or source/public substitutes. The original review's direct-one/staged-zero diagnostic remains the product defect evidence.

F4/F6 are proven product defects, not missing machinery stops. They remain open because their existing planned proofs need the A-only correction above, and B repairs require an independent planned proof to pass. Their product code was left unchanged. The new five reproduction tests and final green suite do not claim those missing built-output cases are covered.

### Repair phase result

Ran `akrogon phase handover-export check.fix --slot B`.
Actual result: `moved check.fix`.

## Re-check after check.fix — 2026-11-12, slot B

Verdict: **ready**.
Prior reviewed base/head: `90c634004ca5a566df3af2cce4735128f874cff7` / `e8cad1a170b90cc644aeea6dd643ff5638b7fec9`.
Prior B repair handoff: `68e6c8ecc65fa7923585c390127b42f1ca7f1b01`.
Reviewed head: `0a740b650bd6fc3a7216aaa790603b26d2cbf22a`.
Actual handed-off base: `efe7cff4b16b181840f9694003d0dabf4d7e94e4`.

### Rebase and scope

Computed the required range-diff using the report's prior reviewed base/head and its recorded new base/head:

`git range-diff 90c634004ca5a566df3af2cce4735128f874cff7..e8cad1a170b90cc644aeea6dd643ff5638b7fec9 08ef531a5e93d8b48025f33676bbd8b40a24b278..0a740b650bd6fc3a7216aaa790603b26d2cbf22a`

`check b-recheck-range: 0 implementation/check-b-recheck-range-1794518632686-1243585.log`.

The report's final base label retained the pre-second-refresh 08ef531a5e. The actual merge-base is efe7cff4b1; the added main commit efe7cff4b1 contains issue artifacts and is excluded from the repair review. Original seven implementation/planning commits match with `=`; no conflict resolution changed their patches.

Also compared the complete previously reviewed/repaired branch against the actual final base:

`git range-diff 90c634004ca5a566df3af2cce4735128f874cff7..68e6c8ecc65fa7923585c390127b42f1ca7f1b01 efe7cff4b16b181840f9694003d0dabf4d7e94e4..0a740b650bd6fc3a7216aaa790603b26d2cbf22a`

`check b-recheck-repaired-range: 0 implementation/check-b-recheck-repaired-range-1794518752510-1247355.log`.

All eighteen prior commits match with `=`. The only additional repairs are a58be448df, afdb606b3f, 5ee167a6c9 and 0a740b650b. Reviewed these patches and the affected live CSP/collector contracts, test inputs, skill instructions and command reference. No AREA.md changed. No other documented behavior changed; the preview-build behavior is now stated in SKILL.md.

### Earlier findings

- **F1 resolved**: template facts use replaceAll; generated real-package build command has the answered SITE.
- **F2 / A Fix 3 resolved**: the validated ownership answers reach review and generated inventory. This patch survived both rebases unchanged.
- **F3 resolved**: complete agent-edit hunks, including removed/added lines, remain in the review output.
- **F4 resolved**: preview materializes the environment-free original tree, builds it with the already planned placeholder SITE, then collects media and external origins from its actual dist. Built HTML data-src and src/data URL/prefix parsing remain separate. The corrected fixture emits pages into dist, and the built-only image case fails on the pre-repair product and passes on the reviewed head.
- **F5 resolved**: the contribution record is read from archive before export drops it; the CLI provenance reproduction remains green.
- **F6 resolved**: the staging helper and source-tree substitution are removed. Both original/clean policy assembly and provisional requested-origin collection read the actual dist roots. The route-specific needed-origin-removal case now produces the CSP finding at the served route.
- **A Fix 1 resolved**: a footer remove decision with no canonical literal remains explicitly unresolved in the review/report; it never silently certifies removal.
- **A Fix 2 resolved**: the answers schema, ownership, media prefix expansion and extra scan literals remain documented.

No new blocking defect was found in the repair. No reusable Nit is held, so no lesson write is required. No operator action is open.

### Test-Change judgment

New trailer in a58be448df:

`Test-Change: .claude/hooks/tests/client-handover.test.ts review-B.md F4/F6: build.mjs copied only public/ so src/pages never reached dist, hiding F4 (preview scanning sources, not the build) and F6 (staged dir evaluated /dist/kontakt/ not /kontakt/); added the built-only discovery and route-policy cases both findings require.`

Accepted against F4/F6, criteria 1/3 and the existing fixture's actual output boundary. Emitting source pages corrects the proof rather than weakening it. Moving the BBBB form to /kontakt/ supplies the route-policy case and retains both disconnected forms: the old count of two placeholders in index is replaced by one in index and one in kontakt, with both original IDs excluded. The added media/include/drop expectations follow the newly rendered page. Tightening the old CSP regex is correct: `CSP finding` also matched `new CSP findings: none`; the replacement requires a positive count and a blocked-request detail.

The five prior B reproduction trailers now map to bc36fa7e22, 09e05b8ce8, d6332fe0e0, 652a4bc11d and 5044277ea0. Their cited sources and judgments above remain valid because range-diff confirms identical patches. Original implementation trailers likewise retain the initial review's judgments under their rebased SHAs. No planned test, runner or case was skipped, filtered out of the final run, disabled or deleted. No proof command was replaced.

### Verification evidence

Read all cited logs through akrogon log.

- `check a-f46-red: 1 implementation/check-a-f46-red-1794518325204-1212642.log` contains only a test-file syntax error and is **not** defect reproduction evidence.
- `check a-f46-red-head: 1 implementation/check-a-f46-red-head-1794518604856-1241539.log` contains a missing js-yaml diagnostic in the isolated pre-fix checkout and is likewise **not** defect reproduction evidence.
- `check a-f46-red-head2: 1 implementation/check-a-f46-red-head2-1794518611176-1241876.log` is the valid completed pre-fix reproduction: two real case failures, missing astro-hero.jpg and no route-policy CSP finding. The report's description of the valid red was attached to its first, syntax-only log; this re-check resolves that citation using the actual completed red-head2 artifact. The broken-product versus repaired-product distinction is established by the test-only checkout and patch review.
- `check a-f46-green-head: 0 implementation/check-a-f46-green-head-1794518471594-1222371.log`: final-head `bun test ./.claude/hooks/tests/client-handover.test.ts`, **12 pass, 0 fail, 142 assertions**. This includes every original criterion case and all added reproductions/cases. No test/helper content changed afterward.
- `check a-f46-types: 0 implementation/check-a-f46-types-1794518478308-1223611.log`: skills and hooks typechecks pass. The configured cheap pass on the final head also includes both.
- `check a-c8-package-build: 0 implementation/check-a-c8-package-build-1794518530123-1227235.log`: the new real Stopsol package installs and builds alone, **34 pages built**, and the actual guide command is `SITE=https://stopsol.rs bun run build`. The recorded package directory exists at `/var/tmp/akr-1000/6855/41a76ad8/handover-c8-rerun.a6po/clone/.temp/client-handover/c9e1e3417-2026-11-12-21-21-57Z/`.
- `implementation/check-cheap-1794518571087-1229618.log` is the configured final-head cheap check, reported green by the implementation's akrogon verify. No later code change invalidates it.

No test/build rerun was needed: the completed final-head evidence is current, and the specific syntax/dependency red runs have valid completed product reproduction evidence beside them. The only new commands were the two range-diffs. No covered live/paid operation, new grant usage, abandoned run, operator blocker or code edit occurred during this review. The worktree is clean.

### Re-check phase result

Ran `akrogon phase handover-export merge --slot B --verdict ready`.
Actual result: `moved merge`.

## Merge recovery — 2026-11-12, slot B

Attempt: `eeb3c4a0-99f0-4944-9a00-0fe18cb86995`.
Wake: red, run `98355a12-3d85-44dd-922b-4f2253774fa0`.
Applied/reviewed top: `0a740b650bd6fc3a7216aaa790603b26d2cbf22a`.
Recorded rebase target: `efe7cff4b16b181840f9694003d0dabf4d7e94e4`.
Mechanical repaired head: `b0af6392815c5a48566cdb238d8aacf0ceddc851`.

Re-read the merge skill/references, config, brief, design, plan, report and reviews. The worktree was clean at the supplied top and the batch attempt/top match the prompt. No fetch or rebase was performed.

### Original failing check and cause

The command-run merge receipt records command `bun run framework:verify` on the applied top, exit 1:

`implementation/check-verify-1794519390638-1249459.log`.

The failed unit was `test:meta-content-coverage`, whose configured command is `bun test --isolate ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`. Its test `biome scope is free of file-URL pathname > no import.meta.url).pathname construction remains in files.includes scope` named `.claude/hooks/tests/client-handover.test.ts:108`.

Relevant failing output: `Expected []`, received the single handover-test path above. The embedded fixture build script used a raw file URL's pathname as a filesystem path. This is a leaf-caused mechanical lint violation, not a base red or an assertion to weaken.

The ViewTransitions missing-export text elsewhere in the full log is an intentional origin-half-upgraded migration case. Its runner reports `PASS origin-half-upgraded` and `version-migration: ok`; it is not a second failed unit. The full log reports one failed test, the handover fixture lint failure. No known-red classification is needed.

### Mechanical repair and narrow proof

Commit `b0af6392815c5a48566cdb238d8aacf0ceddc851` adds node:url's fileURLToPath import inside the embedded build script and uses it to convert the file URL. The same root calculation, fixture contents and assertions remain. Its final Test-Change trailer cites this merge run and existing lint proof.

- `check b-merge-lint-red: 1 implementation/check-b-merge-lint-red-1794519488158-1551763.log`: `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` reproduces the same single-path violation before the change. Setup ran under the configured lock first.
- `check b-merge-lint-green: 0 implementation/check-b-merge-lint-green-1794519512852-1552831.log`: `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts ./.claude/hooks/tests/client-handover.test.ts`, **18 pass, 0 fail**, proves the existing lint rule and all handover cases after the change.

Both proof logs were read using akrogon log. No test expectation was corrected, no new test added and no locked behavior changed. The repaired HEAD descends from the recorded top. Git diff --check is clean.

### Full repaired-head verification

Ran `akrogon verify --attempt eeb3c4a0-99f0-4944-9a00-0fe18cb86995` on the committed repaired head, run `35e8436a-c142-4d1d-9185-5af942dfb6c5`.

Result: `verify verify: 0 implementation/check-verify-1794520078121-1555471.log`, followed by `verify merge b0af6392815c5a48566cdb238d8aacf0ceddc851: green`. The final verification log was read through akrogon log. The same configured merge suite completed in about nine minutes with the existing file-URL rule and all handover cases green. No known-red cover or waived check was used.

### Merge gate

`akrogon phase handover-export merged --slot B --check --attempt eeb3c4a0-99f0-4944-9a00-0fe18cb86995` returned `ok` for the tested head. The completion owner is issue `client-handover`, with this one leaf; ISSUE.md and its leaf brief were gathered before the final merge call. No advisory finding or operator action is open.

### Final merge result

`akrogon phase handover-export merged --slot B --attempt eeb3c4a0-99f0-4944-9a00-0fe18cb86995` completed with `moved merged`, `issue complete client-handover`, and `deployed efe7cff4b16b..b0af6392815c`. The command pushed the tested head and moved the owner under issues/closed/client-handover. origin/main resolves to `b0af6392815c5a48566cdb238d8aacf0ceddc851`. No manual push was run.




