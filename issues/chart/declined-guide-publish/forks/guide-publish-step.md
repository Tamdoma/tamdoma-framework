# Guide publish step

## Question

### Q1 · What exactly does the general declined guide gain, and where?

The "Loading gtm-container-import.json" section of `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2` (:69-88) ends at step 6 "Review the preview before confirming". Which numbered step is added, what ID does its check compare against, and which other files (the `Target container:` line, `subroutines/apply/declined-import.md` Step 6 api-log note, offer bullets) change or stay?

### Q2 · How is the leaf's done-criterion proven?

The guide is written by the model writer from the template (`subroutines/output/write-deliverables.md` Step 6); no deterministic renderer exists. The template section is already guarded at the template-text boundary by `assertImplementationGuideOfferGate` in `.claude/hooks/tests/analytics-config-contracts.test.ts`. Is the proof that template-text test, or a recorded real writer run under the standing-design recorded-output rule?

### Carries

- Opening map (shared, `issues/chart/satellite-audit-blockers/slots/map-merged.md` C10): confirmed (A,B); settled lean: general publish step in the template producer, no API calls on the declined path (A,B); B: container API ID is not the public GTM ID, the check must use the saved public-ID sink; proof: rendered guide for ordinary and offer clients (A,B); recorded-output rule if proven through the model writer (B).
- Map X2 (A note): the recorded-output rule applies only where a criterion is proven through the model stage; template or script behavior can be proven at the template or script boundary. B rebuttal R5 (`map-rebuttal-B.md`): no deterministic render boundary exists, so substituting placeholders or checking template text is not proof through the model consumer.
- Prior lock: analytics-apply-declined chart greenfield-ids decision (2026-10-17) leaves new containers unpublished at intake.
- Intake expected behavior: "The general declined guide ends with a numbered step to publish the imported workspace changes in the intended container, checking that the container's public ID matches the site's saved GTM ID. Offer-specific evidence steps stay separate."
- Related fork paths: none in this chart.
- Operator corrections: none.

## Findings

Merged notes: [slots/guide-publish-step-merged.md](../slots/guide-publish-step-merged.md), B notes [guide-publish-step-B.md](../slots/guide-publish-step-B.md), B rebuttal [guide-publish-step-rebuttal-B.md](../slots/guide-publish-step-rebuttal-B.md).

- better-than-training · template `kit/templates/implementation-guide.md.j2` `## Loading gtm-container-import.json`, 2026-10-20 · numbered steps end at 6, publish only in the offer after-export bullet, `Target container:` uses `{container_id}` · set the step position and the ID line (A,B).
- better-than-training · `subroutines/api/resolve-target.md` (`public_container_id = response.publicId`), `subroutines/decisions/container-type.md` (sink key `gtm_container_id`), Google Container resource `containerId` vs `publicId` (B, docs only) · the public ID is the sink value `{analytics_public_id_value}` (A,B).
- better-than-training · `subroutines/apply/offer-import.md` Step 2 checkpoint already tells offer operators to publish · offer path needs no change (A).
- better-than-training · `subroutines/output/write-deliverables.md` Step 6 model-populated, `kit/templates/README.md` no template engine, `assertImplementationGuideOfferGate` text-only (A,B) · shaped Q2.
- The contract test runs in `hooks:selftest` (`framework:verify:fast`, merge_checks only), so the leaf proves through its own test command (A).
- Disagreement Q2: B holds the delivered-guide criterion needs writer captures (R3) and that the existence of a usable writer launch is unresolved (R4).

## Taken

A's pick under autopilot, 2026-10-20: **1a 2a**.

- Q1 1a: add numbered step 7 after step 6, outside the offer bullets: check the container's public ID shown in GTM equals `{analytics_public_id_value}` (`gtm_container_id` in `src/data/analytics.public.json`); on a mismatch stop and do not publish; otherwise Submit → Publish. The `Target container:` line shows `{analytics_public_id_value}` instead of `{container_id}`. `subroutines/apply/declined-import.md` Step 6 and the offer bullets stay unchanged. Reason: removes the missing action at its source with one ID source. Rejected: api-log instruction (wrong artifact, duplicate), offer-only publish (ordinary clients broken), keeping `{container_id}` (numeric API ID beside a public-ID check), automated publish (breaks the declined no-API rule).
- Q2 2a: the done-criterion is scoped to the guide template the writer is instructed to use; proof is the leaf's own extension of the template contract test, failing on the current template and passing after. Narrowed scope recorded: the delivered model-written guide is not proven. Reason: the defect is a template omission, which this test catches; writer fidelity to the template is shared by every template line and not introduced here; 2b makes a medium-urgency text fix wait on operator grant approval and a launch path not established. Rejected: 2b writer captures under a paid grant.
- Standing consultant dissent: B R3 (template-only proof leaves the delivered-guide expectation unproven) and R4 (writer launch availability unresolved).
- Binding avoidance mechanisms: stop-on-mismatch before publish; the sink public ID in both lines; offer bullets untouched; the test fails before the fix.
