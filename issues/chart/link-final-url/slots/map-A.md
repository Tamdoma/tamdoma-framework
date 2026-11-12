# Opening map, chart link-final-url, slot A

Written before reading any peer map. Inspected 2026-11-12 at HEAD 84e53c1e11.

## 1. Verified at HEAD

- #593 true. `write-satellite-content/scripts/assemble-page.ts` normalizes only the page's own `url_path` (trailing slash dropped before frontmatter). Body links come from `content-weaver-contract.ts` `bodyLinks`; `validate...` in the same file checks only absolute targets (dilutors, client, provider GBP: `OUTBOUND_LINK_UNPLANNED`), and its comment says "relative targets are internal links and keep existing behavior": no check that a relative target is a site route at all. The writer's brief carries no list of site URLs, so `/contact/` is invented text.
- #593 audit mask true. `test-audit-satellite-network/scripts/link-payload-core.ts` `normalizedRoutePath` drops `/index.html` and a non-root trailing `/` for sitemap routes, dist keys and link targets alike (D1). Not in the report: `evaluateSiteReachability` only finds unreached sitemap pages; a link to a non-route is never a finding in any form, so removing the strip alone would not catch #593 (nav already links `/contact`, so the page stays reached).
- #593 late check true. `dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` `emittedPageUrls` collects sitemap locs, canonical, og:url, internal links and form actions from dist and requires a direct 200 with `redirect: "manual"`; it runs only after the Worker is live. `kit/quickref.md` and `_shared/libraries/cf-workers-deploy/index.ts` set satellite `html_handling: "drop-trailing-slash"`.
- Satellite sibling already right: `dev-render-satellite/scripts/homepage-design-render.ts` `BINDING_RULE` binds homepage hrefs as `route.<slug>`/`contact`, resolved from the sitemap `url_path`. Nav, breadcrumbs, canonicals and sitemap all derive from `url_path`. The body writer is the one producer of internal hrefs that writes a free path.
- #600 true. `dev-build-astro/scripts/verify-href-gate.js` `resolveHref` → `followRedirect` returns `{status:'ok'}` when a `_redirects` chain ends at a built target; header comment and `post-build-gate.md` state it by design (#201).
- #600 has a second mask not in the report: `routeKey` = `normalizePathname` (sitemap-slice.js: drops `.html` and trailing `/`) plus `toLowerCase()`. The kit builds `format: 'file'`, `trailingSlash: 'never'` (`kit/pattern-astro-config-template.mjs`, EmDash kit the same), so a website link `/about/` or `/About` passes the gate and answers 307 or 404 live. The exact final URL is already computable: `_shared/libraries/file-route/index.js` `fileUrl(rel, policy)` projects each built file to Astro's emitted canonical under the build record's policy.

## 2. Mechanism

One cause on both lanes: the final URL of each page exists as one record (satellite sitemap `url_path`; website build record policy + built files via `fileUrl`), but the writer of a free internal href does not derive from it, and the checks between writer and live compare through a normalizer that maps non-final forms onto the final one (strip slash, strip `.html`, lowercase, follow redirects). Every check before deploy therefore says "same page", and only the live smoke (satellites) or nothing (websites) asks "does this exact URL answer 200 without a redirect".

## 3. Material forks

