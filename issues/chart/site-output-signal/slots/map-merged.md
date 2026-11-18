# Merged map: site-output-signal

Merged by A from map-A.md, map-B.md, map-C.md, map-D.md, map-E.md (2026-11-18). Slot tags name the seats whose map holds the line.

## Reproduction

- All five seeds reproduce at head `9797fd04e6`; none is fixed (A,B,C,D,E).
- #679: the seed's audit id `largest-contentful-paint-element` is absent from the committed Lighthouse 13.5.0 recording; the element and subparts live in `lcp-breakdown-insight.details.items` (A,B,C,D,E).
- #648: `verify-consent-lifecycle.js` checks ad signals only in default blocks; the accept/update block is checked for `analytics_storage` only, so an over-granting accept passes today (C,D,E).
- #648: `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` (`consent-lifecycle.md:224`) is emitted by no script (D). `kit/gtm-templates/consent-mode-tag.json` `$us_defaults` grants `ad_storage` by default; nothing reads `$us_defaults` (D; A grep 2026-11-18: no reader).
- #681: hand edit verified to fail `HEADERS_STALE` (C fixture run; D,E inspection); `deploy-core.ts:2464-2477` also byte-compares public vs dist (B,C,D). `Cache-Control` is not reserved, so `security.headers` can put it under `/*` today (D,E).
- #632: intake cap `photo-image.ts:44` `MAX_LONGEST_SIDE = 1600` refuses wider operator photos (B,C,D,E); renderer CSS has no width rule on `figure.photo-hero` (C,E); design preview passes `photos: []` (C).
- #682: reproduced by running `extract-schema-values.ts` on synthetic JSON-LD: 0 flags (B,C,E). Build-side `verify-schema-conformance.js:363-367` passes undeclared `[Token]` values (C).

## Mechanism

Five independent defects in disjoint files; five leaves, no dependency (A,B,C,D,E). Shared shapes only: closed writer or schema with the workaround blocked (#681, #648, #632) (C,D,E); evidence dropped or unclassified before judgment (#679, #682) (A,B,C,D,E).

## Systems

- R1 closed `_headers` writer accretion: #254, #329, now #681; whole-file freshness punishes the hand fix (A,C,D,E). `redirect-region` (merge phase) broke the same loop for `_redirects` with a marked region (E).
- R2 lossy collector: discarded evidence becomes manual re-diagnosis (A,B,C,D,E).
- R3 copies raise change cost: the denied ad-signal rule restated in 4+ subroutine files plus schema text (A,C,D,E); literal pins `site-dist-photos.test.ts:405` (`sizes="100vw"`) and `schema-values.test.ts:237` (rules YAML sha256) (D).
- X1 the framework's own audit saw `cache-insight` on 57 of 61 pages and ranked it `info` (D).

## Forks and positions

### K1 #632 hero softness
- O-a renderer stops upscaling: hero `<img>` never wider than its intrinsic width; honest `sizes` bound (A,C,E). Cost: generated heroes cannot fill 1920 px full-bleed; 2x DPR softness on wide slots stays.
- O-b design-side bounded slot or non-photographic full-bleed, decided in the design (B); design constraint text names `figure.photo-hero` and the source width (C,E).
- O-c larger generated source (D primary; others reject): needs paid proof of the pinned model's sizes; OpenAI docs list 1024x1024, 1536x1024, 1024x1536 (C); still soft at 2x.
- O-d remove or raise the 1600 intake cap and add larger srcset steps so operator photos can fill wide slots (C,D).
- Renderer change ships as a new frozen version via `freeze-renderer.ts` (B,C,D,E). Delete the `sizes="100vw"` literal pin (B,D).

### K2 #681 headers
- Marked framework region in `_headers`, foreign lines kept, freshness scoped to the region (A,B,C,E); D: only when a second non-framework header need is on record.
- `/_assets/*` `public, max-age=31536000, immutable` only (A,B,D,E); C adds fonts immutable and 7-day `/images/*` `/media/*`.
- Reserve `Cache-Control` under `/*` (D,E). Old unmarked files are adopted, not failed (B,E). csp-authority spine fixtures may need re-recording (E). Keep deploy public-vs-dist compare (B).

### K3 #648 consent
- Opt-in fact lives in the privacy-context record, derived into analytics-config (A,B,C,D); E: analytics-config field only (record has no purposes field, cross-skill plumbing).
- Shape: one boolean for all three ad signals (A,C,D,E); B: per-purpose allowlist unless the three are confirmed inseparable.
- A persisted analytics-only accept must not grant newly added signals on reload (B); MPA load-time restore must apply the same set as the click (C).
- Verifier checks the accept/update block against the field both ways (C,D,E). One owner for the consent block; delete the restated copies, the dead HALT and `$us_defaults` (A,C,D,E).
- Ad-tag CSP hosts stay out (C,D,E).

### K4 #679 diagnostics
- Named audits: LCP element and subparts (A,B); plus discovery and CLS culprits (C,E).
- Generic: every audit carrying `metricSavings` keeps title, displayValue and bounded node items and table rows; no id named in code, so a Lighthouse rename cannot silently drop it (D).
- Absent insight is normal output, never an error (A,B,C,D,E). Bound size; no raw response (B,C,D,E).
- Ingest/triage carry the element and largest subpart onto the existing LCP finding (A,B,C,D,E).

### K5 #682 schema flags
- Two extractor flags, `schema-review` warning / review-needed: foreign host on identity positions (`@id`/identifier, entity `url`, BreadcrumbList `item`), excluding `sameAs`, `parentOrganization`, images, schema.org IRIs; `www.`-normalised host (A,B,C,D); E: eTLD+1.
- Placeholder: whole-value bracketed token, array members included (A,B,C,D,E); C also counts it as missing in incomplete-entity.
- Triage row generic over `flags[]` (B,D). Delete the rules-YAML sha256 pin (D).
- Build-side `verify-schema-conformance.js` undeclared-token gap: fold in (C) or leave (others silent).
- Suppression for client-intentional values: none needed for review-needed findings (D); open question (E).

## Outside the intake (recorded, not leaves)

- Satellite `dist` ships no `_headers`: no cache rule and no security headers (C,D,E). D proposes a leaf; C,E say separate.
- Site-wide opportunity severity above `info` (D).
- `setup.md:86` says Pages, deploys go to Workers static assets (D).
