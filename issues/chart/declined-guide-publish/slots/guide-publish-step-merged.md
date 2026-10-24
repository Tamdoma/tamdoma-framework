# guide-publish-step, merged (A, B), 2026-10-20, framework 97750ad18

Sources: A's own reading; [B notes](guide-publish-step-B.md).

## Q1 · What the general guide gains

- **1a (A,B)** Numbered step 7 right after step 6, outside the offer bullets: before publishing, check that the container's public `GTM-…` ID shown in GTM equals `{analytics_public_id_value}` (the `gtm_container_id` saved in `src/data/analytics.public.json`); on a mismatch stop and do not publish; else Submit → Publish. The `Target container:` line shows the same public ID instead of `{container_id}`. `declined-import.md` Step 6 and the offer bullets stay unchanged. Cost: two template edits plus the template test.
- Rejected (A,B): publish only in offer bullets (ordinary clients stay broken); instruction in the api-log (wrong artifact, duplicates the guide); keep `{container_id}` (API numeric ID beside a public-ID check); automated publish (breaks the declined no-API rule).
- Evidence: template :69-88 (A,B); `{analytics_public_id_value}` in `## Public ID Sink` :28 (B); `container-type.md` sink key `gtm_container_id` (A,B); `resolve-target.md` `public_container_id = response.publicId` distinct from `container_id` (A); `offer-import.md` Step 2 checkpoint already tells offer operators to publish (A); Google publish docs https://support.google.com/tagmanager/answer/6107163 and Container resource `containerId` vs `publicId` (B, documentation only).
- Pitfalls: wrong ID removed by using the sink value in both lines (A,B); wrong-container publish removed by the stop-on-mismatch condition (A,B); offer safeguards kept by leaving the bullets untouched (A,B).

## Q2 · Proof

- **2a (A)** Template-boundary proof: extend `assertImplementationGuideOfferGate` (or a sibling) in `analytics-config-contracts.test.ts` to read the section with no offer slug and require a final numbered step that publishes and names `{analytics_public_id_value}` with a stop on mismatch; fail before, pass after. No paid launch, no grant, no new machinery. Limit: does not prove the model writer copies the step.
- **2b (B)** 2a plus two fresh captures of the real Step 6 writer (ordinary and offer declined-GTM inputs, distinct numeric and public IDs) under a covering paid-model grant, artifacts reviewed by an agent. Cost: operator grant approval (chart waits), and an isolated Step 6 writer entry point that does not exist today (B Q4; A: `run-analytics-docs-proof.ts` covers only the plan route through fetch-docs), so either new proof machinery as a prerequisite leaf or a full skill run.
- Evidence: `write-deliverables.md` Step 6 :121 model-populated (A,B); `kit/templates/README.md` no template engine (B); existing test replaces two placeholders, never invokes the writer (A,B); standing-design recorded-output and machinery rules (A,B).

## Where slots differ

- Q2: A holds the template is the product this leaf owns and its omission was the defect, so the template boundary catches this bug class; the writer-copy risk is shared by every template line and is not introduced here. B holds the client-facing criterion needs writer output.
