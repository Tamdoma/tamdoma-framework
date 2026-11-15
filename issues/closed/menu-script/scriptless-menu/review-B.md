# Review B: scriptless-menu

2026-11-14, initial check.review. Verdict: **fix**.

Base: `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Reviewed head: `5448f2f3afde8d76845a3f1103b5dfd50ebd4301`.
Reviewed the whole diff blind against brief, design, plan, implementation report, renderer docs and live source contracts. No code edits or commits.

## Fixes

### F1 — Scope the script-free documentation to the new renderer version

Location: `.claude/skills/dev-render-satellite/SKILL.md:72,141,146` (particularly the changed validation checklist at line 146).

Actual source: a normal rebuild of an already-built package site pinned to 1.17.2. The skill dispatches `phases/run`, whose CLI calls `renderSites`; `resolveRendererVersion` keeps the build record's version unless an upgrade explicitly names the site. The frozen 1.17.2 emitter still appends its menu script. The criterion-6 test exercises exactly this supported case and passes while asserting the unlisted site's script remains.

Consequence today: the changed unconditional checklist, “Only JSON-LD script tags are emitted,” rejects that correct pinned rebuild. The overview also presents native named groups and script-free output without their version boundary, while line 141 still says “New sites use 1.17.2,” contradicting the actual 1.17.3 default. An agent following this skill receives incompatible build and validation instructions for a supported input.

Contract hit: brief criterion 6 explicitly retains the unlisted site's 1.17.2 script, criterion 7 preserves frozen versions, and design decision 8 keeps upgrades explicit. The documentation must distinguish new-version behavior from the supported frozen rebuild path. This is a live documentation contract defect, not a request to change old bundles or renderer behavior.

Repair: qualify the script-free/native-group claims and checklist for renderer 1.17.3+, preserve the documented exception for older pinned output, and correct the current new-site version. No new prose test is needed. Before/after documentation evidence is sufficient.

Evidence: `check review-b-version-contract: 0 implementation/check-review-b-version-contract-1794616499160-2854576.log`, read back with `akrogon log`, records the contradictory doc lines, current default, version-resolution branches and the actual frozen script. `check green-run-render-sites: 0 implementation/check-green-run-render-sites-1794616205056-2656927.log`, also read back, records the passing listed/unlisted upgrade case (21 tests pass).

## Verification

All numbered behavior criteria have green implementation evidence. F1 concerns the version scope of the operating instructions, not a failed behavior test.

| Criteria / surface | Evidence read with akrogon log | Result |
| --- | --- | --- |
| 1, 2: new frozen grouped output, all dist HTML | `check green-package-nav-groups: 0 implementation/check-green-package-nav-groups-1794615471648-2296599.log` | 7 pass; walks all HTML, including emitted 404 |
| 2–5: exclusivity, JS-off groups, phone focus, desktop dropdown, closed inline menu | `check green-scriptless-menu: 0 implementation/check-green-scriptless-menu-1794615643921-2368826.log` | 4 pass |
| Menu JS-off toggle and script-free emitter | `check green-package-menu: 0 implementation/check-green-package-menu-1794615646881-2371598.log` | 2 pass |
| Frozen and source package integration | `check green-package-freeze: 0 implementation/check-green-package-freeze-1794615630859-2354591.log`; `check green-site-package-render: 0 implementation/check-green-site-package-render-1794615652349-2373141.log` | 5 and 9 pass |
| 6: listed upgrade and unlisted 1.17.2 pin | `check green-run-render-sites: 0 implementation/check-green-run-render-sites-1794616205056-2656927.log` | 21 pass |
| 7: all recorded versions and source/frozen parity | `check green-record-expectations: 0 implementation/check-green-record-expectations-1794615889170-2542602.log` | All versions reproduce; current source reproduces frozen 1.17.3 |
| 8: reserved value delivered through the existing rules export | `check green-rules-context: 0 implementation/check-green-rules-context-1794615652688-2380341.log` | 6 pass; required panel-styling sentence inspected |
| 9: new frozen output capture measurements | `check green-package-desktop-nav: 0 implementation/check-green-package-desktop-nav-1794615681776-2382542.log` | 10 pass, including both required capture fields |
| page-measure regression | `check green-page-measure: 0 implementation/check-green-page-measure-1794615851152-2408277.log` | 47 pass |
| Configured cheap checks | `check cheap: 0 implementation/check-cheap-1794616277960-2697383.log` | Green after generated dependency repair |

The tests were last edited in `36cec06fc3` or earlier; the cited green runs follow those edits and the emitter/style/freeze changes. Only the capture manifest and generated dependency map changed afterwards. The full run-render-sites proof follows the manifest change. The configured cheap run follows both changes. `65bad5dc3` and the reviewed head have identical trees: the last two commits add trailers only. No planned test, case, runner configuration or assertion was skipped or disabled. Report command summaries omit timeout flags; the retained tests and cases match the planned scopes. The worker's missing-`./` invocation was an unsuccessful extra invocation followed by the same file's passing invocation, not a replacement proof.

Read the natural red and c3/c4/c5 deliberate-violation logs from plan.synthesis. They show the missing-name/rule failures, unconditional hiding, wrong nav scope and missing `[open]` boundary turning the relevant cases red. Current green logs contain those same cases. The scripted-close expectations removed from current-version tests are obsolete under the binding decision. Pinned renderer expectations remain unchanged.

Static inspection and `review-b-version-contract` show only additions under `renderers/1.17.3/` and its new expectation file. No older bundle or expectation bytes changed. The new bundle contains the shared name and focus guard and no old menu-script emission. No AREA.md changed. Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, renderer SKILL/quickref, `phases/run.md`, site-design constraints and fixture-network README. Documented behavior changed and F1 records the remaining contradiction. No lesson removals are in this diff.

## Test-Change trailers

Path classification checked against the installed akrogon repository's `src/test-files.ts` (test/fixture path segments and test filename patterns).

Commit `6cde1285a0`:

- `Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts brief #623/menu-behavior Taken; Escape/focus-leave assertions replaced by native-toggle and script-free assertions`
- `Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts brief #623/menu-behavior Taken; script presence assertions replaced by shared-name and zero-non-JSON-LD assertions, script-behavior case rewritten to native exclusivity and stated losses`
- `Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts brief #623/menu-behavior Taken; nav script assertion replaced by reserved-name and no-script assertions`
- `Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts brief #623/menu-behavior Taken; nav script assertion replaced by reserved-name and no-script assertions`
- `Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts brief #623/menu-behavior Taken; sanctioned-inline-script assertion replaced by zero non-JSON-LD scripts; added the criterion-6 renderer_upgrade case, no existing expectation changed`
- `Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts added the criterion-9 rendered-review capture case, no existing expectation changed`
- `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts menu-behavior LR-5; PKG_MENU hand copy replaced by a packageMenuHtml call, no test expectation changed`
- `Test-Change: .claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts added the criterion-8 reserved-name rules-text case, no existing expectation changed`

