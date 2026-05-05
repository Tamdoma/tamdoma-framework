# Implementation Log

## 2026-05-05 Phase 0a

Foundation schema edit landed in `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`.

- `_schema_version`: `0.1.0` -> `0.2.0`
- Discrete Phase-0a commit: `c1ef488` (`feat(authority-link-weaver): land phase 0a schema update`)
- Added root config requirements: `link_payload_config`, `anchor_distribution`, `cross_link_mode`, `body_link_target_unsatisfied_policy`, `dilutor_count_range`, `niche_stopwords_override`, `exact_match_anchor_pool`
- Added nested body-link field: `link_payload_config.body_link_excluded_kinds`
- Removed legacy fields from the valid config shape: `footer_link_rate_per_site`, `authority_dilutor_count_per_page`
- Updated `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json` to the `0.2.0` shape with default body-link rate `0.4`, default excluded kinds `home/about/contact`, default 60/25/10/5 anchor distribution, `cross_link_mode: "off"`, `body_link_target_unsatisfied_policy: "halt"`, `dilutor_count_range: {min: 2, max: 4}`, empty `niche_stopwords_override`, and a three-phrase exact-match pool.

Legacy-reader search:

- No live code reader was found for `footer_link_rate_per_site`.
- No live code reader was found for `authority_dilutor_count_per_page`.
- Historical issue planning references remain in sibling issue folders and are out of scope for this implementation.

## 2026-05-05 Phase 0

- `meta-create-skill` frontmatter uses `output-type`, `disable-model-invocation`, and `argument-hint`; the generated skill mirrors those fields.
- `skill-shape-contract.md` recognizes `validation`, `discovery`, `connectors`, and `prep` partitions.
- Browser-core command label is `--self-check`; verification operations are `navigate`, `eval`, and `network`.
- No existing `.claude/skills/write-network-link-plan/` folder was present before generation.
- No existing JSON Schema validator was present in `package.json`; `ajv` was added as a local dev dependency and recorded in `package-lock.json`.

## 2026-05-05 Skill Delivery

- Generated scaffold and direct-authored enrichment files are under `.claude/skills/write-network-link-plan/`.
- Shipped geo set: `chicago-il-us`, derived from the foundation example config.
- Production Mode requires `planned_network_client_link_total`.
- Direct Mode emits `mode: "direct"` and is non-production-consumable.
- Editorial-justification protocol path: `.claude/workflow/protocols/editorial-justification.md`.
- `cross_links` remains per-page and empty until Leaf 17 post-populates it.
- Leaf 17 handoff: the future satellite-network blueprint manifest's per-site authority-link phase must reference `write-network-link-plan` by name and pass `planned_network_client_link_total` in Production Mode.

## 2026-05-05 Authority Pool Curation Evidence

Verification used browser-core against the operator's normal Chrome profile, not headless Chrome or a temporary browser profile. Per entry, the verification path was:

1. `browser-core.mjs navigate <target> <url>`
2. `browser-core.mjs eval <target> '(async()=>{const r=await fetch(location.href); return JSON.stringify({status:r.status,ok:r.ok,url:r.url,title:document.title});})()'`
3. `browser-core.mjs network <target>`

`https://www.flychicago.com/` returned HTTP 403 in the normal-profile browser-core path and was replaced with `https://www.rtachicago.org/`, which passed the same checks. `https://www.transitchicago.com/` was retried in the normal Chrome profile and passed with HTTP 200.

| URL | Status | Network entries | Observed title | Final URL |
|---|---:|---:|---|---|
| `https://www.chicago.gov/` | 200 | 59 | City of Chicago | `https://www.chicago.gov/city/en.html` |
| `https://www.chicagoparkdistrict.com/` | 200 | 53 | Home Page \| Chicago Park District | `https://www.chicagoparkdistrict.com/` |
| `https://www.chipublib.org/` | 200 | 83 | Chicago Public Library | `https://www.chipublib.org/` |
| `https://www.choosechicago.com/` | 200 | 93 | Chicago: Best Big City \| Things to Do, Restaurants, & Vacations | `https://www.choosechicago.com/` |
| `https://www.chicagolandchamber.org/` | 200 | 64 | Chicago's Chamber of Commerce is the City's Most Influential Organization | `https://www.chicagolandchamber.org/` |
| `https://www.transitchicago.com/` | 200 | 54 | Chicago Transit Authority - CTA Buses & Train Service - 1-888-YOUR-CTA - CTA | `https://www.transitchicago.com/` |
| `https://www.rtachicago.org/` | 200 | 56 | Home \| Regional Transportation Authority | `https://www.rtachicago.org/` |
| `https://www.cookcountyil.gov/` | 200 | 77 | Cook County Government, Illinois \| Cook County | `https://www.cookcountyil.gov/` |
| `https://www.forestpreservefoundation.org/` | 200 | 67 | - Nature does the inviting. We just bring the guests. | `https://forestpreservefoundation.org/` |
| `https://www.chicagohistory.org/` | 200 | 124 | Home - Chicago History Museum | `https://www.chicagohistory.org/` |
| `https://www.artic.edu/` | 200 | 46 | Home \| The Art Institute of Chicago | `https://www.artic.edu/` |
| `https://www.msichicago.org/` | 200 | 63 | Home Page \| Griffin Museum of Science and Industry | `https://www.griffinmsi.org/` |
| `https://www.fieldmuseum.org/` | 200 | 33 | Explore the World at the Field - Field Museum | `https://www.fieldmuseum.org/` |
| `https://www.sheddaquarium.org/` | 200 | 73 | Shedd Aquarium | `https://www.sheddaquarium.org/` |
| `https://www.adlerplanetarium.org/` | 200 | 185 | Home - Adler Planetarium | `https://www.adlerplanetarium.org/` |
| `https://www.luc.edu/` | 200 | 149 | Loyola University Chicago \| Loyola University Chicago | `https://www.luc.edu/` |
| `https://www.uic.edu/` | 200 | 28 | University of Illinois Chicago | `https://www.uic.edu/` |
| `https://www.depaul.edu/` | 200 | 115 | Home \| DePaul University - Chicago, IL | `https://www.depaul.edu/` |
| `https://www.chicagobooth.edu/` | 200 | 97 | Chicago Booth \| The University of Chicago Booth School of Business | `https://www.chicagobooth.edu/` |
| `https://www.nbcchicago.com/` | 200 | 52 | NBC 5 Chicago - Local news, weather, breaking news | `https://www.nbcchicago.com/` |

Context-loading coverage registration was verified against `.claude/hooks/tests/scan-context-loading.ts`: the table classification is auto-derived from `libraries.required`. `write-network-link-plan` declares `context_loading.mode: legacy_full` but has no `libraries.required`, so the generated table entry `no_libraries` is intentional and no correction is needed.
