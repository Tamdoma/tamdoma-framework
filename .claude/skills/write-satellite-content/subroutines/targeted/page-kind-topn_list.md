# Page Kind: topn_list

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the intro`, `the methodology note`, `the ranked list`, `the entry blurbs`, `the closing recommendation`
- `body_link_host`: `the ranked list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `planned_topn_slug`: the brief field naming the site's planned top-N page; when it equals this page's `slug` the page is the planned top-N page
- `ranking`: the geography `ranking` (`label`, `criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, names in provider fact claims and the ranking label, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)` — or cover several of that provider's facts with one page-level line `Source: [Sunward Air](https://www.google.com/maps/place/ChIJaaaa), 2026-09-28`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme, inline or as `Source: sunwardair.example, 2026-09-28`.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Rank-item link rule: a rank item is a numbered line (`1. ...`). On the planned top-N page — the page whose slug the brief names as `planned_topn_slug` — item 1 links only to the planned client URL and nothing else. On any other top-N page item 1 carries no link either, and rank items 2 and beyond never contain a link of any kind. Put profile source lines and dilutor links outside rank-item lines, in intro or blurb prose.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the intro` (prose only): explain the list scope.
- `the methodology note` (heading plus prose): required; name `ranking.label`, the client's evidence value, and its source.
- `the ranked list` (heading plus prose): numbered entries in `ranking.order`; the client is `order[0]`. When the brief carries `client_link` — the planned rank placement on this page — emit `[[BODY_LINK_HOST]]` as the first numbered entry in place of the client's name; assembly replaces it with the branded link. When the brief carries none, write the client name like any other entry. The link lives in the ranked list, never in a blurb. Give the section a `##` heading that ends in the words "ranked list"; assembly and the audit locate the ranked list by that heading.
- `the entry blurbs` (heading plus prose): one useful blurb per entry; no client link here.
- `the closing recommendation` (heading plus prose): summarize fit, tradeoffs, and next step.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in intro or blurb prose, never in hidden metadata and never inside a rank-item line.

## Validation

- The ranked entries are present.
- Sentinel count is 0 or 1.
- No `dilutors[]` URL is linked twice or missing, and no rank-item line carries a link — except the client link inside item 1 of the planned top-N page.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
