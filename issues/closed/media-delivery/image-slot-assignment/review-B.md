# Slot B review

Date: 2026-10-09
Phase: check.review (initial blind review)
Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Reviewed head: 8d9ff79bdda0e428e4bdbf4ba280336d724c89fc
Verdict: fix

## Evidence

Read brief, plan, design, implementation report, check-issue and ponytail instructions before examining the diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review read or peer contacted. Worktree was clean and no implementation changes or commits were made.

Grounding: docs/reference-index.md and .claude/skills/AREA.md, followed by the composition contracts, content-extraction Step 3, image-prop-wiring phase/contract, audit route, repair route, optimizer map contract, family membership and batch read validator. No AREA.md appears in the diff. Documented behavior changes in the audit, repair, normalization and pre-assembly recheck were reviewed against their live scripts.

Dependency setup: configured locked `bun install --frozen-lockfile` succeeded, no dependency changes.

- `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts`: 21 pass, 0 fail, 156 assertions. Log: implementation/review-B-evidence/targeted.log.
- `node .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js`: all 18 existing/current fixtures pass. Log: implementation/review-B-evidence/wiring-fixtures.log.
- Focused CLI probes: implementation/review-B-evidence/probes.log. Inputs use the named done-criteria, documented production data shapes, and the committed repair output.
- Live coverage verifier: existing template-singular fixture plus a manifest covering its already-wired hero fails with `IMAGE_SLOT_UNASSIGNED: page plumbing section hero slot hero: missing`, despite reporting 1/1 required slots filled. Log: implementation/review-B-evidence/live-verifier.log. The cause is the newly added route comparison, so no unrelated-base rerun applies.

Report evidence for unchanged parity/contracts/selftest checks was reused. Specific concerns justified the targeted reruns and live probe. No grants or external mutations were needed. Temporary probe files and its live-verifier fixture were removed.

## Fixes

### F2. Template composition media_path bypasses the mandatory manifest entry

Location: .claude/skills/_shared/scripts/image-slot-assignment.ts:388-390.

Source: the committed real repair output at `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair/output/templates/service.json` has an instantiated plumbing hero and images[].media_path. Checking that exact output in a compositions/templates directory without an assignment manifest exits 0 with `[]` (probes.log F2). The same bypass applies to any missing entity entry when a template carries a sample media_path.

Consequence today: the audit accepts a template entity lacking the per-entity assignment record needed by the publisher. A shared template image is treated as an assignment substitute.

Criterion: brief C3 explicitly requires an entity without an assignment-manifest entry to fail naming page, section and slot. Plan D1 also names missing manifest entries as gaps. Require the entry for template entities regardless of a template-level media_path. Add a test using the repaired template with its entity entry removed. Current tests only cover a missing entry alongside an unfilled suggestion.

### F3. Template data paths cannot match assignment page keys

Location: .claude/skills/_shared/scripts/image-slot-assignment.ts:430-436 and 504-508.

Source: content-extraction Step 3 and image-prop-wiring Step 1 place real template data at `src/data/<family>/<slug>.json`. The manifest is keyed by writer unit ID, for example `plumbing`. routeOf produces `/services/plumbing/`, while the manifest comparison constructs `/plumbing/`. The existing template-singular fixture with its assigned hero reproduces the failure through the actual `verify-composition-coverage.js` CLI (live-verifier.log).

Consequence today: correctly wired and present template image bytes are reported as missing, blocking every such assigned template at pre-assembly.

Criteria: brief C7, plan D6, and the documented template data layout. Join using the real page/entity identity rather than assuming directory names are URL segments. The current passing recheck fixtures are all custom pages and miss this production template boundary.

### F4. Shared-identity prohibition also rejects allowed reviewed custom pages

Location: .claude/skills/_shared/scripts/image-slot-assignment.ts:402, 405-417 and 510.

Source: the design preserves mockup-reviewed assignments and explicitly includes the media-copy scenario “two pages share one image”. Its assignment restriction concerns template entities and pool-picked identities. Two custom mockup compositions using the same reviewed team image in their hero slot are passed into sharedIdentityGaps without any template/pool provenance. The checker reports shared_identity on both (probes.log F4). Wired data repeats the same unconditional check using src.

