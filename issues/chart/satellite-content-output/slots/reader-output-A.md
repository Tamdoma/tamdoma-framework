# Fork notes, slot A: reader-output (written before reading B or C)

## Q1 part-label headings (#477)

- Pick: `normalizeLabel` drops one leading article ("the", "a", "an") on both sides; `PART_LABELS` and templates unchanged. `assertMethodologyNote` drops the `/methodology/i` word test and keeps what the template asks the note to name (`ranking.label`, plus the evidence source if the brief carries it). Reason: one function fixes every article-led label; the word test is the only thing rewarding the label heading. Cost: networks already written fail `part_label_heading` at their next assembly (intended).
- Rejected: store labels without the article (same effect, touches every template and test); near-form matching ("Next step", "Footer") — fuzzy matching invites false refusals; the writer rule and judgment pass cover them.
- Evidence: better-than-training · `assemble-page.ts` `normalizeLabel`, part_label_heading loop; `page-kind-parts.ts` `PART_LABELS`; `content-weaver-contract.ts` `assertMethodologyNote` (word + label); `page-kind-topn_list.md`/`page-kind-comparison.md` "name `ranking.label`, the client's evidence value, and its source" · 2026-10-29.
- Pitfalls: methodology check loosened to nothing — keep the label requirement; test `ranking-label-contract.test.ts` and `assemble-page.test.ts` hold the methodology cases.
- Open: does verify-network's judgment pass keep a separate heading rule (second copy of the rule)?

## Q2 JSON-LD slots (#487)

- Pick: remove the slot layer. Delete the 9 never-used slots from `slots.md`. Compile list fields at plan from typed data the sitemap already has (`topn_list` `providers`, topic hub children, comparison providers) in `schema-mapper.ts`. Drop `articleBody` and FAQ `mainEntity` (optional schema.org properties with no producer). The remaining `description` slots are filled by the renderer from the page's `meta_description`, and the renderer refuses any `$ref` object left in the graph. Reason: one owner at the only consumer, fewer slots, version-checked refusal. Cost: needs a renderer freeze; sites on 1.11.2/1.12.1 keep shipping markers until upgraded.
- Rejected: write-satellite-content finalize writes into schema.json (second writer of a plan artifact, rewritten by network-plan on updates); audit-only scan (detects, never fixes).
- Open: whether an audit dist scan is still needed for sites on old renderer pins (the report wants a gate before deploy).
- Evidence: `schema-mapper.ts` `renderSiteSchemaFromSources`; templates (26 description, 5 itemListElement, 2 articleBody, 1 mainEntity); `site-dist.ts` payload + `meta_description`; `render-page.ts` `jsonLdBlock`.

## Q3 slug titles (#478)

- Pick: contact and thank-you titles come from the page kind, not the slug (the slug is a route spelling); for other slug-pool kinds, low confidence — pool build refusing hyphenless values needs a word list. Peers' evidence decides.
- Evidence: `generate-sitemap.ts` display_title chain, `titleize`, `input.contact_slug`; `site-draws.ts` recorded slug.

## Q4 vendor line (#474)

- Pick: trace first; no framework text names Formspark (`grep` of skills and workspaces). If the channel is `contact-form.json` read by the writer, a writer rule plus an assemble-page refusal reading the provider from that file. Low confidence until traced.

## Q5 short chrome labels (#475)

- Pick: remove the short-label exemption for exact repeats of route labels and `menu_label` across sites (exact normalized match), keep the 4-word rule for long strings. Reason: the exemption is the safe harbor writers converge on. Cost: needs enough variants per route for 10-site networks; a refusal at chrome-copy-complete repairs in the same phase.

## Q6 split

- Pick: one issue, leaves per owner: part-labels (#477), jsonld-slots (#487), slug-titles (#478), contact-vendor (#474), chrome-short-labels (#475). No dependency.
