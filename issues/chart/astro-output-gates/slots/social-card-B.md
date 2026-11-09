# social-card: blind notes B

2026-11-08. Scope: #570. Codes continue from B's earlier notes. No other seat's social-card notes were read.

## 1. Pick with reason and cost

**D5. Produce one local branded default during site-media-publish, before the production build.** Add a small sharp-based generator under dev-build-astro/scripts, invoked by that existing phase after media publication. It owns the generated `public/og-image.jpg`, which the build copies to the served asset tree. Make a 1200×630 JPEG from the actual site name and declared brand colors, using the project's provisioned font. No paid image call, stock-photo search or arbitrary first-photo crop. A logo is not required. Missing required branding inputs must name the input to fix instead of producing a placeholder brand.

Keep this generated root card separate from the publisher's media-map ownership set. The publisher currently owns scoped media destinations. Extending its map schema and retirement rules merely to reproduce the root path already named by the layout adds unnecessary coupling. Offer publication uses the project's site identity for this one shared default, not an offer-specific identity that overwrites another offer's card. Page-specific social images remain explicit overrides.

Both layouts use the default when no page social image is supplied and resolve the selected image to an absolute URL against the authoritative site origin. Include the configured base exactly once in the default path. An explicit invalid override fails verification rather than silently becoming another image. The default is an intended product behavior, not an exception handler.

**D6. Extend the existing sitemap-shape gate.** `scripts/verify-sitemap.js` already owns built head URL validation and is already registered for Astro and EmDash. Add one shared social-image checker called from both `verifyDist` and `verifyEmdashDist`, without a new gate ID or a second checker in architecture-compliance.

For every HTML page except the 404 requirement, including noindex pages, require exactly one nonempty `og:image` and one nonempty `twitter:image` in the head. Require absolute HTTP(S) URLs and the same serialized URL in both tags. Validate a 404's images if supplied, but do not require sharing metadata there. A noindex directive concerns search indexing and must not accidentally skip this social check through checkHeadTags' existing early continuation.

Choose **same-site images only** for this change. The allowed-remote set is empty. Arbitrary CDN URLs otherwise require network availability, redirects and remote-byte verification on every build. The generated local card removes that dependency. Do not invent an allowlist flag or call a remote suffix proof of validity.

Resolve a same-site URL through the authoritative site/base policy to an actual file in the checked output. Query/hash do not change local file lookup. Decode its bytes with sharp: accept JPEG or PNG, require width ≥1200 and height ≥630, and enforce the library's 8 MB maximum. Define byte units explicitly in the implementation. The generated default targets <300 KB, while overrides above that recommendation remain allowed below the hard maximum. Do not infer format or dimensions from URL suffixes or head metadata. This also permits a same-site EmDash media endpoint with no filename extension when its captured bytes are JPEG/PNG. Use 1200×630 for the producer, and clarify that the library's approximate 1.91:1 guidance is a composition target rather than an exact floating-point equality test.

Each failure names the page, tag, URL, violated property and repair. Cache decoding by unique image URL/file so a sitewide default is not decoded hundreds of times. Fail the existing blocking gate, with no waiver.

**D7. Complete the EmDash output evidence.** Update its shared layout so a null SeoMeta.ogImage uses the same local default and relative overrides become absolute. Ensure write-profile pins the layout's social-image origin consistently with its existing route origin pinning. This covers entry/home/offer routes and adapted static routes, whose generated SeoMeta currently includes `ogImage: null`.

Extend crawl-compare to fetch each distinct same-site social image from the runtime being crawled and materialize those bytes at the matching path in dist-emdash before the crawl tree hash is recorded. Require successful image responses. When crawling locally, transport uses the local server but validates the declared URL against the approved static site policy that write-profile already uses. A production-host URL must not fetch the live production site to make a local test pass. A canonical-host mismatch fails.

Then the same dist checker can inspect actual captured bytes. Do not let it search public/ or dist-static as a substitute for the runtime serving the file. The current crawl saves neither the image nor a response proof, and its build-origin site is the crawl origin, often localhost. Both facts matter.

**D8. One leaf for #570.** Producer, both layouts, shared checker, EmDash capture and their tests form one end-to-end change. The gate would intentionally fail current builds before the producer/layout behavior exists. Splitting is possible, but creates a partially usable release without an independent delivery benefit. No blocked-by edge to the raster-rule leaf: that decision checks img/source markup, while this leaf checks head metadata. Shared knowledge is not an execution dependency.

Cost: one local generator, a shared verifier helper, existing phase/layout wiring and a bounded crawler extension. EmDash's real asset evidence is the main extra work. No new service, paid runtime, repair command, image registry or remote policy system.

## 2. Rejected options

- **O7. Gate only.** It reveals the failure but leaves the template's default path nonexistent. A normal build still needs manual card production.
- **O8. Producer only or template-only normalization.** Later overrides and custom layouts can still ship relative, unsupported or missing images. Verify final HTML and bytes.
- **O9. First hero/photo crop or paid generation as the default.** A site's first photo is not necessarily a useful site identity card. The actual brand name and colors are already enough, with no spend or relevance-selection lane.
- **O10. Architecture as the social checker, or separate Astro and EmDash implementations.** The sitemap gate already checks head URLs and runs in both routes. One shared implementation prevents divergent rules.
- **O11. Permit arbitrary remote URLs based on extension.** No evidence of existence, decoded format or dimensions. A complete remote verifier adds failure modes that the local default avoids.
- **O12. Declare two leaves with a blocked-by edge to #569.** Neither producer nor metadata validation consumes the raster gate's output. There is no such dependency.