Consequence today: lawful reviewed custom-page reuse fails the audit and pre-assembly gate. Repair cannot remove that error while preserving the approved picks.

Criteria: brief C5 and design Assignment (3a). Limit the distinct-entity restriction to the intended template/pool assignments and retain allowed custom reuse. Add a positive reviewed-custom reuse test alongside the existing negative template reuse test.

### F5. Audit Step 0 hides suggestion-only and partially filled image gaps

Location: .claude/skills/_shared/scripts/image-slot-assignment.ts:383-386, plus composition-slot-audit.md Step 0.

Source: brief C1 names a singular suggestion-only composition as a required failing outcome. Running the actual audit sequence (`assign`, then `check`) on that composition with one available pool entry leaves the singular suggestion untouched but reports assigned=1/gaps=0, and check exits 0 with `[]` (probes.log F5). The same branch masks a missing card media_path after assigning its manifest entry.

Consequence today: the audit approves composition data that still lacks the image binding. Content-extraction Step 3b only preserves composition images[] and does not consume this manifest, so the approved slot is not delivered to extraction by this stage. The repair path is not dispatched because no gap is emitted.

Criteria: brief C1/C2/C6, and plan D7 explicitly says a suggestion-only singular image produces no images[] entry and is reported suggestion_only. Distinguish a proposed manifest pick from the filled composition obligation, or materialize the correct binding while retaining the required gap outcome. Test the audit's post-assign state with a sufficient pool. The current negative tests run pre-assign or deliberately exhaust the pool, so they do not catch this failure.

### F6. Recording replay does not exercise the required real recheck

Location: .claude/hooks/tests/media-intake-spine.test.ts:150-189 and stage 3b.

Criterion: brief C9 explicitly requires the recorded audit and repair to replay through the real slot checker AND recheck. Plan D9 also says replay asserts that the repaired output passes the recheck. C7 requires every instantiated slot to have bytes after repair.

Scenario and missing proof: the recorded repair test only compares images[] with a manifest source_identity and examines launcher flags. It never extracts/wires data, materializes photo bytes, or calls `check --data`/the pre-assembly recheck. Stage 3b only checks compositions. The capture's grown photo map contains placeholder hashes (`oh-team-b`, `oh-team-c`) and no accompanying real photo bytes in the committed fixture pack. Therefore a broken template recheck, as demonstrated by F3, leaves all 21 stage/assignment tests green.

Consequence today: the mandatory recording-to-assembly verification is absent, while the report claims every criterion is proven. Add the smallest real replay boundary that wires the recorded repair into its documented template data path with real assigned bytes and invokes the shared recheck. It must reject a deliberately removed slot/asset and pass the completed repair. Existing custom wiring fixtures do not establish the recording's template repair result.

## Discarded concern

F1 in probes.log shows the shared `check --data` function accepts a nonempty src without reading public bytes. This is not a separate Fix: the live verifier's existing validateImagePropWiring checks publicAssetExists for images[] even when requiresImage is absent. That surrounding production check catches the missing-file case. F6 still requires the recording replay to exercise the complete intended boundary.

## Test-Change trailers

