# G1 rebuttal — Slot B

Disagreements only. Sources inspected 2026-10-25. Repository implementation and test evidence is tier better-than-training. Proposed changes below are tier model-knowledge unless stated otherwise.

## path-identity (#390)

no disagreement

## visible-measurement (#391)

### F1 — The proposed browser proof bypasses the failing production path

Disagreement: adding an opacity fixture only to `test/motion-probe/motion-probe.spec.ts` would not establish that activation fixes #391. The existing suite imports expression builders, then uses Playwright `page.click` and `page.evaluate`. Its `probeClick` does not call production `runMotionProbe`, `probeControls`, `loadState`, `bcOk` or `activateTab`. It can prove polling-expression behavior while the actual tab lifecycle remains broken.

Evidence [better-than-training]: `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts`, imports and `probeClick`; production `kit/scripts/lib/motion-probe.mjs`, `runMotionProbe`, `probeControls`, `loadState`; `.claude/skills/_shared/libraries/page-measure.mjs`, `evalOnPage` and `activateTab`.

Change: retain expression-level tests for the stable-geometry issue, but require a local integration test through the production probe and installed browser adapter. Establish that the test fails before the fix and passes afterward. Include controlled open, modal close, reduced-motion and script-disabled loads, and preserve scrolled/initial behavior. A forced-hidden case must exercise real document visibility or a controlled adapter seam, not merely inject a finished status record. No paid model or outside service is necessary.

### F2 — A new top-level harness status is not yet justified

Disagreement: the pick commits to “one new harness status” before showing why the existing `unknown` state plus a reason cannot express missing visibility evidence. My opening map endorsed verifying activation, not adding a new status.

Evidence [better-than-training]: `motion-probe.mjs`, `probeItem`, already emits `status: 'unknown'` with `status_reason: 'unmapped'` and reason-bearing load fields for unmapped items. `subroutines/phases/rendered-variant-review.md` describes the existing status vocabulary and judges unknown evidence explicitly. `.claude/hooks/tests/motion-probe-judgment.test.ts` also enumerates that vocabulary. These are existing consumers that a new status would widen.

Change: first use `unknown` with a precise harness reason and measured visibility evidence at each affected measurement/load result. Explicitly teach the judgment route that hidden-document evidence is a harness coverage gap, cannot produce a design-defect repair and cannot count as acceptance. If a distinct status is still chosen, name the concrete functional limitation of `unknown` and cover every consumer. “Distinct from not_visible” does not itself require another top-level enum value.

### F3 — The rejection misstates B's proposed scope

Disagreement: “activateTab only in the controlled branch (B O1 lean)” narrows my proposal incorrectly. B D2 preferred activation after state-changing operations for controlled open, modal close and load-state measurement, with visibility verified. B Q2 explicitly included reduced-motion, script-disabled, scrolled and initial states. It was not one unverified call in `probeItem`'s controlled branch.

Evidence [better-than-training]: my own opening return, `slots/map-B.md`, G1 D2 and Q2. Production `motion-probe.mjs` has separate measurement operations inside `probeControls` and `loadState`, so the distinction changes implementation scope.

Change: record the actual remaining fork as activation at each affected production measurement entry versus a shared motion-probe measurement helper. Either must cover all those operations and verify visibility. My objection remains to unconditional activation in the unrelated shared `evalOnPage`, not to a shared helper confined to this probe. Reject the genuinely incomplete single-branch option without attributing it to B.

## review-verdict (#392)

### F4 — “Completed fail verdict” needs an explicit separation from execution failure

Disagreement: the pick's log instruction is underspecified. Removing `HALT:` does not make a log repairable if “fail” is also written into execution result/status fields. The planned proof must cover the exact resulting log artifact, not only a hand-authored passing substitute.

Evidence [better-than-training]: `.claude/skills/_shared/scripts/batch-lane.ts`, `repair`, rejects `status: failed`, parsed `outcome === 'FAILED'` and residue coverage independently of HALT. `.claude/hooks/posttool/skill-completion.ts`, `completeDispatchResult`, independently blocks failed result and failed status. `.claude/workflow/orchestrator/parallel.md`, Repair Lane, separates worker outcome from gate acceptance.

Change: specify that execution completion remains DONE/success with complete coverage when the review completed, while the separate review verdict is fail and its bound repairs remain pending. Keep execution failures as failures. Run the resulting complete log through both actual consumers, then prove the failing review cannot close its phase through normal completion as well as explicit `advance-phase`. Finally prove a fresh accepted rerun can close. This clarifies existing semantics without changing the global completion rule.

## Split

no disagreement