Accepted: the first four replace precisely the behavior the brief removes. The run-render-sites description refers to an intermediate change restored by `36cec06fc3`: the net diff correctly retains the old pooled expectation and adds the new package upgrade case. The capture/rules additions meet criteria 9/8. The page-measure change follows design LR-5 and retains existing assertions.

Commit `36cec06fc3`:

- `Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts real output + off-by-one; the pooled fixture run pins 1.11.3 whose frozen bundle legitimately carries its menu script (restored count of one with menu.open = false), and the PREVIOUS_RENDERER guard indexed length-2 so it resolved to RENDERER_VERSION itself once 1.17.3 froze`

Accepted: the final pooled assertion equals the base assertion. Current directory contents resolve PREVIOUS_RENDERER to 1.17.2, and the passing criterion-6 run verifies its retained script.

Commit `0489d7d5ef`:

- `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json regenerated by capture-chain-evidence.ts (real run, commit a3dd6b2861); the manifest is machine-bound to versions.renderer and the key moved to 1.17.3`

Accepted: planned D5 recapture. Read `check chain-evidence-capture: 0 implementation/check-chain-evidence-capture-1794616128796-2371717.log`: all three states captured. Manifest changes match renderer/key/timestamp and measured browser-version changes; pass data has no net diff. No model recording or rubric pin was changed.

