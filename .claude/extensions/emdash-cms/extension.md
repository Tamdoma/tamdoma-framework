# EmDash CMS

Operator-selectable extension for clients who need a CMS: it converts the verified static Astro site into the same site running on EmDash, deploys the EmDash profile behind a verified access gate, claims setup, imports once, and proves first boot and acceptance before the baseline go-live switches the domain. SEO audit, fixes, and indexing run on EmDash.

It attaches after `site-client-review` in `local-business-website` and after `analytics-apply-execute` in `ecommerce-website`, `national-brand-website`, and `advertising-landing-page`. Client review stays static and writes `src/data`; the extension then ships one production launch on the final runtime. The on-demand `go-live-checks` route runs right after `deployment-go-live`, and `client-acceptance` runs after the client gets access.
