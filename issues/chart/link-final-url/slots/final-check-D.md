# Final-shape check, chart link-final-url, slot D

Read 2026-11-12: the three "## Taken" sections, plus the source lines named below (tier 2, HEAD 84e53c1e11).

## final-url-rule

- F1, wording contradicts the two lane forks. The rule says "No slash, `.html` or case rule is written anywhere". Both lane Takens require findings that name the route "when a listed route differs only by a trailing slash, `/index.html` or case" (satellite) and "trailing-slash, `.html` and case variants of a built route ... naming the final URL" (website). Naming the near match needs exactly such a fold. A leaf check reading the rule literally will fail the hint, or a worker will keep `routeKey` and call it the hint. Fix the sentence: no fold decides validity, and one fold per lane exists only to name the suggestion in a finding.
- Otherwise no defect.

## satellite-body-links

- F2, "relative" is not defined and the code's split gets two cases wrong. Today a target is absolute only when it matches `/^https?:\/\//` (`write-satellite-content/scripts/content-weaver-contract.ts`, the `OUTBOUND_LINK_UNPLANNED` loop). Everything else would fall under the new refusal.
  - `//other.com/contact` has no scheme. Resolved against the page it leaves the site, but its pathname `/contact` is a listed route, so a pathname-only compare passes it. The check must compare the resolved origin too, or refuse `//` targets.
  - `mailto:` and `tel:` are not `http(s)`, so they count as relative and would be refused as non-routes. Contact pages may carry them. The Taken must say whether they are allowed (I would exempt non-http schemes, as the website gate's `hrefTarget` does).
- F3, missing consumer: pages assembled before the fix. The refusal runs only in the assembly loop. A network that is assembled but not yet deployed is not re-assembled, so its slashed link still passes to deploy and halts at url-smoke as in #593. After Q2 the audit may report the target page as unreached, which names the wrong cause. `write-satellite-content/scripts/verify-network.ts` already compares bodies to the sitemap "outside the stale-generation gate" (the hub-child check). Put the membership check in the shared contract function and call it from both, so the finalize and verify pass catches existing bodies. Same function, no new part.
- F4, minor: the brief's route list should leave out the `not_found` page, or a body link to `/404` is accepted. The reachability code shows the sitemap carries that kind (`link-payload-core.ts` `evaluateSiteReachability`).

## website-links

- F5, Q1 hardcodes the kit default in the IA contract ("no trailing slash"). The gate compares against each project's own `.build-origin.json`. An existing project built with another policy (`directory`, `always`) would get IA routes in a form its own gate refuses, on every link. The fork's own evidence (O3, a 308 host) shows the field is not uniform. Fix: the IA contract says "the form of the project's URL policy", read from the project-root `.build-published.json` when it exists (written by `dev-build-astro/kit/pattern-build-origin.cjs`, reader-cited), and slash-free for a new kit project.
- F6, unprovable for EmDash projects: "replace each href in the site's source data at its origin". href-gate handles EmDash builds (`readServerPatterns` checks `emdash(`), where page content lives in the CMS, not in source files. The repair text must name that origin, or state EmDash content as a limit. Low confidence: I did not check which EmDash pages are prerendered into dist.
- F7, a case to fixture, not a defect: an old URL that differs from a built route only by a slash. `dev-build-redirects/scripts/emit-map.ts` emits both slash forms of each source (reader-cited), so the slash-free source can equal the built route. Under this Taken every link to that page fails as "redirect source that is also a built file". That is the correct result (O1: redirect wins), but the cause belongs to redirect-continuity. The finding text should say so.
- Otherwise no defect. The redirect verifier already admits only the slash-free target for an `x.html` page (`test-verify/scripts/verify-redirect-continuity.ts`, the dist targets set), so the "chain's final URL" the gate names is a valid route under the kit shape.
