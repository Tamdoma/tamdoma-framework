# Territory Map: site-output-signal (Slot C)

Evaluated at framework `main` HEAD `9797fd04e6237032acaa96e59994cd2f74b3a430` (2026-11-18).

---

## 1. Seed Reproductions at HEAD

**All five seeds reproduce at `9797fd04e6`.** None is fixed at HEAD.

### #632 — Satellite full-width home hero photos upscale the 1536 px source
- **Status at HEAD**: **Reproduces.** `diff -u .claude/skills/dev-render-satellite/renderers/1.17.3/render.js .claude/skills/dev-render-satellite/renderers/1.18.0/render.js` touches only `home-display` line-count validation and `chrome.json` `MAX_LABEL_LENGTH`; photo sizing, `srcset`, `sizes`, and CSS rules are unchanged.
- **Code & CLI evidence**:
  - `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:47-48`: `MODEL = "gpt-image-2.5-flare-2026-09-08"`, `SIZE = "1536x1024"`.
  - `.claude/skills/dev-render-satellite/scripts/photo-image.ts:44,184-186`: `MAX_LONGEST_SIDE = 1600`; any operator photo above 1600 px halts `PHOTO_ENTRY_INVALID`.
  - `.claude/skills/dev-render-satellite/scripts/site-dist.ts:822,965-994`: `SRCSET_WIDTHS = [640, 1024]`; `copyPhotosToAssets()` emits WebP derivatives strictly below `photo.width` (`withoutEnlargement: true`) and pushes the source (`1536w`) last.
  - `.claude/skills/dev-render-satellite/scripts/render-page.ts:225-255`: `photoImg()` hardcodes `sizes="100vw"` when `loading === "eager"` (`hero-image` / `hero-background`) and `sizes="auto, 100vw"` when `loading === "lazy"`.
  - `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:387-392,415` & `.claude/skills/dev-render-satellite/templates/styles.ts:129`: `heroFigures()` prepends `<figure class="photo-hero"><img ...></figure>` to `{{{body}}}`, while renderer CSS sets only `img { max-width: 100%; height: auto; }` with no width cap on `figure.photo-hero`.
  - Scratch probe (`bun -e` calling `photoImg` and `validatePhotoEntries`):
    - `photoImg` output on a 1536x1024 eager hero: `<img src="/assets/home.abc.jpg" width="1536" height="1024" srcset="/assets/home-640w.abc.webp 640w, /assets/home-1024w.abc.webp 1024w, /assets/home.abc.jpg 1536w" sizes="100vw" loading="eager" fetchpriority="high" alt="Clinic interior">`.
    - `validatePhotoEntries` on a 1920x1280 JPEG throws: `site site-1 page / photo wide.jpg: longest side exceeds 1600px`.

### #648 — `analytics-config-v1` has no field to opt `simple_banner` accept into the three ad signals
- **Status at HEAD**: **Reproduces.**
- **Code & CLI evidence**:
  - `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml:102-124` & `kit/templates/analytics-config.yaml.j2:32-36`: `privacy.consent` defines only `mode`, `default`, `regions`.
  - `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md:133,149-156`, `subroutines/prep/analyze-requirements.md:155-185`, `kit/contracts.md:155-171`, `test/run-fixtures.ts:64-93`: neither `privacy-context.yaml` nor `analytics_requirements` overlay recognizes an ad-signal consent key (unrecognized overlay keys are dropped at `analyze-requirements.md:178` / `run-fixtures.ts:181`).
  - `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md:159-162,189-190,225-226`: states *"Ad-signal opt-in is a follow-up schema expansion. Do not invent an ad-signal field"* and declares `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED`. `gtm.md:425-432` and `ga4-direct.md:329-334` hardcode `'ad_storage': 'denied', 'ad_user_data': 'denied', 'ad_personalization': 'denied'` inside `gtag('consent', 'update', ...)`.
  - `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:206-216,230-239`: `verifyDefaultBlocks()` rejects ad grants on `default: granted` (`CONSENT_AD_SIGNAL_OVERGRANT`), while `hasSimpleBannerAcceptWiring()` checks only `blockHasSignal(listenerBlock, 'analytics_storage', 'granted')` and never inspects `ad_storage`, `ad_user_data`, or `ad_personalization` in the accept listener at all.

