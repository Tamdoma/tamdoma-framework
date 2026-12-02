# Judgment closes

## Question

Which of the 20 reports close at this chart's handoff review, and with what comment (signposts 1a, 3a)?

### Carries

Signposts 1a, 3a, 4a (forks/signposts.md). Operator, earlier in the switch-on conversation, scope all closes: "the resolved issues should always close, and never be deleted on Github." Locks: forks/decision-954-hand-convert-legacy-entry.md.

## Findings

Merged map slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- #677: B conceded the leaf (R4): the build entry writing `.build-published.json` still leaves `PAGE_MAP_MISSING` (page bindings come only from page assembly). A's check 2026-12-01 for B R4: `git grep -l build-verify origin/main -- .claude` outside dev-build-astro and tests finds only new-site blueprints (`workspaces/website/blueprints/{ecommerce,local-business,national-brand}-website.md`, `landing-pages/blueprints/advertising-landing-page.md`, `global/blueprints/_template.md`), which install build-origin at setup; no route rebuilds an existing site through build-verify since redirect-rebuild-route.
- #723 moved out (forks/bun-test-paths.md): B and C each showed a silent skip on bun 1.4.5.
- #856 moved out: B R3, not fixed and not a defect; it waits on late row N9.
- #852, #893: B and C close; A agrees.

## Taken

A's pick under Full autopilot, 2026-12-01, not operator words. Signposts that decided: 1a (fixed, duplicate or not a defect closes with the reason), 3a (earlier A cuts judged again on current main). Rejected: keeping these open with no owner (the stock this session removes). Standing dissent: none after rebuttals (B conceded #677).

Close at the handoff review with `akrogon close Tamdoma/tamdoma-framework#<n> --by <comment>`, the comment being:

- #677: "Partly fixed, remainder decided not to fix. The dist-root refusal now names the existing-site repair (verification-gates.ts, leaf build-origin-recovery), and the reported route, technical-seo-fix redirect-rebuild, no longer reaches the build-verify gates (leaf redirect-rebuild-route). A direct build-verify on a site set up before build-origin still refuses: page bindings come only from page assembly, so such a site cannot pass the page-map gate without a rebuild, and a gate cannot tell a pre-page-map site from a fresh site that skipped bindings (chart installed-site-recovery). The same holds for an offer joining a pre-page-map hub site (advertising-landing-page join mode), named in installed-site-recovery as decided not to fix. The motion-coverage parse error was never reproduced; file it with the failing file if it recurs."
- #789: "Fixed. Each lab reading is now the median-LCP sample of up to five counted samples, every sample and its spread kept in pagespeed-samples.json, and the ranked output carries lcp_spread (leaf pagespeed-lab-samples). The framework has no step that compares two runs, so no framework output reads a one-sample difference as a regression; a comparing step, when built, reads lcp_spread."
- #791: "Partly fixed, remainder decided not to fix. Triage no longer treats a re-crawl as proof of a Content-Security-Policy-Report-Only stage and plans a direct response-header check instead (spider-findings-triage.md, leaf csp-report-only-wording). The missing-CSP finding stays true until the enforcing header ships. Capturing the Report-Only header in the crawl needs a manual change to the approved Screaming Frog profile (chart seo-audit-lane)."
- #852: "Fixed against the expected behavior. The approval gate prints each domain's yearly renewal, the renewal total and that every domain registers with auto-renew on, and the spend caps bind the renewal total (resolve-gate.ts, domain-purchase-core.ts). The purchase log records the renewal quote and auto_renew_requested (purchase-domains.ts). Landed by leaf renewal-at-approval. The registrar's returned auto-renew value and expiry are not logged, because no recorded registrar reply carries them."
- #893: "Decided not to fix. The only option observed to merge the site CSS under Vite 8 (manualChunks) also links the site stylesheet, Tailwind preflight included, on /_emdash/admin, which restyles the admin with the site's base styles, worse than one extra request. The split changes the request count, not what renders. Judged in chart emdash-static-parity and again on current main."
- #896: "Not a defect. The alert sender is built from the CMS sender domain and the account label by design (run-watch-install.ts), and the report states no defect. A configurable alert sender can be filed as its own request."
- #954: "Decided not to change the framework. The resolver rejects the retired single-pair mockup entry on purpose and points to the documented recovery (dev-lens-connector resolve.md, Pre-upgrade mockup recovery). The maintainer decision of 2026-12-01 converts the one legacy entry on that project by hand through design-create-mockup; it asks no framework change."

Correction 2026-12-01 (A, after final-shape check B G1-G3): #677 comment no longer says no blueprint rebuilds an existing site (advertising-landing-page join mode builds into an existing hub; installed-site-recovery Off route names it); #893 says "restyles the admin with the site's base styles" (emdash-static-parity/forks/production-compare.md records no breakage); #789 says "up to five counted samples" (`labPass` allows two uncounted duplicate extras). Comments above are edited in place to these words.
