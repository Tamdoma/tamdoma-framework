# Intake: forms-wiring

## Scope
A site with or without forms passes composition, status-page generation, forms declaration and coverage checks without residue acceptance, an already-provisioned Formspark form can have its settings updated on request, an EmDash site keeps its contact or quote form, and no satellite page shows a form or receipt copy for a message nothing sends.

Grouping approved by operator 2026-10-15 ("1a | 2a |").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #269 and #297 (A,B).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#238
- GitHub: Tamdoma/tamdoma-framework#245
- GitHub: Tamdoma/tamdoma-framework#247
- GitHub: Tamdoma/tamdoma-framework#248
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#269
- GitHub: Tamdoma/tamdoma-framework#297
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#238
# Formspark integration cannot update fields on an already-provisioned form

Source: Tamdoma/tamdoma-framework#238
URL: https://github.com/Tamdoma/tamdoma-framework/issues/238

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation
The Formspark integration has no way to change settings on a form that already exists. `integrations/formspark/commands/` holds only `doctor.ts` and `provision.ts`. When the provision input lists different recipients for a recorded form, `provision` only emits an info entry (`recipient-diff ... no re-apply performed`) and does not PATCH. The code comment says "Re-apply is a separate operation", but no such command exists.

Seen 2026-10-13 on Buffalo Exterminators. Form `site/quote` (`bmJHyeGOT`) was provisioned with notification email `rob@buffaloexterminators.com`. The operator needed to switch it to a test address (`ijuras@gmail.com`) before go-live. The only way to do that was the Formspark dashboard, which leaves `.spec/shared/business/integrations/formspark.yaml` (`applied.notification_emails`) out of sync with the live form.

## Location
- `integrations/formspark/provision-run.ts:208-216` (recipient-diff is info only)
- `integrations/formspark/provision-run.ts:110` and `integrations/formspark/settings.ts:62-71` (`diffApplied` drift check)
- `integrations/formspark/commands/` (only `doctor`, `provision`)
- `integrations/formspark/README.md` (Commands section)
- Consumer flow: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`

## Reproduction
1. `bun run integration formspark provision --input <input with recipients [A]> --agent-acknowledged-write true` creates the form and records `applied.notification_emails: [A]`.
2. Change the input recipients to `[B]` and rerun provision. Result: `info: recipient-diff`, and no change is made in Formspark.
3. The only workaround is editing the form in the Formspark dashboard.

Frequency: every time a provisioned form's settings need to change.

## Expected behavior
The integration can change any field of an existing form (notification emails, name, spam words, spam filter, threading and the other applied settings) through the Formspark API, and update the receipt's `applied` snapshot to match.

## Urgency
Medium. Common cases are switching recipients between test and production, and handing a site over to a client's address. Workaround: edit in the dashboard. That leaves the receipt stale, and it may make later `provision` runs report drift (see Suspected cause).

## Suspected cause
Supported hypothesis. The provision design (comment cites "form-settings D1 1a") deliberately limits provision to create-plus-verify, with no re-apply path, and a separate update command was never added. Contributing condition: `diffApplied` (`settings.ts:62-71`) compares the live form's `notificationEmails` to the receipt's `applied.notification_emails`, and `provision-run.ts:110` adds a mismatch to `problems`. `ok` requires `problems.length === 0` (`provision-run.ts:379`). So the dashboard workaround likely turns every later provision run for that key into `ok: false`, with no command that can bring the receipt back in line.
View: agent's view (reporter stated the missing capability).
Files read: `integrations/formspark/provision-run.ts` (lines 10-16, 108-111, 195-240, 374-381), `integrations/formspark/settings.ts` (exports, 36-71 by grep), `integrations/formspark/README.md`, the `commands/` listing, `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`. These are the copies vendored into the consumer repo from `tamdomasource/release`, not the framework source.
Not inspected: whether provision on the drifted form actually returns `ok: false` (no run made after a dashboard edit), and the design doc for "form-settings D1".
Related reports: none found (Tamdoma/tamdoma-framework, states all; `--author @me` created since 2026-10-11, limit 30; searches "formspark recipients" and "formspark provision", limit 10).

## Source: Tamdoma/tamdoma-framework#245
# forms-declaration with no form entries and no offer_slug fails deliverable verification for forms.yaml and offers.yaml

Source: Tamdoma/tamdoma-framework#245
URL: https://github.com/Tamdoma/tamdoma-framework/issues/245

Unverified intake.

## Observation
Observed 2026-10-13 on archival-aesthetics, release 02d7fcb8, handoff `.spec/workspaces/website/orchestrator/handoffs/2026-10-13T18-00-00Z__forms-declaration-2.json` (no `offer_slug`, empty `form_entries` in the page-assembly-finalize close-3 log).

`finalize/forms-declaration.md` Step 1 says: "When the `form_entries` block is absent or empty, write nothing ... Do not create `forms.yaml`." `offers.yaml` is only written in join mode. The run followed this and returned DONE. Deliverable verification then raised two checker problems that blocked the next Skill dispatch:
- `checker:deliverable-verification:fe4ce21a349709eb` for `/.spec/workspaces/website/deliverables/development/forms/forms.yaml`
- `checker:deliverable-verification:2a813e4312dbb2b5` for `/.spec/workspaces/website/deliverables/development/offers.yaml`

Before dispatch, the handoff validator also refused `outputs.deliverable_dir: /.spec/workspaces/website/deliverables/development/forms` with `output-parity-mismatch`, because it did not cover `offers.yaml`, even though no `offer_slug` was bound.

## Location
dev-build-astro route `finalize/forms-declaration`, deliverable verification, and handoff output-parity validation.

## Reproduction
Dispatch `finalize/forms-declaration` with no `offer_slug` against a page-assembly-finalize log whose `form_entries` block is empty.

## Expected behavior
A no-entries run with no `offer_slug` verifies with no deliverables, and handoff validation does not require join-mode outputs.

## Urgency
Blocks the next phase dispatch on every site without forms. Workaround: record both problems as accepted residue.

## Source: Tamdoma/tamdoma-framework#247
# generate-status-pages.mjs output fails architecture Check 2 without StatusPanel.astro, and its page data has no producer

Source: Tamdoma/tamdoma-framework#247
URL: https://github.com/Tamdoma/tamdoma-framework/issues/247

Unverified intake.

## Observation
With no `src/components/StatusPanel.astro` in the project, `generate-status-pages.mjs` wrote `src/pages/thank-you.astro` and `src/pages/form-error.astro` with an inline section (`section`, `p`, `h1`, `h2`, `a`).

`verify-astro-architecture.js` then reported:
- Check 2 (no content HTML in page files) failed on both pages.
- Check 6 warned on the literal `<head>` text inside the inlined `kit/status-lead.js` comment on `thank-you.astro`.

The generator also needs `src/data/pages/thank-you.json` and `src/data/pages/form-error.json`. Nothing earlier in the route creates them, so the finalize run had to write them itself.

## Location
- Skill: dev-build-astro, page-assembly-finalize, Step 8 (status pages).
- Project: archival-aesthetics, observed 2026-10-13.
- Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-13-archival-aesthetics-page-assembly-finalize-forms.md`

