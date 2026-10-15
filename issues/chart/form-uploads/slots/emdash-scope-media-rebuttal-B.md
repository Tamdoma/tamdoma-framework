# Slot B rebuttal

## R1 — Conversion continuity is not automatic

“Conversion then keeps uploads because paths, bucket and binding names don't change” needs a condition: conversion must actually preserve the recorded bucket and form, deploy the handler, and keep the hostname in previously issued links reachable. My estimate excluded live migration and assigned conversion continuity another medium leaf. Keep old-link survival as a required conversion proof, not a consequence already established by matching path names.

Evidence: **better-than-training**, repository findings reproduced in `emdash-scope-media-merged.md`, read 2026-10-15: the EmDash render needs a new binding branch, the conversion refusal remains until forms exist, and old-link continuity is still an open question. **Model-knowledge / engineering judgment:** my size estimate covers standalone integration, not a proven migration.

## R2 — A public plugin is one integration route, not the only possible visitor route

The evidence proves the existing media upload API rejects anonymous callers and that plugins can expose a public route. It does not prove that a custom server-side route in the site's Worker/Astro application cannot integrate with media. Scope the 8 MiB limitation to the plugin route being proposed. It is a concrete blocker for that route's 15 MiB contract, not proof that all native-media integrations are impossible. I still recommend the separate attachment bucket because media serving, retention and CAD support need additional work.

Evidence: **better-than-training**, installed-source findings reproduced in the merged file, read 2026-10-15: `NM/emdash/src/api/authorize.ts:36-47`, `astro/public-plugin-api-routes.ts:30-45`, and `NM/@emdash-cms/plugin-types/dist/index.js:4-8`. The kit Worker is already a custom dispatch surface. No alternative media adapter has been verified.

## R3 — The forms estimate is not a shared conclusion

Remove B from “forms ... are bigger than the attachment work” and from the implied requirement for a CMS form block and content-derived declaration. I identified form integration as necessary and estimated it as one of three medium leaves. A fixed quote/contact form in an Astro template may satisfy the stated need. CMS-managed form editing is additional product scope unless requested. The merged size comparison should separate forms, attachment integration, deployed proof and migration before comparing leaf counts.

Evidence: **model-knowledge / engineering judgment**, B's estimate and the fixed HTML Formspark option reproduced in `emdash-scope-media-merged.md`, read 2026-10-15. **Better-than-training:** the cited `add-offer.ts:90,958` establishes absent provisioning, not a requirement to build a CMS form editor.
