# Map A: forms-wiring

Blind map at origin/main fabb2d1be. Facts gathered by read-only Explore and spot-checked by A.

## System findings
- F1. Output sensor with no condition. Both output validators turn every `outputs_written` path into a required output: parity (`.claude/hooks/validation/validate-handoff-schema.ts:286-371`) and deliverable verification (`.claude/hooks/infrastructure/deliverable-verification.ts:95-130`, check 4 at `:335`). No output can be marked conditional (inputs only, `validate-handoff-schema.ts:480-514`). Procedures that write conditionally say so in prose the sensors never read (`forms-declaration.md:55`, `:79`, and the same class at `page-assembly-finalize.md:42`, `:44`). Wrong target: the procedure and the sensor disagree on what "done" means for a no-forms site (#245).
- F2. Parity also fails because `offers.yaml` sits outside the `forms/` deliverable dir the handoff names (`validate-handoff-schema.ts:347-357`).
- F3. Readers of an absent forms.yaml disagree: some read absent as empty (`reserve-offer.ts:62-63`, `convert-fit.ts:564-566`), others throw (`verify-offer-tracking.ts:303-306`) or fail by rule (`_shared/subroutines/validation/form-integration.md:113-114`).
- F4. Status pages: the generator writes inline `<section>`, `<h1>`, `<p>`, `<a>` into page bodies without a status component (`generate-status-pages.mjs:30-39`, `:330`). Check 2 denies those tags in pages (`lib/architecture/scan-helpers.js:4-10`, `structure-checks.js:39-68`). Page data `src/data/pages/<stem>.json` has no producer (`generate-status-pages.mjs:268-285`). The 2026-10-06 decision says finalize builds status pages from the project's status component and page data (`form-status-archetypes/forks/archetype.md` Taken), so the gap is a missing producer, not a wrong check (#247).
- F5. Gate 12 checks every literal `action` as a link target (`candidate-binding.js:869-873`), while forms-provision prescribes the `{ literal: "formspark" }` marker (`forms-provision.md:81-86`). Two contracts for one prop (#248).
- F6. Shown fields sensor reads the wrong level. `shownFieldErrors` requires each `binding.shown` prop as a top-level entry field (`section-contract.js:135-140`), while components receive literal props and block content. It reports a real stale entry (`subheadline`) and a false one (`heading`) in the same run (#248).
- F7. Satellite contact form sends nothing: `<form method="get">` to the thank-you route with unnamed inputs (`renderers/1.7.0/render.js:17650`), while templates require copy claiming receipt (`page-kind-contact.md` response-note, `page-kind-thank_you.md` confirmation). The sitemap adds a thank-you page whenever a contact page exists (`generate-sitemap.ts:674-685`). Renderer bundles are frozen per version and sites keep their recorded version (`render-sites.ts:72`, `:149-166`, `freeze-renderer.ts:74-78`) (#297).
- F8. Formspark: recipients are never re-applied (`integrations/formspark/provision-run.ts:208-215`), and the only PATCH sets spamProtection (`:153`). `diffApplied` does not cover spamProtection (`settings.ts:62-92`) (#238).
- F9. EmDash has no form role (`kit/emdash/block-map.json`), add-offer declares no form entries (`add-offer.ts:90`, `:958`), and layouts have a fixed slot where template markup can live (`kit/emdash/pattern-emdash-layout.astro:105-130`). The static Formspark markup, Botpoison and CSP live in the shared subroutine and library (`_shared/subroutines/forms/formspark.md:54-118`, `csp/scripts/write-policy.ts:133`, `:183-193`) (#269).

## Picks
- Empty declaration: always write `forms: []` and leave offers.yaml out of this route's declared outputs unless offer_slug is bound by route selection. Reason: the sensors stay as they are and every reader already handles an empty list. Adding conditional outputs to two hook validators changes the framework's dispatch contract for one procedure. Risk: the prose-conditional class in F1 stays for other procedures. Record it as a finding for the cross-chart sensor, not this chart.
- Shown fields: the producer lists only rendered props, and the check reads resolved props (literal, block or field). No skip list. Risk: compositions recorded with stale shown entries fail and need re-recording.
- Settings update: an explicit `update` command limited to provider-writable fields, writing the receipt's `applied` snapshot after a read-back. Provision stays create and verify. Needs one real PATCH on a throwaway form, so the grant is the operator's.
- Status pages (#247): finalize produces the page data and, when the project has no status component, writes one into `src/components/` from the project layout. Page bodies then hold only components. Check 2 unchanged. Remove `<head>` from the lead script comment.
- Action marker (#248): Gate 12 accepts `{ literal: "formspark" }` only before provisioning. The built form must carry the real endpoint.
- Satellite form (#297): a new renderer version renders no form. Contact pages carry contact details only, the thank-you page leaves new sitemaps, and templates drop delivery claims. Existing networks keep their renderer until an upgrade (no automatic rewrite). Risk: live networks keep the false copy until upgraded. Offer the operator the upgrade as a step.
- EmDash form (#269): a fixed quote form in the EmDash page template, rendered by the shared Formspark markup with Botpoison and the CSP contribution from forms.yaml. Conversion maps a form section to the template form instead of a CTA. No CMS form block.

## Proposed leaves
- L1 forms-declaration-empty (#245): always-write and parity coverage. Deterministic, real validators in tests.
- L2 status-page-producer (#247): page data and status component producer. Deterministic, real Check 2.
- L3 form-action-binding (#248): pre-provision marker in Gate 12 and resolved-prop shown check. Deterministic.
- L4 formspark-update (#238): update command. Real PATCH on a throwaway form, operator grant.
- L5 satellite-no-form (#297): renderer version, sitemap, templates. Live writer run on the existing satellite replay for template change.
- L6 emdash-quote-form (#269): template form. Real submit proof needs the wiring proof runner (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`), which runs static prep only. Likely a prerequisite or narrowed proof.
Order: L3 before L6 (marker). L1, L2, L4, L5 independent.
