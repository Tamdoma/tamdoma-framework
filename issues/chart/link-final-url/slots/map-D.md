# Territory map, chart link-final-url, slot D

HEAD 84e53c1e11, read 2026-11-12. Paths are under `.claude/skills/` unless they start elsewhere. Two Haiku readers gathered peripheral facts. I read the core files and spot-checked the lines I rely on. Lines marked (reader) I did not open myself.

## 1. Verified at HEAD

- V1 (#593) true. `write-satellite-content/scripts/assemble-page.ts:643` strips the slash only from the brief's own `url_path`. Nothing in assembly checks the form of a body link target (reader). `countTarget` and anchor judgments match target strings exactly but only against themselves.
- V2 (#593) true. `test-audit-satellite-network/scripts/link-payload-core.ts:177` `normalizedRoutePath` strips `/index.html` and a trailing `/` on sitemap routes, dist keys and link targets, so `/contact/` reaches `/contact` in `evaluateSiteReachability`. The audit has no broken-internal-link check at all (reader).
- V3 (#593) true. `dev-render-satellite/scripts/render-page.ts:96-107` passes body hrefs through markdown-it unchanged. The link hook only adds a class. Nav, breadcrumbs, child lists, CTA, canonical, og:url and sitemap `<loc>` all derive from sitemap `url_path` (reader), so only model-written body links can differ.
- V4 (#593) true. `dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts:134-141` fetches every emitted URL with `redirect: "manual"` and needs 200. It runs after the deploy call (`scripts/deploy-core.ts:590-602`, reader). `deploy-core.ts:580` sets `html_handling: "drop-trailing-slash"`. Rendered review and preflight check no hrefs (reader).
- V5 (#593) partly false: one pre-deploy check does compare exactly. `write-satellite-content/scripts/verify-network.ts:713-722` fails a hub whose link to a child is `/x/`. It covers hub-to-child links only, so `/contact/` on an about page passes.
- V6 (#600) true. `dev-build-astro/scripts/verify-href-gate.js:109-134` `followRedirect` returns `ok` when a `_redirects` chain ends at a built target or at any external host. `subroutines/phases/post-build-gate.md:120` and `:302` state the acceptance. Fixture `scripts/fixtures/href-gate/ok-variations` asserts it (reader).
- V7 new, wider than #600. `verify-href-gate.js:44` `routeKey` compares through `normalizePathname` (strips `.html` and trailing `/`) plus lowercase. A link in either slash form, with `.html`, or in the wrong case passes. The same fixture asserts `/products/widget-a/` passes under `trailing_slash: never`.
- V8 new, website producers disagree with the build. `write-content/kit/contracts.md:295` says `route: "/[path]/"  # Required: final route with trailing slash`. IA, unit specs, composition and nav contracts use the same slashed form (reader). `dev-build-astro/kit/pattern-astro-config-template.mjs:98,109` sets `trailingSlash: 'never'` and `format: 'file'`. The website deploy sets no `html_handling` (reader: `dev-cf-workers-deploy/scripts/deploy-core.ts:851-858`), so Cloudflare's default applies and `/x/` answers 307 to `/x`. If hrefs ship as the contracts write them, every slashed website link redirects on the live host and no check requests the host. Not observed on a built site: see P1.

## 2. Mechanism

- M1, shared cause. Each lane already has a record of the exact final route: satellite `03-ia/sitemap.json` `url_path` (built slash-free by `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:387`), website `dist/.build-origin.json` policy plus the built files, projected by `_shared/libraries/file-route` `fileUrl`. Link authors are models that never get that record as the thing to copy (satellite) or are told a different form (website, V8). Every check then compares through a private normalizer that erases exactly the differences the platform answers with a redirect (slash, `.html`, case, redirect source).
- M2. The platform rule is a second, unlinked fact. `html_handling` is a constant in satellite deploy code and unset on websites. Nothing derives it from the route record, so the record and the host can disagree without any build seeing it.
- M3. The only exact comparison against the real host is satellite url-smoke, after go-live. Websites have none.

## 3. Forks

- K1. Where the one rule lives.
  - O1: per lane, exact set membership. An internal href pathname must be byte-equal to a route in the lane's record (sitemap `url_path`; `fileUrl` pathname of a built page, or a real dist file path). No slash rule is written anywhere.
  - O2: a shared `canonicalHref()` normalizer that every producer and check calls.
  - Pick O1. O2 is one more normalizer and needs the platform rule re-coded. O1 has no rule to drift. It breaks links that pass today in a tolerated form, which is the intent.
- K2. Satellite: rewrite or refuse the body link.
  - O1: assembly refuses an internal body target that is not exactly a sitemap `url_path` of that site, naming the exact route, inside the batch writer's in-session repair loop. The writer brief lists the site's routes.
  - O2: assembly rewrites `/contact/` to `/contact` silently.
  - O3: the renderer rewrites.
  - Pick O1. O2 changes the body after the writer saw it, shifts the body hash and the `anchor_judgments` keys (the #593 workaround had to fix both by hand), and cannot fix a target that matches no route. O3 leaves evidence and dist disagreeing. O1 also catches a link to a page that does not exist, which no satellite check catches today. Cost: a new refusal (N4).
- K3. Website: which form the producers write.
  - O1: IA, write-content, composition and nav contracts write the slash-free form the template serves.
  - O2: keep slashed contracts, switch the template to `directory` + `always` and set `force-trailing-slash`.
  - O3: keep both and add a build-time href rewriter.
  - Pick O1. Live canonicals and sitemaps are slash-free, so O2 moves every live URL. O3 adds a part and a second rule. O1 is contract text plus examples. Better still: contracts say "the route exactly as the IA record lists it" and the IA record is slash-free, so the form is stated once.
- K4. The two masks.
  - Satellite: delete the trailing-slash strip from `normalizedRoutePath`. Keep only the dist-file-to-route projection for `htmlByRoute` keys. Compare link targets exactly.
  - Website: delete `followRedirect` as an accept path. An href that matches a `_redirects` source fails and names the final target. Replace `routeKey` tolerance with exact comparison against `fileUrl` pathnames and exact dist file paths. Server-pattern "unproven" stays.
  - Could break: `ok-variations` and redirect fixtures flip to failures, and every in-flight website with slashed hrefs fails its next build. Pick: remove both, ship website removal in the same leaf as K3 so the gate never blocks a build the contracts still produce.
- K5. Is any redirected internal link legitimate?
  - Found none in the tree: no vanity or short-link sources, `external` redirect rows exist only for old URLs (reader). `followRedirect` currently passes any same-host href that redirects off-site.
  - Pick: no exemption. Link the destination. A tracked vanity path would be new intake with a named allow record, not a tolerance in the gate.
- K6. Tie the platform rule to the record (M2).
  - O1: website deploy derives `html_handling` from `.build-origin.json` (`never` -> `drop-trailing-slash`, `always` -> `force-trailing-slash`, `ignore` refused), and the satellite constant moves beside the sitemap route builder.
  - O2: leave config as is and rely on exact links.
  - Pick O2 for this chart, O1 as a named follow-up. With `file` + `never`, Cloudflare's default already serves the policy form, so O1 changes no reply today. It matters only if a consumer changes `build.format`. Low value now, touches live deploy config.
- K7. Existing sites (6a).
  - Satellites: live networks passed smoke, so they hold no slashed links. The refusal applies on the next assemble of a page. No migration.
  - Websites: the next build fails with each href and its exact route named. The repair is a mechanical edit of content and nav JSON. Check whether `dev-build-astro/scripts/migrate-to-baseline.js` (kit README "Existing-site canonical repair") is the existing forward path before adding one.

## 4. Practitioner questions and pitfalls

- P1. Does a slashed website href really ship? Build a kit fixture and read one `<a href>` in dist. Until then V8 is a reading, not an observation.
- P2. Query and fragment: compare the pathname only, keep `?x#y` untouched. Cloudflare `_redirects` does not match query strings.
- P3. Root: `/` is exact. `/index.html` and `/index` redirect under every mode except `none`.
- P4. File-like paths: `/sitemap.xml`, PDFs, `/_assets/*` are exact dist file paths, never page routes. url-smoke skips any dotted last segment, so a page slug with a dot is never smoked.
- P5. Case: the gate lowercases both sides. Whether Workers assets match case-insensitively is not in the docs I read. Observe locally before choosing exact case (I expect a 404 for wrong case).
- P6. Encoded characters: `findTarget` decodes only for the file tier. Decide one comparison form (decoded pathname) and fixture a space and a non-ASCII slug.
- P7. Absolute self-links: `http://`, `www.` or a workers.dev host are another origin, so every check skips them and they redirect or leave the site. Treat a same-registrable-host absolute link as internal, or refuse absolute internal links.
- P8. Hidden-input URLs: the form `_redirect` value (form-delivery chart) is not an anchor. No check reads it. The renderer derives it from `url_path`, so it is safe only while that stays true.
- P9. `_redirects` wins over a built file ("always followed, regardless of whether or not an asset matches"). A built page that is also a redirect source is unreachable, and the gate's file tier says ok. `dev-build-redirects/scripts/emit-map.ts:26-30` emits both slash forms of each source (reader), so the exact-match rule must test the href against sources in both forms.
- P10. The redirects are 307, temporary. Google advises permanent redirects and direct links to the final URL.
- P11. An `html_handling` or `build.format` change moves every final URL. Under O1 of K1 the checks follow the record, the host does not (K6).
- P12. Astro: `trailingSlash` does not govern prerendered pages. The host does.
- Sources, all read 2026-11-12. Tier 1 official: developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ (default `auto-trailing-slash`, all redirects 307, per-mode tables), developers.cloudflare.com/workers/static-assets/redirects/ (default 302, 2,000 static + 100 dynamic, redirects win), docs.astro.build/en/reference/configuration-reference/ (`trailingSlash`, `build.format`), developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes ("Change the internal links on the new site from the old URLs to the new URLs", "Avoid chaining redirects"). Tier 2 source: the files in section 1.

## 5. Proposed split

- L1 satellite-exact-links. Assembly refuses an internal body target not exactly in the site's sitemap routes and names the route. The brief lists the routes. The reachability slash strip is removed. Check: a `/contact/` body fixture halts at assembly, and a full fixture network still passes audit. No dependency.
- L2 website-exact-links. Contracts (IA, write-content, compositions, nav prepass) state the record form. href-gate compares exactly and fails redirect-source hrefs with the final target named. Fixtures flipped. Check: `ok-variations` slash and redirect links fail with named targets, and a clean fixture passes. Depends on P1 and P5 observations only. Producers and gate ship together (K4).
- L3 optional, after L2: website `html_handling` derived from the build record (K6). Depends on L2.
- Not a leaf: a wide merge of route normalizers (section 7).

## 6. Outside operations and smallest proof

- X1 Cloudflare `html_handling` replies. First: local `wrangler dev` over a two-file assets dir (`x.html`, `y/index.html`) under unset and `drop-trailing-slash`, GET `/x`, `/x/`, `/X`, `/x.html`, `/y`, `/y/`, `/y/index.html` with redirects off, replies recorded as a fixture. Then one free GET of a live satellite `/contact/` to confirm 307. Not run by me.
- X2 `_redirects` precedence and slash matching: same local run with a source that is also a built file and a source in one slash form only.
- X3 Astro output shape: local build of a kit fixture, file listing and one href (P1).
- No paid or authenticated call is needed.

## 7. Redundant parts that can go with the fix

- R1 `normalizedRoutePath` trailing-slash branch (L1).
- R2 `followRedirect`, `REDIRECT_HOP_LIMIT`, the external-redirect pass and the `routeKey` lowercase/`.html`/slash tolerance in href-gate, with their fixtures (L2). Chain and loop checks already live in redirect-continuity's verifier.
- R3 `assemble-page.ts:643` slash strip on the brief `url_path`: the sitemap builder never emits a slash, so it guards nothing. Remove, or let the same exact-membership check cover it.
- R4 Not for this chart: the readers counted 13 route normalizers on the satellite lane and 25 on the website lane (three trees with a byte-equal copy pair). Only the ones L1 and L2 make dead should go. A general merge is separate work.
- Late-only check: satellite url-smoke stays. It is the one observation of the real host and stops being the first catcher.

## Overlap with redirect-continuity

- #601 (deployed-host check of slash forms) is the website twin of url-smoke. Leave it there. L2 does not add a website smoke.
- P9 (a built page shadowed by a redirect source, both-slash emission) touches `emit-map.ts` and the continuity verifier. L2 only reads `_redirects`. Any change to emission belongs to that chart.
- `redirect-rebuild` runs href-gate through `build-verify` (reader: `.claude/extensions/redirect-continuity/extension.yaml:46-54`), so L2's stricter gate will fail a migration build that still links old URLs. That is #600's ask, but redirect-continuity's phase text should expect it.
