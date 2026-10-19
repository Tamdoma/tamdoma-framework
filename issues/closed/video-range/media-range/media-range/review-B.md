# Review B: media-range

Date: 2026-10-18
Base: `630ddf37a77b3de68d0700be5221dc4e7d96f725`
Reviewed head: `f5fa9426052409a164e6736d9af6a77551e0d188`
Verdict: **fix**

Initial blind review. Read brief, design, plan, implementation report, affected documentation and complete changed behavior. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review read. No code changed or committed. No operator actions or Nits.

## Fixes

### F1: Ranged GETs omit the required Content-Length

Source: a media GET with `Range: bytes=1000-1999` through the existing Miniflare/workerd boot and committed MP4 fixture. `kit/media-range.mjs:169-175` puts a header on an arbitrary ReadableStream response, but the runtime drops it. The live local response is 206, `Content-Range: bytes 1000-1999/8208`, 1000 body bytes, and **no Content-Length**. This breaks the brief's explicit window Content-Length contract. `test/media-range.test.ts` deliberately omits that assertion, so the green suite cannot establish the promised header.

Evidence: `check review-probes-real: 1` (log below), test `review: range GET exposes the required Content-Length`. Restore the contract with the runtime's supported streaming mechanism and assert the header at the workerd HTTP boundary. Do not weaken the brief or substitute body length for the header.

### F2: Checker never compares the window with the full GET bytes

Source: the checker's full and ranged HTTP responses at its deployed-origin boundary. `scripts/deploy-core.ts:1370-1376` uses the full body only for its length, then compares the window only with the committed file. A same-length full response differing at byte 10, followed by the committed range, produces `status: checked` and `bytes_equal: true`. The range differs from the full GET's corresponding slice, contrary to brief What and criterion 6's wrong-window outcome. This can certify inconsistent delivery across the two HTTP requests.

Evidence: `check review-probes-real: 1`, test `review: mismatched full GET and range must fail the checker`, using the existing real-git fixtures and a local HTTP server. Compare the window with both the full GET slice and committed source slice. This finding is grounded in the expressly required checker outcome, not an additional acceptance condition inferred from an arbitrary input.

### F3: Post-cutover media proof targets the disabled staging origin

Source: a normal confirmed static `config_declared` go-live with a recorded live commit and the default `workers_dev_post_go_live: disable_after_config_sync`. The renderer emits `workers_dev: false` (`scripts/deploy-core.ts:862`), deploy runs, and then `:3855-3860` calls the checker with `config.worker.workers_dev_url`. A site with media therefore checks the disabled endpoint after cutover and fails even when production delivery works. Keeping workers.dev enabled still proves staging rather than the canonical production URL.

Evidence: `check review-cutover-probes: 1`, test `review: go-live media checks the production origin`, running the existing confirmed-go-live pipeline fixture. Captured policy is `disable_after_config_sync`, checked URL is `https://fixture-site.tamdoma.workers.dev/`, canonical host is `www.example.test`. The existing config-declared test independently asserts the rendered `workers_dev` is false. This breaks the go-live media-check integration in brief What/design Sensor. Use the serving production origin for the final go-live check; keep pre-cutover/review-off proofs at their appropriate staging origin.

### F4: A failed media proof still persists go-live completion

Source: the same confirmed go-live path when its media checker raises `MEDIA_RANGE_FAILED`. `scripts/deploy-core.ts:3845-3850` writes `go_live.completed_at` before running that checker. The pipeline rejects and writes an error, but persisted config still reports completion. `joinConfigOrNull`/deploy-mode selection use this completion field to recognize a live hub, so later work can treat the failed phase as completed.

Evidence: `check review-cutover-probes: 1`, test `review: failed go-live media proof leaves completion unset`: a forced checker halt leaves a populated completion timestamp. This violates the brief's requirement that media failure precede that phase's success write, including criterion 6. Move the completion/config success write after successful media proof and prove failure leaves it unset.

### F5: Required deliberate-break proof is absent

Criterion 8 requires four deliberate breaks: ASSETS passthrough, whole-source buffering, dropped go-live patterns, and length-only checker comparison. The report and retained logs contain initial missing-module/missing-function reds plus green runs, not those four breaks against the implemented behavior. Plan's statement that these are “baked into” red targets does not demonstrate that their tests detect the specified regressions. The missing-module red cannot distinguish a streaming implementation from a buffering one.

Run and retain the four required deliberate-break results, restore the implementation, and run the affected proofs on the restored current code. Existing tests and runner can perform these cases. This is a missing criterion-8 proof, not missing machinery or a request for extra coverage. Hand the missing proof cases to A under the repair split.

