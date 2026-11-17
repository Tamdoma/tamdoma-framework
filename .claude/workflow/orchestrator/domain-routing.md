# Domain Routing

This file maps specialist work domains to owning skills. It is the canonical Direct mode routing lookup referenced by [delegation.md](./delegation.md).

In Blueprint mode, the active phase still determines the skill. This table is for Direct mode routing only.

Admin skills are intentionally excluded. They are orchestrator tools, not specialist domain owners.

## Architecture Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Analytics configuration planning | `arch-create-analytics-config` | tracking plans, GA4 event design, GTM container structure, analytics config artifacts | Use when defining analytics strategy or generating config, not when wiring analytics into site code |
| Information architecture | `arch-create-ia` | URL hierarchy, page taxonomy, sitemap, navigation structure, page-family inventory | Use for site structure and navigation, not for writing page copy |
| Keyword research | `arch-research-keywords` | search phrases, keyword volume, head terms per service and place, phrases.yaml | Use before IA; finds search terms, not site structure |
| Competition reads | `arch-extract-competition-data` | Google result pages 1-2 per page head term, competitor hosts and paths, skipped-read report | Use after keyword research, before IA; reads results, does not judge competitors |
| Multi-page wireframing | `arch-create-wireframe` | section order, page template structure, section-list artifacts for standard site pages | Use for multi-page website wireframes, not ad landing funnels |
| Paid landing page wireframing | `arch-design-landing-wireframe` | ad-traffic landing funnel, single-page conversion structure, no-navigation wireframe | Use for campaign landing pages with paid-traffic constraints |

## Design Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Design system definition | `design-create-design-system` | brand palette, typography, semantic tokens, visual identity foundation | Use for brand and token definition |
| Mockup exploration | `design-create-mockup` (`route: variant-planner`) → three `design-variant-batch` slot dispatches → `design-create-mockup` (`route: variant-finalize`) → `test-audit-design-impeccable` (`route: rendered-variants`) | homepage variants, visual directions, HTML prototypes, responsive design exploration | Use for exploratory visual mockups before a direction is chosen; a homepage variant request runs the four listed stages |
| Design component extraction | `design-create-components` | `comp-*` library creation, component maps, Atomic Design taxonomy, reusable design blocks | Use after a mockup direction exists and reusable component definitions are needed |
| Page composition mapping | `design-create-compositions` | per-page composition JSON, content-to-component mapping, page-specific component order | Use to bridge approved design components into development-ready page compositions |

## Development Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Astro website implementation | `dev-build-astro` | Astro pages/components, content separation, Svelte islands, Tailwind mockup translation, focused Astro code changes, built-site annotation application | Use route `apply-change` for generic focused edits and route `site-annotations` when a Lens site snapshot must produce closure proof |
| Lens client review connectivity | `dev-lens-connector` | Lens doctor/provisioning, mockup or built-site review links, staging-host registration, annotation snapshot pulls, confirmed batch resolves | Use for operating either Lens review subject through the integration runner; mockup refinement stays with `design-create-mockup`, built-site source application with `dev-build-astro` |

## Meta Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Blueprint creation | `meta-create-blueprint` | multi-phase workflow blueprint, phase responsibilities, skill sequencing, deliverable dependencies | Use when defining or revising a blueprinted workflow |
| New skill creation | `meta-create-skill` | new skill scaffold, SKILL.md definition, checklist/process generation | Use for net-new skills, not edits to existing ones |
| Existing skill subroutine updates | `meta-update-skill-subroutines` | adding or updating skill subroutines, dispatcher-compatible paths, subroutine manifest updates | Use when editing subroutines in an existing skill |

## Testing Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Deliverable QA audit | `test-audit-deliverable` | spec compliance review, phase-gate verification, deliverable completeness or quality audit | Use for output QA across skill categories |
| Technical SEO planning and validation | `test-audit-technical-seo` | title/meta/schema planning, crawlability audit, canonical or redirect review, technical SEO findings | Use for SEO planning or SEO validation work |

## Writing Domains

| Domain | Owning Skill(s) | Qualifying Work Signals | Discriminator |
|--------|------------------|-------------------------|---------------|
| Website content writing | `write-content` | service pages, location pages, product/category copy, homepage/about/contact/legal copy | Use for website copy production, not IA or URL structure |
| Landing page copy drafting | `write-draft-landing-copy` | paid-traffic landing copy, Copyhackers-style conversion writing | Use for conversion-focused landing pages rather than general site copy |

## No-Owner Fallback

If a task reaches this table and no owning skill is listed for its domain, manual work is allowed. Do not invent a specialist owner that does not exist on disk.