Inspected the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` and all trailers in base..HEAD.

- 8d9ff79: `.claude/hooks/tests/media-intake-spine.test.ts` cites spine criterion 10 and replacing stage 3 with real recordings. Valid source for the stand-in expectation change. The new implementation still lacks C9's recheck proof (F6).
- 8d9ff79: `.claude/hooks/tests/fixtures/media-intake/stage-3-assignment.standin.json` cites the stage-owner spine rule. Valid deletion source.
- 2ed8196: `.claude/hooks/tests/apply-change-routes.test.ts` cites the required reads.repair key. Valid additive fixture update from brief C8 and the changed batch read contract.
- 2ed8196: `.claude/hooks/tests/batch-size-fit.test.ts` cites reads.create. Valid fixture key addition under plan D5 and the live batch validator.
- 2ed8196: `.claude/hooks/tests/finished-site-review.test.ts` cites old recorded findings predating the key. The diff materializes a manifest in temporary replay staging, preserving the original recording and existing assertions. Valid adapter input update under the new reads contract.
- 2ed8196: `.claude/hooks/tests/fixtures/composition-spine/oversized/manifest.yaml` cites reads.create. Valid additive required field, no old expectation weakened.

Other test/fixture additions are new files. No unexplained deletion or changed existing regression assertion found.

## Nits and operator actions

None retained. No operator actions. The report's substrate log-route limitation is outside this diff and does not explain or remove the findings above.

## Phase request

Request `check.repair` with verdict `fix`. Actual command result recorded below after submission.

`akrogon phase image-slot-assignment check.repair --slot B --verdict fix` returned `recorded`. B's verdict is recorded. Initial peer verdict remains outstanding, so no phase movement is claimed.

## 2026-10-09 check.repair

Repair base: 8d9ff79bdda0e428e4bdbf4ba280336d724c89fc.
Repair head: 9d22fbdb7 (final SHA from git rev-parse HEAD).

### Repaired

- B F2: test c9e24a8c2, fix 64139cf66. Template media_path no longer substitutes for a manifest entry. F2-before.log: expected missing, received undefined. F2-after.log: 16 pass, 0 fail.
- A F1 / B F3 (same defect): test 75507608e, fix 166e01858. Template src/data family files now join by writer entity identity. F3-before.log: new template test fails. F3-after.log: 17 pass, 0 fail. The recorded template replay also passes the live coverage verifier after this repair.
- A F2: test 6cd32f215, fix e9ad4d216. Missing pool maps represent an empty pool, producing empty_pool gaps. A-F2-before.log: assign returned 1 instead of 0. A-F2-after.log: 18 pass, 0 fail. The old unreadable-map test expected ENOENT for a state this finding establishes as valid, so its invalid-input assertion now uses an absent data directory. The test-change trailer cites brief C4 and A F2. Existing present map parsing errors remain errors.
- B F4: test 0853c514f, fix d6c632a07. Explicit reviewed custom bindings may share a photo in composition and wired domains. Pool-picked and template bindings still take the shared-identity check. F4-before.log: reviewed reuse test fails. F4-after.log: 19 pass, 0 fail. Existing shared-template and shared-unreviewed-wired tests remain green.
- B F6: verification commit 9d22fbdb7 adds the missing recorded-template recheck proof. This is a missing-proof finding, not a new behavior implementation. Before: the recorded repair test inspected composition JSON and launcher flags without invoking recheck. After: the replay uses the unchanged committed repaired template, its assignment entries and component map, adapts it to the documented services/plumbing.json data boundary, materializes real JPEG bytes for the assigned source and public reference, and invokes the actual verify-composition-coverage.js CLI. Complete repair passes, clearing the images array fails IMAGE_SLOT_UNASSIGNED, and removing public bytes fails IMAGE_PROP_ASSET_MISSING. F6-after.log: 7 pass, 0 fail. Recorded transcripts, outputs and placeholder capture hashes were not hand-edited. Generated bytes are boundary-proof fixtures, not a claim that the old capture included binaries.

Evidence is under implementation/check-repair-B-evidence/. Each behavior defect has its own failing-test commit followed by its own fix commit. Every changed old test file has the cited Test-Change trailer. hooks:typecheck passes (typecheck.log). No plan/design edits, external mutations, operator actions or reusable Nits. A N1 is already explained by the existing resolveMediaBytes comment, and A N2 describes repaired historical behavior, so neither remains a current concern.

### Handed to A

- B F5: audit/repair contract correction plus required fresh live audit and repair recordings. The current audit treats a manifest proposal as a filled composition while extraction only carries composition images[]. Correcting that model stage changes its recorded gap set and repair behavior, requiring re-recording under brief C9/plan D9. The template case must retain distinct per-entity assignments while supplying the correct extraction handoff, rather than writing one entity's sample into a shared template. This is not safely complete as an isolated predicate edit. Handed as one coherent Fix under check-issue's required-live-run/large-pass exceptions. The existing post-assign suggestion-only reproduction remains valid and F5 is explicitly open.

### Done-criteria and checks

C1/C2 post-assign gap outcomes remain blocked by F5 and are not claimed complete. Existing empty-plural and four-card negative checks run in the assignment suite. C3 missing manifest and template join are now tested. C4 absent/empty pool is tested. C5 reviewed preservation/reuse and pool revision tests pass. C6 existing normalization assertions pass, while the end-to-end binding issue from F5 remains open. C7/C9 recorded repaired-template slot/bytes recheck now runs at the live verifier boundary. C8 unchanged recorded per-gap handoff assertions pass. C10 runs through the full hooks:selftest check.

All configured checks are being run with their exact configured commands and locked setup. Terminal statuses and log paths will be appended before the phase transition. Merge checks are not run by this seat.

Final repair head: 9d22fbdb7e4a9203babe0a610476874d4c1b23e3.

Terminal check results: parity=0, contracts=0, test=0, test_changed=0, selftest=0, recorded with exact commands in implementation/check-repair-B-evidence/checks.json and same-name logs. hooks:selftest: 3055 pass, 5 existing todo, 0 fail across 211 files, 122.31 seconds. hooks:typecheck=0 and the existing 18 image-prop wiring fixtures pass. Working tree clean and diff whitespace check passes.

F6 sensitivity proof: a temporary Node preload disabled only runImageSlotRecheck in the child verifier. The new recorded-repair test turned red at the missing-slot assertion (expected exit 1, received 0). See F6-disabled-recheck.log. Production files were untouched and the temporary preload was removed. The ordinary full selftest subsequently completed green.

All doable repairs are complete. F5 remains handed to A, so request check.fix rather than merge. No operator-only items remain and no base-failure disposition was needed: deliberate red tests were traced directly to their reviewed defects or the explicit sensitivity break.

`akrogon phase image-slot-assignment check.fix --slot B` returned `moved check.fix`. Next owner is implement-issue slot A for F5.

## 2026-10-09 check.review after check.fix

Repair base / prior B repair head: 9d22fbdb7e4a9203babe0a610476874d4c1b23e3.
Reviewed head: 854e7a009f9b3e20bb441785256db89248cf0caf.
Verdict: fix.

Scope: only slot A's repair diff since 9d22fbdb7 and confirmation of the existing findings. No new initial-review scope or peer contact. Worktree clean. No implementation changes or commits.

### Verification

Read the check.fix report, code/test diff, changed recording findings and provenance, and the fresh audit/repair transcripts. The recordings point to corrected source revision ff1f023403208678e77162055a6178691b195f6e. Real child execution and tier metadata replay successfully. Audit now records the previously hidden about suggestion-only gap, for four total image gaps. No AREA.md changed. Existing audit/repair and extraction contracts remain the docs describing the changed flow.

Locked configured dependency setup succeeded. `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts`: 27 pass, 0 fail, 177 assertions (implementation/recheck-B-evidence/targeted.log). Slot A reports hooks:selftest 3056 pass, 0 fail, 5 todo, plus typecheck and the 18 wiring fixtures green. Reused that evidence for the whole-suite checks. The targeted rerun and the following template-chain probe address the specific unresolved F5 concern.

### F5 remains partially unresolved: the shared template repair cannot deliver distinct entity picks

The custom suggestion-only/card gap part is repaired by ff1f02340: a manifest entry no longer hides an unfilled composition slot. The fresh audit recording proves that part.

The template handoff part explicitly recorded in the previous `Handed to A` entry remains unimplemented. The changed predicate now requires a template-level media_path to close every manifest-covered template slot (`image-slot-assignment.ts` checkComposition). The unchanged live `targeted/missing-slots.md` repair writes an individual page's assigned.source_identity into the shared template section's images[]. The unchanged content-extraction Step 3b preserves that same images array into every member's data. There is no per-entity assignment lookup in that extraction/wiring flow.

Source: brief C3's two-entity template scenario, the committed recorded service template structure, the live repair subroutine's field write, and the live extraction contract's verbatim preservation. This is the template part of the original F5 handoff, not a new initial-review finding.

Trace: implementation/recheck-B-evidence/F5-template-chain.log runs the actual assign/check CLI with the recorded service template expanded to plumbing and heating. assign first produces two distinct entity picks. Applying the documented repair writes plumbing's source to the common section. Composition check exits 0 with no gaps, although both entities now inherit that one photo. Passing the actual preserved binding into the documented services/<entity>.json data files makes check --data exit 1 with shared_identity on both entities. Re-entering the audit's Step 0 assigns the shared template path to both entities as reviewed and the next composition check also exits 1 with shared_identity on both.

Consequence today: the repair cannot close a multi-entity template image obligation while preserving the required distinct assignments. It either fans one sample photo across entities and fails pre-assembly, or the next audit rejects the same shared sample. Criteria C3 (no template sample reuse), C7 (repair followed by successful recheck), and the already-recorded F5 extraction handoff remain unmet.

The changed wired-join test does not prove that handoff: it writes alpha's pick into the common template, then manually invents different alpha/beta public URLs. Actual extraction preserves the common media_path and cannot produce those distinct references from that input. The recording still has one template member, so its replay cannot catch the multi-member defect.

Required repair: carry the per-page assignment into the real template extraction/wiring boundary, or use an equivalent entity-specific composition representation. Preserve reviewed custom bindings. Add the two-member repair-to-extraction-to-recheck proof using the assignments actually carried by the live boundary, including another audit entry. Re-record any model instructions affected by that correction. Do not resolve this by weakening the shared-identity predicate.

### Earlier findings and test trailers

B F2, A F1/B F3, A F2, B F4 and B F6 remain resolved by B's prior commits; their regression tests and single-entity recording recheck remain green. F5's gap detection is repaired, but its entity-specific delivery obligation remains open as above. No other blocking finding is added.

- ff1f02340: image-slot-assignment.test.ts trailer cites B F5. Updating the post-assign gap expectation and adding the suggestion/card regression have a valid criterion source. The modified wired-join fixture does not establish the actual multi-entity repair flow, as detailed above.
- ff1f02340: media-intake-spine.test.ts trailer cites B F5. Adding the about gap matches the real checker and fresh recorded finding.
- 854e7a009: recordings trailer cites B F5 and recapture under corrected semantics. The recording replacement has a valid real-run source and preserves provenance. Fresh replay confirms its four-gap outputs and manifest handoff.

No retained Nits, operator actions or required operator environment values. Local proof fixtures were removed. No base rerun applies: the specific template-chain failure is explained by the reviewed repair and existing F5 obligation. Request check.repair with verdict fix.

`akrogon phase image-slot-assignment check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-09 check.repair, second pass

