# storefront-build-quality: Href gate fork, independent view (B and C)

Write your own view without reading the other peer's return. Repo: /home/ivan/Work/infra/tamdoma/framework at main 4eb9edec6, 2026-10-16.

## Intake
Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/INTAKE.md`, source #201 only (plus the operator notes at its end). Summary: on the Face Med Store (Astro, headless Shopify) five product pages linked a breadcrumb to `/product-category/pdo-threads`, a page never built, which 404ed for months. No build or verify step caught it.

The chart's opening map (2026-10-10, `slots/map-merged.md`, `map-B.md` T15, `map-C.md` F21) found that `dev-build-astro` `verify-nav-closure` checks only targets from the navigation spec, not every emitted anchor.

## Question
Does a dist-wide href gate check every emitted anchor, and at what scope?

### Carries
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` (Taken)
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md` Taken 1.3: each blocking check states where it lives the concrete outcome it prevents and one valid variation it must accept.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/file-shapes.md` Taken 1.6: "expected items, found none" fails; a missing input never becomes a no-op.

### Related forks in this chart (not this round)
Card link, Remote images, First screen (`forks/` in the chart folder).

## Operator direction, verbatim
2026-10-10: "My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system."

2026-10-16: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out. In the past we had a lot of issues with all these tests that were just blocking progress all the time because they were constantly blocking everything simply because something was not properly done in a deterministic way. ... make it better, faster, and maybe even cheaper based on the performance of the today's modern agents."

## What to answer, with evidence (path:line, or an outside source with date)
1. Where internal links are checked today across website build and verify (dev-build-astro gates, test-verify, any other), and which link kinds each covers (nav, breadcrumb, body, footer, canonical, sitemap).
2. Which sites and blueprints emit pages that are not in `dist/` on purpose (server-rendered routes, Shopify-backed product or collection routes, redirects in `_redirects` or Astro config, base path, trailing slash). Name how a check could know them without a hand-kept allowlist.
3. Your recommended option and at least one real alternative, each with what it could break or invite later (false failures, vacuous passes, slower builds, a second route inventory that drifts). Name a practitioner tool or source for link checking on static builds if one applies (for example lychee, html-proofer, linkinator), with its documented behavior.
4. Whether the check should block or report, given the operator's 2026-10-16 direction and the fact that a link to a missing page is a defect with no valid variation.
5. Any overlap with closed or open issues or charts (for example `issues/closed/website-verify-gates`, `issues/closed/redirect-crawl-input`, `issues/chart/redirect-inventory`, `issues/chart/seo-crawl-exports`).

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file. Keep it under 120 lines.

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/href-gate-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/href-gate-C.md`
