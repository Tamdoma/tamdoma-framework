# Final-shape check: site-output-signal, round 1 (Q1 to Q5), slot C

## Q1 — `hero-photo-width` (#632)

1. **Defect — Literal inline `max-width: <W>px` overrides `img { max-width: 100% }` and overflows narrow/mobile viewports:**
   - **Line (`forks/hero-photo-width.md:19`):** `"the photo <img> carries an inline max-width equal to its width attribute, which a design class rule cannot widen"`
   - **Why it breaks:** `photoImg` emits HTML `width="<W>"` (`.claude/skills/dev-render-satellite/scripts/render-page.ts:241-243`, e.g., `width="1536"`), which supplies the CSS presentational hint `width: 1536px`. Today the renderer's base rule `img { max-width: 100%; height: auto; }` (`.claude/skills/dev-render-satellite/templates/styles.ts:129`) clamps that `1536px` box to narrower containers. An inline `style="max-width: 1536px"` overrides `templates/styles.ts:129`'s `max-width: 100%`; whenever a package stylesheet does not explicitly set `width: 100%` on `.photo-hero img` / `.photo-inline img`, the image stays `1536px` wide on a `360px` phone viewport and fails the rendered-review horizontal-overflow gate (`zero(measured.overflow_x_px, "overflow_x_px")` at `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:293`).
   - **Smallest repair:** Emit `style="max-width: min(100%, <W>px)"` instead of `max-width: <W>px`. At `1920x1000 @1x` with `.photo-hero img { width: 100% }` it still caps rendered width at `<W>px`, while preserving `100%` container clamping on narrow/mobile viewports.

2. **Defect — Shared `photoImg` helper also emits `loading="lazy"` inline photos (`sizes="auto, 100vw"`), which has a second literal pin:**
   - **Line (`forks/hero-photo-width.md:19-20`):** `"and sizes states that same upper bound ((min-width: <W>px) <W>px, 100vw)."` / `"the sizes=\"100vw\" literal pin is rewritten to assert the property (lock 4a)."`
   - **Why it breaks:** `.claude/skills/dev-render-satellite/scripts/render-page.ts:225-235,294` uses `photoImg` for both eager heroes (`sizes="100vw"`) and lazy inline photos (`sizes="auto, 100vw"`), and `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts:411` pins `expect(inlineImg?.[0]).toContain('sizes="auto, 100vw"')` beside `:405`. Unconditionally emitting `sizes="(min-width: <W>px) <W>px, 100vw"` drops the leading `auto` keyword on `loading="lazy"` images (WHATWG HTML spec `https://html.spec.whatwg.org/multipage/images.html#sizes-attributes`, checked 2026-11-18) and fails `:411`.
   - **Smallest repair:** Emit `(min-width: <W>px) <W>px, 100vw` when `photo.loading === 'eager'` and `auto, (min-width: <W>px) <W>px, 100vw` when `photo.loading === 'lazy'`, and rewrite both `site-dist-photos.test.ts:405` and `:411` to property assertions (lock 4a).

---

## Q2 — `consent-ad-signals` (#648)

1. **Defect — `[us]` + `clarity: off` + `advertising: on` derives `mode: none, default: granted`, leaving zero reachable grant path for ad signals:**
   - **Line (`forks/consent-ad-signals.md:19-20`):** `"The privacy-context record gains optional advertising: on | off (absent = off). The analytics config derives privacy.consent.ad_signals: true | false..."` / `"simple_banner: the default command always denies ad_storage, ad_user_data, ad_personalization (D RB12)."`
   - **Why it breaks:** In `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` Step 2 (mirrored at `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts:221-238`), `consent.required` is `Boolean(consent.required) || regionsApplyToAll || hasOptInRegion || clarityRisk || adTagRisk`, where `adTagRisk` checks only `requirements.ad_tags` and extra `providers` (`:225-226`). On a US-only site (`consent_scope.regions: [us]`, `clarity: off`, `advertising: on`, no `ad_tags`), `required` evaluates `false`, deriving `mode: 'none', default: 'granted'`. Because `default: 'granted'` still denies all three ad signals (`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:234-238` and `Taken` line 20) and `mode: 'none'` emits no banner or CMP bridge, `ad_signals: true` becomes unreachable.
   - **Smallest repair:** Include `consent.ad_signals === true` (`record.advertising === 'on'`) in `consent.required` in `analyze-requirements.md` and `test/run-fixtures.ts:225-228` (matching `clarityRisk` in `.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-clarity-on-us/expected.json:2-9`), and have `verify-consent-lifecycle.js` reject `mode === 'none'` with `ad_signals: true` alongside `mode === 'none' && defaultState === 'denied'` (`:293-295`).

