---
skill: test-audit-technical-seo
handoff_id: schema-spine-producer-national
handoff_path: /.spec/workspaces/schema-spine/orchestrator/handoffs/producer-national.json
route: planning-national
mode: direct
date: 2026-10-08
status: DONE
---

# Execution Log: test-audit-technical-seo (producer-national)

Route: planning-national

## Summary

Ran national SEO planning for the spine-national IA (Spine Cloud Systems, B2B SaaS, NATIONAL). I produced the meta mapping for 4 routes and schema recommendations for 9 national templates, with one `schema-plan:v1` machine plan that binds all 4 IA routes. I also produced a content cluster map. It is empty because the IA has no content hub or RESOURCE pages.

Coverage: complete

## Startup

- Handoff loaded. `$schema` = `handoff-v1`.
- Inputs resolved: scope=planning, ia_path (exists), business_name=Spine Cloud Systems, business_type=B2B, business_scope=NATIONAL, has_ecommerce=false. No hybrid ecommerce subroutines.
- Output paths resolved: deliverable_dir and log_path.

## Dispatch

Route `planning-national` carries entries, so it ran in order and inline with no local planning:

1. `planning/national-meta-tag-generation`
2. `planning/national-schema-recommendation` (v1.0.1)
3. `planning/content-cluster-mapping`

Libraries used: `on-page-elements-guide.md`, `schema-structured-data-guide.md`, `site-architecture-guide.md`.

## Deliverables

| File | Content |
|------|---------|
| /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/meta-mapping.md | Titles and descriptions for /, /platform/, /about/, /contact/ |
| /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/schema-recommendations.md | Self-contained JSON-LD per template, plus the machine plan (9 templates, 4 routes) |
| /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/content-cluster-map.md | 0 clusters, 0 orphans (IA has no RESOURCE pages) |

## Verification Evidence

- `meta-plan-summary.js --mapping meta-mapping.md`: 4 plan records, `plan_violations: []`. Titles are 50-57 chars and descriptions are 155-158 chars, all unique. There are no geographic modifiers.
- `parseSchemaPlan`: ok. scope=national, producer_revision=national-schema-recommendation@1.0.1, 9 templates, 4 routes, exactly 1 marker. All 10 fenced json blocks parse.
- `inject-schema-facts.ts` with a facts file of empty route entries: all 4 routes resolve, with 0 residual declared tokens.
- Conformance simulation: each bound template's example was rendered with its route tokens into a scratch dist (`/tmp`, since deleted). `verifyRoutesResult` from `verify-schema-conformance.js` then ran on it. Result: `schema-conformance: ok`, 0 findings, 0 review. The same run without the `site-url` stamp gave 8 findings (see D3).

## Decisions

- **D1 Title separator is ` - `, not ` | `.** The national subroutine names a pipe. But `meta-mapping.js` splits table cells on every `|`, including `\|`. With pipes, the first run parsed the brand as the description and raised `META_PLAN_DESCRIPTION_DUPLICATE`. ` - ` is the planning template's other allowed separator and has the same length.
- **D2 `required_entities` holds `@type` names.** This matches the verifier (`types.has(requiredType)`) and the local producer recording.
- **D3 Routes stamp `site-url` as well as `current-url`.** The verifier resolves plan `@id` patterns only from route-stamped tokens and never reads facts. Without the stamp, every `[site-url]#...` id is reported missing. The IA states the site URL, so the producer knows the value. The value is `https://spine.example.com/`, with a trailing slash so that `[site-url]#organization` resolves to `https://spine.example.com/#organization`.
- **D4 SOLUTION uses `SoftwareApplication` (B2B) linked by `publisher`, not `brand`.** `brand` is not a schema.org property of SoftwareApplication.
- **D5 ContactPage links to the Organization through `about`, not `contactPoint`.** The subroutine's example relationship `ContactPage contactPoint → organization` uses a property WebPage types do not have. The `contactPoint` mirror is required on the Organization node of the contact page.
- **D6 RESOURCE does not require one article type.** Pillars use Article and posts use BlogPosting, and `required_entities` cannot express "either". The `article` id is required, and per-type properties apply to whichever type is present.
- **D7 Conditional schema stays out of the plan.** FAQPage and SearchAction are documented in prose only. The IA shows no FAQ sections or site search.
- **D8 Meta copy uses only IA facts.** No pricing, trial, demo, or feature claims were invented. The contact title pattern was extended to reach 50 characters.
- **D9 IA template ABOUT binds to SECONDARY-ABOUT, and CONTACT binds to SECONDARY-CONTACT.**

## Handoff Notes

- Next consumers: dev-extract-batch (`meta_mapping_path`) and dev-assemble-batch (`schema_recommendations_path`).
- The build facts file must supply the logo URL, social profile URLs, and the SoftwareApplication offer price and currency. None are in the IA. If the platform has no public price, someone must decide how to fill `offers`, because the SOLUTION template requires it.
- The HOME BreadcrumbList has one item. That is valid schema, but it is not eligible for a breadcrumb rich result.
- Spec gaps for the framework owner:
  - `national-meta-tag-generation.md` mandates ` | ` in titles, which the meta-mapping table reader cannot hold (D1).
  - `national-schema-recommendation.md` suggests `brand` on SoftwareApplication (D4) and `ContactPage contactPoint → organization` (D5). Neither is valid schema.org.
  - The verifier's token resolution ignores facts. A plan that leaves `site-url` to facts fails conformance (D3).
