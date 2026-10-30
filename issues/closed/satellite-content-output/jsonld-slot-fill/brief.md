# Brief: jsonld-slot-fill

## What

The satellite renderer fills or removes every `{"$ref":"content-weaver:<slot>"}` marker in a package site's planned JSON-LD before rendering, and halts on any marker its rules do not cover. The change ships as the next frozen renderer version after `1.13.1`, with that version's renderer-expectations fixture and the homepage-chain audit evidence re-captured. The network audit refuses a package site's built page that still carries `content-weaver:` at any renderer version, naming the repin. `arch-discover-page-schema/slots.md` and `process.md` describe the renderer as the owner.

## Why

#487: `schema-mapper.ts` copies template markers into `02-schema/schema.json` at network-plan, before content exists, and nothing ever fills them, so 213 of 233 pages in one network shipped JSON-LD with objects where text belongs, and the audit passed. `process.md` assigns the fill to write-satellite-content, which has no such code. Stored schemas cannot be changed by replanning, because `network-plan.ts` `checkDrift` halts on changed recorded schema entries, so the only consumer, the renderer, is the one place a fix reaches existing networks. Renderers from 1.12.0 render package sites only, so pooled sites keep their markers until the existing package migration (chart Off route).

## Done-criteria

1. For one package site of each site type, planned from the real templates, built through the new frozen renderer, the JSON-LD contains no `content-weaver:` text; every `description` equals the page's `meta_description`; `articleBody` and the QA answer `text` are the page body as plain text with no Markdown or HTML markup; each filled `itemListElement` lists the page's own sitemap children of the slot's member kind (or, for `topn_list_items`, the page's own `providers`) in sitemap order. Built through `1.13.1`, the same sites emit the markers.
2. In that output the FAQPage node holding `faq_pairs`, the ItemList node holding `comparison_table`, and a list node whose page has no members for its slot are absent, and no remaining node references their `@id`; every other node, `@id` and resolved value is unchanged.
3. A payload carrying a marker outside the fill and removal rules halts the build with the site, slug and property path named.
4. A package site with no build record resolves the new version and renders through its frozen bundle; a site whose build record pins `1.13.1` or earlier keeps that pin unless named in an explicit renderer upgrade; every earlier frozen renderer directory is byte-identical to its committed bytes.
5. The network audit refuses a package site whose built HTML carries `content-weaver:`, naming the page and the repin to the new version, for a dist rendered by `1.13.1`; a package site rendered by the new version passes; a pooled site is not scanned.
6. `bun run test:satellite-fixture-network` passes at the new renderer version.
7. `slots.md` lists each slot the templates use with its fill or removal rule, no longer lists the four slots no template uses, and agrees with the slot enum in `schema.schema.json`.