2. **Defect — Requiring a load-time restore block when `ad_signals` is absent/`false` breaks existing suites and violates lock `5a`:**
   - **Line (`forks/consent-ad-signals.md:23,26`):** `"verify-consent-lifecycle.js checks the accept and restore blocks against ad_signals in both directions..."` / `"Reason: decided by signpost 5a (writers keep foreign state, no consumer files migrated)"`
   - **Why it breaks:** Head `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md:169` did not require a load-time `gtag('consent', 'update', ...)` restore block. Existing `ad_signals`-off fixtures (`.claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/index.html:5-20`, gated by `.claude/skills/dev-build-emdash/test/simple-banner.test.ts:141` via `.claude/skills/dev-build-emdash/verification-gates.json:132-137`; `.claude/hooks/tests/fixtures/deferred-gates-enable/project/build/index.html:11-21`; `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-denied-pass/dist/index.html:13-22`) and already-built consumer sites have no restore `gtag('consent', 'update', ...)` block at all. Failing when the restore block is absent on `ad_signals`-off pages breaks those head tests and locks out installed `simple_banner` sites on `framework:update` (violating `forks/signposts.md:55`, lock 5a).
   - **Smallest repair:** Require both accept and load-time restore `gtag('consent', 'update', ...)` blocks when `ad_signals: true`; when `ad_signals` is absent/`false`, require the accept block to deny the three ad signals and check any load-time restore `gtag('consent', 'update', ...)` block *if present*, without failing `ad_signals`-off pages that omit a restore update call.

---

## Q3 — `headers-cache-region` (#681)

1. **Defect — Unmarked-file adoption + foreign `/_assets/*` refusal self-fails on #681's own hand-edited `_headers` and when CSP inputs changed:**
   - **Line (`forks/headers-cache-region.md:22-23`):** `"A foreign rule whose path is /* or matches /_assets/* and sets Cache-Control makes the writer exit non-zero before writing..."` / `"A file written by the old whole-file writer (no markers) is adopted: lines equal to the previous generated output are replaced by the region, other lines kept (B,E)."`
   - **Why it breaks:**
     1. On #681's unmarked shape (`forks/headers-cache-region.md:15`; `issues/chart/site-output-signal/INTAKE.md:197-199`), the operator appended `/_assets/*` (`Cache-Control: public, max-age=31536000, immutable`) and `/images/*` (`Cache-Control: public, max-age=604800`). Because `/_assets/*` was not part of `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:442-450`'s previous output, line 23 keeps it outside the region as a foreign rule and line 22 immediately makes `write-policy.ts` exit non-zero instead of adopting the file.
     2. If an unmarked file's `Content-Security-Policy` or baseline lines came from earlier inputs or pre-HSTS output (`.claude/hooks/tests/csp-headers-freshness.test.ts:98-111`), its lines are not byte-equal to the current `renderHeaders(...)` output, so byte-equality adoption misses the old `/*` block and triggers line 22's foreign-`/*` / duplicate-block failure.
   - **Smallest repair:** Match unmarked legacy output structurally (`/*` block containing only `write-policy`-authored header keys plus `https://:version.:subdomain.workers.dev/*` with `X-Robots-Tag: noindex`) rather than requiring byte-equality with the current `policy.header`, and absorb an unmarked `/_assets/*` block whose sole header is `Cache-Control: public, max-age=31536000, immutable` into the region (still exiting non-zero on any differing `Cache-Control` value or foreign `/*` / `/_assets/*` `Cache-Control` rule).

