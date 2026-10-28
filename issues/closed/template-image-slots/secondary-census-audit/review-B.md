# Review B: secondary-census-audit

Date: 2026-10-28
Phase: check.review, initial blind review
Base: 30aa3d723b4927520cc7442c9df2d4d1320efe0a
Reviewed head: c81cf12b83bb2a8e202f2a99657a00577dad3238
Verdict: fix

## F1 — Criterion 6's positive spine outcome is not proven

Location: .claude/hooks/tests/media-intake-spine.test.ts:343-376, stage 3b.

The brief requires the media spine's real assignment stage to expand a template while a SECONDARY writer page is listed at compositions/_secondary-units.txt. The stage's positive run never observes template expansion. Its one-photo pool is consumed by custom page about, so the resulting manifest has only about|hero|image and no plumbing slot. assigned > 0, a nonempty revision, valid slot metadata, and no privacy slot all pass without any template member being assigned. The later plumbing gap also cannot prove expansion: checkComposition independently enumerates template pages[].

Evidence from the actual committed spine pack, through real assign on the reviewed head: exit 0, assigned 1, gaps 4, template_member_slots []. An isolated diagnostic then changed only the assignment of resolved.families to an empty Map, retaining all membership validation, and ran the actual stage 3b test with its script path redirected to that copy. Stage 3b still passed (1 pass, 18 assertions). The worktree was never modified. This is a specific criterion-6 proof gap, not a claim that product expansion is currently broken.

Consequence today: the claimed criterion-6 green does not distinguish expanded templates from templates left unexpanded, the behavior this leaf must prevent. The CLI positive case covers criterion 1 separately, but does not prove this spine scenario's positive result.

Required correction: use the existing stage 3b runner and fixture helpers to add a positive scenario with enough eligible pool entries to observe the template member's assignment, with privacy in the fixed SECONDARY file and no privacy composition. Assert the member's manifest slot, retain the refusal scenario, and show that disabling template expansion turns this positive proof red. No new runner or paid capture is needed. Refresh the affected proof and report. Under check.repair's missing-case rule, this proof correction belongs to A.

Kept evidence, read back with akrogon log:

- check review-b-stage3-outcome: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-review-b-stage3-outcome-1793155413116-2204969.log
- check review-b-stage3-expansion-disabled: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-review-b-stage3-expansion-disabled-1793155448898-2216160.log
- Earlier planning c6 red: /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c6-1793154759420-2023477.log asserted plumbing membership. A subsequent c6 red, /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c6-1793154898059-2033289.log, instead failed the refusal assertion. Current stage 3b contains no positive plumbing membership assertion. The report therefore cannot use the earlier positive assertion failure as proof that the current test catches failed expansion.

## Verification and scope

- Read the authoritative brief, design, plan, implementation report, ponytail guidance, standing design, reference index and affected contracts. The installed skill's missing lesson-rule link was resolved to /home/ivan/Work/infra/akrogon/skills/lesson-rule.md.
- Reviewed all 11 changed paths and both commits. No AREA.md or lesson changes occur in this diff. The skills/hooks area pointers and composition contracts were followed. Code worktree remained clean, with no review commit.
- Product membership resolution runs only when template documents exist and precedes normalization or manifest writes. Required-input checks and resolver refusal propagate to the CLI's error channel. Custom-only assignment avoids census inputs.
- Criterion 5's validator and audit contracts correctly name the fixed file, preserve the empty-file rule, and halt with assign's error output. No inputs.secondary_path resolution remains in the audit doc.
- Accepted the design's explicit limit on stage 3a: recorded findings replay only through check; no claim that a fresh model followed the changed audit instructions is proven. No paid model launch or external live action was performed.
- Full-file proof c-impl ran all 44 cases after the final commits, including the criterion 1-4 CLI cases and stage 3b's negative case, rather than filtering the suite. No planned cases or runner configuration were disabled. That run is current for the committed tests, helpers and fixture inputs. F1 is the material remaining proof gap.
- check c-impl: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c-impl-1793155205088-2059173.log — read back: 44 pass, 0 fail, 547 assertions.
- check c5: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c5-1793155225198-2083787.log — read back and checked the actual surrounding contract text.
- check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-cheap-1793155249364-2091130.log — existing akrogon verify result on c81cf12b83bb2a8e202f2a99657a00577dad3238, read back. No code change or concern required repeating the configured suite.
- Fail-before evidence read back: check c2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c2-1793154754827-2023062.log and check c3: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c3-1793154755138-2023173.log both show the old CLI returning 0 instead of 1. The current full-file run passes those cases.
- Condition evidence read back: check cond-d2-secondary: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-cond-d2-secondary-1793154837839-2028906.log shows the positive CLI case refusing privacy when the secondary input is deliberately ignored.
- Review diagnostics installed dependencies with the configured flock/setup first. Temporary directories, copied scripts and copied tests were removed on exit. No fixture resource or credential grant was needed.