## Reproduction
1. Use a project with at least one collected form entry and no `src/components/StatusPanel.astro`.
2. Run `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --project website --forms <forms.json>`.
3. Run the post-build gate (`verify-astro-architecture.js`).

## Expected behavior
Generated status pages pass the post-build gate on a project without `StatusPanel.astro`, and their page data has a defined producer.

## Urgency
page-assembly-finalize ends FAILED on any site that gets its first form this way.

Workaround: record Check 2 as accepted residue.

## Source: Tamdoma/tamdoma-framework#248
# Gate 12 rejects the forms-provision action marker, and binding.shown forces data fields the built form never renders

Source: Tamdoma/tamdoma-framework#248
URL: https://github.com/Tamdoma/tamdoma-framework/issues/248

Unverified intake.

## Observation
For prep/forms-provision Step 1 to find the `/contact/` form as form-bearing, `custom/contact.json` order 2 (`comp-section-booking-form`) binds `props.action` as `{ "literal": "formspark" }`. That is the marker convention in `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`.

Gate 12 (`check-candidate-bindings.js`) then reports `unresolved-ref action=formspark`, because it checks every literal `action` as a link target. The composition cannot satisfy both checks without inventing an endpoint, since no form ID exists before provision.

A related finding came from the same run. `verify-composition-coverage.js` turns every `binding.shown` prop into a required top-level data field. It reports `SECTION_FIELD_EMPTY` on `contact/cta-contact-form` for `heading` and `subheadline`. The built page reads `heading` from `blocks[0]` and never rendered a subheadline.

