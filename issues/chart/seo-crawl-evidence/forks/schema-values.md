# Schema values

## Question
Q2. Does this chart report property-level schema problems (self-assigned `aggregateRating`, opening hours that conflict across pages, an incomplete main `LocalBusiness`) from the same crawl, or report validation findings only and state that property review is unavailable?

### Carries
- [schema-capture](schema-capture.md) Taken 1a (approved Screaming Frog profile, same crawl, no separate collector).
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a, 3a.

## Findings
- #218 names these three problems as what a client audit must report (INTAKE.md, #218 Observation) (B).
- The summary export carries counts and type names only, with no property values (`integrations/tests/fixtures/seo-spider/structured_data_all.csv:1`) (B,C).
- Two of the three are valid schema on each single page, so validators don't flag them (C). Google's structured data guidelines say quality rules aren't readily checked by automated tools (https://developers.google.com/search/docs/appearance/structured-data/sd-policies, checked 2026-10-13) (B).
- Same-crawl sources of property values named in Screaming Frog docs: structured-data triples export and stored rendered HTML (General and Configuration guides, checked 2026-10-13) (B). Not yet proven on the installed version.
- B: property evidence is current scope, so prove it or record the gap before handoff. C: don't block capture on it. Gate each property-level claim and state it as unavailable until proven.

## Taken
Operator 2026-10-13: "2a |". 2a: in the same crawl, the approved profile also stores each page's source. A script reads the JSON-LD, Microdata and RDFa from it and flags self-assigned ratings, opening hours that conflict across pages, and an incomplete main business entity as review-needed findings, never as policy violations. Whether the installed Screaming Frog CLI can export stored page source is proven with the approved profile before handoff (Screaming Frog docs name the stored-HTML option but no CLI export, checked 2026-10-13).

## Proof, 2026-10-13
- Same run as [schema-capture proof](schema-capture.md#proof-2026-10-13), Screaming Frog 24.3, profile digest `1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511`.
- `--bulk-export "Web:All Page Source"` wrote `page_source/` with 54 files, one `original_<url>.html` and one `rendered_<url>.html` per crawled page.
- `application/ld+json` blocks: mdconsultingny.com original 1, rendered 1. example.com original 0.
- Also available: `Structured Data:Contains Structured Data` bulk export gives subject, predicate, object triples per URL (1374 rows).
- Cleanup: output folder removed, `Test-Path` False.
- Limits: file names are flattened URLs truncated by Windows listing width, so the URL-to-file mapping rule is not inspected. Microdata and RDFa extraction from page source is not exercised (site has JSON-LD only). No self-rating, hours conflict or incomplete-entity case is present on the target.

## Proof, 2026-10-13, file mapping and formats
- Same run as the schema-capture production-layout proof (`recordings/sd-controlled-2026-10-13/`).
- Mapping observed for six URLs: `<original|rendered>_<scheme>_` followed by the URL after `://`, percent-encoded as a URI component from its decoded form, with each `/` written as `_`. Examples: `http://localhost:18765/` → `original_http_localhost%3A18765_.html`. `/about?x=1&y=two` → `..._about%3Fx%3D1%26y%3Dtwo.html`. `/café` (requested as `/caf%C3%A9`, shown as `café` in `Address`) → `..._caf%C3%A9.html`. A 140-character path segment was kept whole.
- Every crawled HTML page had both an original and a rendered file. No collision occurred.
- Content: the original and rendered files carry the JSON-LD, Microdata (`itemscope`) and RDFa (`typeof`) blocks served. The value patterns are present: aggregateRating on the site's LocalBusiness on two pages, the same `@id` with `Mo-Fr 09:00-17:00` and `Mo-Fr 08:00-18:00`, and a malformed JSON-LD block that Screaming Frog ignored silently.
- Limits: the reverse mapping is ambiguous when a path contains `_`, so the rule is applied forward from `Address` only. Characters `!'()*` and paths near the Windows path limit were not tested.

## Revision, 2026-10-13
Operator 2026-10-13: "4a", replacing the mechanism of 2a. 4a: the schema-value script reads Screaming Frog's `Structured Data:Contains Structured Data` bulk export (`contains_structured_data_detailed_report.csv`: URL, Subject, Predicate, Object per row, all three formats) instead of stored page source. No page-source export, no HTML parser, no file-to-URL rule. The three flags, review-needed wording and rule file are unchanged. Accepted cost: malformed JSON-LD is not reported, because Screaming Frog skips it without a row.
Foreclosed: parsing stored page source (2a's mechanism).
Proven: the export on 24.3 for mdconsultingny.com (1374 rows, first proof) and the controlled pages (all three formats, `@id` as `http://schema.org/identifier`, schema-capture fork production-layout proof).