## Test-Change trailers

Target range: 30aa3d723b4927520cc7442c9df2d4d1320efe0a..HEAD.
All trailers are in test commit d2b4fb8cc43e6b765a153330fafbb2128d446089. The eight changed test/fixture paths are covered under src/test-files.ts's segment rule. The product commit changes none of those paths.

- Test-Change: .claude/hooks/tests/image-slot-assignment.test.ts secondary-census-audit: delete the test expecting unresolvable membership to become gaps (behavior removed), add assign CLI cases for criteria 1-4 (template expansion, UNASSIGNED_PAGE byte-identical refusal, missing census inputs, custom-only without census), and pass census flags to the missing-pool-map case
- Test-Change: .claude/hooks/tests/media-intake-spine.test.ts secondary-census-audit: stage 3b reads SECONDARY from <compositions>/_secondary-units.txt, asserts the privacy member exclusion and an UNASSIGNED_PAGE refusal with an untouched tree; two-member test repoints --secondary
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts secondary-census-audit: seedPack stages _secondary-units.txt inside compositions instead of WORK_TMP secondary.txt, captureAudit drops phaseHandoff inputs.secondary_path, stageRepair points --secondary at <compositions>/_secondary-units.txt — the script is not run in this leaf
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/recordings/audit/inputs/phase-handoff.json secondary-census-audit: drop inputs.secondary_path to match the new audit resolution contract — it is a recorded input seed, not model output; findings/repairs/transcripts are untouched
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/secondary.txt secondary-census-audit: deleted — the SECONDARY list now lives at pack/compositions/_secondary-units.txt under the fixed name
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/_secondary-units.txt secondary-census-audit: new pack seed listing the privacy SECONDARY unit at the validator's fixed Gate 0 path
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/content/manifest.yaml secondary-census-audit: add the privacy SECONDARY writer unit (page_type secondary, pages/privacy.md) so the pack exercises assign's membership requirement
- Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/content/pages/privacy.md secondary-census-audit: new SECONDARY page artifact so omitting it from _secondary-units.txt produces UNASSIGNED_PAGE, not UNIT_NO_ARTIFACT

Judgment: the obsolete unresolved-membership expectation contradicts brief criteria 2-3 and is correctly removed. Custom-only behavior remains covered by the new criterion-4 CLI case. Adding census flags preserves the missing-pool-map test's original property under the new template precondition. Fixed-path fixture/capture changes and the SECONDARY writer artifact follow design D6-D9 and brief criteria 5-6. Recorded model outputs/transcripts are unchanged. The spine trailer's positive-expansion claim remains unproven as F1 explains.

## Nits and operator actions

None. F1 is the only blocking finding.

## check.repair — 2026-10-28

Read both initial reviews, the brief, design, plan and implementation report again. Both reviews cover head c81cf12b83bb2a8e202f2a99657a00577dad3238. A reports no Fixes. B's F1 is the only Fix and remains open. The worktree is clean at that same head.

