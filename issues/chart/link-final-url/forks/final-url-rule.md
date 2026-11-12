# Final URL rule

## Question

Q1. What is "the exact final URL" of an internal link on each lane, and where does the one rule live: exact membership in each lane's existing record, or a shared URL-policy part both lanes depend on?

### Carries

- Signposts 1a, 3a (fewer parts; merge duplicates into one shared part), 4a (producer first; removing a mask is a change to what blocks), 7a (for an internal fact one named record wins). Original: issues/chart/form-delivery/forks/signposts.md.
- Needs row N4 link-final-url item (pending).
- Related: forks/satellite-body-links.md, forks/website-links.md.
- No operator correction in this chart.

## Findings

Merged notes: slots/map-merged.md (maps slots/map-A.md, map-B.md, map-C.md, map-D.md). Rebuttals: slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md.

Research:
- better-than-training · repo HEAD 84e53c1e11 · satellite sitemap `url_path` is the record every renderer href derives from (`site-package-render.ts`, `homepage-design-render.ts` `BINDING_RULE`); website `_shared/libraries/file-route/index.js` `fileUrl` projects built files to Astro's emitted URL · changed: both lanes already have the record, so no new manifest is needed.
- better-than-training · Cloudflare Workers HTML handling, https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ (read by B, C, D 2026-11-12) · `drop-trailing-slash` serves `/x/index.html` at `/x`; default `auto-trailing-slash` serves `x.html` at `/x` and `x/index.html` at `/x/`; others 307 · changed: the website record is the host's served path of the built file, not Astro's `trailingSlash`.
- better-than-training · Astro configuration reference, `trailingSlash` and `build.format`, https://docs.astro.build/en/reference/configuration-reference/ (B, D 2026-11-12) · `trailingSlash` governs dev and on-demand routes; the host governs prerendered pages · changed: confirms the host rule above.
- Observation O1 (A, 2026-11-12, recorded below) confirms the served paths for both shapes, case sensitivity and redirect-over-asset.

Observation O1, local serving rules:
- command: `bunx wrangler@4.54.0 dev --local --port 8791 --ip 127.0.0.1 --inspector-port 9331` in a scratch folder per shape, then `curl -s -o /dev/null -w '%{http_code} %{redirect_url}'` per path (redirects not followed)
- inputs: satellite shape `public/index.html`, `public/contact/index.html`, config `assets.html_handling: "drop-trailing-slash"`, `not_found_handling: "404-page"`; website shape `public/index.html`, `about.html`, `products/widget-a.html`, `new.html`, `shadow.html`, `_redirects` (`/old /mid 301`, `/mid /new 301`, `/shadow /new 301`, `/go https://example.com/ 302`, `/proxy /new 200`), config with no html_handling
- identity: none (local runtime, no account, `WRANGLER_SEND_METRICS=false`)
- version: wrangler 4.54.0 (package.json pin), workerd bundled with it
- date: 2026-11-12
- result: satellite `/` 200, `/contact` 200, `/contact/` 307 → `/contact`, `/contact/index.html` 307 → `/contact`, `/contact/?x=1` 307 → `/contact?x=1`, `/Contact` 404, `/nope` 404. Website `/` 200, `/about` 200, `/about/` 307 → `/about`, `/About` 404, `/about.html` 307 → `/about`, `/products/widget-a` 200, `/products/widget-a/` 307, `/old` 301 → `/mid`, `/mid` 301 → `/new`, `/new` 200, `/shadow` 301 → `/new` (redirect wins over the built file), `/go` 302 → external, `/proxy` 200.
- cleanup: both servers stopped; ports 8791, 8792, 9229, 9331 free; scratch folder deleted at chart end.
- limits: local workerd, not the production edge; Pages hosting is observed only through O3; no splat or placeholder rule tried; `force-trailing-slash` and `none` modes not tried.

Observation O2, real consumer output (read-only):
- command: count of `href="/<path>/"` and `href="/<path>"` in `dist/**/*.html`, and the canonical tags, under `/home/ivan/Work/personal/MDConsultingNY/Mark Epstein`
- identity: local file read; date 2026-11-12
- result: `astro.config.mjs` `trailingSlash: 'never'`, `format: 'file'`; 597 slashed internal hrefs, 0 plain; canonicals slash-free (`/contact`, `/services`). Most other consumer sites on this machine also ship slashed hrefs.
- cleanup: none (read only). limits: framework release that built it unknown; one site counted in detail.

Observation O3, live hosts (free unauthenticated GET, no needs row):
- command: `curl -s -o /dev/null -m 20 -w '%{http_code} %{redirect_url} server=%header{server}'`
- date: 2026-11-12T17:22Z
- result: `https://www.marcepsteincosmeticmd.com/contact/` 308 → `/contact`, `/contact` 200 (cloudflare); `https://midtowntestosteroneguide.com/contact/` 307 → `/contact`, `/contact` 200 (cloudflare).
- cleanup: none. limits: two hosts, one path each.

## Taken

A's pick, 2026-11-12, under full autopilot (not operator words): 1a.

- Rule: on each lane an internal href is valid only when it equals, byte for byte, an entry in the lane's existing record. Satellite: the site's sitemap `url_path` (pathname compared; query and fragment kept). Website: the pathname `_shared/libraries/file-route` `fileUrl(rel, policy)` gives for a built page under `dist/.build-origin.json`, or the exact path of a real dist file; absolute self-links compare scheme and host too. No slash, `.html` or case rule is written anywhere.
- Reason: signpost 7a (one named record wins; canonicals and sitemap locs already use these records) and 3a (fewer parts; the website gate already builds its set with `fileUrl` in `builtRouteKeys`, so the change is to stop folding it through `routeKey`). O1 shows the kit shape (`never`+`file`) is served exactly at the `fileUrl` form.
- Rejected 1b (shared URL-policy leaf first): adds a leaf and a dependency; B withdrew it (slots/rebuttal-B.md R1). Rejected: the host's html_handling table as the website record (A's first draft): a slash rule in code and a second record (C R2-R3, D R1-R2); O3 shows live websites on more than one host type (308 is not a Workers reply).
- Binding: a host that serves a form other than the record (e.g. `directory`+`never` under Workers default) is not resolved by the gate; it is recorded under Off route.
- Standing dissent: none. D would derive website `html_handling` from the build record as a follow-up (recorded only, Off route).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- Validity is exact membership; no fold decides validity. One fold per lane (trailing slash, `/index.html` or `.html`, case) exists only to name a suggested route in a finding (D F1).
- Website: built HTML pages enter the accepted set only through their `fileUrl` pathname; "a real dist file" means a non-HTML file (B F1; O1 `/about.html` 307). A source of a `_redirects` rule with status 200 whose target resolves to an accepted page or file is accepted as an explicit exception; a 200 rule with a missing target fails as missing (B F2, F3).
- Comparison happens after the gate's existing base handling and percent-decoding (`stripBase`, `decodeURIComponent` in `findTarget`); a malformed encoding stays `invalid-pathname` (C F2).
- An absolute self-link must equal `policy.site`'s scheme and host; an href on the www/apex twin of the policy host is checked as same-site and fails naming the `policy.site` URL (C F1).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- Website encoding: the built-page set is compared encoded on both sides (`fileUrl` and the parsed href pathname are both percent-encoded); the non-HTML file set is compared after one decode, as today (C W2).
- Website base: an href must carry the recorded base; the comparison is on full pathnames including the base, so `/about` fails where `/docs/about` passes under base `/docs`, and the home page under a base is `fileUrl`'s `/docs/` (B F14, D W4).