### #679 — `pagespeed collect` drops LCP element, LCP breakdown, and diagnostic culprits
- **Status at HEAD**: **Reproduces** — with a critical correction to #679's assumed Lighthouse audit IDs.
- **Code & CLI evidence**:
  - `integrations/pagespeed/commands/collect.ts:161-214` (`parsePsiMeasured`) & `integrations/pagespeed/shared.ts:24-32,176-193` (`LabSlotMeasured`, `validateLabSlot`): running `collect` in scratch against `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (`lighthouseVersion: "13.5.0"`, `largest-contentful-paint: 11815.98 ms`) emits `emitted lab.mobile keys: ["status", "score", "metrics", "opportunities", "run_warnings", "lighthouse_version", "fetch_time"]`.
  - **Correction to intake's audit ID assumption**: Inspecting `recorded-psi-200.json` and `recorded-psi-404-warning.json` (both Lighthouse `13.5.0`, 47 audit keys) shows **`largest-contentful-paint-element` is no longer present in PSI v5 Lighthouse 13 responses**. Instead, `lcp-breakdown-insight.details.items` (`type: "list"`) holds both the phase table (`{ subpart: "timeToFirstByte" | "resourceLoadDelay" | "resourceLoadDuration" | "elementRenderDelay", label, duration }`) and the LCP DOM node (`{ type: "node", selector, snippet, nodeLabel, path, lhId }`), `lcp-discovery-insight` holds the image discovery checklist (`details: null` when LCP is text like `<h1>` in `recorded-psi-200.json`), and `cls-culprits-insight` holds layout-shift nodes and causes.
  - **Answer to #679's uninspected `rank-pagespeed.ts` question**: `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts:72,89` validates via `parsePagespeedFile` (`integrations/pagespeed/shared.ts:176-193`, which checks required keys without rejecting extra fields) and shallow-clones `{ ...file, rules }` to `pagespeed-ranked.json`. Extra fields on `LabSlotMeasured` pass through `rank-pagespeed.ts` with zero code change there, whereas `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:195` (`pagespeed` row) and `spider-findings-triage.md:144-146` do not yet surface them.

### #681 — Generated `_headers` has no `Cache-Control` rules and `verify-csp-freshness.ts` rejects hand-edits
- **Status at HEAD**: **Reproduces** (including the unverified `HEADERS_STALE` lockout hypothesis in #681).
- **Code & CLI evidence**:
  - `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:432-451` (`renderHeaders()`): running `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project <dir> --out-headers <dir>/public/_headers --out-policy <dir>/csp-policy.json` writes only `/*` (CSP + 4 baseline security headers) and `https://:version.:subdomain.workers.dev/*` (`X-Robots-Tag: noindex`).
  - Appending `/_assets/*\n  Cache-Control: public, max-age=31536000, immutable\n` to `dist/_headers` and running `bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <dir> --dist-root <dir>/dist` (`verify-csp-freshness.ts:214-218`) exits `1` with:
    `HEADERS_STALE reason=drift ship=<dir>/dist/_headers owner=build-owner action=return_to_build_owner`.
  - `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2464-2477` also halts `HEADERS_STALE` if `public/_headers` and `dist/_headers` are not byte-equal.

### #682 — `schema-values.json` flags miss foreign-host JSON-LD URLs and `[Placeholder]` values
- **Status at HEAD**: **Reproduces** on the audit side **and** exposes an upstream hole in `dev-build-astro`'s schema gate.
- **Code & CLI evidence**:
  - `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml:176-226` & `scripts/extract-schema-values.ts:60-68,233-243,414-568`: `Flag["rule"]` has only `"self-rating" | "hours-conflict" | "incomplete-entity" | "ambiguous-main-entity"`. `isEmptyValue()` (`:233-243`) returns `false` on `"[Email]"`, counting placeholders as present properties.
  - Running `bun .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts <scratch>` against a synthetic `contains_structured_data_detailed_report.csv` (`site: "https://clinic-alpha.example/"`, `MedicalClinic` `@id: "https://foreign-host.example/#organization"`, `url: "https://foreign-host.example/"`, `BreadcrumbList` `item: "https://foreign-host.example/services/"`, `email: "[Email]"`, `priceRange: "[PriceRange]"`, `sameAs: ["[Facebook_URL]", "[Instagram_URL]"]`) prints:
    `{"outcome":"written","file":"schema-values.json","pages":1,"flags":0,"unplaced":0}`.
  - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:196` & `spider-findings-triage.md:164`: ingest emits `schema-review` findings only for `flags[]` and `unplaced[]`.
  - **Upstream `dev-build-astro` leak**: `sorispainvascular.com` is a `dev-build-astro` site (#681). Injecting `"email":"[Email]","priceRange":"[PriceRange]"` into the `local` fixture's `dist/index.html` and running `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <dir> --dist-root <dir>/dist --schema-recommendations-path <dir>/schema-recommendations.md` exits `0` (`schema-conformance: ok`), because `verify-schema-conformance.js:363-367` checks `if (!plan || isDeclaredToken(token, plan.tokens))` — silently ignoring any `[Token]` not declared in `plan.tokens`.

---

## 2. Root Mechanisms

Plainly: **at the implementation/file level, these five seeds touch five disjoint subsystems with zero shared files**, so under lock 7a they remain **five independent leaves**, not one combined change.

At the **structural level**, however, they are not random typos — they come from **three recurring design mechanisms**:

1. **M1 — Whole-file / closed-schema writer lockouts (#681, #648, and #632's 1600 px gate)**:
   - A narrow producer claims total ownership of a shared surface without leaving an extension slot or marked region, backed by a verifier that rejects outside values:
     - `write-policy.ts` (a CSP script) owns the entire `public/_headers` file and `verify-csp-freshness.ts` enforces whole-file byte equality (`HEADERS_STALE`), repeating the exact pattern of #254 (preview `X-Robots-Tag`), #329 (`Strict-Transport-Security`), and #675 (`_redirects`).
     - `analytics-config-v1` and `consent-lifecycle.md` hard-lock `ad_storage`, `ad_user_data`, and `ad_personalization` to `'denied'` while `privacy-context.yaml` captures `consent_scope.regions` and `clarity` but omits advertising consent.
     - `photo-image.ts:44` hard-caps `MAX_LONGEST_SIDE = 1600` to match the `1536x1024` generator, refusing wider operator-supplied photos instead of resizing at build time.
2. **M2 — Premature lossy projection at collection/extraction boundaries (#679, #682)**:
   - `pagespeed collect` (`collect.ts:161-214`) fetches full Lighthouse 13 JSON and discards `lcp-breakdown-insight`, `lcp-discovery-insight`, and `cls-culprits-insight`, keeping only 5 numbers and 5 opportunity IDs — starving triage of the exact element and phase needed to act on poor CWV numbers.
   - `extract-schema-values.ts` parses every structured-data triple into `schema-values.json`, but `spider-findings-ingest.md:196` promotes only `flags[]` into `findings.json`, so any defect absent from `schema-value-rules.yaml` (foreign-host site URLs, bracketed placeholders) vanishes from structured findings.
3. **M3 — Blind preview / partial gate contracts between producer and consumer (#632, #682)**:
   - In `satellite-network-v2`, `network-photo-gate` runs *before* `network-homepage-design` (`.claude/workflow/scripts/run-satellite-cadence-capture.ts:912`), yet `checkPackagePagesRender` (`site-package-render.ts:936`) and `07-build/preview/` (`:837`) hardcode `photos: []`, and `design-satellite-homepage/subroutines/units/site-design.md:81` (`## Constraints`) omits `figure.photo-hero` / `figure.photo-inline` and the 1536 px source width from the designer's renderer-owned hook list. Designers author unconstrained `100vw` hero slots blind to photo dimensions, while `render-page.ts:234` emits `sizes="100vw"` even for 600 px columns.
   - In `dev-build-astro`, `verify-schema-conformance.js:364` checks residual `[Token]` strings only when `token` appears in `plan.tokens`, letting ad-hoc placeholders ship into live HTML where `extract-schema-values.ts:233` treats them as non-empty strings.

---

## 3. Systems View (Stocks, Flows, Loops, and Simplifications)

### Stocks & Flows
- **Stock S1 — Monopolist whole-artifact gates & hard caps**: `verify-csp-freshness.ts` whole-file `_headers` check, `MAX_LONGEST_SIDE = 1600`, `CONSENT_AD_SIGNAL_UNSUPPORTED` prose halts, `isDeclaredToken` filter. *Inflow*: point rules added per incident. *Outflow*: zero unless pruned (lock 2a).
- **Stock S2 — Discarded diagnostic structure**: Lighthouse 13 insight payloads dropped at `collect.ts`; JSON-LD host/value anomalies left unflagged in `schema-values.json`; placed photo dimensions hidden (`photos: []`) during `site-design` save-check and preview.
- **Stock S3 — Downstream manual rework & silent live defects**: 4-round manual PSI debugging (#679), prose "Reviewer Observations" outside `findings.json` (#682), hand-edited `_headers` overwritten on next build (#681), banner/privacy-policy contradiction (#648), soft desktop heroes (#632).

### Reinforcing Loops (Vicious Cycles)
- **R1 — Whole-File Monopolist Loop (#681, #329, #254, #675)**: Single-concern generator writes whole shared file -> freshness gate enforces whole-file byte identity -> legitimate site concern (caching, HSTS, redirects) cannot be added by site/operator without `HEADERS_STALE` -> every missing header becomes a framework ticket -> `csp/scripts/write-policy.ts` accretes unrelated responsibilities while still blocking the next site-specific header.
- **R2 — Lossy-Collector Guesswork Loop (#679, #682)**: Collector strips diagnostic detail to keep JSON small -> triage emits unactionable `review-needed` leads or prose side-notes -> agents ship speculative fixes or ask the operator to run raw `curl` calls -> failures breed lesson-mined regex checks (growing Stock S1) instead of fixing the upstream projection.
- **R3 — Blind-Slot / Coupled-Cap Loop (#632)**: Generator fixed at 1536 px -> gate blocks >1600 px uploads -> designer previews `photos: []` with no `.photo-hero` spec -> layouts swing between 600 px columns (where `sizes="100vw"` forces browsers to download 1536w, hurting LCP and feeding #679) and 1920 px full-bleed slots (stretching 1536w up to 1.9x while the 1600 px cap blocks operator replacement).
- **R4 — Split Consent Authority Loop (#648)**: `privacy-context.yaml` owns `regions` + `clarity`, `write-content` authors privacy copy naming Google Ads/Meta, while `analytics-config-v1` freezes ad signals at `denied` -> live consent UI contradicts legal text -> operators hand-patch generated Astro files, tripping build gates.

### Balancing Loops & What to Cut / Simplify (Locks 2a, 3a, 5a)
1. **Cut whole-file `_headers` ownership (`#681`, lock 2a + signpost 5a)**: Bound `write-policy.ts` and `verify-csp-freshness.ts` to a marked `# tamdoma:headers:begin` … `# tamdoma:headers:end` region (matching `redirect-region`), with baseline `Cache-Control` for framework-owned `/_assets/*` inside the region. Foreign path rules survive rebuilds without `HEADERS_STALE`; `effective-policy.ts` (`:463-493`) still evaluates CSP across the whole `_headers` file so security coverage is unchanged.
2. **Cut `MAX_LONGEST_SIDE = 1600` refusal (`#632`, lock 2a)**: Do not replace one arbitrary pixel gate with another check. Let `copyPhotosToAssets` resize wider operator sources down to a bounded responsive WebP ladder (e.g. `[640, 1024, 1536, 2400]`, capping only corrupt/absurd byte dimensions if needed for memory), give `figure.photo-hero` a zero-specificity `:where()` intrinsic/container bound + honest `sizes`, expose placed photos in `site-design` preview/hooks, and **add zero new Playwright blur gates**.
3. **Cut `CONSENT_AD_SIGNAL_UNSUPPORTED` placeholder prose & keep one privacy source (`#648`, lock 2a/3a)**: Derive ad-signal consent from `privacy-context.yaml` (optional key defaulting to `off` so existing client records stay valid under signpost 5a) into `analytics-config-v1`, delete the four "future schema expansion" prose blocks across `consent-lifecycle.md`, `apply-config.md`, `gtm.md`, `ga4-direct.md`, and extend existing `verify-consent-lifecycle.js` `hasSimpleBannerAcceptWiring` to check all four signals against config rather than adding a new gate.
4. **Enrich `collect.ts` at parse time (`#679`)**: Parse `lcp-breakdown-insight`, `lcp-discovery-insight`, and `cls-culprits-insight` once in `parsePsiMeasured` — zero new scripts, zero new gates.
5. **Cut the `isDeclaredToken` blind spot in `verify-schema-conformance.js` alongside `extract-schema-values.ts` (`#682`, lock 2a/3a)**: Tightening whole-value placeholder detection in `verify-schema-conformance.js:364` stops `dev-build-astro` from emitting `[Email]` in the first place, while `extract-schema-values.ts` catches foreign-host site URLs and placeholders on audited external/legacy sites using one shared token definition (`_shared/libraries/schema-plan`).

---

## 4. Material Forks

### Fork F1 (#632): Hero resolution & slot geometry vs paid generator size change
- **F1a (Recommended)**: Keep `photo-generate.ts` at `1536x1024` (no paid API change); remove/raise `photo-image.ts` `MAX_LONGEST_SIDE = 1600` so wider operator photos are accepted and downscaled into `SRCSET_WIDTHS = [640, 1024, 1536, 2400]`; set renderer `:where(figure.photo-hero)` max-width / prevent upscaling a photo past its intrinsic pixel width (`max-width: min(100%, <intrinsic or container cap>)`) + matching `sizes` on `photoImg()`; document `figure.photo-hero` / `figure.photo-inline` and 1536 px generated width in `site-design.md` `## Constraints`, and feed placed `photos.json` (when present) into `07-build/preview/` and `checkPackagePagesRender`; freeze renderer `1.19.0`.
  - *Tradeoff*: Generated 1536 px heroes cannot span 1920 CSS px full-bleed (they cap at <=1536 px or container width, ~1.25x–1.5x at 2x DPR), while operator-dropped >=2400 px photos can span wide heroes sharply. Zero paid calls.
- **F1b**: F1a plus raising `photo-generate.ts` `SIZE` above `1536x1024`.
  - *What it breaks/invites*: OpenAI's documented standard enum for GPT image models is `1024x1024 | 1536x1024 | 1024x1536` (`https://developers.openai.com/api/docs/guides/image-generation`, checked 2026-11-18; `issues/chart/image-generation-lane/slots/map-merged.md:30`); custom sizes up to 4K are unproven on pinned `gpt-image-2.5-flare-2026-09-08` (**low confidence** without a paid `POST /v1/images/generations` proof, blocked by N2/hard limits) and raise token + page-weight cost on every generated page.
- **Pick**: **F1a.** Eliminates desktop 1x upscale, narrow-column 1536w over-download, designer `.photo-hero` blindness, and the 1600 px operator lockout with zero paid calls.

### Fork F2 (#648): Ad-signal consent authority & `simple_banner` control shape
- **F2a (Recommended)**: Add optional `advertising: on | off` (absent = `off`, preserving existing client records under signpost 5a) to `privacy-context.yaml`, derived as a record-owned base into `privacy.consent.ad_signals: boolean` (default `false`) in `analytics-config-v1` (with `HANDOFF_CONFLICT` if an `analytics_requirements` overlay disagrees, matching `clarity` and `consent.regions`). When `ad_signals: true`, `analyze-requirements` treats `consent_required = true` (consistent with existing `ad_tag_risk` at `analyze-requirements.md:247`), `default` stays all-four `'denied'`, `simple_banner` `[data-consent-accept]` + MPA load-time consent restoration grant all four signals (`analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`), `[data-consent-reject]` keeps all four `'denied'`, and `verify-consent-lifecycle.js` verifies all four signals in the accept update against `privacy.consent.ad_signals`.
  - *What it invites*: `simple_banner` remains bundled Accept/Reject (no granular analytics-vs-ads checkboxes); sites requiring per-category toggles under strict EU DPA interpretation continue to use `mode: external_cmp`.
- **F2b**: Add `privacy.consent.ad_signals` only in `analytics-config-v1` + `analytics_requirements` overlay, leaving `privacy-context.yaml` untouched.
  - *What it breaks/invites*: Re-splits consent authority after `analytics-setup` unified privacy decisions in `privacy-context.yaml`, letting `write-content` `legal-page` (`extract-unit-specs.md:304`) and `analytics-config.yaml` drift again.
- **F2c**: Add granular category checkboxes to `simple_banner`.
  - *What it breaks/invites*: Turns `simple_banner` into a custom CMP, complicates persisted consent state, and breaks `verify-script-execution.js`'s single `[data-consent-accept]` contract (`:453`).
- **Pick**: **F2a.** Single source of truth in `privacy-context.yaml`, backwards-compatible optional key, simple two-button banner, full four-signal verification.

### Fork F3 (#681): `_headers` region ownership & asset `Cache-Control` tiers
- **F3a (Recommended)**: `write-policy.ts` owns `# tamdoma:headers:begin` … `# tamdoma:headers:end` in `public/_headers` (preserving foreign lines per signpost 5a, matching `redirect-region`), and `verify-csp-freshness.ts` validates only that region (failing on missing/drifted region or malformed markers). Inside the owned region, `/*` keeps **no** `Cache-Control` (so HTML pages keep Workers' default `public, max-age=0, must-revalidate` without multi-rule header concatenation), `/_assets/*` gets `Cache-Control: public, max-age=31536000, immutable`, `/fonts/*` (and `/offers/*/fonts/*`) gets `public, max-age=31536000, immutable` (or `max-age=2592000`), and unhashed `/media/*` + `/images/*` get bounded `public, max-age=604800` (never `immutable`, because `site-media-publisher.ts:479-545,607` writes unhashed paths like `/media/brand/logo.webp`).
  - *Tradeoff*: 7-day `max-age=604800` on unhashed `/media/*` and `/images/*` drastically reduces Lighthouse `cache-insight` wasted bytes while bounding stale-image risk on same-name replacements, though Lighthouse's curve still awards slightly less than 1-year `immutable`; sites wanting custom per-path rules can add them outside the marked region without `HEADERS_STALE`.
- **F3b**: Keep whole-file overwrite in `write-policy.ts` and emit `Cache-Control` only for `/_assets/*`.
  - *What it breaks/invites*: Violates signpost 5a, leaves `/media/*`, `/images/*`, and `/fonts/*` at `max-age=0` (so `cache-insight` still fires on image-heavy pages), and still breaks any operator hand-edit with `HEADERS_STALE`.
- **Pick**: **F3a.**

### Fork F4 (#679): Diagnostic schema in `pagespeed.json`
- **F4a (Recommended)**: Add optional normalized fields on `LabSlotMeasured` (`integrations/pagespeed/shared.ts`): `lcp_diagnostic?: { element?: { selector: string; snippet?: string; node_label?: string }; subparts_ms?: Record<string, number>; discovery?: Record<string, boolean> }` and `cls_culprits?: Array<{ selector?: string; snippet?: string; score: number; causes?: string[] }>`, parsed in `collect.ts` from `lcp-breakdown-insight`, `lcp-discovery-insight` (with fallback to `largest-contentful-paint-element` if present), and `cls-culprits-insight`. Keep both optional in `validateLabSlot` so existing `pagespeed.json` artifacts and resumed runs stay valid. Update `spider-findings-ingest.md` and `spider-findings-triage.md` to attach diagnostics to measured CWV findings.
- **F4b**: Dump raw Lighthouse `details` objects from insight audits into `pagespeed.json`.
  - *What it breaks/invites*: Bloats multi-page `pagespeed.json` by hundreds of KB of UI `headings`/`boundingRect` noise and couples ingest prompts to Lighthouse's internal table/list wrappers.
- **Pick**: **F4a** (covering both LCP and CLS from the same already-fetched payload so a twin CLS seed cannot recur).

### Fork F5 (#682): Foreign-host & placeholder scope, and whether to close the `dev-build-astro` producer hole
- **F5a (Recommended)**:
  1. In `test-audit-technical-seo` (`schema-value-rules.yaml` + `extract-schema-values.ts` + `spider-findings-triage.md`): add two `schema-review` (`warning`, `review-needed`) flag rules:
     - `foreign-schema-host`: compares `www.`-normalized hostnames against `manifest.site` (and crawled `pages[].url` hosts) **only** on site-identity/navigation positions (`SchemaEntity.identifier` / `@id`, business/`WebSite`/`WebPage` `url`, and `BreadcrumbList` `ListItem.item`) — never on `sameAs`, `hasMap`, `citation`, external `image` CDNs, or `http(s)://schema.org/*` enum IRIs.
     - `placeholder-value`: flags structured placeholder strings (whole-value `[Token]` matching `^\[[A-Za-z][A-Za-z0-9_ -]{1,48}\]$`, `\{\{[^{}]+\}\}`, or URLs containing unexpanded `[Token]`/`%5BToken%5D`) across entity properties (excluding inline `[sic]`/`[1]` substrings inside long prose `articleBody`/`text`/`description`), and treats matched placeholder values as empty in `incomplete-entity` so `email: "[Email]"` no longer masks a missing property.
  2. In `dev-build-astro` (`verify-schema-conformance.js:363-367`): also flag undeclared whole-value `[Identifier]` tokens in JSON-LD scalar properties (sharing the placeholder predicate from `_shared/libraries/schema-plan`), closing the upstream build leak we reproduced at HEAD.
- **F5b**: Audit-only (`extract-schema-values.ts` + `schema-value-rules.yaml`), leaving `verify-schema-conformance.js:364` for another issue.
  - *What it invites*: `dev-build-astro` continues shipping undeclared `[Email]`/`[PriceRange]` placeholders that are only caught post-deploy if `technical-seo-audit` runs with `structured_data_extraction: enabled`.
- **Pick**: **F5a** (fixes both producer gate and audit detector using one shared token rule).

---

## 5. Pitfalls Over the Work's Lifetime & Outside Facts

1. **Cloudflare Workers Static Assets `_headers` inheritance (`https://developers.cloudflare.com/workers/static-assets/headers/`, checked 2026-11-18)**:
   - Without `_headers` rules, Workers static assets serve `Cache-Control: public, max-age=0, must-revalidate`.
   - **Pitfall**: Multiple matching `_headers` path blocks **accumulate** headers unless detached with `! Cache-Control`. *Removal*: Keep `Cache-Control` out of `/*` completely so HTML keeps Workers' revalidate default and `/_assets/*` sets `Cache-Control` cleanly without duplication.
2. **Unhashed asset URLs under `dev-build-astro` (`site-media-publisher.ts:479-545,607`, `font-setup.md:61`)**:
   - **Pitfall**: Putting `immutable` on `/media/*` or `/images/*` caches replaced client logos/photos for 1 year because those filenames are unhashed. *Removal*: Restrict `max-age=31536000, immutable` to content-hashed `/_assets/*` (and immutable font files if chosen); use bounded `max-age=604800` on `/media/*` and `/images/*`.
3. **Lighthouse 13 PSI v5 audit structure (`recorded-psi-200.json` v13.5.0; `https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint`, checked 2026-11-18)**:
   - **Pitfall A**: `largest-contentful-paint-element` is absent in LH 13.5.0; reading only that key yields `undefined` on every current PSI call. *Removal*: Parse `lcp-breakdown-insight.details.items` (`type: "node"` + `type: "table"`).
   - **Pitfall B**: When LCP is text (`<h1>` in `recorded-psi-200.json`), `lcp-breakdown-insight` has only 2 subparts (`timeToFirstByte`, `elementRenderDelay`) and `lcp-discovery-insight.details` is `null` (`scoreDisplayMode: "notApplicable"`). *Removal*: Treat missing image subparts and `null` discovery details as normal text-LCP output (never `HoldError`), and test both text-LCP (`recorded-psi-200.json`) and image-LCP fixtures.
   - **Pitfall C**: `collect.ts:200` currently admits `metricSavings.LCP === 0` (`lcp-breakdown-insight` carries `metricSavings: { LCP: 0 }`) into `opportunities` when <5 positive-savings audits exist. *Removal*: Filter `metricSavings.LCP > 0` (or verify against `integrations/tests/pagespeed.test.ts` expectations before changing).
4. **HTML `srcset`/`sizes` & frozen satellite renderers (`https://html.spec.whatwg.org/multipage/images.html#srcset-attributes`, checked 2026-11-18; `learnings/LESSONS.md:43,227`)**:
   - **Pitfall A**: `sizes="auto, 100vw"` (`render-page.ts:234`) is valid only with `loading="lazy"`; eager heroes must use explicit media conditions matching the `.photo-hero` max-width, never `auto`.
   - **Pitfall B**: Editing `renderers/1.18.0/render.js` breaks frozen-bundle immutability. *Removal*: Freeze `1.19.0` via `freeze-renderer.ts`, update `RENDERER_VERSION`, and record `1.19.0.json` expectations without touching `1.0.0`..`1.18.0`.
5. **Google Consent Mode v2 on MPA navigation & CSP separation (`https://developers.google.com/tag-platform/security/guides/consent`, checked 2026-11-18)**:
   - **Pitfall A**: On MPA sites (`spa_mode: false` default), granting 4 signals only inside the `click` handler resets `ad_storage`/`ad_user_data`/`ad_personalization` to `'denied'` on the very next page load unless load-time persistence restoration also restores all 4 signals from `localStorage`. *Removal*: Require both the `click` update and load-time stored-consent restore to apply the same signal set.
   - **Pitfall B**: Auto-adding Google Ads / Meta CSP origins when `ad_signals: true` would violate `csp-authority` (*"Production CSP contains only origins the live site uses"*, e.g. Korvat in #648 has no ad tags yet!). *Removal*: Keep `csp_contributions` driven by actual active tag providers, never by consent opt-in alone.
6. **JSON-LD host & bracket false positives (#682)**:
   - **Pitfall**: Flagging `www.` vs bare domain as "foreign host", flagging `sameAs` social URLs or `http://schema.org/` enums, or flagging `"[sic]"` in `articleBody`. *Removal*: Canonicalize `www.` on host comparison, scope foreign-host checks strictly to `@id`/`identifier`, entity `url`, and `BreadcrumbList` `ListItem.item`, and scope placeholder matching to structured token patterns (`^\[[A-Za-z][A-Za-z0-9_ -]{1,48}\]$`, `\{\{[^{}]+\}\}`).

---

## 6. Proposed Split (Leaves by Root Mechanism)

Five independent leaves, **zero cross-leaf dependencies** (all five touch disjoint files and can run in parallel):

1. **`satellite-hero-photo-fit`** (sources: #632)
   - *Files*: `.claude/skills/dev-render-satellite/{scripts/{photo-image,site-dist,site-package-render,render-page,render-sites}.ts,templates/styles.ts,subroutines/phases/photo-gate.md,renderers/1.19.0/*}`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`.
   - *Observable outcome*: Renderer `1.19.0` caps `.photo-hero` / `<img>` against upscaling a 1536 px source on wide viewports, emits slot-accurate `sizes`, accepts and builds responsive WebP steps (`[640, 1024, 1536, 2400]`) for >1600 px operator photos instead of halting `PHOTO_ENTRY_INVALID`, and exposes `figure.photo-hero` + placed photos to `site-design` preview/save-check.
   - *Charting proofs needed*: **None** under F1a. *(If F1b is chosen instead, requires a paid `POST https://api.openai.com/v1/images/generations` proof on `gpt-image-2.5-flare-2026-09-08` — unapproved under N2.)*

2. **`consent-ad-signals`** (sources: #648)
   - *Files*: `.claude/skills/arch-create-analytics-config/{kit/{config-schema.yaml,contracts.md,quickref.md,templates/analytics-config.yaml.j2},subroutines/prep/{load-handoff,analyze-requirements}.md,test/run-fixtures.ts}`, `.claude/skills/dev-build-astro/{subroutines/analytics/{consent-lifecycle,apply-config,gtm,ga4-direct}.md,scripts/verify-consent-lifecycle.js}`.
   - *Observable outcome*: Optional `advertising: on|off` in `privacy-context.yaml` (default `off`) derives `privacy.consent.ad_signals: boolean` in `analytics-config-v1`; when `true`, `simple_banner` accept and MPA stored-consent restore grant `analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization` while `default` and reject keep all four `'denied'`; `verify-consent-lifecycle.js` passes on matching four-signal updates and fails on mismatch.
   - *Charting proofs needed*: **None.**

3. **`pagespeed-lcp-diagnostics`** (sources: #679)
   - *Files*: `integrations/pagespeed/{shared.ts,commands/collect.ts}`, `integrations/tests/pagespeed.test.ts`, `.claude/skills/test-audit-technical-seo/{test/rank-pagespeed.test.ts,subroutines/validation/{spider-findings-ingest,spider-findings-triage}.md}`.
   - *Observable outcome*: `pagespeed collect` persists `lcp_diagnostic` (element selector/snippet/label, phase durations in ms, image discovery checklist) and `cls_culprits` on measured lab slots; `rank-pagespeed.ts` preserves them while accepting pre-existing `pagespeed.json` files; ingest and triage carry them onto CWV findings.
   - *Charting proofs needed*: **None** (N3: `recorded-psi-200.json` + synthetic image-LCP PSI v5 fixture).

4. **`headers-cache-and-region`** (sources: #681)
   - *Files*: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `.claude/skills/dev-build-astro/{scripts/verify-csp-freshness.ts,subroutines/phases/{setup,post-build-gate}.md,libraries/csp-security-guide.md}`, `.claude/hooks/tests/csp-headers-freshness.test.ts`.
   - *Observable outcome*: `write-policy.ts` writes its `/*`, `workers.dev`, and asset `Cache-Control` rules (`/_assets/*` `immutable`, bounded TTL on `/media/*`, `/images/*`, `/fonts/*`) inside `# tamdoma:headers:begin` … `# tamdoma:headers:end`, preserving foreign `_headers` lines byte-exact; `verify-csp-freshness.ts` validates the marked region and passes when foreign path rules exist.
   - *Charting proofs needed*: **None** (Cloudflare `_headers` behavior is documented; local `miniflare` in `dev-cf-workers-deploy` is available if an in-repo runtime check is desired).

5. **`schema-value-host-and-placeholder-flags`** (sources: #682)
   - *Files*: `.claude/skills/test-audit-technical-seo/{data/schema-value-rules.yaml,scripts/extract-schema-values.ts,subroutines/validation/spider-findings-triage.md,test/schema-values.test.ts}` (plus `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` under F5a).
   - *Observable outcome*: `extract-schema-values.ts` emits `foreign-schema-host` and `placeholder-value` flags (and counts placeholders as missing in `incomplete-entity`), ingested and triaged as `schema-review` (`warning`, `review-needed`) in `findings.json`, without false-firing on `www.` variants, `sameAs` links, `schema.org` enums, or prose brackets; under F5a, `verify-schema-conformance.js` also catches undeclared whole-value `[Token]` strings at Astro build time.
   - *Charting proofs needed*: **None** (N4: saved/synthetic crawl CSV fixtures).

---

## 7. Practitioner Questions & Surprises

### Questions the Chart Should Answer
1. **#632 full-bleed hero ceiling**: Is capping 1536 px generated heroes at `<= 1200–1536 CSS px` (so full-bleed backgrounds use surface color/split layout unless the operator drops a >=2400 px photo) the intended visual rule, or does the operator want a future paid proof for >1536 px OpenAI generation?
2. **#648 non-opt-in US ad sites (`mode: none, regions: [us]`)**: `analyze-requirements.md:247` currently forces `consent_required = true` (`mode: simple_banner`, `default: denied`) whenever `ad_tag_risk` is truthy, even for `[us]`. Should `advertising: on` in `[us]` keep that deny-first `simple_banner` behavior, or allow `mode: none, default: granted` granting all four signals in confirmed US-only opt-out jurisdictions?
3. **#681 satellite `_headers` gap**: `dev-render-satellite` (`site-package-render.ts:756-823`) emits hashed `/assets/<slug>.<sha16>.*` and `/assets/site.<sha16>.css` with **no `_headers` file at all** — so every satellite site deployed on Cloudflare also gets `max-age=0, must-revalidate` (and no security headers in `dist/_headers`). Keep out of scope here, or file/fold a satellite `_headers` follow-up?
4. **#681 unhashed `/media/*` & `/images/*` TTL**: Is `max-age=604800` (7 days, matching the operator's `sorispainvascular.com` hand-fix) the right default for unhashed `/media/*` and `/images/*`, while `/_assets/*` gets `max-age=31536000, immutable`?

### Surprises Found During Reproduction
- **#679**: `largest-contentful-paint-element` (named in #679's prose) **does not exist** in the repo's recorded Lighthouse `13.5.0` PSI v5 responses (`recorded-psi-200.json`); the LCP element node moved inside `lcp-breakdown-insight.details.items`.
- **#682**: `dev-build-astro`'s `verify-schema-conformance.js:364` (`isDeclaredToken(token, plan.tokens)`) silently passes undeclared `"email":"[Email]"` and `"priceRange":"[PriceRange]"` in built JSON-LD (`exit=0`), explaining how those placeholders reached a framework-built Astro site in the first place.
- **#632**: `network-photo-gate` already runs *before* `network-homepage-design` in `satellite-network-v2`, yet `site-package-render.ts` (`:730, :837, :936`) passes `photos: []` to every preview and save-check render and `site-design.md` never mentions `figure.photo-hero`.
- **#648**: `verify-consent-lifecycle.js` (`:206-216`) never inspects `ad_storage`, `ad_user_data`, or `ad_personalization` inside `simple_banner`'s `gtag('consent', 'update', ...)` call — a banner that accidentally over-granted ad signals without config opt-in would already pass that script today.