Head: 854e7a009f9b3e20bb441785256db89248cf0caf (unchanged since latest reviewed head).

Read the latest recheck finding. F5 is the only remaining Fix. No new independent code repair is available without changing the planned template binding and supplying its missing extraction unit. Earlier repaired findings remain closed. No code, tests, plan or design changes and no commits in this pass.

### Handed to A

- F5: plan D5 explicitly tells repair to write an individual manifest entry into shared template images[]. That conflicts with D1/design Assignment 3a's distinct per-entity manifest bindings. The live extraction Step 3b only preserves the shared array, so the planned per-entity consumption unit is missing. Correcting D5 and adding that unit, along with required live model recaptures, belong to A under the check-issue plan-change/missing-planned-unit/required-live-run exceptions. This is the same unresolved finding, not a request for another gap-predicate-only change.

Concrete completion requirements for A:

1. Revise the plan's template binding/repair decision so that a template section does not acquire one entity's literal media_path for all members. Keep the existing reviewed custom-page behavior.
2. Implement the per-entity assignment handoff at the actual template extraction/wiring boundary. Bind by the current writer entity, section and slot. Ensure audit re-entry preserves those distinct picks rather than converting the shared sample into two reviewed entries. The existing assignment manifest is the authority; no public-copy or pool-creation work is needed here.
3. Prove the real two-member flow with both different assigned sources: assignment, documented repair output, actual extraction/wiring handoff, successful pre-assembly check, then another audit. Derive wired references from what that boundary carries, rather than manually assigning different page URLs unrelated to the repaired template. Keep missing-entity and shared-sample negatives failing.
4. Update affected audit/repair/extraction instructions and re-record the affected model runs as required by C9. Run the plan criteria and configured checks.