## Location
- Gate 12: `check-candidate-bindings.js`. Coverage check: `verify-composition-coverage.js`.
- Project: archival-aesthetics, observed 2026-10-13.
- Composition: `custom/contact.json` order 2.
- Log: `.spec/workspaces/website/logs/design/design-create-compositions/2026-10-13-archival-aesthetics-composition-contact-form-action.md`

## Reproduction
1. Bind a form section's `action` as `{ "literal": "formspark" }` in a composition.
2. Run `check-candidate-bindings.js` (Gates 12/13) and `verify-composition-coverage.js`.

## Expected behavior
One convention that both forms-provision and Gate 12 accept, either an exempt provider marker or a form-key binding form.

## Urgency
A composition with a Formspark form cannot pass Gate 12 or composition coverage.

Workaround: leave the Gate 12 finding and the coverage violations open.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: Tamdoma/tamdoma-framework#269
# EmDash sites built by the framework have no contact or quote form

Source: Tamdoma/tamdoma-framework#269
URL: https://github.com/Tamdoma/tamdoma-framework/issues/269

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation
Sites built on the EmDash runtime by the framework have no working contact or quote form. Seen 2026-10-15 while charting form uploads (`issues/chart/form-uploads/forks/emdash-scope.md`, Findings).

- The EmDash kit block map has 13 block roles (body-prose, list-items, callout, section-intro, faq, stats, process-steps, cta, related-links, child-listing, client-gallery, service-area-grid, hero) and no form block (`.claude/skills/dev-build-astro/kit/emdash/block-map.json`).
- The dev-build-emdash conversion fixture renders its static contact-form section as the CTA block, and its header says "the form id is not rendered" (`.claude/skills/dev-build-emdash/test/fixture/src/components/comp-contact-form.astro:1-5`).
- EmDash add-offer declares no form entries among an offer's additions: `NO_ADDITIONS` and the served-result `declared.formEntries: []` (`.claude/skills/dev-build-emdash/scripts/add-offer.ts:90,958`).
- EmDash 1.0.1, the kit pin, ships no forms feature. Per the installed source, comments are its only public write path.

## Location
EmDash runtime build and conversion: `dev-build-emdash` (convert, build-seed, add-offer) and the EmDash kit in `dev-build-astro/kit/emdash`.

## Reproduction
Not provided as a run. Seen by reading the files above at 28d1f011c.

## Expected behavior
An EmDash site can take leads through a form, for example a fixed quote form in the page template posting to Formspark. A CMS-editable form is not required.

## Urgency
- An EmDash site cannot take leads through a form.
- A static site converted to EmDash loses its working form.
- EmDash file attachments are blocked on this. The form-uploads chart's upload scope Taken, second round 1a, says EmDash attachments later use the same private-bucket approach after EmDash forms exist.
- Workaround: keep lead-taking sites on the static runtime.
- The operator asked for this report on 2026-10-15.

## Suspected cause
Supported hypothesis: the EmDash content model was built from a block registry with no form role. `build-seed.ts` and `add-offer.ts` read `block-map.json`, so a form section has no block to land in, and conversion falls back to a CTA render. No routine emits Formspark markup, Botpoison or the form's CSP contribution into EmDash pages. A contributing condition is that EmDash 1.0.1 itself has no forms feature to lean on.

Whose view: both. The reporter observed the gap, and the agent traced it.

Files read: `.claude/skills/dev-build-astro/kit/emdash/block-map.json`, `.claude/skills/dev-build-emdash/test/fixture/src/components/comp-contact-form.astro`, `.claude/skills/dev-build-emdash/scripts/add-offer.ts` (85-95, 950-962), and the callers of `block-map.json` (`dev-build-astro/scripts/generate-emdash-block-map.ts`, `dev-build-emdash/scripts/build-seed.ts`, `dev-build-emdash/scripts/add-offer.ts`), by grep. The EmDash 1.0.1 source was read from an installed copy at `/home/ivan/tmp-u11-scratch/landing/node_modules/emdash`, not the destination source.

Not inspected: a real converted consumer site with a live Formspark form. The fixture's contact-form component already renders as a CTA in its static form, so the fixture alone does not prove a real form is dropped. That would be confirmed or disproved by converting a fixture whose static page has a real Formspark form.

Related reports: none found covering this. Tamdoma/tamdoma-framework#155 (closed) touches CTA props only. Searched Tamdoma/tamdoma-framework, all states: `--author @me` created since 2026-10-13 (limit 40), and "emdash form" (limit 15).

## Source: Tamdoma/tamdoma-framework#297
# Satellite thank-you and contact copy says the message was received, but the rendered form sends nothing