### F6: Media kit byte guards are not wired into the planned static entry points

Source: an existing non-upload consumer after prep whose generated media entry/module is edited or whose committed bytes drift. `assertMediaKitWorkingBytes` is called only by `installMediaKit`, which has no callers. `assertMediaKitHeadBytes` is called only during review-off. Non-upload `runBringUp` at `scripts/deploy-core.ts:3099-3102`, `expectedReviewCommit` at `:2577-2579`, and confirmed `runGoLive` at `:3767-3769` guard only upload sites. Thus static bring-up/go-live can deploy foreign media kit bytes without the promised mismatch halt, and static review-deploy lacks its post-commit media assertion.

The brief explicitly requires working and committed kit-byte checks. Plan D8 specifies static bring-up working+head, expectedReviewCommit head, and config-declared go-live working checks. Wire these existing guards at those boundaries. Review wrapper working-byte checks already cover prep/review working bytes and need no duplicate guard. Verify actual drift is rejected before the relevant deployment mutation.

### F7: The owning deploy skill still instructs the old review-off contract

Source: an agent invoking `.claude/skills/dev-cf-workers-deploy/SKILL.md`, the live entry point for this deployment workflow. Its invariants at lines 272-276 still say non-HTML passes through, upload routing has exactly the upload/download paths, and plain sites have no Worker entry or ASSETS binding after review-off. The new renderer/assertions require the opposite media triple and added media patterns. Following that documented plain-site rule removes fields the current assertion now requires, causing `REVIEW_MODE_ACTIVE` or removing range delivery.

Update the affected invariant claims to the locked design, preserving the still-correct review/upload behavior. Quickref alone does not correct the authoritative skill instructions. This is a current behavioral documentation defect, not general documentation cleanup. No AREA.md changed and no deleted-area/index pointers need review.

## Verification evidence

All cited logs were read back with `akrogon log`.

- Implementation skill suite: `check cf-workers-deploy: 0`, `implementation/check-cf-workers-deploy-1792290200065-2374388.log`: **503 pass, 0 fail** across 9 files, including the new tests.
- Required configured check: `check cheap: 0`, `implementation/check-cheap-1792290263434-2481548.log`, recorded by `akrogon verify` on `1534c8bcbbab028cd980a22839f8da4c648ad270`. The reviewed head has identical tracked content (`git diff --quiet 1534c8bc HEAD` passes). Subsequent commits add trailer provenance only. No test/helper/fixture changes postdate this green evidence.
- `check review-probes-real: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/media-range/implementation/check-review-probes-real-1792290363766-2671816.log`: **2 failures**, directly confirming F1/F2. Temporary test files reused the existing boot/fixture helpers, importing the unchanged production module/checker.
- `check review-cutover-probes: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/media-range/implementation/check-review-cutover-probes-1792290401997-2710012.log`: **2 failures**, confirming F3/F4 through existing go-live fixtures and production pipeline. The injected checker isolates the callback target and success-write ordering.

Dependency setup ran under the prescribed install lock before probes. Probes used local temporary fixtures only, with cleanup on exit. No live mutation or grant required. All temporary scripts/tests were deleted. The two failing probes have direct causes in the leaf diff, so the unrelated-red retry/known-red procedure does not apply. Existing required green checks were reused, not rerun without cause. Merge checks remain for merge.

## Test-Change trailers in base..HEAD

Judged against the actual changed test-file rule in akrogon's `src/test-files.ts` and the locked brief/design:

- `cf0ba54741a08ff7caceb2cd25b5d1da31b70f9b`: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — adds media cases, replaces static review-off proof/assertions, upload patterns and commit list. Supported by design Media delivery and plan D7/D8. Replaced old expectations contradict the new required media triple.
- `3bcb61243a253de489896d861db5a8d2d910ecde`: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — stages HTML, bundles flat deployed entries, tracks the window fetch and drops streamed Content-Length assertion. Fixture/bundle changes match the real installer/runtime. The dropped header assertion weakens the brief contract and is rejected under F1. Counting only the final fetch is disclosed in the source/report; it is not proof of criterion-8 mutations (F5).
- `c01803e0918ead0df0ee58a5c28bf076f4779403`: `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` — copies newly imported media dependency into deployed-layout fixture. Supported by the production wrapper import, no old outcome removed.
- `1534c8bcbbab028cd980a22839f8da4c648ad270`: generic multiline trailer covering upload seed files/nested HEAD, static committed fixtures, go-live media literal, baseline config and join-test timeout. These changes follow new kit imports, byte guards and evidence schema. The trailer does not start with an exact path; later provenance commits below identify the changed old paths explicitly. No planned runner/test is skipped or disabled.
- `cb650c9d14857dfbf51a8dfca950aabef4270b4d`: `.claude/skills/dev-cf-workers-deploy/test/fixtures/static-baseline/wrangler.jsonc` — baseline gains media renderer fields. Supported by design's required static media triple.
- `f5fa9426052409a164e6736d9af6a77551e0d188`: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — identifies stubs, review-off rewrite, media cases, committed fixtures, media import seeds, schema field and timeout changes. Provenance matches the actual diff and brief; missing failure/mutation proof remains F4/F5, not repaired by a trailer.