Commit `5448f2f3af`:

- `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.17.3.json real output of freeze-renderer.ts (new frozen version, no existing expectation changed)`

Accepted: new expectation generated under D4 and verified by the expectation runner. No old expectation changes.

## Run accounting and limits

No grants, produces, required env or paid/model operations. No covered operation launched during this review. Existing command logs and timings account for the local runs. `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1794616546474-2900334.log`, read back, found 57 completed rows matching 57 log files with neither missing nor unexplained completed logs (before that audit's own completion). Both abandoned run IDs have clearance files, read during review. The earlier empty audit log `check-review-b-proof-audit-1794616529957-2894235.log` is not evidence: run-check supplies no script stdin, so the audit was repeated with `python -c`.

No suite reruns were needed: existing runs are current and complete. No merge checks run in review. The original cheap failure was leaf-caused stale generated dependencies and has a subsequent green run after its repair. No known-red disposition is needed.

## Nits and operator actions

None. Accepted losses and unmeasured browsers/AT are the locked design, not findings.

## check.repair — 2026-11-14

Repaired A:F1 and B:F1 as one overlapping documentation defect in commit `4e357060a17d471babf5e622faabff9e65a31281`, based on reviewed head `5448f2f3afde8d76845a3f1103b5dfd50ebd4301`.

SKILL.md now identifies 1.17.3 as the new-site default. Its overview, output description, native-group description and validation checklist scope script-free behavior to 1.17.3+. The same qualification appears in quickref.md. Older pinned sites explicitly retain their frozen scripts. Regenerated skill-dependencies.yaml from its producer rather than editing the generated description manually.

Before: “New sites use 1.17.2.” and “Only JSON-LD script tags are emitted.” After: “New sites use 1.17.3.” and “Renderer 1.17.3+ emits only JSON-LD script tags; older pinned sites retain their frozen scripts.” Full before/after evidence: `check repair-b-doc-diff: 0 implementation/check-repair-b-doc-diff-1794616711987-2966303.log`, read back with `akrogon log`.

Setup and generation: `check repair-b-deps: 0 implementation/check-repair-b-deps-1794616695226-2961009.log`, read back. Frozen install made no dependency changes. Planned criterion-8 proof on the repaired committed head: `check repair-b-c8-rules: 0 implementation/check-repair-b-c8-rules-1794616711821-2966171.log`, read back, 6 pass, 0 fail. This is A's existing planned proof; B wrote no tests. Manually confirmed the version scope and older-pin exception against criterion 6 and the version-resolution implementation. Diff whitespace check passed and the worktree is clean.

Earlier behavior proofs remain valid: no renderer source, frozen bundle, test, fixture, runner, config or lockfile changed during repair. The generated dependency description changes context metadata only; the context/rules proof was rerun above. No paid/live operation, grant use, operator action or handoff to A. No tests or expectations were edited, so no Test-Change trailer is required.

A's N1 is capture provenance already explained and verified by the successful recorded replay, not an unresolved behavior concern. A's N2 is the corrected worker command described in the implementation report; the full correct planned command already passed. B holds no reusable Nit requiring a lesson.

All Fixes resolved. Requested destination: merge, whose phase move runs the configured checks on the committed head.

The installed phase command initially refused the merge move because the repaired tree lacked a green leaf receipt. Ran its requested `akrogon verify` on `4e357060a17d471babf5e622faabff9e65a31281`: `verify leaf 4e357060a17d471babf5e622faabff9e65a31281: green`. Configured cheap check exited 0 in `implementation/check-cheap-1794616772756-2988601.log` (read back with `akrogon log`), 23.4 seconds. No merge checks ran. Retrying the phase move with this fresh receipt.

Actual phase result: `moved merge`. No unresolved Fixes or operator actions remain.

## merge — 2026-11-14 — rejected verification

Attempt `fddc34a9-3343-4151-bbe4-4b800e7674cd`, wake `red`, receipt/run `499cc394-950b-4d49-bb9a-a9a8094b373d`.

Prior reviewed/repaired base and head: `25067ae595254ea1b3bd5c7bddaf7d204270800c` / `4e357060a17d471babf5e622faabff9e65a31281`. Command-applied rebase target: `7dcdb4aa23420236e79abd69f1cb8551fbcfddad` (`origin/main` and current merge-base). Rejected tested head: `3cd619088ffb879d0b20f07cc5c81c9da7e78d58`. The worktree is clean and is exactly the handed-off top. Read the batch and receipt. Range-diff of the old and rebased ranges shows all eleven leaf commits unchanged. No fetch, rebase, code edit or commit by B in this pass.

Invocation: `akrogon verify --attempt fddc34a9-3343-4151-bbe4-4b800e7674cd`. Receipt command exactly: `bun run framework:verify`, exit 1, normal runner completion after 651.4 seconds. Kept output: `implementation/check-verify-1794619718624-3893596.log`, read through `akrogon log`. The receipt records two failing test titles. Configured cheap stage ran before core; this is not a blocked or interrupted suite.

### F2 — Release byte-parity test follows the current renderer past its original release

Failing child invocation exactly as configured: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` (`test:render-satellite`).

Failing title: `criterion 4: on agreeing inputs the new release emits 1.16.0's dist bytes > two clones, one input set: dist trees are file-for-file identical`.

Location: `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts:355`. `PREV_VERSION` is fixed at 1.16.0, but `NEW_VERSION = RENDERER_VERSION` now selects 1.17.3. This normal configured test stages the committed package and renders both frozen bundles. It fails on stylesheet filenames before reaching its per-file hash comparisons:

```text
- "assets/site.da07ec4f19d12cb3.css"
+ "assets/site.747ff8f93e58bc9f.css"
Expected - 1 / Received + 1
```

Cause is in this leaf: the version bump selects 1.17.3, whose required focus-guard CSS changes the content-hashed stylesheet; the required script removal also changes HTML bytes. Exact byte identity with 1.16.0 contradicts this leaf's brief criteria 1/3 and design decisions 1/3. Frozen bytes are intact. This is an outdated test scope/expectation, not a renderer defect. Preserve the original address-binding release regression at its intended frozen version rather than weakening the new script-free output.

No unchanged-head full-suite retry or known-red claim: the deterministic byte difference has a direct cause in the leaf. B cannot correct a test expectation at merge. A must reproduce on the rejected head using the narrow command, repair the expectation's release scope with its source cited in Test-Change, and rerun the relevant proof.

Suggested narrow reproduction (not run by B): `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t 'two clones, one input set: dist trees are file-for-file identical'`, through akrogon run-check.

### Other recorded red requiring disposition

Failing child invocation exactly as configured (`test:homepage-design`): `bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/libraries/site-design-constraint.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`.

Title: `design-prep home rebind > an operator redesign overrides pending review or binding repairs after the rebind saves`. At `design-prep.test.ts:1705`, `run("test-network", root).status` expected 0 and received 1, with the test's 5000 ms timeout at 5027.19 ms. Suite summary: 237 pass, 1 fail. Test and design-prep implementation are unchanged by this leaf. This may be timing-related, but it is not cleared or classified as known-red. A must reproduce/dispose of this red through the lifecycle retry rule as appropriate. Narrowest case is the same title in `./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, using the configured isolate semantics and its existing timeout.

### Handed to A

F2: correcting the parity test's release expectation is a check-issue/merge-issue repair exception. The same failed merge receipt also carries the unresolved design-prep timeout above. No mechanical repair B is allowed to make addresses F2. No new live/paid action, no operator action, no push, no merge gate run. Requested transition: check.fix under this attempt.

Actual phase result: `moved check.fix`. Merge remains incomplete; A owns the repair.

## check.review re-check — 2026-11-14 — ready

Reviewed repair head `db9e7f8022eaaf5692dd1dbdb4c13e56e198b01e` against the rejected rebased head `3cd619088ffb879d0b20f07cc5c81c9da7e78d58`, both based on `7dcdb4aa23420236e79abd69f1cb8551fbcfddad`. Verdict: **ready**. No new Fixes, Nits or operator actions.

Independently computed the required range-diff from the report's old base/head `25067ae595254ea1b3bd5c7bddaf7d204270800c..4e357060a17d471babf5e622faabff9e65a31281` to handed-off base/head `7dcdb4aa23420236e79abd69f1cb8551fbcfddad..db9e7f8022eaaf5692dd1dbdb4c13e56e198b01e`: `check recheck-b-range: 0 implementation/check-recheck-b-range-1794620074089-190235.log`, read back with akrogon log. All eleven earlier commits are unchanged; the only added commit is `db9e7f8022`. Reviewed that commit's complete diff. No main commits were reviewed as repair.

F2 is resolved. Only the byte-parity case's comparison bundle is now fixed at 1.17.2 against 1.16.0. Its exact file-set and every file-hash assertion remain. This preserves the old release regression and stops applying its byte contract to intentionally different 1.17.3 output. All other address-binding tests still use the current RENDERER_VERSION, and no product source, runner or acceptance proof changed. Removing releasePending from this pinned case is valid because its versions are now fixed and distinct. F1's version-scoped documentation remains intact. No documented behavior changed in this repair; re-opened the renderer's site-package/default-version documentation. No AREA.md or lesson file changed.

New Test-Change trailer, commit `db9e7f8022`:

`Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts merge-red real output; criterion 4's "new release" arm used RENDERER_VERSION, which at 1.17.3 legitimately changes dist bytes (#623 script removal + focus-guard rule). The regression's frozen pair is pinned to 1.16.0 vs 1.17.2, the last version inside 1.16.0's byte contract; no other expectation changed`

Accepted against the actual merge-red output, brief criteria 1/3 and design decisions 1/3. The path matches src/test-files.ts. Every file-set and byte-comparison assertion remains, and no current-renderer test was skipped.

Read back all repair evidence with akrogon log:

| Evidence | Result |
| --- | --- |
| `check repro-f2-parity: 1 implementation/check-repro-f2-parity-1794619910904-17323.log` | Same stylesheet filename mismatch on the rejected head |
| `check repro-f2-parity-fixed: 0 implementation/check-repro-f2-parity-fixed-1794619970208-83736.log` | Same selected parity case passes after the repair, 22 assertions |
| `check rerun-parity-file: 0 implementation/check-rerun-parity-file-1794619979540-90460.log` | Whole file: 11 pass, 0 fail, 836 assertions |
| `check retry-design-prep-rebind: 0 implementation/check-retry-design-prep-rebind-1794619918524-22645.log` | Previously timed-out case passes unchanged on the rejected head, 3298 ms |
| `check retry2-design-prep-rebind: 0 implementation/check-retry2-design-prep-rebind-1794619984399-95727.log` | Same case passes on repair head, 2243 ms |
| `check cheap: 0 implementation/check-cheap-1794620024526-97950.log` | Fresh configured leaf checks pass on repair head |

The implementation report records the rejected command/output, rejected base/head, exact parity reproducer, repaired base/head and green reruns. These narrow reproductions are allowed after the failed merge; they do not claim a green full merge suite. Parity reproduction fails before the repair and passes afterwards. All green repair runs follow the last test edit. The design-prep test and product are unchanged, and its successful unchanged-head retry supports the report's inconsistent disposition. No base-red claim or filing is warranted.

Verified leaf receipt `428a1d8a-122d-4c4d-a190-814802fb64a9` records sha `db9e7f8022eaaf5692dd1dbdb4c13e56e198b01e`, cheap exit 0. Original done-criterion proofs retain their unchanged inputs. No proof-command correction or new live proof is needed. All new run-check launches have completed timings; no paid/live activity or new abandoned run. The worktree is clean and the repair diff passes whitespace checking. No suite rerun needed during this review. Requested destination: merge, where the rebased top still requires its full merge verification.

Actual phase result: `moved merge`.