Verification reused because HEAD and the diff are unchanged: implementation/recheck-B-evidence/targeted.log has 27 pass, 0 fail; F5-template-chain.log has the remaining criterion-C3/C7 failure, including the next audit. Slot A's current-head selftest proof is 3056 pass, 0 fail, 5 todo. No new check rerun is justified for this artifact-only disposition. No merge checks, operator actions, live mutations or retained Nits. No objective-completion claim: the two-member template criteria remain unmet.

Request check.fix for A to complete F5.

`akrogon phase image-slot-assignment check.fix --slot B` returned `moved check.fix`.

## 2026-10-09 check.review after check.fix round 2

Repair base / previous reviewed head: 854e7a009f9b3e20bb441785256db89248cf0caf.
Reviewed head: b8e818987a6430ac5315c9967834db49bd7210ab.
Verdict: ready.

Reviewed only this repair diff and its affected live contracts. Worktree clean, no review commits or implementation edits. No AREA.md changed. Read revised plan D5/D7, the new report entry, template assignment/checker changes, actual extract-template-family CLI and its member discovery, changed repair/extraction docs, changed tests/golden, and fresh repair recording. Template members are discovered by writer unit_id, matching the manifest page key used by assignment and extraction. The updated extraction doc identifies the same real member-bound behavior as the script.

