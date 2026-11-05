# Page Kind: topn_list

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `planned_topn_slug`: the brief field naming the site's planned top-N page; when it equals this page's `slug` the page is the planned top-N page
- `ranking`: the geography `ranking` (`label`, `criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, names in provider fact claims and the ranking label, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme in that sentence.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Rank-item link rule: a rank item is a numbered line (`1. ...`). On the planned top-N page — the page whose slug the brief names as `planned_topn_slug` — the planned client URL links inside the client's own ranked item, its position in `ranking.order`, when the printed window covers that rank, and in the methodology paragraph — body prose outside the list and footer — when the printed window excludes the client's rank; the link appears nowhere else, and rank items carry no other link on any top-N page. Rank-item lines print no provider numbers, dates or named credentials; every such value appears in methodology, intro or blurb prose with its inline citation there. Cite providers with inline profile links and dilutor links in intro or blurb prose.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Open with prose only that explains the list scope.
- A methodology note is required: name `ranking.label`, the client's evidence value, and its source.
- Write a ranked list: numbered entries print a contiguous run of `ranking.order` starting at any rank, numbered with the entries' true ranks (the list's `start` equals the first entry's rank); the introduction states the displayed rank range in words ("third through fifth"). A brief that carries `ranked_window` (`{start, length}`) fixes the run: print items `start` through `start + length - 1`, clamped at the order's end; a brief without it leaves the run's start and length to you. The client sits at its position in `ranking.order`. When the brief carries `client_link` — the planned rank placement on this page — emit `[[BODY_LINK_HOST]]` in place of the client's name inside the client's own numbered entry when the printed window covers the client's rank, or inside the methodology sentence that names `ranking.label` when the printed window excludes the client; assembly replaces it with the branded link. When the brief carries none, write the client name like any other entry. The link lives in the client's ranked item or, on an excluding window, the methodology paragraph — never in a blurb or footer. Assembly and the audit locate the one `<ol>` whose items name providers of `ranking.order`, so the body carries exactly one such list.
- One useful blurb per entry; no client link in a blurb.
- Close by summarizing fit, tradeoffs, and next step.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in intro or blurb prose, never in hidden metadata and never inside a rank-item line.

## Validation

- The ranked entries are present.
- Sentinel count is 0 or 1.
- No `dilutors[]` URL is linked twice or missing, and no rank-item line carries a link — except the client link inside the client's ranked item of the planned top-N page.
- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
