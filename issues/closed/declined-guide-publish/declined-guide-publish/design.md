# Design: declined-guide-publish

## Binding decisions, verbatim

### Shared opening map (A,B), 2026-10-19

Source: `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C10 declined-guide-publish`. "Confirmed (A,B). Settled: general publish step in the template producer, no API calls on the declined path (A,B). B: container API ID is not the public GTM ID; the check must use the saved public-ID sink. Proof: rendered guide for ordinary and offer clients (A,B); recorded-output rule if proven through the model writer (B)." The proof line is superseded for this leaf by guide-publish-step Q2 below.

### guide-publish-step Q1 (A's pick under autopilot, 2026-10-20): 1a

Add numbered step 7 after step 6, outside the offer bullets: check the container's public ID shown in GTM equals `{analytics_public_id_value}` (`gtm_container_id` in `src/data/analytics.public.json`); on a mismatch stop and do not publish; otherwise Submit → Publish. The `Target container:` line shows `{analytics_public_id_value}` instead of `{container_id}`. `subroutines/apply/declined-import.md` Step 6 and the offer bullets stay unchanged. Reason: removes the missing action at its source with one ID source. Rejected: api-log instruction (wrong artifact, duplicate), offer-only publish (ordinary clients broken), keeping `{container_id}` (numeric API ID beside a public-ID check), automated publish (breaks the declined no-API rule). Binding avoidance: stop-on-mismatch before publish; the sink public ID in both lines; offer bullets untouched. No consultant dissent. Record: `issues/chart/declined-guide-publish/forks/guide-publish-step.md`.

### guide-publish-step Q2 (A's pick under autopilot, 2026-10-20): 2a

The done-criterion is scoped to the guide template the writer is instructed to use; proof is the leaf's own extension of the template contract test, failing on the current template and passing after. Narrowed scope recorded: the delivered model-written guide is not proven. Reason: the defect is a template omission, which this test catches; writer fidelity to the template is shared by every template line and not introduced here; writer captures would make a medium-urgency text fix wait on operator grant approval and a launch path not established. Rejected: writer captures under a paid grant. Standing consultant dissent: B R3 (template-only proof leaves the delivered-guide expectation unproven) and R4 (writer launch availability unresolved).

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: this is a bug fix, so the extended test fails on the base template and passes after. The real boundary is the template text the writer reads; the existing `assertImplementationGuideOfferGate` already reads it with `readText`, so no new machinery. The template is model-facing, but no criterion claims model behavior, so no recorded model run or paid call applies. Assertions check the properties (a final numbered step, publish, the placeholder, a stop on mismatch) and must not pin exact prose. No outside calls, no secrets.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`, section `## Loading gtm-container-import.json` only.
- `.claude/hooks/tests/analytics-config-contracts.test.ts`: `assertImplementationGuideOfferGate` or a sibling assertion in the same file, called from the same test.

Consumers of changed state:
- `subroutines/output/write-deliverables.md` Step 6 populates the template; `{analytics_public_id_value}` is already a template placeholder in `## Public ID Sink`, so the writer already resolves it; unchanged. (A,B)
- `subroutines/apply/declined-import.md` does not rewrite the guide (its exclusion list says so); unchanged.
- `subroutines/apply/offer-import.md` Step 2 checkpoint already instructs offer publishing; unchanged.

Exclusions: offer-specific bullets; `declined-import.md`; `write-deliverables.md` (A,B); the hardcoded `GTM-REAL1234` in `## GTM Installation` (separate defect, outside #296); any GTM API call. No `issues/` paths.
