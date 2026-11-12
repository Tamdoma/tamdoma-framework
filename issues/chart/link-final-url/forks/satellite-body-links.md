# Satellite body links

## Question

Q1. How does a satellite body link become exactly a site route: assembly refuses a non-route target and the writer repairs it, assembly rewrites slash variants, or the renderer rewrites at emission?

Q2. What happens to the satellite audit mask (`normalizedRoutePath` folding `/x/` onto `/x` for link targets)?

### Carries

- Lock: forks/final-url-rule.md (taken first).
- Signposts 4a (producer first; a new refusal and a mask removal are changes to what blocks, needs row N4), 6a (fix forward), 3a.
- No operator correction in this chart.

## Findings

Merged notes: slots/map-merged.md, fork "satellite-body-links". Rebuttals: slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md.

Research:
- better-than-training · `write-satellite-content/scripts/content-weaver-contract.ts` (outbound-link validation: "Only absolute off-site targets are wrong; relative targets are internal links and keep existing behavior"), `assemble-page.ts` (anchor judgments keyed by `anchor_text -> target_url`, `anchor_judgments_body_sha256`), read 2026-11-12 · relative targets are never compared to the site's routes; a rewrite after judgment breaks the body hash and the judgment keys · changed: rewrite options carry the evidence cost.
- better-than-training · `dev-render-satellite/scripts/homepage-design-render.ts` `BINDING_RULE` (`route.<slug>` resolves to the sitemap `url_path`) · the sibling producer already derives hrefs from the record · changed: the recommended option copies that pattern into the writer brief.
- better-than-training · `test-audit-satellite-network/scripts/link-payload-core.ts` `evaluateSiteReachability`; B executed a home page linking only `/contact/` → `{unreached:[]}` · reachability is not link validity · changed: Q2 is mask removal only, no new audit check.
- better-than-training · `write-satellite-content/scripts/verify-network.ts` hub-child link check (D) · an exact comparison already exists for hub children only.
- Observations O1 and O3 in forks/final-url-rule.md.

## Taken

A's pick, 2026-11-12, under full autopilot (not operator words): Q1 1a, Q2 2a.

- Q1: the page brief lists the site's routes (slug, title, `url_path` from `03-ia/sitemap.json`). Assembly refuses a relative body link target whose pathname, resolved against the page's own `url_path`, is not exactly a listed `url_path`; query and fragment are kept and not compared; a fragment-only target resolves to the page itself; the finding names the target and, when a listed route differs only by a trailing slash, `/index.html` or case, names that route. The refusal runs inside the existing assembly findings loop, so the batch writer repairs in-session before anchor judgments are final. Absolute targets keep today's rules (`OUTBOUND_LINK_UNPLANNED` already refuses an unplanned own-domain absolute link). Non-page files (`/sitemap.xml`, assets) are not valid body targets.
- Q2: the satellite audit's `normalizedRoutePath` stops stripping a trailing slash from link targets; the dist-file-to-route projection for `htmlByRoute` keys stays. Same leaf as Q1, because the removal is safe only once assembly refuses non-route links.
- Reason: signpost 4a (producer first; copies the homepage `route.<slug>` binding pattern), 3a (one check in an existing function, no new part), 7a (sitemap `url_path` is the record). The refusal also catches links to pages that do not exist, which no satellite check catches today.
- Rejected Q1 1b (assembly rewrites slash variants and their judgments, C): adds a rewrite step and lets a typo path through. Rejected Q1 c (renderer rewrites, B's first pick): evidence and dist disagree and each network needs a frozen renderer pin bump; B withdrew it (rebuttal-B R2). Rejected Q2 separate leaf (C): an extra leaf for a three-line removal that is unsafe alone.
- Binding: both changes are changes to what blocks, consumed from needs row N4 (link-final-url item, with the 2026-11-12 clarification appended to the signposts original).
- Standing dissent: C prefers rewrite over refusal (rebuttal-C R4).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- The refusal set is read from the site's `03-ia/sitemap.json` directly, excluding the `not_found` page; the brief's route list (written by `write-satellite-content/scripts/prepare-briefs.ts` into the `page-brief.schema.json` shape) is writer guidance only (C F3, D F4).
- The membership check is one function in `content-weaver-contract.ts`, called by assembly and by `write-satellite-content/scripts/verify-network.ts` beside the hub-child check (outside the stale-generation gate), so bodies assembled before the fix are caught at the network verify pass, not at url-smoke (D F3).
- Targets are resolved against the page's normalized own `url_path` (C F4). In scope: every target without a URL scheme. A protocol-relative `//host/...` target is refused. Targets with a non-http scheme (`mailto:`, `tel:`) are not internal links and pass as today. Absolute `http(s)` targets keep today's rules (D F2).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- The sitemap schema has no `not_found` page kind; `/404` is generated by the renderer and is not a sitemap route, so a body link to it is refused with no filter (B F12).
- The route list in the brief is optional in `page-brief.schema.json`, so briefs written before the fix still validate; the membership check never depends on the brief. Repair briefs are built by the same `page-brief.ts` construction and carry the route list (D S3, B F11).
