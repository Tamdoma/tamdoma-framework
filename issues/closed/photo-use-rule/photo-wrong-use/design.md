# Design: photo-wrong-use

## Binding decisions, verbatim

### Wrong-use photo rule (/home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-use-rule/forks/wrong-use-rule.md, `## Taken`)

A's picks under Full autopilot, 2026-12-03. Not operator words.

1a 2a 3a 4a.

- 1a: the rule's possibility clause becomes, at version 1.3.0: "Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect." Every other sentence stays byte-equal. Reason: it is the only wording measured to fail the capped needle and the overhang photo on the production judge, it states the whole class (L2 cut) and it adds one phrase to the sentence that already owns possibility (operator's words: no stacking). Rejected 1b: the judge excused orientation as "still works". Rejected 1c: restates the reported cases.
- 2a: the crop sentence stays as in 1.2.0. Reason: no run shows an object crop changing a verdict (B arm 4; two Opus runs on the upside-down photo cropped the clip and still passed). Rejected 2b: words and image reads on every review for no measured gain. Standing dissent: C (2b), for scenes with no hand or face near a tool.
- 3a: no producer change. Reason: the reported photos were operator drops, not photo-generate.ts output. Rejected 3b: could not reach them, and is a deny-list (signpost 1a).
- 4a: the proof form of #869 and #917: three homes agree at 1.3.0, a 1.2.0 verdict is not carried, the four committed rendered-review recordings re-record one after another under the standing grant, and the reviewing seat reads the re-recorded verdicts. Rejected 4b: a paid call bought for a model choice (standing design); B withdrew it.

Binding avoidance mechanisms: copies kept equal by check-photo-relevance-rule.ts; no case or test pins a judge's verdict; client photos are never committed or fetched by the leaf.

Stated costs, carried into the leaf as unproven: the upside-down clipboard is not caught on the production judge under any wording tried (B R8); a judge may fail photos the operator would approve (B R2; the accepted needle failed on its grip in both Opus runs).

Correction 2026-12-03 (A, after B's leaf review F4, F5; slots/leaf-review-B.md). 1a reason, corrected: on the production judge A's "could not work" draft gave the same five verdicts as 1a; 1a is picked because it alone failed all three reported photos on Fable 5.2 (B arm 3), its Opus runs used neutral file names, and "cannot have in the scene shown" removes the "still works" excuse the Opus judge gave under the draft. 3a reason, corrected: the reported photos are not photo-generate.ts output and their origin is unrecorded (the intake calls them generated); the pick is unchanged.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-use-rule/forks/signposts.md, `## Taken`, items that apply)

- 1a: fix the earliest producer; add no new model veto layer and no growing list of prompt clauses. 3a: one implementation per job (one rule text, two verbatim copies). 5a: no migration layer; the version bump re-judges each placed photo once on its next review.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation: the rule agreement and the carry expiry have one right answer and are tested. Whether a visible object is shown as it really works is the judge's choice: no case holds an expected verdict, no test pins a recorded verdict, and the reviewing seat reads the re-recorded verdicts. The re-recordings are needed because the rubric pin binds each recording to the rubric bytes (fresh-call trigger: the rubric is model-facing and the change reaches the photo verdicts). No new machinery: the existing recorder and replay suite.

## Held disagreements

- not a decision, the decision stands. Against 2a: C holds that the crop sentence should also name each tool or object in use (whole object and where it meets a body or surface), because a photo with no hand or face near a tool gets no zoom. Evidence: none of the three reported photos had that shape; two Opus runs that cropped the clip did not change the upside-down verdict. Consequence if C is right: a small tool defect away from a hand or face can pass. Raised by C (slots/wrong-use-rule-rebuttal-C.md); unanswered by the operator.

## Leaf architecture

- Owned: `.claude/skills/_shared/libraries/satellite-review-records.ts` (`PHOTO_RELEVANCE_RULE_TEXT`, `PHOTO_RELEVANCE_RULE_VERSION`); the rule copy and version in `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` and `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, including that file's example JSON `rule_version` (edited by hand and confirmed by `check-photo-relevance-rule.ts --check-subroutines`, which has no write mode); `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` (its version pin and clause assertion move from 1.2.0 to 1.3.0); `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (its `verdict()` helper's rule_version; the 1.1.0 expiry case is replaced by the same case for 1.2.0, red before the bump, so one test guards the mechanism (B F3)); the photo-carry case's `case/sites/site-1/08-review/prior-review.json` rule_version, moved to 1.3.0 before re-recording so entry 0 still carries (C); the four recordings under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/`; and in `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` only the test "nav-wrap recording fails the 1024 home header with a design finding naming the wrapped labels" (B F2).
- Consumers: `satellite-review-records.ts` `photoInputKey` and `buildPhotoCarry` key carried verdicts on the rule text and version; `prepare-rendered-review.ts` `requirementsFingerprint` hashes the rule identity, so a fresh request starts; `verify-rendered-review.ts` `requirePhotoVerdicts` refuses a verdict whose `rule_version` differs from the constant. Carry expiry and the fresh request need no code (C).
- Order: after the bump, `photo-carry.test.ts`'s photo-carry and nav-wrap recording replay cases fail through `requirePhotoVerdicts` until criterion 3 re-records them; the expiry case is green at once. The file is wholly green only after the re-records (C).
- Recordings: each re-record is committed before the next run starts, because the consumer builder refuses a dirty tree (photo-anatomy-crop report). A recorded verdict's result, `shows` or `failure` is a model choice and is never pinned by a test; a test that pins one is a false expectation under standing design and is removed with its reason. The nav-wrap test's assertions on the recorded P1 result and on design-finding wording pin the reviewer's choice; when the nav-wrap re-record does not reproduce them, the leaf removes those assertions with that reason and keeps the capture check (`label_lines` non-empty), as photo-anatomy-crop did for photo-carry. The same applies to any other assertion a re-record breaks that pins a verdict, `shows`, `failure` or finding wording. Function checks (verdict existence, carry wiring, rubric pin, replay) are never removed.
- Exclusions: any change to `photo-generate.ts` or its `CONSTRAINTS` (fork Q3: the reported photos did not come from it); a committed case holding client photos or an expected verdict (fork Q4); the face rule for photos with no generation record (recorded only, chart Off route); carried verdicts on consumer networks, which re-judge once on their next review (signposts 5a).
- No blocked-by: no open leaf owns these files' rule text.