2. **Defect — Region-only comparison in `verify-csp-freshness.ts` passes post-setup foreign `Cache-Control` collisions on `/*` or `/_assets/*`:**
   - **Line (`forks/headers-cache-region.md:21-22`):** `"verify-csp-freshness.ts compares the region only."` / `"A foreign rule whose path is /* or matches /_assets/* and sets Cache-Control makes the writer exit non-zero..."`
   - **Why it breaks:** `write-policy.ts` runs at setup, whereas `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:209-219` is the post-build gate. A hand edit after setup that appends `/*\n  Cache-Control: ...` or `/_assets/*\n  Cache-Control: ...` outside `# tamdoma:headers:end` bypasses `write-policy.ts` and passes a region-only `verify-csp-freshness.ts` check (and breaks `.claude/hooks/tests/csp-headers-freshness.test.ts:118-130`, which appends `'  Cache-Control: no-store\n'` at EOF).
   - **Smallest repair:** Have `verify-csp-freshness.ts` also fail on malformed markers and on foreign `Cache-Control` rules targeting `/*` or paths matching `/_assets/*`, and update `csp-headers-freshness.test.ts:123` to mutate a non-CSP line inside the region for its region-drift case.

3. **Defect — Additional whole-file literal pins in `.claude/hooks/tests/csp-compiler.test.ts`:**
   - **Line (`forks/headers-cache-region.md:25`):** `"The csp-spine literal pin is rewritten to assert the property (C, lock 4a)."`
   - **Why it breaks:** `.claude/hooks/tests/csp-compiler.test.ts` carries three more whole-file pins: `:317` (`expect(result.headersText.startsWith('/*\n')).toBe(true)`), `:283-297` (`headerBlocks` treats unindented `# tamdoma:headers:begin` / `# tamdoma:headers:end` lines as rule keys because it does not skip `#` comments), and `:551,569` (`expect([...blocks.keys()]).toEqual(['/*', 'https://:version.:subdomain.workers.dev/*'])`, which fails on both markers and the new `/_assets/*` rule).
   - **Smallest repair:** Skip `#` comment lines in `csp-compiler.test.ts:286`, rewrite `:317` to assert the region wrapper property (lock 4a), and include `'/_assets/*'` in `:551,569`.

---

## Q4 — `pagespeed-lcp-diagnosis` (#679)

holds

---

## Q5 — `schema-host-placeholder` (#682)

1. **Defect — Literal `"WebPage"` misses Schema.org `WebPage` subtypes, and string-only `ListItem.item` misses object-valued breadcrumb items:**
   - **Line (`forks/schema-host-placeholder.md:19`):** `"foreign-host: on site-owned positions only — @id/identifier and url of top-level business, Organization, WebSite and WebPage entities, and BreadcrumbList ListItem.item (C rebuttal 7) — a URL whose host, www. stripped, differs from the manifest.site host."`
   - **Why it breaks:**
     1. Screaming Frog's RDF export emits concrete leaf `@type`s without supertype expansion: in `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-14T07-22-34Z-70bdcfe6/schema-values.json` (`types: ["FAQPage"]`), page entities carry subtypes (`AboutPage`, `ContactPage`, `FAQPage`, `CollectionPage`, `MedicalWebPage`, `ItemPage`, `ProfilePage`, `SearchResultsPage`) rather than literal `"WebPage"`. Checking only `"WebPage"` misses foreign `@id`/`url` on subtype page entities (the same reason `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml:4-175` enumerates `business_types`).
     2. Google's BreadcrumbList structured data (`https://developers.google.com/search/docs/appearance/structured-data/breadcrumb`, checked 2026-11-18) allows `ListItem.item` as either a URL string (`"item": "https://..."`) or a nested Thing/WebPage object (`"item": { "@id": "https://...", "name": "..." }`). In `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts:158-209`, `buildNested()` keeps a nested node's `@id` in `item.properties.identifier` (only `buildPage` hoists `identifier` on top-level entities at `:194-207`), so checking `ListItem.item` only as a string misses object-form breadcrumbs; conversely, non-HTTP(S) strings (cycle-stopped `subjectN` refs at `:176`, `#fragment`s, or `[Token]` strings) must be ignored by `foreign-host` rather than throwing or double-firing.
   - **Smallest repair:** List `WebPage` and its Schema.org subtypes in `schema-value-rules.yaml` alongside `business_types`, extract `ListItem.item` URLs from both string values and `NestedEntity.properties.identifier` / `NestedEntity.properties.url`, and restrict `foreign-host` comparison to valid `http:` / `https:` URLs.
