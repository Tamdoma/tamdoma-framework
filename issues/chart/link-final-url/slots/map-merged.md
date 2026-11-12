# Merged map and fork notes, chart link-final-url

Merged by A from map-A.md, map-B.md, map-C.md, map-D.md, 2026-11-12, HEAD 84e53c1e11. Tags name the slots that hold a line.

## Verified at HEAD

- #593 true: assembly strips only the brief's own `url_path`; body hrefs pass through assembly and the renderer unchanged (B executed `markdownBodyToHtml('[Contact](/contact/)')` → `href="/contact/"`) (A,B,C,D). The contract checks only absolute targets; a relative target is never compared to the site's routes, and the writer brief carries no route list (A,D).
- Every other satellite href (nav, breadcrumbs, child lists, CTA, canonical, og:url, sitemap, homepage `route.<slug>` bindings) derives from sitemap `url_path`; model-written body links are the one free producer (A,B,C,D).
- Audit `normalizedRoutePath` folds `/x/` onto `/x`; reachability is not link validity, so removing the strip alone does not catch #593 (A,B,C). B executed: home linking only `/contact/` → `{unreached:[]}`.
- One exact pre-deploy check exists: `write-satellite-content/scripts/verify-network.ts` hub-to-child links (D; A spot-checked).
- url-smoke is the only exact check and runs after the Worker is live (A,B,C,D). Its Bun emulation is hand-written, not Cloudflare (B).
- #600 true: `verify-href-gate.js` `followRedirect` accepts a chain ending at a built or external target, by design (#201); fixture `ok-variations` asserts it (A,B,C,D).
- Second website mask: `routeKey` folds slash, `.html` and case; `ok-variations` asserts `/products/widget-a/` passes under `never`+`file` (A,B,C,D). `findTarget` runs before redirect matching although `_redirects` wins over assets (B,D).
- Website producers are told the slashed form: `write-content/kit/contracts.md` "route: "/[path]/"  # Required: final route with trailing slash" (D; A spot-checked), and IA, unit-spec, composition and nav examples follow it (B,D). Kit template builds `trailingSlash:'never'`, `format:'file'` (A,B,C,D). Website deploy sets no `html_handling`, so the default `auto-trailing-slash` applies (D).

## Observations run by A, 2026-11-12

- O1 local, wrangler 4.54.0 (the version pinned in package.json), `wrangler dev --local`, no account. Satellite shape (`contact/index.html`, `html_handling: drop-trailing-slash`): `/contact` 200; `/contact/` 307 → `/contact`; `/contact/index.html` 307 → `/contact`; `/contact/?x=1` 307 → `/contact?x=1`; `/Contact` 404. Website shape (default html_handling, `about.html`, `products/widget-a.html`, `_redirects`): `/about` 200; `/about/` 307; `/about.html` 307; `/About` 404; `/products/widget-a/` 307; `/old` 301 → `/mid` 301 → `/new`; `/shadow` (also a built file) 301 (redirect wins over asset); `/go` 302 external; `/proxy` (200 rule) 200. Servers stopped, ports free.
- O2 real consumer dist on this machine (read-only): `MDConsultingNY/Mark Epstein` (`never`+`file`) ships 597 slashed internal hrefs, 0 plain, while its canonicals are slash-free. Most other consumer sites also ship slashed hrefs.
- O3 free unauthenticated GET, redirects off: `https://www.marcepsteincosmeticmd.com/contact/` 308 → `/contact`, `/contact` 200; `https://midtowntestosteroneguide.com/contact/` 307 → `/contact`, `/contact` 200.
- So the website lane has the #593 defect at scale on live sites, caused by the producer contract, and the href-gate hides it.

## Fork final-url-rule: what is "the final URL" and where does the rule live?

- a (A,C,D) Per lane, exact membership in the lane's existing record; no slash rule written anywhere. Satellite: sitemap `url_path`. Website: the path the host serves each built file at (index.html → `/`, `x.html` → `/x`, `x/index.html` → `/x/` under the default html_handling, O1), other dist files by exact path. Cost: two small set builders. Invites: nothing to drift.
- b (B) A shared URL-policy leaf first (extend `file-route`, package for kit consumers), both lane leaves depend on it. Cost: a third leaf and a dependency; B's reason: `fileUrl` and the copied `pageUrl` already derive URLs twice.
- Differs: B wants the record to include resolved Astro policy; C and D note the host, not Astro `trailingSlash`, decides prerendered pages (O1 confirms for the kit shape).
- Recorded only: deriving website `html_handling` from the build record (D K6) changes no reply for `never`+`file` today.

## Fork satellite-body-links: how does a body link become exactly a route?

- a (A,D) Brief lists the site's routes; assembly refuses a relative body target whose resolved pathname is not exactly a listed `url_path`, naming the exact route; the batch writer repairs in-session; audit loses the href-side slash strip. Also catches links to pages that do not exist. Cost: a new refusal (N4).
- b (C) Assembly rewrites a slash-variant target to the matching `url_path` before anchor judgments and hashing. C's reason: refusal repeats repair cost. Cost: changes body bytes after the writer judged anchors; a typo path stays.
- c (B) Renderer rewrites at emission from sitemap; writers instructed. B's reason: fixes already-written pages on rebuild. Cost: evidence and dist disagree; needs a frozen renderer version and pin bump per network.
- Pitfalls: query and fragment kept (A,B,C,D); fragment-only `#x` resolves to the page itself (A); own-domain absolute targets are already refused by `OUTBOUND_LINK_UNPLANNED` (A); root `/` exact (A,B,C,D).

## Fork website-links: producers and gate

- Q1 producers: (D, B agrees on the cause) IA, write-content, composition and nav contracts state the route exactly as the IA record lists it, and the IA record uses the served form (slash-free under the kit). Ship with the gate change so the gate never blocks what contracts produce (D).
- Q2 gate: exact membership per fork final-url-rule (A,B,C,D); a same-site redirect source fails naming the final target, chain followed only to name it (A,B,C,D); redirect-over-built-file treated as redirect (B,D, O1); a 200 rule source is final (B,C, O1); case exact (B,C,D, O1 404).
- Differs: same-host source redirecting to an external host: pass (A), fail naming the external URL (B,D), leave as today (C).
- Splats: literal-source gate cannot match `/old/*`; a link into a splat source fails today as no-built-file unless a server pattern covers it (A); state as a limit (B,C).
- Existing sites (6a): the next build fails, naming each href and its final URL; repair edits content and nav JSON; check `migrate-to-baseline.js` as the forward path (D). Copied kit files need the existing setup or repair path (B).

## Split

- (A,C,D) Two parallel leaves of one issue: satellite, website. C would split the satellite audit unmask into its own leaf after the producer leaf; D adds an optional third (derive html_handling).
- (B) Three leaves: shared policy first, then satellite and website.

## Overlap

- redirect-continuity's `redirect-rebuild` runs href-gate through `build-verify`; the stricter gate fails a migration build that still links old URLs, which is #600's ask (A,B,C,D). #601 deployed-host check stays there (D). `emit-map.ts` both-slash emission stays there (D).

## Kept

- url-smoke stays as the live observation (A,B,C,D).