Source: Tamdoma/tamdoma-framework#297
URL: https://github.com/Tamdoma/tamdoma-framework/issues/297

Unverified intake.

## Observation
The satellite contact form does not send anything. `contactForm()` in `.claude/skills/dev-render-satellite/renderers/1.7.0/render.js:17650` renders `<form method="get" action="<thank-you route>">`, and its inputs have no `name` attribute. Submitting just opens the thank-you page.

The writer templates still tell the writer to claim delivery:

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md:17`: "`confirmation`: confirm the form submission went through".
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md:22`: "`response-note`: state that the submission is read on the site".
- The same thank_you template, line 19, offers an optional `privacy-note`: "one sentence noting the form sends nothing anywhere".

Pages that use both thank_you sections contradict themselves. Network `ayang-pbn-2026-q4` (blueprint `satellite-network-v2`, 10 sites):

- 9 of 10 thank-you pages say the message was delivered or will be read: "Your message went through", "We have your submission", "We read each submission here", "We will read it", "Your message is read on this site".
- 6 of those pages also say "This form sends nothing anywhere."

The content-review pass (`write-review-copy`) flagged the site-4 contradiction but left it, because the page-kind template requires the confirmation section.

## Location
`write-satellite-content` page-kind templates `thank_you` and `contact`, rendered by `dev-render-satellite` renderer 1.7.0. Blueprint `satellite-network-v2`, content-writing and content-review phases.

## Reproduction
1. Run `satellite-network-v2` through content-writing.
2. Read any site's `04-content/bodies/thank-you.body.md` and `contact` body.
3. Compare them with the form markup from `contactForm()` in the renderer.

This happened on every site in this network.

## Expected behavior
Contact and thank-you copy should not tell readers that a message was delivered or will be read when the rendered form sends nothing.

## Urgency
Real readers who fill in the form are told their message was received, but it is thrown away. This affects every satellite network. The workaround is to hand-edit each thank-you and contact body after content-writing.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #238 (A,B,C): `provision-run.ts:208-216` reports recipient-diff with no re-apply, and the commands are doctor and provision only. Lock: `issues/chart/formspark-api/forks/form-settings.md:26` "Re-applying a new policy to old forms is a separate operation the operator asks for" (C). An explicit update command keeps provision create-and-verify (A,B,C). Limit it to provider-writable fields (B).
- #245 (A,B,C): `forms-declaration.md:21-25` declares forms.yaml and offers.yaml unconditionally, `:55` writes nothing with no entries, `:79` leaves offers untouched without offer_slug. Handoff parity and deliverable verification then fail (C).
- #247 (A,B,C): `generate-status-pages.mjs:330` emits INLINE_SECTION without StatusPanel, which Check 2 rejects. Nothing produces `src/data/pages/<stem>.json` (`:268-285`). `kit/status-lead.js:1` has `<head>` in a comment, which trips Check 6 (C, A spot-check). This repairs form-status-archetypes, handed off 2026-10-07 (B). Check 2 stays as is (B).
- #248 action marker (A,B,C): candidate-binding.js treats `action` as a link target and rejects the `{ literal: "formspark" }` marker that `forms-provision.md:81-86` prescribes (C). Accept the marker before provisioning only. The built form still needs the real endpoint, and "formspark" is never exempt from final validation (B).
- #248 shown fields: see fork Shown fields.
- Pitfall (B,C): each generator's tests run the real checker that reads its output (verify-astro-architecture, Gate 12, composition coverage).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #269: the block map has no form role and an unmapped role raises ROLE_UNMAPPED (`dev-build-emdash/scripts/lib/convert-fit.ts:335-340`) rather than falling back (A). The test fixture maps the contact form to a CTA (`dev-build-emdash/test/fixture/src/components/comp-contact-form.astro:2-5`), so no test shows a real form preserved (B).
- #297 (A,B): the satellite renderer's form sends a GET to the thank-you route with unnamed inputs (`dev-render-satellite/renderers/1.7.0/render.js:17650`), while the copy says the message was received. Leaning: render no form, ship it through the normal renderer publication path, and change the contact and thank-you templates and contact-page checks together so none requires the removed form or claims receipt (`write-satellite-content/subroutines/targeted/page-kind-contact.md:19`, `page-kind-thank_you.md:17`). No delivery backend (A, B agreed in rebuttal R12).
- Wrong quality target (A,B): nothing checks that copy matches what the form actually delivers.
