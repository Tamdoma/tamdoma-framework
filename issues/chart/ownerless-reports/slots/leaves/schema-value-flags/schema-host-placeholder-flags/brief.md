# Brief: schema-host-placeholder-flags

## What

`test-audit-technical-seo` flags two schema-value conditions in `schema-values.json` `flags[]`, so the ingest turns each into a `schema-review` finding in `findings.json`:

- `foreign-host`: a site-owned position (the business and organization types already in `data/schema-value-rules.yaml`, plus a site-owned type list this leaf adds there: `WebSite`, `WebPage` and the more specific types schema.org lists under https://schema.org/WebPage, nested ones included (from model knowledge, not read this session, the implementer takes the list from that page: `AboutPage`, `CheckoutPage`, `CollectionPage` and its galleries, `ContactPage`, `FAQPage`, `ItemPage`, `MedicalWebPage`, `ProfilePage`, `QAPage`, `RealEstateListing`, `SearchResultsPage`); at these positions: `@id`/identifier and `url`, and BreadcrumbList `ListItem.item` as a string or a nested node's identifier or url) holds an http(s) URL whose host, with `www.` removed, differs from the host parsed once from `manifest.site`. One flag per foreign host, listing its pages and example values.
- `placeholder-value`: a whole schema value that is one bracketed token (for example `[Email]`, `[Facebook_URL]`), checked per value before any merge. One flag per token.

The rules live in `data/schema-value-rules.yaml` and are applied by `scripts/extract-schema-values.ts`. The `schema-review` warning row in `subroutines/validation/spider-findings-triage.md` names both flags beside `self-rating`, `hours-conflict`, `incomplete-entity` and `ambiguous-main-entity`. Stated unproven in this leaf: the triage model's handling of the two new flags on a run. The `schema-review` row names them, so a correct run classifies them `warning` / `review-needed`; a model that misses the row emits a visible `unclassified-finding`. Their re-record waits on needs row N8 (host denial of the door's nested `claude -p` runs, 2026-12-01). Committed recordings stay as recorded. Observable: a crawl like the reported one (655 values on another site's host, `"email": "[Email]"`) gets classified schema findings instead of 0 flags.

## Why

No rule compares schema URL hosts with the crawled site, and `incomplete_entity` counts a placeholder string as present, so both conditions produced 0 flags and reached the plan only when the triage model happened to notice them (#682).

## Done-criteria

1. A fixture crawl bundle whose JSON-LD holds `@id`, `url` and BreadcrumbList `item` values on a host other than `manifest.site` gets exactly one `foreign-host` flag per foreign host in `schema-values.json`, and `ingest-spider-findings.ts` emits one `schema-review` finding for each. Values on the site's own host, with or without `www.`, get none. Proof: own-test form, a bug fix, so each case is shown failing on the base first.
2. `"email": "[Email]"`, `"priceRange": "[PriceRange]"` and `"sameAs": ["[Facebook_URL]", "[Instagram_URL]"]` on one entity give one `placeholder-value` flag per token, each becoming a `schema-review` finding. A value holding brackets inside other text (`"Clinic [North]"`) gets no flag.
3. `foreign-host` ignores non-http(s) values and positions outside the listed site-owned types (a `sameAs` to facebook.com or an `author` url on another host gets no flag).
4. `schema-value-rules.yaml` gains the two rule families without updating a pinned digest: its structure is checked by one rule-file invariant instead of the sha256 pin, the existing flag rules behave as before, and `test-verify`'s schema-required check, which reads the same rule file, gives the same result.
5. The `schema-review` warning row in `spider-findings-triage.md` names `foreign-host` and `placeholder-value` beside the existing flags (model-choice form: read by the reviewing seat, no case).