### F5 resolved

- Shared template media_path no longer enters reviewed assignments or consumes a pool identity. Assign picks independently for each actual entity.
- The template composition check requires its per-entity manifest binding, while custom suggestion-only/partially filled slots still require media_path. Missing-template-entry and shared-identity checks remain active.
- Template repair verifies the manifest instead of writing one entity's path into the shared section.
- Actual extract-template-family.ts resolves each declared slot from page|consumer|slot and places that entity's source_identity into its extracted images array. It removes shared placeholder media_path values. The existing image-prop-wiring phase receives those separate paths.
- The two-member proof drives real assignment and real extraction, asserts each member's extracted images equals its own manifest entry, checks wired member slots, and re-enters assignment/audit without shared_identity or conversion to reviewed samples. The unchanged custom gaps in its fixture are outside the template assertions and are still reported rather than treated as passed.
- The recorded single-member repair is re-captured with no shared media_path, replayed through actual extraction and the real pre-assembly verifier. Its missing-slot and missing-public-file negatives remain active.

Earlier A F1/B F3, A F2, and B F2/F4/F6 remain resolved. No blocking defect introduced by this repair was found. No retained Nits or operator actions.

### Verification evidence

Configured locked setup succeeded. Specific changed-code and extraction concerns justified these reruns:

- Assignment + media spine: 29 pass, 0 fail, 196 assertions, including two-member extraction/re-audit and recorded repair slot/bytes negatives. Log: implementation/recheck-B-round2-evidence/targeted.log.
- `bun run test:extract-template-family`: all extraction fixtures pass, including changed pass-three-families and the stale-member coverage rejection. Log: implementation/recheck-B-round2-evidence/extraction.log.
- Before/after check using the current pass-three-families member fixture and its authoritative assignment manifest: the prior extractor at 854e7a009 emits the shared harrison-1/2 paths and fails the member-binding assertion, while the repaired extractor emits harrison-card-a/b from the manifest and passes. Both CLIs complete with exit 0, so the asserted behavior comparison, rather than process exit, establishes the regression. Log: implementation/recheck-B-round2-evidence/extraction-before-after.log. Prior code was run from a temporary copy with imports directed to the installed repository dependencies. Temporary copies/fixtures were removed and production files were untouched.
- Reused A's current-head report evidence: hooks:selftest 3058 pass, 0 fail, 5 existing todo across 211 files; hooks:typecheck clean; 18 image-prop wiring fixtures pass. Prior configured parity/contracts evidence is unchanged by this localized repair. No merge checks run by review.
- Diff whitespace check passes and working tree is clean.

