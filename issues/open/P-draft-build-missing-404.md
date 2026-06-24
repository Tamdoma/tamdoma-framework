# Seeded Framework Issue

## User Intent Snapshot

The `dev-build-astro` skill builds complete static websites but does not produce a `404.html` page. Without one, static hosting platforms (Cloudflare Pages, Netlify, Vercel) fall back to serving `index.html` with a 200 status for nonexistent URLs, causing Google to index phantom pages as homepage duplicates.

## Observed Symptom

After completing the full blueprint build (13 phases through `dev-build-astro`), the `dist/` output contained all page routes, `robots.txt`, `sitemap-index.xml`, and `favicon.svg` — but no `404.html`. When a visitor requested any nonexistent URL, the hosting platform served the homepage content with a 200 OK status code. The issue was only discovered during a post-launch technical SEO audit when the spider crawled old URLs and found them returning 200 with homepage content instead of 404.

## Expected Behavior

The `dev-build-astro` skill should produce a `dist/404.html` page as standard build infrastructure. This is the same category of output as `robots.txt` and `sitemap-index.xml`, which the skill already produces in its Phase 12 (SEO). The 404 page should:

1. Use the project's `BaseLayout` for consistent header/footer/styling
2. Return a 404 status code (handled automatically by all major static hosting platforms when they find `404.html`)
3. Include `noIndex` so search engines never index it
4. Provide navigation back to useful pages (homepage, services index)

## Violated Framework Intent

The `dev-build-astro` skill's `whole-skill-default.md` Phase 12 (SEO) explicitly produces hosting-infrastructure files: OpenGraph images, JSON-LD structured data, sitemap via `@astrojs/sitemap`, and `robots.txt` configuration. These are all files that the hosting platform consumes to serve the site correctly. A `404.html` page is the same kind of hosting-infrastructure file — every static hosting platform looks for it, and its absence changes the platform's behavior in a way that harms SEO.

The framework intends to produce a deployment-ready static site. A site without a 404 page is not deployment-ready by any modern hosting standard.

## Why This Is Framework-Owned

- The `dev-build-astro` skill owns the complete build output. It already produces `robots.txt` and `sitemap` as standard infrastructure.
- The 404 page requires no project-specific content decisions — it is a structural page like `robots.txt`, not a content page like a service page.
- Every static website blueprint (`local-business-website`, `national-brand-website`, `ecommerce-website`) ships to a static hosting platform that consumes `404.html`. The need is universal across all website workspace blueprints.
- The consumer project should not need to remember to add a 404 page manually. The build skill should produce one by default.

## Broken Systemic Contract

```
Phase 12 (SEO) of whole-skill-default.md produces:
  ✓ OpenGraph images
  ✓ JSON-LD structured data
  ✓ sitemap via @astrojs/sitemap
  ✓ robots.txt configuration
  ✗ 404.html  ← missing

Without 404.html, the hosting platform falls back:

  Cloudflare Pages:  serves index.html with 200
  Netlify:           serves index.html with 200
  Vercel:            serves default Vercel 404 (no project branding)

All three platforms automatically serve 404.html with a 404 status
code when the file exists. The framework just needs to produce it.
```

## Scope Of The Framework Problem

This affects every website workspace blueprint that uses `dev-build-astro`:

- `local-business-website`
- `national-brand-website`
- `ecommerce-website`

Every project built by the framework ships without a 404 page unless the developer manually adds one post-build.

## Recommended Direction

Add a `404.astro` generation step to `dev-build-astro`'s Phase 12 (SEO) in `whole-skill-default.md`. The generated page should:

1. Import and use the project's `BaseLayout` component
2. Set `noIndex={true}`
3. Display an "Error 404 / Page Not Found" heading using the project's existing hero pattern
4. Include navigation links (homepage, services index, or equivalent)
5. Be overridable — if `src/pages/404.astro` already exists, the build skill should not overwrite it

This is a one-file addition to the build output with no impact on existing pages or build logic.

An alternative complementary measure is to add a post-build advisory check in the verification gates (`verification-gates.json`) that warns when `dist/404.html` is absent — similar to how other gates check for `dist/` content.

## Acceptance Criteria

- [ ] `dev-build-astro` produces `src/pages/404.astro` (and therefore `dist/404.html`) as standard build output
- [ ] The 404 page uses the project's `BaseLayout` for consistent styling
- [ ] The 404 page includes `noIndex` metadata
- [ ] The 404 page provides navigation back to useful pages
- [ ] Existing `src/pages/404.astro` files are not overwritten if already present
- [ ] All website workspace blueprints benefit without per-blueprint changes

## Constraints And Exclusions

- This issue does NOT propose changes to hosting platform configuration — the platform-side behavior is correct (serve `404.html` when it exists)
- This issue does NOT propose server-side error handling — static sites have no server
- This issue does NOT cover 500 error pages — those are platform-level, not build-level
- Consumer-project 404 page content and design are excluded — the framework produces a functional default; projects can override

## Sanitized Evidence Summary

- A complete 13-phase blueprint build produced all expected pages, `robots.txt`, and `sitemap-index.xml` — but no `404.html`.
- Nonexistent URLs on the deployed site returned 200 OK with homepage content.
- A post-launch technical SEO spider crawl flagged old-structure URLs as live pages because the hosting platform served the homepage for every unmatched path.
- The issue was resolved by manually adding a `404.astro` page to the project, which the framework's build skill should have produced.

## Framework Context Anchors

### Skills
- `.claude/skills/dev-build-astro/` — the build skill that owns static site output
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 12 (SEO) where hosting infrastructure is produced
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — post-build verification checks

### Documentation
- `.claude/docs/framework-overview.md` — execution hierarchy and blueprint-to-build flow
- `.claude/docs/reference-index.md` — skill cross-references
- `.claude/docs/validation.md` — verification and gate patterns

### Workflow
- `.claude/workflow/orchestrator.md` — phase sequencing
- `.claude/workflow/skill-shape-contract.md` — skill output contracts

### Principles
- `.claude/skills/_principles/principles-dev.md` — development standards

### Root Artifacts
- None

## Doc/Code Tensions

- `whole-skill-default.md` Phase 12 lists `robots.txt configuration` as a standard SEO build step but does not mention `404.html`. The omission is not documented as intentional — it appears to be an oversight rather than a deliberate exclusion. A 404 page is at least as important as `robots.txt` for a deployment-ready static site.
