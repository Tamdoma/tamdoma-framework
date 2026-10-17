# Href gate rebuttal, slot C

One disagreement remains, on D1's boundary; on D2 I change my position to B's.

## D1: B is right that a pattern match proves nothing, but only for server-rendered patterns, and "not proven" needs grouping or it becomes noise

I concede the core: for a `prerender = false` family, `/product-category/pdo-threads` matching `[slug]` proves a route exists, not that the category does, and silently passing it would recreate #201 inside the new gate. My original text counted that as resolved; that was wrong.

Two bounds keep B's position from overreaching, and I want both written into the merged line:

1. **Resolution order.** A target is "not proven" only after the cheaper proofs fail: built file, then `_redirects` (with its target resolved in turn), then pattern. Prerendered dynamic routes never reach the pattern step — `getStaticPaths` families emit concrete pages into `dist/` (the template-family contract at `dev-build-astro/subroutines/phases/page-assembly.md:240-256` emits exactly the resolved members), so their links resolve as files like any static page. The not-proven class is therefore only links whose *only* evidence is a `prerender = false` pattern — on a storefront build that is product/category/cart-class routes, not every parameterized link on the site.
2. **Grouped reporting.** Unproven targets must be reported once per route pattern with a count and examples, not once per anchor. A shop with 400 product links produces one judgment for the verifying agent ("`/products/[slug]` targets: 412 links, e.g. …"), which is a checkable claim about one data source; 412 lines is a report nobody reads, and a report nobody reads is report-only in the worst sense — the failure mode all three slots rejected in O2. B's position survives this bound intact: grouped-or-not changes nothing about block vs report. Without it, the not-proven class will be trained out of attention within a month and we will have rebuilt a warning nobody reads.

With those two bounds stated, I hold B's side of D1 over my original: pattern-only targets are never passed silently and never auto-blocked.

## D2: I withdraw "build beside nav-closure" in favor of B's replacement

My argument for keeping nav-closure's dead-link half was risk-aversion, but B's evidence is the stronger one: its route set knows only built files (`verify-nav-closure.js:162-166`), so on any redirect target the two checks give opposite answers to the same question, and keeping both means every future redirect fix is argued twice. One owner per question (the principle merged notes already apply elsewhere) wins. Two conditions, both already implicit in B's "once the same nav cases pass", worth stating so the replacement is not declared early: the nav-closure *fixture cases* (dangling-target, declared-exclusion, stale-exclusion under `scripts/fixtures/nav-closure/`) must be re-expressed against the new gate before the old half is deleted, because the intent-manifest exclusions they encode are operator decisions the new resolver must keep honoring through its redirect source; and nav-closure's silent pass when the spec is absent (`verify-nav-closure.js:119-123`, exit 0 "closure not asserted", confirmed today) must not be inherited by the replacement — that exit-0-on-missing-input shape is how this whole defect class stayed invisible.

## On the door findings and count lines

Nothing there moves my other positions. F1's spec-missing pass strengthens D2 above. The F5 normalization split is a real implementation detail my notes glossed as "reuse the normalizer"; there are two (`_shared/libraries/file-route/index.js:29-34` vs `kit/pattern-sitemap-finalizer.cjs:65-70`), they disagree on trailing slash, and the gate must pick the build's own or it will false-fail every directory route — the merged line ("reuse the build's own URL policy") already says this, so I record agreement rather than a new point: the resolver should take its normalization from the same module the sitemap finalizer ships with, since that is the code that decided the emitted file layout.
