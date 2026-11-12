# Website links

## Question

Q1. Which form do the website producers (IA record, write-content, composition and nav contracts) write, and does the producer change ship with the gate change?

Q2. What does the href-gate accept: which forms fail, what happens to redirect sources (same-site final, external final, 200 rules, redirect over a built file), and what is said about splats?

### Carries

- Lock: forks/final-url-rule.md (taken first).
- Signposts 4a (removing the gate's redirect acceptance and form folding is a change to what blocks, needs row N4), 6a (fix forward), 3a.
- Overlap: redirect-continuity's `redirect-rebuild` runs href-gate through `build-verify` (.claude/extensions/redirect-continuity/extension.yaml).
- No operator correction in this chart.

## Findings

Merged notes: slots/map-merged.md, fork "website-links". Rebuttals: slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md.

Research:
- better-than-training · `write-content/kit/contracts.md` frontmatter contract, read 2026-11-12: `route: "/[path]/"  # Required: final route with trailing slash`; IA, unit-spec, composition and nav examples carry the same form (B, D) · the producer is told a form the kit's `never`+`file` build and the host never serve directly · changed: Q1 exists.
- better-than-training · `dev-build-astro/scripts/verify-href-gate.js` (`routeKey`, `findTarget` before `followRedirect`, `followRedirect` returns ok at a built or external terminal), `subroutines/phases/post-build-gate.md` "Href closure", fixture `scripts/fixtures/href-gate/ok-variations` · both masks are deliberate (#201) · changed: Q2 options.
- better-than-training · Cloudflare Workers redirects, https://developers.cloudflare.com/workers/static-assets/redirects/ (B, D 2026-11-12) · redirects apply before assets; 200 rules proxy; splats and placeholders exist · changed: 200 rules count as final; redirect over a built file is a redirect.
- better-than-training · Google, site move with URL changes, https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes (B, D 2026-11-12) · "Change the internal links on the new site from the old URLs to the new URLs"; avoid chaining redirects · changed: supports failing redirect sources; no practitioner source found arguing for linking vanity paths from a site's own pages (searched in the four maps).
- Observations O1, O2, O3 in forks/final-url-rule.md: the kit shape serves `/about`, 307s `/about/` and `/about.html`, 404s `/About`; a real `never`+`file` consumer ships 597 slashed hrefs; its live host answers 308.

## Taken

A's pick, 2026-11-12, under full autopilot (not operator words): Q1 1a, Q2 2a.

- Q1: website producer contracts state the route exactly as the IA record lists it, and the IA record writes the final form under the kit's URL policy (`never`+`file`: no trailing slash; root `/`). Touched: `write-content/kit/contracts.md` frontmatter `route`, the IA route examples and contract, unit-spec, composition and nav prepass examples that show slashed routes. Ships in the same leaf as Q2.
- Q2: href-gate accepts a same-site href only when its pathname is exactly a `fileUrl` pathname of a built page or the exact path of a real dist file. Fail, each naming the final URL where one exists: trailing-slash, `.html` and case variants of a built route; any href matching a literal `_redirects` source whose status is not 200, whether the chain ends at a built page or another host (the finding names the chain's final URL); a redirect source that is also a built file (redirects win, O1); an absolute self-link whose scheme or host differs from `policy.site`, counting the www/apex twin of the policy host as same-site. A source of a `200` rule is final. Splat and placeholder sources are a stated limit in the gate text. Server-route patterns stay `unproven` as today. Findings are also printed grouped by unique href with its final URL and count, and `post-build-gate.md` names the repair: replace each href in the site's source data at its origin.
- Reason: signpost 4a (producer fix plus removal of the two masks), 7a (one record), 1a (the defect is live at scale: O2, O3). Grouped findings give existing sites a way forward without a new tool (3a).
- Rejected Q1 1b (gate only): the gate would fail what the contracts still produce (D). Rejected Q2 2b (warn): keeps the escape. Rejected: passing a same-site source that redirects to another host (A's first pick, C's leave-as-today): it is a redirect hop on an own link (B R4, D; O1 `/go` 302). Rejected: a scripted rewriter for existing sites (D R3): hrefs live in content JSON, nav JSON, components and markdown, so one rewriter is fragile; the grouped list makes the repair one replace per unique href. Rejected: matching splat sources: an extra matcher for a case no report shows (B R5 accepts either recognition or a stated limit).
- Binding: removing redirect acceptance and form folding is a change to what blocks, consumed from N4. redirect-continuity's `redirect-rebuild` runs this gate and is expected to fail a migration build that still links old URLs (#600's ask).
- Standing dissent: D would ship a deterministic rewrite step for slash-form findings (rebuttal-D R3).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- Q1: contracts state the route in the form the project's own URL policy serves (the `fileUrl` form; read from the project's build record when one exists), slash-free for the kit default `never`+`file`; the policy value is not written into generic contracts as the only form (C F5, D F5).
- Q2 accepted set and exceptions follow forks/final-url-rule.md corrections (non-HTML dist files only; 200-rule sources with a found target; base and decoding kept; twin host fails naming `policy.site`).
- Output: the existing per-occurrence `HREF_TARGET_MISSING:<page>:<href>:<detail>` lines stay in their form, the detail naming the final URL where one exists; the grouped summary is printed after them (C F6).
- When a redirect source equals a built route (for example a both-slash source emitted by `dev-build-redirects` `emit-map.ts`), the finding says the redirect map shadows the page, a redirect-continuity cause (D F7).
- Repair text names the origin per project kind: source data files and components for Astro projects; CMS content for EmDash pages, whose repair happens in the CMS (D F6).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- The grouped summary groups by href and resolved final URL, so one relative href that resolves differently on different pages gives one row per destination (B F15).
- The guarantee covers static built targets and literal `_redirects` rules; server-route patterns stay `unproven` and splat and placeholder sources stay a stated limit (B F16).
- Producer text in scope: instruction and example text (not test fixtures) under `arch-create-ia/`, `write-content/`, `design-create-compositions/`, `design-create-components/`, `dev-build-astro/subroutines/`, `dev-build-emdash/` and `test-audit-technical-seo/`; the IA route contract names the project-root `.build-published.json` as where an existing project's URL policy is read (D W1, W3; C W4).
