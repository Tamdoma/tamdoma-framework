# Map A: site-output-signal

Written by A (door t1xr) 2026-11-18, before reading any other seat's map.

## 1. Reproduction at head (framework main, 2026-11-18)

- #632 reproduces. `scripts/site-dist.ts:822` `SRCSET_WIDTHS = [640, 1024]`, `:965` adds only widths below the source, then the source width itself is the top candidate (bundled into `renderers/1.18.0/render.js:31201,31215,31292`). `scripts/render-page.ts:233-234` and `render.js:28819` set `sizes` to `100vw` for eager photos, `auto, 100vw` otherwise. The source is fixed by `scripts/photo-generate.ts:46-49`: model `gpt-image-2.5-flare-2026-09-08`, `SIZE = "1536x1024"`, quality medium, jpeg. Hero markup is `<figure class="photo-hero">` (`site-package-render.ts:390`). No contract links the design's hero slot width to the source width.
- #648 reproduces. `dev-build-astro/subroutines/analytics/consent-lifecycle.md:160-161` forbids an ad-signal field; `gtm.md:420-430`, `apply-config.md:184,304-306`, `ga4-direct.md:330-332`, `consent-lifecycle.md:143-156` each restate the denied ad-signal block; `scripts/verify-consent-lifecycle.js:234-236` fails `CONSENT_AD_SIGNAL_OVERGRANT` when any ad signal is granted. `arch-create-analytics-config/kit/config-schema.yaml:103-123` `consent` has `mode`, `default`, `regions` only. The privacy-context record is the stated authority for consent regions (`arch-create-analytics-config/SKILL.md:112,267`).
- #679 reproduces. `integrations/pagespeed/commands/collect.ts:177-212` keeps `metrics`, `score`, top-5 `opportunities` (LCP savings ids), `run_warnings`, `lighthouse_version`. Surprise: the seed's audit id `largest-contentful-paint-element` does not exist in the committed recording (`integrations/tests/fixtures/pagespeed/recorded-psi-200.json`, Lighthouse 13.5.0, 47 audits). The element now lives in `lcp-breakdown-insight.details.items[1]` (type `node`: `selector`, `snippet`, `nodeLabel`, `boundingRect`) beside the subpart table (`items[0]`: `subpart` + `duration`, here `timeToFirstByte` 5 ms and `elementRenderDelay` 1327 ms for a text LCP). `lcp-discovery-insight` and `cls-culprits-insight` are also present. So the recorded fixture already carries the evidence; no fresh PSI call is needed (signposts N3).
- #681 reproduces. `_shared/libraries/csp/scripts/write-policy.ts:432-451` `renderHeaders` returns exactly `/*` (CSP + baseline security headers) and the workers.dev noindex rule. No Cache-Control anywhere in the csp library, dev-build-astro scripts or deploy skills except `private, no-store` for review uploads (`dev-cf-workers-deploy/kit/upload-worker.mjs:121`). `dev-build-astro/scripts/verify-csp-freshness.ts:209-218` exits `HEADERS_STALE reason=drift` when `dist/_headers` differs from the writer's render, so a hand edit is flagged on the next build. The framework owns the hashed asset folder: `dev-build-astro/kit/pattern-astro-config-template.mjs:106-112` `build.assets: '_assets'`.
- #682 reproduces. `test-audit-technical-seo/data/schema-value-rules.yaml:176-226` families `identity`, `main_entity`, `self_rating`, `hours_conflict`, `incomplete_entity`; `incomplete_entity` counts presence only (`empty_value` line 225 treats only empty strings/lists/objects as missing). `scripts/extract-schema-values.ts` pushes flags only at `:442,463,500,526,554`. Ingest emits `schema-review` only per `flags[]` entry (`subroutines/validation/spider-findings-ingest.md:196`). "Reviewer Observations" is not a section any subroutine defines (grep over subroutines, scripts, docs: no match), so the triage model invented it and it has no route into `findings.json`.

## 2. Root mechanisms

These are five independent defects in five subsystems. They share a theme, not a mechanism. Two loose families:

