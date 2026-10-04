# Q29 rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read left-publish-B.md.

## Where B is right, and I change

- R1 My E2 is withdrawn. I said the production domain is known at build time in every blueprint because dev-build-astro requires `site_url`. It is an optional input, "Required for whole-build routes" only (`dev-build-astro/SKILL.md:76-78`). No blueprint names its source. No real website build handoff under `~/Work/personal` carries it. Every hit is a satellite-network fixture.
- R2 So B's point 1 stands for national-brand and ecommerce. Only local-business records the hostname before the build (`deployment-intake`, `local-business-website.md:949,970-971`). 29c needs a domain input in the other two. That is a new contract, as B says.
- R3 My final-shape P2 overstated the publish cost. The commit, push, remote-commit check and build wait exist as functions (`deploy-core.ts:2782-2798`). 29a's publish route is a new route over existing code, not new code.

## Where I still disagree

- D1 B's point 2 does not count against 29c. B agrees the "live" line is a blueprint prerequisite and that `website_url` is used only for `defaultUri`. Nothing in the two routes reads the site.
- D2 B's point 4 argues against moving the landing-page phases. 29c does not move them.
- D3 B's point 3 costs the same on both sides. B says national-brand and ecommerce must retarget emdash-cms under 29a too.
- D4 29a leaves three problems that 29c removes, and B does not answer them:
  - The install is a second writer of `BaseLayout.astro`, outside the 9a owner.
  - It needs its own build, consent check and ID check, because the route has none (`verify-consent-lifecycle.js:49-51` reads `dist`).
  - render-verify and seo-validation never see the installed `<head>`.
- D5 29a adds two phases to each of four blueprints. 29c adds none.

## Position

I hold 29c, with its real cost now stated: national-brand and ecommerce must record the production hostname before `page-assembly-prep`, the way local-business does at `deployment-intake`. For local-business the evidence is complete.

If the operator does not want that new input in this chart, take 29a for all four blueprints. Do not mix the two. One install owner in one blueprint and a different one in the others is worse than either option.
