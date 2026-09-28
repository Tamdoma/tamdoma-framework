# contact-route merged (A, B, C)

## Agreed (both)
- A renderer-owned Formspark form on a contact page for every site type. The writer emits a marker and never writes form HTML (render-page.ts:70-80).
- One form id per site in a new site config field (satellite-network-config.schema.json:924-999). The notification inbox is set in the Formspark dashboard and may be shared, which is invisible in page source. A shared Botpoison public key would be visible, so keys are per site.
- Botpoison per form, reusing the library (_shared/libraries/formspark/INDEX.md:96-116). Dashboard state is declared, never guessed (formspark.md:44-63).
- Contact goes in every mix, parent rules and allowed kinds (page-mix-tables.json:33-145, generate-sitemap.ts:170-174). The contact anatomy drops NAP, hours and map unless real business facts exist (page-kind-contact.md:11-22, schema-mapper.ts:305-306). Copy follows the QQ-O1 identity.
- Absolute _redirect and _error per site, with a separate error page (B F3, C P3). The email field is named `email` for Reply-To (B).

## Disagreements
- D1 variation: B allocates a whole (route, field profile, layout) combination per site without replacement, peers reserved first, halting when exhausted. C uses the seeded per-slot module pick (variant-assignment.ts:134-147) and accepts collisions of single parts, relying on route and copy to differ.
- D2 form creation: B says the Formspark API (POST /forms, FORMSPARK_TOKEN with forms:write) can create forms, so only Botpoison secret install is human. C has the operator create each form in the dashboard and paste the id.
- D3 (B only) a contact link must be reachable from every page. site-dist.ts:396-397 and render-page.ts:122-123,168 can leave it unlinked.
- D4 (B only) a real delivery test before handoff.