- Information the pipeline already has but drops or cannot express: #679 (collector discards LCP evidence PSI returns), #682 (a host comparison the extractor could make with one right answer; triage saw both conditions but had no route), #632 (renderer knows the source width, the design does not).
- A closed writer or schema with no slot for a known-safe value: #681 (`renderHeaders` fixed two rules, though the framework owns `_assets` hashing), #648 (schema forbids a field the privacy record could carry).

No leaf depends on another. File overlap: none.

## 3. Systems view (operator message 4)

- Stock: audit and build outputs that need a human to finish them. Flow in: every audit with poor LCP (#679), every built static site (#681), every satellite with a wide hero (#632). Flow out: manual PSI calls, hand `_headers` edits, manual review of `schema-values.json`. The balancing loop is the operator, and it under-corrects: the hand `_headers` edit on sorispainvascular.com is undone or flagged by `HEADERS_STALE` at the next framework build, so the fix flows back in as drift.
- Reinforcing loop, whole-file writers over mixed ownership (signposts finding, again here): `write-policy.ts` writes the whole `_headers`, so any operator line is foreign and the freshness check punishes it. Lock 5a says writers own a marked region and keep foreign lines. That removes the class (any header the framework does not know about), where adding one cache rule removes only this instance.
- Copy stock: the denied ad-signal block is restated in four subroutine files plus the verifier (#648). Adding a field means editing five copies. One owner (consent-lifecycle.md plus the verifier reading the config) removes the drift risk.
- Rule-family growth (#682): each escape adds a rule family. Lock 3a permits a check only with owner, evidence, a failure that matters and recovery. The foreign-host rule passes (one right answer: schema URL host vs crawled host). The placeholder rule is a pattern guess about intent; it should be a review lead (warning, `review-needed`), which is what `schema-review` already is (`spider-findings-triage.md:164`), never a verdict.
- Nothing here asks to delete a check. No candidate for removal found beyond the four duplicate consent blocks.

## 4. Material forks

F1 #632 what fixes the soft full-width hero?
- (a) Renderer stops a photo upscaling at 1x: the hero `<img>` gets `max-width` equal to its source width in CSS px, centred, so a 1920 slot shows a 1536 px image with side space or background. Sharp at 1x. Still soft at 2x DPR on wide slots, which no 1536 px source can fix. Changes the look of full-bleed designs.
- (b) Larger source: ask the image model for a wider size. Needs a paid probe of `gpt-image-2.5-flare` sizes (not allowed without a grant), and any size under 3840 px still upscales at 2x on 1920.
- (c) Design-side: the homepage design treats a full-bleed hero photo as a background with overlay, where softness is less visible. Moves the rule into a model-written design; no script can check it.
- (d) Only fix `sizes` (page weight) and record softness as accepted.
- A's pick: (a) plus no `sizes` change. Reason: the only option a script can prove, removes the 1x upscale class for every design, no paid call. Cost: 2x DPR softness stays; record it. Low confidence on whether the operator prefers the full-bleed look. Outside fact needed: does the image API document any wider landscape size (free doc read, not a call).

F2 #681 scope of the headers fix?
- (a) Add one framework rule `/_assets/*` `Cache-Control: public, max-age=31536000, immutable`. Proven safe because the framework sets `build.assets: '_assets'` and Astro hashes those names.
- (b) (a) plus a marked framework region in `_headers`: `write-policy.ts` rewrites only its region and keeps foreign lines; `verify-csp-freshness.ts` compares only the region. Lets operators keep `/images/*` rules. Lock 5a.
- (c) Also cache `/images/*` for a week. Those names are not hashed; a replaced photo stays stale up to 7 days.
- A's pick: (a) + (b). Reason: (a) is the one-right-answer rule; (b) removes the whole-file-writer class under lock 5a. Rejected (c): unhashed names, no one-right-answer max-age.

F3 #648 where does the ad-signal opt-in live?
- (a) A field in the privacy-context record (the consent authority), derived into analytics-config like `regions`, read by consent-lifecycle and the verifier. Accept grants all four signals only when the record says the site's consent text covers advertising.
- (b) A field only in analytics-config (`consent.ad_signals`), set by the analytics skill.
- A's pick: (a). Reason: one owner for consent facts; the record already overrides the overlay for `consent.regions`. Also collapse the four restated consent blocks to one owner.

F4 #679 which diagnostics does the collector keep?
- (a) LCP element (selector, snippet, nodeLabel) and the LCP subpart durations from `lcp-breakdown-insight`; rank and triage carry them so a poor-LCP finding names the element and its largest subpart.
- (b) (a) plus CLS culprits.
- A's pick: (a). Reason: the seed's failure is LCP; YAGNI on CLS. A missing insight (older Lighthouse, not applicable) records `lcp: null` with no failure.

F5 #682 rules?
- (a) Foreign-host rule: a schema URL value (`@id`, `url`, `item`, `sameAs` excluded) whose host differs from the crawled site's host flags `foreign-host` with counts and sample values. Placeholder rule: a whole value that is one bracketed token (`[Email]`) flags `placeholder-value`. Both `schema-review` warnings.
- (b) Foreign-host only; placeholders left to the triage model, with triage allowed to raise a reviewer observation into findings.json.
- A's pick: (a). Reason: both are review leads, never verdicts, and the evidence row lets the reviewer decide. `sameAs` is excluded from the host rule because it points off-site by design.

## 5. Pitfalls

- #679 Lighthouse renamed audits between versions (seed names an id absent in 13.5.0). Removed by reading `lcp-breakdown-insight` and treating absence as `null`, proven on the committed 13.5.0 recording.
- #681 Cloudflare `_headers` path rules: observed 2026-11-18 11:34Z with `curl -sI` (read-only) on sorispainvascular.com: `/_assets/playfair-display-latin-500-normal.DIxvyhka.woff2` returns `cache-control: public, max-age=31536000, immutable`, `/images/logos/soris-logo.png` returns `public, max-age=604800`, `/` returns `public, max-age=0, must-revalidate`. Proves Workers static assets apply path rules from `_headers` and the default revalidate. Limits: one Workers site; Pages behaviour not observed (documented to honour `_headers`).
- #681 `HEADERS_STALE` must still catch a stale framework region, so the region compare keeps the check's function.
- #632 renderer releases are vendored bundles (`renderers/<version>/render.js`, `closure.json`); a change needs a new renderer version, and old networks keep old output. Check the release procedure before the leaf.
- #648 Consent Mode v2 grant on accept must be one `gtag('consent','update',...)` with the four signals; the banner text must already cover advertising, which is the privacy record's job, not the builder's.
- #682 a site whose JSON-LD legitimately references a parent org on another domain gets a warning; that is a review lead and the reviewer marks it intentional, as the operator did here.

## 6. Proposed split

Five standalone issues, one leaf each, all independent, destination `framework`:
1. `hero-photo-width` (#632): no rendered photo exceeds its source width at 1x.
2. `consent-ad-signals` (#648): privacy record opt-in makes accept grant all four signals; one consent block owner.
3. `pagespeed-lcp-evidence` (#679): pagespeed.json and ranked findings carry LCP element and subparts.
4. `asset-cache-headers` (#681): `/_assets/*` long-cache rule plus a framework-owned region that keeps foreign lines.
5. `schema-host-placeholder` (#682): foreign-host and placeholder-value flags reach findings.json.

Charting proofs: #681 Cloudflare path rules (done above, read-only). No other outside operation: #679 uses the committed recording, #682 a synthetic crawl fixture, #632 and #648 are local builds.

## 7. Practitioner questions and surprises

- Does the image API offer a landscape size above 1536 px? (doc read)
- Does any satellite deploy write `_headers`? grep of `dev-render-satellite/scripts` found none; satellites may also serve hashed `/assets/*` with no cache rule. Recorded only, outside this intake.
- Surprise: the seed's LCP audit id is gone in Lighthouse 13.
