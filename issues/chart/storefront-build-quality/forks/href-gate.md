# Href gate

## Question
Does a dist-wide href gate check every emitted anchor, and at what scope?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- verify-nav-closure checks nav spec targets only (B,C) [map-merged](../slots/map-merged.md)
- better-than-training · code at 4eb9edec6, read 2026-10-16 · no general production gate checks every emitted anchor; nav-closure checks nav-spec hrefs against built routes only (`dev-build-astro/scripts/verify-nav-closure.js:162-166`) and exits 0 when the spec is absent (`:119-123`); breadcrumbs come from composition maps (`whole-skill-default.md:302`), so #201 was never in scope · set the question to every anchor in every built page (A,B,C) [merged](../slots/href-gate-merged.md) F1
- better-than-training · `page-assembly.md:240-256`, `dev-build-emdash/subroutines/convert.md:128-132`, `emdash-runtime-guide.md:27-29`, read 2026-10-16 · static product and category families emit concrete pages, so a missing category is absent from `dist/`; EmDash returns 404 for unknown slugs, so a server-route pattern match proves nothing about one URL · made "not proven" its own class (A,B,C) [merged](../slots/href-gate-merged.md) F3-F4, D1
- better-than-training · lychee README, read 2026-10-16 · offline local HTML check with `--root-dir`, but file-based "exists" is not the host's routing · kept as a conditional tool, not the primary (B,C) [merged](../slots/href-gate-merged.md) F6
- Rebuttals: [B](../slots/href-gate-rebuttal-B.md), [C](../slots/href-gate-rebuttal-C.md); C moved to B's side on D1 and D2 with two bounds kept in the merged view.

## Taken
2026-10-16, operator: "1a | 2a | 3a" (after asking cost, determinism and speed: answered deterministic script, no model calls, no network, an estimated few seconds per build, unmeasured)

1. 1a: one check after the build reads every `<a href>` in every built page (breadcrumbs, body, cards, header, footer, noindex pages) and blocks the build when a same-site target is proven missing. Reason: a link to a missing page has no valid variation, and report-only let #201 live for months. Foreclosed: 1b report-only.
   - Binding: valid variations accepted and stated beside the check: relative and same-site absolute links, the base and trailing-slash forms the build serves, files such as PDFs, redirects whose final target exists (B,C). The check names its defect and these variations where it lives ([agent-latitude check retirement](../../agent-latitude/forks/check-retirement.md) Taken 1.3).
   - Binding: the URL form comes from the module the sitemap finalizer uses, so a directory route is never a false failure (C).
   - Binding: deterministic, with no model calls and no network; external links are never fetched (A,B,C).
   - Binding: zero built pages when pages were expected fails, a page with zero links passes, and missing input fails rather than exiting 0 (A,B,C; file-shapes 1.6).
   - Binding: no hand-kept exemption list (A,B,C).
   - Binding: the leaf records the check's measured wall time on a real built site.
2. 2a: resolution order is built file, then `_redirects` with its final target, then server-route pattern. A target whose only evidence is a `prerender = false` pattern is not proven: reported once per route pattern with a count and examples to the agent checking the build, never passed silently and never blocking on its own. Prerendered `getStaticPaths` families resolve as files. Reason: a pattern match proves no particular page exists, and EmDash returns 404 for unknown slugs (`emdash-runtime-guide.md:27-29`). Foreclosed: 2b pattern match counts as resolved.
3. 3a: the new check replaces nav-closure's dead-link part (`NAV_CLOSURE_DANGLING_TARGET`) once the `dangling-target` fixture case passes against it, a valid nav redirect to a built page passes and a missing terminal fails; nav-closure keeps its orphan-page and intent-manifest checks. Every place nav-closure's dead-link part runs today (dev-build-astro post-build gates, `dev-build-emdash/verification-gates.json:83-98`) runs the new check. Reason: one owner per question, since the old check accepts built files only and would contradict the new one on redirects. Foreclosed: 3b both checks side by side.