F1 Satellite producer: how does a body link become exactly a site route?
- a (pick) Bind like the homepage: the brief lists the site's routes (slug → url_path), and assembly refuses a relative body target that is not exactly a listed `url_path` with a finding naming the exact form (`/contact/` → use `/contact`); the writer fixes in-session as with every other assembly finding. Cost: one brief field and one check in the existing contract function. Invites: nothing new; matches the homepage rule.
- b Assembly silently rewrites `/contact/` to `/contact`. Breaks the body hash and `anchor_judgments` target keys the evidence binds; hides a writer error; a typo path stays.
- c Leave the writer, add a dist check. A check where a producer can guarantee the property (4a says no).
F2 The two masks: remove, and what replaces the comparison?
- a (pick) Compare exact. Satellite audit: drop the trailing-slash strip for link targets; keys come from the same route projection as the renderer (`url_path` ↔ `<path>/index.html`). Website gate: an href passes only when its pathname equals `fileUrl` of a built file (or a file target such as a PDF); a redirect-source or non-final-form href fails naming the final URL. Change to what blocks (N4 item, pending).
- b Warn only. Keeps the escape (#600 asks fail "or at least warn"; signposts 4a favours removing the mask).
F3 Do satellites need a pre-deploy exact-URL check over dist at all once F1 lands?
- a (pick) No new check: F1 closes the only free-path producer; url-smoke stays the live proof. Removing the audit normalizer's strip only matters if the audit later checks links.
- b Run url-smoke's `emittedPageUrls` offline against dist routes in the audit. Catches renderer regressions too, but is a second copy of a check (3a against duplicates). Pick only if a peer finds another free-path producer (rendered review edits, operator patches).
F4 Legitimate redirected internal links on websites (vanity `/book` → external booking, `/old` kept for print material)?
- a (pick) Same-site redirect sources fail; a redirect whose final target is another host passes as an external link (it is not a hop to an own page). No allowlist.
- b Allowlist file. Adds a part with no reported need.
F5 Built networks and sites (6a).
- Satellite: fix reaches a network still being built through `framework:update` (assembly code); bodies already assembled with `/x/` need a re-assemble, which the halted network does anyway. Website: the gate change runs on the next build. No renderer pin bump needed if F1 lives in assembly.

## 4. Pitfalls and practitioner questions

- Query and fragment (`/contact#form`, `?ref=`) must compare on pathname only. Root `/` keeps its slash. File targets (`/sitemap.xml`, `/assets/x.pdf`) are files, not routes. Absolute self-links to the own domain (`https://site/contact/`) must go through the same rule (both lanes treat same-host absolute as internal). Encoded characters: compare decoded pathname.
- Cloudflare html_handling: `drop-trailing-slash` serves `/x/index.html` and `/x.html` at `/x` and 307s `/x/`; `auto-trailing-slash` (website default) serves `x.html` at `/x` and `x/index.html` at `/x/`. Source: better-than-training, https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ (to be read and recorded at the proof step). A change of html_handling or Astro format would move the final URL; deriving from one record keeps both sides moving together.
- Google: update internal links to the final URLs after a move (https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes, cited in #600).
- Overlap: redirect-continuity's `redirect-rebuild` runs href-gate; after F2 a rebuilt site whose migrated content links old URLs fails until links are rewritten. That is #600's expected outcome, but redirect-continuity must know (its map should read this chart's lock).

## 5. Proposed split (one issue, two parallel leaves)

- L1 satellite-body-routes: brief carries site routes; assembly refuses non-route relative targets naming the exact `url_path`; audit normalizer stops stripping link-target slashes. Done: a `/contact/` body fails assembly with the named fix; `/contact` passes.
- L2 website-href-final: href-gate passes only exact final URLs from `fileUrl`; same-site redirect sources and non-final forms fail naming the final URL; external-final redirects pass. Done: `/old/` (redirect) and `/about/` fail with the final URL named; `/about` passes.
No dependency between them.

## 6. Outside operations and smallest proofs

- Cloudflare html_handling behavior: free unauthenticated GET with redirects off to a live satellite (`/contact/` → 307, `/contact` → 200) and to a live website built with the kit (`/about/` → 307 `/about`). No token, no row.
- No other outside call: both leaves are local code over local records.

## 7. Redundant parts that can go

- `normalizedRoutePath` trailing-slash strip for link targets; `routeKey` lowercasing and slash strip for href comparison; `followRedirect` acceptance (redirect validity still matters for `_redirects` itself, which redirect-continuity owns).