No B-owned product, documentation or command repair remains. No code, test, fixture, plan or design changes were made, and no commits were created. Existing verification evidence remains current for the unchanged head. Tests were not repeated because this pass only routes the missing proof case. No operator actions are open.

### Handed to A

- F1: criterion 6 lacks a positive spine case that observes an assigned template member with a SECONDARY writer page in compositions/_secondary-units.txt. Existing tool: bun test .claude/hooks/tests/media-intake-spine.test.ts -t 'stage 3b', using the current temporary-directory setup, fixture pack and real assign CLI. Add a sufficient-pool positive case and assert the member's manifest slot, retaining the negative refusal case. Show the positive case fails when template expansion is disabled, then refresh the proof and report. Exception: check.repair explicitly assigns a criterion whose proof lacks only a case runnable by existing helpers to A. No machinery or widened live action is needed.

Disposition: request check.fix for A to correct F1. No move to merge is requested while criterion 6's positive proof remains open.

## check.review re-check — 2026-10-28

Prior reviewed base: 30aa3d723b4927520cc7442c9df2d4d1320efe0a
Prior reviewed head: c81cf12b83bb2a8e202f2a99657a00577dad3238
Handed-off base: 30aa3d723b4927520cc7442c9df2d4d1320efe0a
Reviewed head: d4dedfcab9edb9887b3c0cdc718b201e247c14c0
Verdict: ready

Computed git range-diff between the recorded old and handed-off ranges because the report records a branch refresh. Both original commits are unchanged. The only added commit is d4dedfcab9edb9887b3c0cdc718b201e247c14c0, adding 40 lines to media-intake-spine.test.ts. Reviewed only that repair. No conflicts or main commits require review.

F1 resolved: stage 3b now adds a separate positive run with enough pool entries, using the committed template family and writer content, including privacy and the fixed compositions/_secondary-units.txt file. Real assign writes a plumbing member slot for hero with the expected pool revision, and privacy has no slot. The existing refusal case and recorded-mirror gap expectations remain unchanged. Temporary directories are removed in finally blocks. No product or documented behavior changed in this repair.

Read back the deliberate-break log: disabling template entity expansion now makes this positive case fail at the member assertion, while the restored product passes the same stage 3b command. The current full-file proof runs all 44 tests with 552 assertions. These runs include the new case, and the final verify log identifies the reviewed head. No planned test or runner was skipped, filtered away from its planned scope, or disabled. The stage 3b proof command is unchanged, so no proof-command replacement is involved. No additional run was needed after inspecting this current evidence.

Evidence, each read back with akrogon log:

- check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-recheck-b-repair-diff-1793155710720-2283335.log — range-diff and repair diff.
- check fix-f1-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-fix-f1-break-1793155648813-2272320.log — deliberate break fails because plumbing's member slot is undefined.
- check fix-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-fix-f1-green-1793155653114-2272528.log — stage 3b passes, 23 assertions.
- check c-impl-f1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-c-impl-f1-1793155663999-2272868.log — 44 pass, 0 fail, 552 assertions across both planned test files.
- check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-cheap-1793155680983-2274523.log — configured akrogon verify check on d4dedfcab9edb9887b3c0cdc718b201e247c14c0.

Repair Test-Change trailer:

> Test-Change: .claude/hooks/tests/media-intake-spine.test.ts review-B F1: add the missing positive expansion case B named — grown pool asserts plumbing's manifest slot through real assign; no existing expectation changed

Judgment: the path matches src/test-files.ts and the trailer correctly cites F1 and criterion 6's missing positive outcome. No old assertion, fixture or recording was changed. Initial trailers remain listed above and their judgments stand.

No new Fixes, held Nits or operator actions. F1's prior handoff is closed. Code worktree remains clean, and this review creates no commit. Request merge.