### Test-Change sources

- 5ab432e3d, image-slot-assignment.test.ts: cited B F5 template correction and revised D5. The removed template suggestion-gap expectations conflicted with the now-real member manifest consumption boundary. Custom gap assertions remain. New shared-placeholder test verifies two pool identities and no reviewed fan-out.
- 5ab432e3d, media-intake-spine.test.ts: cited B F5/C3/C7. Replacing the shared-path assertion with manifest-bound extraction matches the fresh real repair output; slot and bytes negatives remain. The two-member case covers the previously missing flow.
- 5ab432e3d/b8e818987, pass-three-families fixture and harrison golden: cited B F5 and the member-binding contract. New assignment-manifest entries explicitly bind card-1/card-2 to harrison-card-a/b, so the old shared template harrison-1/2 expectation is now wrong. The before/after CLI proof confirms the cited source instead of merely updating expected text.
- Fresh repair recording replacements are sourced by the real capture under the revised missing-slots instructions and replayed with model/tier/provenance checks. The audit instructions and its fixture gap set did not change in this round, so its prior capture remains applicable.

All open findings are closed. Request merge with verdict ready.

`akrogon phase image-slot-assignment merge --slot B --verdict ready` returned `moved merge`.

## 2026-10-09 merge, solo attempt 10013832-8897-46ff-9f0d-cd016954e63b

Prior reviewed head: b8e818987a6430ac5315c9967834db49bd7210ab.
Old base: 9722632da1f732838e7a627376ec23a97ad38ad5.
Fetched origin/main target and refreshed AKROGON_BASE: 3242386419a56d085d85285bceda02e49a800d2c.
Resolved/rebased head: 5a17f9c562dcccafbd85c95cc1aaf8050e6550b5.

Rebase conflict: media-intake-spine.test.ts had overlapping stage-summary/STANDINS/test-label edits from video-intake-optimizer and image-slot-assignment. Preserved all real stage-2 video tests and stage-3 assignment tests, removed both replaced stage-2/stage-3 stand-ins from the active list, and retained stages 4-6 stand-ins. Only the stand-in test label and header description changed around the retained video tests. The source is both leaves' stage-owner spine rule: landed stages replace their own stand-ins, and existing real stage tests remain. No existing regression assertions were weakened.

`git range-diff 9722632..b8e818987 324238641..5a17f9c56` evidence saved before checks at implementation/merge-B-evidence/range-diff.log. Rebase complete, working tree clean. No extra commit or external live mutation. Required configured checks and merge check will be recorded below before the command-owned push.

Merge checks on 5a17f9c562dcccafbd85c95cc1aaf8050e6550b5: parity, contracts, test, test_changed, selftest and merge verify all exited 0. Exact commands and terminal statuses are in implementation/merge-B-evidence/checks.json, with same-name logs. hooks:selftest: 3290 pass, 3 existing todo, 0 fail across 225 files (140.56s). framework:verify completed successfully. The suite-created untracked Python __pycache__ directory was removed. No advisory failures. Completion-owner context read: media-delivery/ISSUE.md and both image-slot-assignment and site-media-publisher briefs. The publisher leaf remains open, so this solo landing is not expected to complete the whole media-delivery owner.

`akrogon phase image-slot-assignment merged --slot B --check --attempt 10013832-8897-46ff-9f0d-cd016954e63b` returned `ok`. The corresponding `merged` call returned `moved merged` with exit 0. Tested/pushed head: 5a17f9c562dcccafbd85c95cc1aaf8050e6550b5. No issue complete or epic complete line was printed, so no broadcast is due.