## 3. Evidence with tier, source and date

All inspections and measurements below occurred 2026-11-08.

- **F8 | operator | chart INTAKE.md, source #570.** The report identifies absent/relative social tags, the missing default producer and the EmDash conditional. Production counts are reported observations, not repeated measurements here.
- **F9 | better-than-training | dev-build-astro kit/pattern-layout-template.astro, Props/defaults/head; kit/emdash/pattern-emdash-layout.astro, SeoMeta/head.** Static defaults to `/og-image.jpg` and normalizes with new URL. EmDash conditionally emits both tags directly from seo.ogImage. Neither layout produces bytes. The sitewide default and EmDash normalization are actual missing behavior.
- **F10 | better-than-training | dev-build-astro libraries/seo-structured-data.md, OpenGraph Images.** Existing rules specify 1200×630 minimum, approximate 1.91:1, JPG/PNG, maximum 8 MB and recommended <300 KB. D6 distinguishes hard requirements from that recommendation.
- **F11 | better-than-training | scripts/verify-sitemap.js, HEAD_TAGS/checkHeadTags/verifyDist/verifyEmdashDist; both skills' verification-gates.json.** The static checker validates canonical, og:url and twitter:url, and excludes noindex from those URL requirements. The EmDash branch has separate sitemap/count/manifest logic and does not call the static head checker. Both registrations already invoke this script, so both branches need explicit social-check calls.
- **F12 | better-than-training | measured real verifier CLI, four temporary copies of scripts/fixtures/sitemap/pass.** Exit 0, `sitemap-shape: ok`, for missing image tags, relative `/images/card.webp`, an absolute nonexistent JPG, and mismatched og/twitter URLs. Only index.html social metadata changed. Every temporary fixture was removed. This reproduces the gate gap without claiming every framework gate passed.
- **F13 | better-than-training | dev-build-emdash scripts/crawl-compare.ts, main; scripts/lib/offer-routes.ts, pinSiteUrl; scripts/lib/convert-shared.ts, readBuildOrigin.** Crawl writes route HTML, sitemap, robots, 404 and records, not social-image bytes. It records site as the transport origin. Conversion reads the approved static origin and pins getSeoMeta calls to it. A social checker must not confuse these two origins.
- **F14 | better-than-training | dev-build-emdash scripts/lib/route-families.ts, rewriteStaticRoute; dev-build-astro kit/emdash/pattern-emdash-home-route.astro.** Adapted static routes explicitly set ogImage null. Entry/home SEO already accepts a site-setting defaultOgImage. Fixing only one route's SEO call leaves other page families uncovered, whereas the shared layout resolves their missing default.
- **F15 | better-than-training | scripts/site-media-publisher.ts, PublisherInput/publishMedia; site-media-map Input and Step 1; site-media-publish Steps 1–3.** Existing publishing takes no card-composition/site-title input and copies planned media under scoped media paths. Its ownership sweep deletes only its recorded paths. The default root card can have a distinct generator owner without altering those semantics.
- **F16 | better-than-training | package.json sharp dependency; installed sharp input declarations; measured in-memory probe.** The installed library rasterized a simple SVG title/background into a 1200×630 JPEG, 17,158 bytes, without network access or written assets. Its text input supports a fontfile. This proves the local raster operation, not final brand design, font portability or finished phase wiring.

No external research was necessary to establish this repository's existing policy and implementation gap. No platform-wide compatibility claim is inferred from the library's policy.

## 4. Pitfalls and what removes each

- **R8. A valid extension hides wrong bytes or a missing file.** Decode actual output/captured bytes, and measure dimensions and file length.
- **R9. An EmDash “dist” check passes because the source file exists.** Capture the runtime response and its bytes into the checked crawl. A route serving a 404 or HTML must fail even if public/ contains a valid JPG.
- **R10. Local crawling mistakes production URLs for external assets.** Use the same approved site policy as conversion for URL identity, and the current crawl origin only for transport. Test production tags through a localhost crawl with production network access disabled.
- **R11. Brand changes leave a stale default, or offer publication changes the hub identity.** Regenerate from the project's current declared site inputs during the producer phase. Keep one sitewide default and explicit per-page overrides.
- **R12. A card is technically valid but visually broken.** Render and inspect the generated JPEG with long names, non-ASCII text and the provisioned font. Escape text before SVG/Pango composition. A fixed-font system default in a probe is not a portable production font contract.
- **R13. Gate helper tests pass while an entrypoint never calls it.** Exercise both real CLI modes and the registered gates. Prove default static and converted EmDash routes emit matching absolute URLs and serve decodable cards. Update existing valid fixtures with real social metadata rather than bypassing the new check.

Acceptance cases: missing/empty/duplicate tags, relative or protocol-relative URLs, mismatch, foreign origin, missing file, disguised WebP/SVG, undersized and oversized bytes fail. A generated default, a valid page-specific JPEG/PNG, a non-root base and a noindex page with valid social metadata pass. Test EmDash null/default, adapted static, offer and entry routes, plus a failed runtime image response. Rerunning generation must refresh the owned default without modifying unrelated media.

## 5. Questions this fork does not ask

- **Q4.** Should editorial workflows later support per-page generated cards or a different image for Twitter? The proposed contract deliberately uses one selected image for both tags.
- **Q5.** Should external CMS/CDN social cards be supported? That needs an explicit remote verification contract. It is not necessary for the local default to remove this failure.

Recommendation: one #570 leaf that generates the local default, normalizes both layouts, and extends sitemap-shape in both runtimes with real image-byte evidence.
