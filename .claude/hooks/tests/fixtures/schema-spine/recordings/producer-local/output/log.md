---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md
local_plans:
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: producer-local (2026-11-17)

## Summary

Ran the `planning-local` route for handoff `schema-spine-producer-local` (scope `planning`, LOCAL, SAB, `Plumber`, no ecommerce). The route carries two entries, executed inline in order: `planning/meta-tag-generation`, then `planning/schema-recommendation`. Four page-plan routes were mapped and bound: `/`, `/services/drain-cleaning/`, `/contact/`, `/thank-you/`.

```yaml
execution_log_entry:
  chosen_plan: ["planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "planning-local route entries, executed in array order"
```

Final verification: `check-seo-plan.ts` printed `SEO_PLAN_OK pages=4` (exit 0). `meta-plan-summary.js` reported no `plan_violations`. `inject-schema-facts.ts`, run with empty per-route facts, resolved every `@id` and relationship from the plan's route tokens alone, and no route token value contains a bracket.

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md`: title, description and H1 for 4 routes. Titles 36-55 chars, descriptions 152-160 chars, all unique.
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md`: nine local templates, one `schema-plan:v1` block (`scope: local`, `producer_revision: schema-recommendation@1.0.3`), one `schema-sources:v1` block.

## Decisions

1. Every `@id` and URL in the template graphs uses only `[site-url]` (homepage base) and `[page-url]` (current route URL). The subroutine examples spell these `[Home_URL]`, `[Service_URL]`, `[Location_URL]` and `[Current_URL]`. The kit and the handoff objective use `site-url`/`page-url`, and the conformance verifier resolves `@id` patterns from route tokens only, so one spelling per URL keeps every `@id` resolvable.
2. Each route's `tokens` stamps `site-url: https://spine.example.com` (business record `website`) and `page-url: https://spine.example.com<route>`.
3. Route bindings: `/` to HOME, `/services/drain-cleaning/` to SERVICE, `/contact/` (stem `secondary-contact`) to SECONDARY-CONTACT, `/thank-you/` (stem `secondary`) to CUSTOM. The plan has no plain SECONDARY template, and a thank-you page is neither About nor Contact, so it takes the plain WebPage form of template D.
4. No BreadcrumbList entity in the graphs. Base templates A-D do not carry one in their `@graph`, and the breadcrumb example has no `@id`, which the plan reader requires.
5. SERVICE-AREA-COMBO uses `[Area Name 1]` and `[Area Name 2]` for its two areas so different values use different tokens.
6. Sources: each organization entity cites `business/info.md`. Each page entity cites the `body` section, the only section in every route view.
7. Target Keyword is `-` on every row because every route view has `page_brief: null`.

## Handoff Notes

- Next skill: dev-build-astro.
- Business hours include Saturday 09:00-14:00, but the HOME template carries one Monday-Friday opening-hours entry, so Saturday is not expressed in schema.
- The thank-you copy gives no reply time because the business records hold none. The page should be noindex.