## Outcome

Request `check.repair` with verdict `fix`. F1-F4 and F6 are product repairs. F5 is a missing proof case for A under the repair exception. F7 is a documentation repair. No operator-only action gates this leaf.


# 2026-10-18 check.repair B

Prior reviewed head: `f5fa9426052409a164e6736d9af6a77551e0d188`.
Repair head: `c9a23dda6cbc7f4044162e92f59303e6b71fd93b`.
Read both initial reviews. A F1 is the same defect as B F3, repaired once. No design/brief changes, live mutations, new dependencies, operator actions or unrelated Nit cleanup.

## Repairs and commits

| Finding | Reproduction commit | Fix commit(s) | Result |
|---|---|---|---|
| B F1 | `6b7074d06` | `6e38c6b26` | Stream the window through native FixedLengthStream so workerd emits the required Content-Length. Header and bytes pass through all three real entries. Existing Bun-only criterion-3 fixture remains for A below. |
| B F2 | `7cbbd5bea` | `ccc26683b` | Compare each range byte with both the full HTTP response and committed file. Original six planned checker cases plus the reproduction pass. |
| B F3 / A F1 | `c78d1cbea` | `0391b665e` | Final go-live check uses the canonical production origin. Review, bring-up and review-off retain their staging origin. |
| B F4 | `0411d104e` | `b562a1bb9` | Persist completion only after the media proof. Reproduction proves rejection, unset completion, absent success evidence and schema-valid error evidence. |
| B F6 | `c79613fb2`, refined by `38c44c4b5` / `c9a23dda6` | `6cfa096b5`, `e1fac38b1` | Wire review post-commit HEAD, static bring-up working/HEAD and config-declared go-live working checks. HEAD checks run only on actual source deployments, preserving dry-run's existing no-git contract. |
| B F7 | documentation-only | `b1f91a4d6` | Correct the owning deploy skill's retained media entry, ASSETS and routing invariants. |

Each behavior has its own reproduction and product commits. Every changed test-file commit has a final-block Test-Change trailer with its exact path and source. Only reproduction tests were added/edited by B. No existing assertion was changed or deleted.

