# Who emits the thank-you and error pages, and how many

## Question
Q5. Are `/thank-you/` and `/form-error/` declared in the IA (arch-create-ia SECONDARY utility pages, written by write-content) or emitted by dev-build-astro page assembly as a fixed archetype whenever a form is wired?
Q6. One shared thank-you page per site, with `form_name`/`form_location` carried in the `_redirect` URL, or one thank-you page per form with the seed baked in?

### Carries
- `_append=false` strips submitted fields from the redirect URL, so form identity must come from the redirect URL itself or from the page.
- `nonindexable-archetypes.json` already lists `thank-you`, `confirmation`; finalize prunes them from the sitemap by exact terminal segment.

## Findings
- better-than-training: no IA template (`arch-create-ia/kit/architecture-template-*.md`) lists a thank-you page; SECONDARY utility pages are privacy, terms, about, contact. `page-assembly.md:131` wires forms per section with no page-emission hook. `page-assembly-finalize.md:148-179` handles noindex for the segment once the route exists.
- better-than-training: reporter's consumer shape uses a `BaseLayout` prop `dataLayerSeed` and one thank-you page; the 189-page site has one lead form. Multi-form sites (quote plus contact) need either per-form paths (`/thank-you/quote/`) or a query key the seed script reads. GA4 `page_location` includes the query string; a Page Path trigger ignores it.
- model-knowledge (no stronger source found; searched "thank you page per form vs query parameter GTM form_name"): per-form paths keep clean URLs and exact-path triggers; a query key keeps one page but leaks form identity into `page_location`, which is not PII.

## Taken
2026-09-18 operator: Q5 "5a". dev-build-astro page assembly emits `/thank-you/` and `/form-error/` as a fixed archetype whenever a form is wired; the IA and write-content do not declare them. Foreclosed: IA-declared utility pages.
2026-09-18 operator: Q6 "6a - but leave place for b as well, don't hardcode this as the only solution". Default is one shared thank-you page per site with `form_name`/`form_location` carried in the `_redirect` URL. The forms declaration must allow a per-form thank-you path as an alternative; the design names both and picks shared as the default, not the only shape.