F1 API grounding: [Cloudflare Response documentation](https://developers.cloudflare.com/workers/runtime-apis/response/#set-the-content-length-header) requires a fixed-length body source for this header. [FixedLengthStream](https://developers.cloudflare.com/workers/runtime-apis/streams/transformstream/#fixedlengthstream) provides the runtime mechanism without buffering. The response remains linked to the pipe through its returned body; no detached background operation or runtime fallback was introduced.

F6 verification found an intermediate repair regression: unconditional HEAD checks broke the existing dry-run no-git test. `e1fac38b1` fixes that by skipping HEAD checks when no source commit is deployed, retaining working-byte checks. The current reproduction explicitly uses non-dry bring-up. A first attempt referenced a helper scoped inside a different describe; `c9a23dda6` corrects the reproduction's own setup. Neither failed intermediate run is counted as green proof.

For F7, appended one dated implementation note to plan.md before editing docs, citing the brief/design requirement. Before: the skill claimed plain sites had no Worker entry/ASSETS binding. After: it requires the kit media entry/binding/patterns and preserves upload routing plus media patterns. No mechanical prose assertion added.

## Red/green evidence

Paths below are relative to this leaf. All cited logs were read back using akrogon log. Filtered runs isolate reproduction/acceptance cases; the final unfiltered planned commands are separately recorded below.

- `check repair-F1-red: 1 implementation/check-repair-F1-red-1792290590276-2808657.log`: required Content-Length absent before fix. `check repair-F1-green: 0 implementation/check-repair-F1-green-1792290591144-2809334.log`: 4 pass, including A's original bounded/open-range tests across all three entries and B's header reproduction.
- `check repair-F2-red: 1 implementation/check-repair-F2-red-1792290535556-2777796.log`: divergent full response incorrectly accepted. `check repair-F2-green: 0 implementation/check-repair-F2-green-1792290541260-2781255.log`: 7 pass, including all original planned cases.
- `check repair-F3-red: 1 implementation/check-repair-F3-red-1792290549322-2785888.log`: checker called with workers.dev. `check repair-F3-green: 0 implementation/check-repair-F3-green-1792290555571-2789700.log`: reproduction and A's existing go-live evidence case pass.
- `check repair-F4-red: 1 implementation/check-repair-F4-red-1792290568857-2797023.log`: completion persisted on failure. `check repair-F4-green: 0 implementation/check-repair-F4-green-1792290569609-2797522.log`: reproduction and A's existing go-live evidence case pass.
- `check repair-F6-red-current: 1 implementation/check-repair-F6-red-current-1792290626819-2832645.log`: four guard cases red before wiring. After refining the same reproduction for non-dry bring-up, it was also run against pre-F6 source head `6e38c6b26` in a disposable worktree: `check repair-F6-current-before: 1 implementation/check-repair-F6-current-before-1792290808736-2949764.log`, four red cases. The old code reaches source validation/push/version checks without the kit-specific guard. `check repair-F6-dry-current-green: 0 implementation/check-repair-F6-dry-current-green-1792290775047-2928299.log`: four drift cases, A's two planned clean-checkout cases and A's existing no-git dry-run case all pass on repaired source.
- `check repair-F7-doc-diff: 0 implementation/check-repair-F7-doc-diff-1792290637200-2839029.log`: retained before/after text reviewed against the locked design.

The original planned workerd range cases, checker cases, go-live evidence/renderer cases, review-off writer proof and clean-checkout consumer cases pass on the repaired source. B's new tests are not substitutes for those pre-existing planned proofs. Full acceptance remains pending the proof corrections below.

## Final planned commands

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`: `check repair-media-range: 1 implementation/check-repair-media-range-1792290644409-2842911.log`, **18 pass / 1 fail**. The sole failure is the existing Bun-only streaming stub: `FixedLengthStream is not defined`. All workerd behavior cases and the header reproduction pass. No kit or media-range test changes followed this run.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts`: `check repair-media-checker-final: 0 implementation/check-repair-media-checker-final-1792290791319-2937890.log`, **7 pass / 0 fail**.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: `check repair-deploy-core-final: 1 implementation/check-repair-deploy-core-final-1792290871998-2937888.log`, **354 pass / 13 fail**. All B reproductions pass. Failures are the old review fixtures without committed media kit and the missing-tree expected halt discussed below.
- `bun run test:cf-workers-deploy`: `check repair-suite-final: 1 implementation/check-repair-suite-final-1792290872862-2937889.log`, **497 pass / 14 fail**, the same 13 fixture failures plus the Bun-only stream case. Criterion 7 is not satisfied yet.
- `akrogon verify`: **green on c9a23dda6cbc7f4044162e92f59303e6b71fd93b**. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/media-range/implementation/check-cheap-1792290821472-2937891.log`. This runs configured checks only and does not override the red planned deploy suite. No merge_checks run.

Each final full-file run follows the last edit to its test/helpers/production inputs. Initial full runs before the dry-run correction were superseded by these final commands. Red causes are directly in this repair diff and are not unrelated known-red candidates.

## Handed to A

- **B F1 / criterion 3 proof correction:** the existing direct Bun streaming/cancellation test must execute with the Workers FixedLengthStream API. Use the existing Miniflare/workerd boot to run its controlled full-200, many-chunk ASSETS stub and preserve its exact-window, early-window and cancellation assertions. Native workerd range delivery is repaired and proven. Exception: correcting the existing proof fixture exceeds B's reproduction-only test permission; the runner already exists, so this is not missing machinery. Do not add a production fallback to accommodate Bun.
- **B F5 / criterion 8:** use the existing runner/fixtures to record all four deliberate breaks: ASSETS passthrough, whole-source buffering, dropped go-live patterns, length-only comparison. Restore source and rerun the affected original proof commands on the final head. Exception: criterion proof lacks only the specified recordings/cases, which the skill assigns to A.
- **B F6 / existing fixture and expectation corrections:** update the old non-dry review fixtures to include real committed kit bytes before mocked commit/build operations. Current `prepareReviewDeployFixture` / `successfulReviewDependencies` leave HEAD without the media kit, so the required post-commit guard raises MEDIA_KIT_MISMATCH before the intended later probes. Preserve original CSP/build/pin/remote assertions while fixing their input setup. The existing missing_tree test expects SOURCE_COMMIT_FAILED while the new required HEAD byte guard now rejects the absent media tree first; A must reconcile that expectation with the required guard and the source-proof outcome, retaining useful regression coverage. Exception: existing test-fixture/expectation corrections, not additional product work. The current final deploy-core log names all 13 affected tests. Re-run criterion-6 writer proofs and the full suite after correction.

No operator-only actions remain. A's initial Nits were not changed. B holds no reusable Nit of its own, and this move is to check.fix rather than merge.

## Cleanup and handoff

`check repair-final-state-clean: 0 implementation/check-repair-final-state-clean-1792290865218-2986193.log`: clean worktree, git diff --check passes, disposable pre-F6 proof worktree absent. Temporary scripts and worktrees were deleted. All resources were local; no grant was needed.

Request check.fix for A's remaining proof/fixture work. Product/docs repairs are committed; this leaf is not ready to merge.


# 2026-10-18 check.review B: recheck after check.fix

Verdict: **ready**. No remaining Fix, Nit or operator action.

Original reviewed base/head: `630ddf37a77b3de68d0700be5221dc4e7d96f725` / `f5fa9426052409a164e6736d9af6a77551e0d188`.
B repair handoff: `c9a23dda6cbc7f4044162e92f59303e6b71fd93b`.
Current reviewed head: `bfe4e8841e551c2aaa06c5ba3627c5eec9a709bb`.

Reviewed the repair changes since the original reviewed head, retaining B's recorded repair evidence and inspecting A's two new commits `6e7b37089` and `bfe4e8841` in full. The handoff remains an ancestor on the same base, with no intervening main commits or check.fix branch refresh. No repair range-diff is needed. No code changes or commits made during this recheck.

## Earlier findings

| Finding | Disposition |
|---|---|
| F1 | Closed. Workerd exposes window Content-Length through all three entries. The controlled full-200 source proof now runs over a real HTTP service through Miniflare, retaining exact-window, cancellation and early-source-stop assertions. |
| F2 | Closed. Checker compares against both HTTP full-body slice and committed source; the inconsistent-full-response regression passes. |
| F3 / A F1 | Closed. Final go-live proof uses canonical production origin; existing go-live and reproduction cases pass. |
| F4 | Closed. Completion is saved after media validation. Failure reproduction verifies unset completion and schema-valid failure-only evidence. |
| F5 | Closed. All four deliberate breaks have retained red evidence, and restored affected proofs were rerun green in this recheck. |
| F6 | Closed. Original non-dry review fixtures now commit the installed kit. Drift guards remain active. The new missing-tree precheck leaves the existing source-tree guard responsible for its missing_tree halt, without removing that test's assertion. Real review/review-off commits stage the required files before the HEAD check; bring-up's source-tree guard runs before push/deployment. Dry-run no-git coverage also passes. |
| F7 | Closed. Owning deploy skill invariants match retained static media entry/ASSETS/patterns and upload routing. |

The new stream proof still calls the production media entry, using an external ASSETS service that always returns full 200 in chunks. It does not mock the handler under test. Replacing Bun-only execution with workerd follows criterion 3 and the required platform API. Duplicate git initialization/commits were removed only where prepareReviewDeployFixture now performs the same setup. No existing behavior assertion or planned runner was disabled.

Read the affected quickref and deploy skill behavior claims. A's latest changes restore existing source-tree error behavior and test execution, without changing the documented media contract. No AREA.md, index pointer, lesson or dependency changed. No reusable Nit remains to record.

## Evidence

All logs cited here were read back through akrogon log. Paths are relative to this leaf unless absolute.

- `check fix-media-range: 0 implementation/check-fix-media-range-1792291413951-3455152.log`: 19 pass, including the corrected streaming/cancellation proof.
- `check fix-media-checker: 0 implementation/check-fix-media-checker-1792291415775-3456503.log`: 7 pass.
- `check fix-deploy-core: 0 implementation/check-fix-deploy-core-1792291496457-3456652.log`: 367 pass, including original CSP/build/remote proofs, missing-tree, guard reproductions and clean-checkout proofs.
- `check fix-suite: 0 implementation/check-fix-suite-1792291579827-3505976.log`: **511 pass, 0 fail**, full `bun run test:cf-workers-deploy`.
- `check fix-break1-passthrough: 1 implementation/check-fix-break1-passthrough-1792291585544-3560535.log`: criterion-3 streaming proof and media behavior fail when passthrough returns 200.
- `check fix-break2-buffering: 1 implementation/check-fix-break2-buffering-1792291589781-3563014.log`: criterion-3 proof fails its source-cancellation assertion under full buffering.
- `check fix-break3-dropped-patterns: 1 implementation/check-fix-break3-dropped-patterns-1792291592605-3565087.log`: go-live renderer proof fails because the emitted list is empty.
- `check fix-break4-length-only: 1 implementation/check-fix-break4-length-only-1792291594830-3566706.log`: wrong-window and divergent-full-response checker cases fail under length-only comparison.
- Required configured check: `check cheap: 0 implementation/check-cheap-1792291625994-3567618.log`, current implementation's verify receipt. No required check is red.
- After the deliberate breaks were restored, B ran `check recheck-restored-media: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/media-range/implementation/check-recheck-restored-media-1792291709494-3632843.log`: full media-range file **19/19**, full checker file **7/7**, and the affected go-live renderer success case **1/1**. Dependency setup ran under the prescribed install lock first. This closes the previously requested after-restoration proof without repeating the unchanged full suite.

All green proof runs follow the final committed test/helper edits. HEAD remains bfe4e8841, git status is clean, and diff --check passes. No suite rerun is needed beyond the restored affected cases because no tracked source/test/config content changed after the full green run. The initial implementation report still describes the initial implementation; the retained check.fix logs above independently establish the current verification, so that stale summary is not a material evidence gap. Merge checks remain for merge. Production edge, cache and device playback remain excluded as designed.

## Repair Test-Change trailers

The initial target..reviewed-head trailers were assessed above. These are the additional trailers in reviewed-head..current-head, judged against the changed-file rule in akrogon's src/test-files.ts:

- `7cbbd5bea`: `test/media-checker.test.ts` — B F2 reproduction, inconsistent full/range HTTP responses. Supported by the brief's dual byte-equality contract.
- `c78d1cbea`: `test/deploy-core.test.ts` — A F1/B F3 reproduction of default cutover disabling workers.dev. Supported by the actual renderer and canonical-origin plan D9.
- `0411d104e`: `test/deploy-core.test.ts` — B F4 failure/completion reproduction. Supported by criterion 6's failure-before-success outcome.
- `6b7074d06`: `test/media-range.test.ts` — B F1 workerd Content-Length reproduction. Supported by brief What.
- `c79613fb2`: `test/deploy-core.test.ts` — B F6 consumer kit-drift reproduction at deployment boundaries. Supported by brief kit-byte contract and plan D8.
- `38c44c4b5`: `test/deploy-core.test.ts` — same reproduction uses non-dry mode while retaining the original dry-run regression. Supported by real source-deployment semantics.
- `c9a23dda6`: `test/deploy-core.test.ts` — corrects that reproduction's own handoff setup because the other helper is describe-scoped. No existing expectation removed.
- `6e7b37089`: `test/deploy-core.test.ts` — trailer explains restoration of the missing_tree outcome. This commit changes production code only; the old test assertion stays intact and now passes.
- `bfe4e8841`: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — commits review fixture trees for the required HEAD guard. Supported by the real production commit boundary; removed duplicate setup has the same committed helper as its replacement.
- `bfe4e8841`: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — moves streaming/cancellation proof into workerd over an external service. Supported by criterion 3, native FixedLengthStream and the observed Bun-only failure. The original assertions remain, and both passthrough and buffering deliberate breaks turn the corrected proof red.

In the first eight entries, test paths abbreviate `.claude/skills/dev-cf-workers-deploy/test/`; actual trailers contain the exact full paths. No unrelated test changes or new acceptance conditions identified.

## Outcome

All earlier findings are resolved. Request merge with verdict ready.

# 2026-10-18 merge B: verification red

Attempt: `84b10057-e84d-451b-8826-cfc72878316c`. Memberless applied top. Rebase target: `00ea78f4ceb4bc77414484f39ff8230140d59485` (`origin/main`). Tested head: `774f41e042f669d0c42158709571385cda2b73ea`. Worktree was clean at that top. B did not fetch, rebase, edit code, commit or push.

Ran `akrogon verify --attempt 84b10057-e84d-451b-8826-cfc72878316c`:

- `verify setup: 0 implementation/check-setup-1792315990091-2116717.log`.
- `verify verify: 1 implementation/check-verify-1792316765232-2116717.log`.
- `verify merge 774f41e042f669d0c42158709571385cda2b73ea: red`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the full retained verify log through `akrogon log`, filtering for actual failing tests and exit summaries, then read the failing context. One deploy test failed, with 518 passing:

```text
DeployHalt: BUILD_OUTPUT_MISSING: required build output folder is missing
phase: "validation/sitemap-host"
path: "…/dev-cf-workers-deploy-media-bring-up-2N5PuB/project/dist"
(fail) media delivery > bring_up records the media check in the build evidence
518 pass
1 fail
error: script "framework:verify:core" exited with code 1
error: script "framework:verify" exited with code 1
```

Cause: this leaf adds the failing bring-up evidence test at `test/deploy-core.test.ts:10926`. It prepares and commits a site, enables live bring-up, and supplies remote and media stubs, but never prepares build output. The rebased production bring-up path now scans `assetsDirectoryFor(config.worker)` and halts on a missing directory before reaching the media evidence writer (`scripts/deploy-core.ts:3213-3216`). The main-branch change `c09e4e2ed` added the assets-base scan and dist_scan evidence. This is a deterministic integration gap in this leaf's newly added proof fixture, not an unrelated known-red command. No unchanged-head rerun or known-red comparison is warranted.

Source inspection: `check merge-failure-source: 0 implementation/check-merge-failure-source-1792316778920-2623966.log`, read back with `akrogon log`. Earlier clean-top evidence: `check merge-inspect: 0 implementation/check-merge-inspect-1792315977842-2112879.log`, also read back.

Hand to A: prepare the real build-output fixture required by the existing bring-up contract before running this media evidence case. Preserve its media/schema/persisted-evidence assertions and the production missing-output halt. This is proof fixture correction, which follows the check-issue repair exception and is not an allowed mechanical merge repair. Rerun the affected deploy proof and configured checks on the corrected head. No locked brief/design change, live mutation or operator access is needed.

Completion owner context read: `video-range/EPIC.md`, `media-range/ISSUE.md` and the sole open leaf brief. Production edge/cache/device proof remains held as described by the epic. No completion or broadcast occurred.

Outcome: request `check.fix` for A. No code changes or temporary helper files were created during merge.

# 2026-10-18 check.review B: recheck of merge fixture repair

Verdict: **ready**. The merge rejection is resolved. No new Fix, Nit or operator action.

Rejected/reviewed base: `00ea78f4ceb4bc77414484f39ff8230140d59485`.
Rejected head: `774f41e042f669d0c42158709571385cda2b73ea`.
Handed-off base: `00ea78f4ceb4bc77414484f39ff8230140d59485`.
Reviewed repaired head: `bd4c5162af4bc5988623bc05b4555c2951ebb2f6`.

Read the current brief, design, plan, report and prior merge finding. Reviewed only the repair since the rejected merge head. A records a post-repair fetch/rebase refresh with no base movement. B independently computed `git range-diff 00ea78f4ceb4bc77414484f39ff8230140d59485..774f41e042f669d0c42158709571385cda2b73ea 00ea78f4ceb4bc77414484f39ff8230140d59485..bd4c5162af4bc5988623bc05b4555c2951ebb2f6`: all 22 previous commits are unchanged; only `bd4c5162a` is added.

The repair adds three lines to the failing test, using existing `writeDistPages` to create a real all-noindex `dist/index.html` before prep. This satisfies the rebased build-output scan and the documented all-noindex path, matching sibling live bring-up fixtures. No assertion, production behavior, runner or dependency changed. The media callback, real evidence writer, schema validation and persisted-media assertions remain. The separate missing-build-output regression remains intact. Earlier closed findings remain closed.

The report carries the rejected command identity and cause, exact narrow reproducing command and arguments, rejected base/head, refreshed base/head, and red/green results. Its abbreviated full-wrapper command resolves to the exact configured command retained in the preceding merge entry. The narrow replay is sufficient under implement-issue's red-merge procedure; full merge checks remain for merge.

Evidence, all read back with `akrogon log`:

- `check recheck-merge-repair-diff: 0 implementation/check-recheck-merge-repair-diff-1792317101474-2857658.log`: complete repair diff, commit/trailer, independent range-diff, clean status and diff --check.
- `check recheck-merge-fixture-contract: 0 implementation/check-recheck-merge-fixture-contract-1792317111246-2860340.log`: existing fixture helper, sibling call sites, retained missing-output regression, quickref and test-file rule.
- `check fix-merge-red: 1 implementation/check-fix-merge-red-1792316908454-2696718.log`: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'bring_up records the media check'`, rejected head; same BUILD_OUTPUT_MISSING, 0 pass / 1 fail.
- `check fix-merge-green: 0 implementation/check-fix-merge-green-1792316916236-2713121.log`: identical reproducer on repaired head; 1 pass / 0 fail, four assertions.
- `check fix-suite: 0 implementation/check-fix-suite-1792317031687-2748453.log`: `bun run test:cf-workers-deploy`, 519 pass / 0 fail. This reruns the whole changed test file and planned skill suite after the final fixture edit.
- `check cheap: 0 implementation/check-cheap-1792317065487-2827082.log`: A's `akrogon verify` receipt on repaired head; configured checks pass.

Additional Test-Change trailer: `bd4c5162af4bc5988623bc05b4555c2951ebb2f6`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, cites the actual merge BUILD_OUTPUT_MISSING failure and main `c09e4e2ed` as the source requiring build output. The fixture addition matches that source and changes no existing expectation. Earlier trailers retain their previous judgments.

No documented behavior changed in this repair. No AREA.md, index, lesson or dependency changed. No reusable Nit remains. B made no code changes or commits, created no temporary fixtures, and reused current green proof rather than repeating unchanged tests. Request merge with verdict ready.

# 2026-10-18 merge B: attempt c3362422

Attempt: `c3362422-1c81-455a-906c-47d131b89c44`. Memberless applied top `d7fa9693a77811943ef7a0334de634071c85b3ae`, built on `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7`. Clean worktree confirmed by `check merge-second-inspect: 0 implementation/check-merge-second-inspect-1792323502514-1685652.log`, read back with `akrogon log`. B did not fetch, rebase or modify code.

First `akrogon verify --attempt c3362422-1c81-455a-906c-47d131b89c44` completed red:

- `verify setup: 0 implementation/check-setup-1792323512550-1686209.log`.
- `verify verify: 1 implementation/check-verify-1792324271761-1686209.log`.
- Media deploy suite: **520 pass, 0 fail**. The previous build-output fixture failure is resolved on this integrated top.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the retained verify log with `akrogon log`, including actual failing output and exit summaries. Only `test:remote-image` failed. Its command is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The control's blocked CDN request is expected; the subsequent real case is red on:

```text
[FAIL] no network attempts during build: GET /; GET /
remote-image: 1 assertion(s) failed
Exited with code 1
```

Judgment: no cause in this leaf's diff. The changed files are confined to the deploy skill; `dev-build-astro`, package scripts and lockfile are unchanged against the current base. The failing runner copies the independent Astro skill, imports its unchanged image template and fixture-install helper, then builds under an ephemeral local recording proxy. It does not import the changed deploy skill. The two unexpected root requests therefore do not implicate the media delivery change.

Source trace: `check merge-remote-image-source: 0 implementation/check-merge-remote-image-source-1792324295791-2127772.log`, read back with `akrogon log`. The earlier `check merge-second-red-scope: 2 implementation/check-merge-second-red-scope-1792324286229-2124889.log` listed the actual changed paths and package command but included a nonexistent wildcard search; the successful source trace supersedes that search error.

Started the required single unchanged-head rerun of `akrogon verify --attempt c3362422-1c81-455a-906c-47d131b89c44`. Its result is recorded below when available.

Unchanged-head rerun: **green**, so the first remote-image failure is classified **inconsistent**. No known-red comparison is needed.

- `verify setup: 0 implementation/check-setup-1792324288844-2125024.log`.
- `verify verify: 0 implementation/check-verify-1792325048980-2125024.log`.
- `verify merge d7fa9693a77811943ef7a0334de634071c85b3ae: green`.

Read the rerun's retained verify log with `akrogon log`, checking remote-image's actual no-network proof and the deploy suite results. The head stayed unchanged throughout both runs. No code repair, commit, advisory failure or live probe was introduced. Proceed to merged --check under this attempt.

Completion context gathered: `video-range/EPIC.md`, `media-range/ISSUE.md`, this leaf's brief and the open `media-range-live` brief. This merge ships the locally verified handler and deployment checks. Live production routing/cache/device claims remain outside it; the live sibling is not part of this attempt.

Final result: `akrogon phase media-range merged --slot B --check --attempt c3362422-1c81-455a-906c-47d131b89c44` returned `ok`. `akrogon phase media-range merged --slot B --attempt c3362422-1c81-455a-906c-47d131b89c44` exited 0 and printed `moved merged`. Independent `git ls-remote origin refs/heads/main` confirmed `d7fa9693a77811943ef7a0334de634071c85b3ae` on main. State read-back confirms phase `merged`.

The command also reported `self-update failed: Cannot sync over ignored operator paths`, naming the existing drip-cadence fixture's deployed snapshot files. This post-push sync failure does not undo the confirmed merge. No ignored operator files were changed by B.

No `issue complete` or `epic complete` line was printed, so no broadcast was required or sent. The live sibling remains separate. No code edits or commits were made during this pass.
