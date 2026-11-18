# Territory map: site-output-signal, slot D

Written 2026-11-18 at framework head (branch main, `9797fd04e6`). Paths are relative to the framework root. `SAT` = `.claude/skills/dev-render-satellite`, `ASTRO` = `.claude/skills/dev-build-astro`, `ARCH` = `.claude/skills/arch-create-analytics-config`, `SEO` = `.claude/skills/test-audit-technical-seo`, `CSP` = `.claude/skills/_shared/libraries/csp`.

Method: five read-only Explore passes gathered path:line facts, and I opened the lines each decision rests on. Items I did not open myself are marked (agent read). Outside facts were fetched today.

## 1. Reproduction at head

All five seeds reproduce at head by inspection. None is fixed.

| Seed | Reproduces | Evidence |
|---|---|---|
| #632 hero upscale | Yes | `SAT/scripts/render-sites.ts:91` `RENDERER_VERSION = "1.18.0"`. `SAT/scripts/site-dist.ts:822` `SRCSET_WIDTHS = [640, 1024]`, and the source is the last candidate (`renderers/1.18.0/render.js:31201-31219`). `sizes` is `"100vw"` for eager, `"auto, 100vw"` otherwise (`SAT/scripts/render-page.ts:226-236`). The photo lines are identical in 1.17.3 and 1.18.0 (agent read, filtered diff). Generator size is a constant: `SAT/scripts/photo-generate.ts:48` `SIZE = "1536x1024"`. |
| #648 ad-signal opt-in | Yes | `ARCH/kit/config-schema.yaml:103-123` consent block has `mode`, `default`, `regions` only. `ASTRO/subroutines/analytics/consent-lifecycle.md:160-162` forbids the grant. `gtm.md:426-431` accept snippet keeps the three ad signals denied (agent read). |
| #679 LCP diagnostics dropped | Yes | `integrations/pagespeed/commands/collect.ts:194-204` keeps `{id, savings_ms}` for the top 5 audits by `metricSavings.LCP`. `audit.details` is never read. The raw body is discarded after `parsePsiMeasured` (`collect.ts:298`, agent read). The repo's own recorded response holds the data: `jq` on `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` shows `lcp-breakdown-insight` with subparts (`timeToFirstByte` 5 ms, `elementRenderDelay` 1327 ms) and a `node` item with `selector` and `snippet`. |
| #681 no Cache-Control | Yes | `CSP/scripts/write-policy.ts:432-451` `renderHeaders()` emits two rules: `/*` and the workers.dev noindex rule. No Cache-Control anywhere in the file. Whole-file overwrite at `:487`. |
| #682 schema flags | Yes | `SEO/scripts/extract-schema-values.ts:60-65` closed union of four flag names. `:233-243` a string is empty only when `=== ""`, so `"[Email]"` is present. `manifest.site` is used once, for page-URL equality (`:427`, agent read). The host is never parsed. |

Corrections to the intake text:

- #679 names `largest-contentful-paint-element` as present in the PSI response. The recorded fixture (Lighthouse 13.5.0) does not have it. It has `lcp-breakdown-insight`, `lcp-discovery-insight`, `cache-insight`, `cls-culprits-insight`.
- #648 cites `consent-lifecycle.md:180-182`. The text is at `:190-191`.
- #681 says a hand edit is "expected to be overwritten or flagged (not verified)". Verified: yes, three ways. Setup reruns the writer on every static build (`ASTRO/subroutines/phases/setup.md:88`). `ASTRO/scripts/verify-csp-freshness.ts:214-218` compares the whole file byte for byte and exits `HEADERS_STALE`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2475-2476` halts when `public/_headers` and `dist/_headers` differ.

## 2. Root mechanisms

The intake is five independent point defects. No single code path, file or owner is shared. Three weaker patterns do repeat, and they decide what to cut.

- **M1, closed surface with the workaround blocked.** The framework owns a surface completely, offers no slot for the need, and a gate or rule stops the operator from going around it.
  - #681: single whole-file writer plus two byte-equality gates. A path-scoped header cannot exist.
  - #648: schema has no field, and the subroutine says "Do not invent an ad-signal field" (`consent-lifecycle.md:160-162`).
  - #632: intake halts above 1600 px (`SAT/scripts/photo-image.ts:44`, `:184-185`), so an operator cannot supply a wider photo. The generator is fixed at 1536 px.
- **M2, lossy evidence before judgment.** An audit collector keeps a closed projection of what it read, and triage may use only "evidence already present in `findings.json`" (`SEO/subroutines/validation/spider-findings-triage.md:55`). Whatever the projection drops cannot become a finding.
  - #679: the collector drops `details` and the raw body.
  - #682: the extractor checks presence, not value, and the flag union is closed.
- **M3, the audit sees a framework defect and files it as noise.** `cache-insight` appeared on 57 of 61 pages of a framework-built site (#681 seed). Triage maps opportunities to `info` (`spider-findings-triage.md:146`). The framework's own audit observed the framework's own defect and could not say so. This links #679 and #681 as cause and missed signal, not as one mechanism.

#632 also has a cause none of the others share: three numbers with three owners and no common source. The generator width (1536), the intake cap (1600) and the hero slot width (set by each site's design package, with no rule: zero matches for `full-bleed`, `max-width`, `photo-hero` in `.claude/skills/design-satellite-homepage/`, agent read).

## 3. Systems view

Stocks:

- **S1 closed contracts.** `_headers` rule set, consent block, flag union, lab record type. Each grows only by a framework release.
- **S2 copies of one rule.** "Ad signals stay denied" is stated in 8 prose or schema places and 2 scripts (`config-schema.yaml:116`, `ARCH/kit/contracts.md:274`, `consent-lifecycle.md` five places, `apply-config.md:184,302-307`, `gtm.md:418-431`, `ga4-direct.md:330-332`, `ARCH/libraries/consent-patterns.md:101-105`, `.claude/docs/analytics-tracking.md:644-647`, agent read). The four schema flag names are in the script, the YAML and the triage row (`spider-findings-triage.md:164`).
- **S3 hand edits on client sites.** Soris hand-added cache rules. The Korvat sister project hand-fixed consent. These are drift the next framework build reverts or flags.
- **S4 unactionable findings.** LCP findings that say "run Lighthouse by hand". Observations listed outside `findings.json`.

Loops:

- **R1 guard without outlet.** A header report arrives (#254 noindex, #329 HSTS, now #681). Each fix adds one hardcoded line to the single writer and keeps the byte-equality gates. The next header need has no outlet either, so it becomes a hand edit (S3), which the gates flag, which becomes the next report. Three reports on one writer show the loop is live.
- **R2 info sink.** Diagnostics are dropped or ranked `info`. Nobody acts. The defect stays on every site. The next audit reports it again as `info`.
- **R3 copies raise the price of change.** Eight copies and literal pins make a one-field change touch ten files, so it is deferred as "a follow-up schema expansion". Pins found: `SAT/test/site-dist-photos.test.ts:405` asserts `sizes="100vw"` verbatim, `SEO/test/schema-values.test.ts:237` pins the rules YAML by sha256 (both agent read).
- **B1, the only balancing loop, is slow.** A client-site agent notices, files a seed, a chart runs. Delay is days. #679 cost four diagnosis rounds first.

What to remove or simplify (locks 2a, 3a):

- **C1** Keep the ad-signal rule in one place, `consent-lifecycle.md`. The other seven prose copies become a link or are deleted. What still catches an over-grant: `ASTRO/scripts/verify-consent-lifecycle.js`.
- **C2** Delete `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` (`consent-lifecycle.md:224-225`). No script emits it (agent grep), so it cannot prove its claim.
- **C3** Delete or correct `$us_defaults` in `ARCH/kit/gtm-templates/consent-mode-tag.json` (`"ad_storage_default": "granted"`). It contradicts every other statement of the rule.
- **C4** Make the triage row generic: "any `flags[]` entry", not four literal names. A new rule then needs no prose edit.
- **C5** Delete the YAML sha256 pin and the three YAML keys the script never reads (`main_entity.start_page_first`, `empty_value`, `nested`), or make the script read them. What still catches a bad rules file: the one-good, one-bad extraction tests.
- **C6** Remove the 1600 px intake halt, or raise it to the widest candidate the renderer will emit. What it guarded was page weight. The 640w and 1024w variants at quality 80 already do that.
- **C7** No new check for cache headers. The writer emits the rule, and the existing freshness gate then proves it shipped.

## 4. Material forks

**K1. Where the cache rule lives (#681).**
- O1: `renderHeaders()` emits a `/_assets/*` rule with `Cache-Control: public, max-age=31536000, immutable`. One line of data, existing gates cover it. Every existing site reads `HEADERS_STALE` until rebuilt, as HSTS did (`issues/chart/hsts-header/CHART.md` Off route).
- O2: marked region per lock 5a, so operators add their own rules. Removes R1 for every future header. Costs a parser, a region contract, and a change to both byte-equality gates. Also invites per-site header drift the CSP chart worked to end.
- O3: `security.headers` in the analytics config gains path scope. Puts caching in an analytics file.
- Pick: O1 now. Take O2 only if a second non-framework header need is on record. Today there is none: all three reports wanted a header every site should have.

**K2. Which paths get long cache (#681).**
- O1: `/_assets/*` only. Names are content-hashed (`ASTRO/kit/pattern-astro-config-template.mjs:112` `assets: '_assets'`).
- O2: also `/images/*` and `/fonts/*` with a shorter TTL, as the Soris operator did. These names are stable (`public/images/<slug>/<slot_id>.<ext>`, `public/fonts/`, agent read). A replaced photo would stay stale in browsers for the TTL with no way to purge.
- Pick: O1. Stable names keep the default revalidate, which costs one 304. The prefix must be read from the same value the Astro config uses, not typed twice.

**K3. Satellite sites (#681 class).** The satellite renderer writes no `_headers` at all (zero hits in `SAT/`, checked). Its assets are content-hashed (`/assets/home.33a1246cfb902aa5.webp` in the #632 seed, `SAT/scripts/photos-file.ts:16` `hashedAssetHref`). So satellites have the same cache gap, and no security headers either.
- O1: out of scope, file as a seed. O2: second leaf in this chart. O3: same leaf as K1.
- Pick: O2, a separate small leaf. Different writer, and it needs a new renderer version. Security headers on satellites are a separate question for the operator (Q5).

**K4. What the collector keeps (#679).**
- O1: name the audit ids (`lcp-breakdown-insight`, `lcp-discovery-insight`) and copy their fields. Ids churn: `largest-contentful-paint-element` became `lcp-phases-insight` in Lighthouse 13 and is `lcp-breakdown-insight` in 13.5. `uses-long-cache-ttl` became `use-cache-insight`, now `cache-insight`. A named id fails silently on the next rename.
- O2: save the raw response. About 780 KB per slot, so about 95 MB for 61 pages and two strategies.
- O3: generic rule. For every audit the collector already selects (it carries `metricSavings`), also keep `title`, `displayValue` and a bounded `details` (node items with `selector` and `snippet`, table rows capped). No id is named. `lcp-breakdown-insight` qualifies today because it carries `metricSavings.LCP: 0`.
- Pick: O3, and drop the top-5-by-LCP slice in favour of every audit with a non-zero saving on any metric plus every audit holding a `node` item. CLS-only audits are excluded today for the same reason LCP detail is. `SEO/scripts/rank-pagespeed.ts` passes unknown fields through (`shared.ts:192`, test "passes through every collected field untouched", agent read), so the ranked file needs no change.

**K5. How triage uses it (#679, M3).**
- O1: prose row: an LCP finding must name the element and the largest subpart when the record has them.
- O2: also a row that lifts an opportunity seen on most pages from `info` to a site-level finding.
- Pick: O1 in this chart. O2 is a severity policy change, so it goes to the operator (Q3).

**K6. Schema-value rules (#682).**
- O1: two new rules in the extractor. `foreign-host`: an entity `@id`, a BreadcrumbList `item`, or the main entity `url` whose host differs from the `manifest.site` host (ignoring `www.`). `placeholder-value`: a string value that is wholly a bracketed or braced token.
- O2: O1 plus a waiver file for intentional cases.
- O3: no rule, tell triage to read raw values. This is what already failed.
- Pick: O1. Findings stay `warning` and `review-needed` (`spider-findings-triage.md:164`), so the Soris "intentional per client" case is answered by the reviewer. No waiver mechanism exists in `SEO` (agent grep), and one is not needed for a review-needed finding. Exclude `sameAs`, `parentOrganization`, `image` and other outbound properties from `foreign-host`, or every site with a Facebook link flags.

**K7. Share placeholder detection with the build side (#682).** `ASTRO/scripts/verify-schema-conformance.js:363-365` emits `SCHEMA_RESIDUAL_TOKEN` against a bound plan. `.claude/skills/test-audit-satellite-network/scripts/jsonld-markers.ts` halts on `content-weaver:`. Three detectors, three inputs.
- Pick: do not unify. Inputs differ (bound plan, dist HTML, crawl CSV). Reuse the token pattern from `_shared/libraries/schema-plan` only if it matches `[Email]` (low confidence, not read).

**K8. Where the ad-signal decision is recorded (#648).**
- O1: a new field in analytics-config only, for example `consent.ad_signals: denied | on_accept`, default `denied`.
- O2: the fact lives in the privacy-context record, which analytics and legal pages both read (`issues/chart/analytics-setup/CHART.md` Destination), and the analytics config derives its field from it.
- O3: accept always grants all four.
- Pick: O2. The defect in the seed is that the privacy text and the banner disagree. One record read by both removes that. O3 grants ad consent on sites whose text never asked for it. Under any option the default command keeps the three ad signals denied, including under `default: granted`.

**K9. Does the verifier check the accept handler (#648).** Today it checks ad signals only on default blocks and only when the default is `granted` (`verify-consent-lifecycle.js:231-238`). The accept check requires `analytics_storage: granted` and nothing else (`:207-216`). So no script fails an accept handler that grants ad signals today.
- Pick: the accept check reads the config field and asserts both directions, one good and one broken fixture each (lock 4a). This replaces the prose rule as the thing that catches an over-grant.

**K10. How to end the hero upscale (#632).**
- O1: larger source. Generate at the largest landscape size the pinned model allows, add srcset candidates above 1024, and lift the intake cap (C6).
- O2: bound the slot. The renderer or the design rules cap `figure.photo-hero` at the source width in CSS px.
- O3: truthful `sizes` only. Fixes weight, not sharpness.
- Pick: O1 and O3 together, with O2 as the fallback if the model cannot exceed 1536 px. They are coupled: with `sizes="100vw"`, a 600 px slot on a 1440 px, 2x screen would download the new largest file, so a larger source alone makes the three narrow sites slower. The renderer does not know the slot width (`photoImg(photo, extraClass)` takes no design input), so the design package has to declare it. Limit to state in the chart: a full-bleed hero at 1440 px and 2x needs a 2880 px source. If the source tops out near 2048 px, that case stays soft by 1.4x and the destination must say so.

## 5. Pitfalls

- **P1 Cache-Control joins, it does not replace, across matching rules.** Cloudflare: a request matching several rules inherits all headers, and a header set twice is comma-joined (https://developers.cloudflare.com/workers/static-assets/headers/, page updated 2026-11-12, read 2026-11-18). Removed by: never put Cache-Control under `/*`. Refuse it as a `security.headers` key the way CSP is reserved (`write-policy.ts:65-69`).
- **P2 `_headers` does not apply to Worker-generated responses** (same page). EmDash sites set headers in `src/worker.ts` and skip the `_headers` check (agent read). Removed by: scope the leaf to static sites and say so.
- **P3 Whether a `_headers` Cache-Control replaces the platform default `public, max-age=0, must-revalidate`.** The docs recommend exactly this for fingerprinted files, and the Soris operator saw live responses change. Good enough. No deploy needed.
- **P4 `immutable` on a path that is not hashed is unrecoverable for a year.** Removed by K2 O1 and by deriving the prefix from the Astro config. `ASTRO/libraries/performance-checklist.md:527` shows `assets: 'assets'`, which contradicts the template (agent read). Fix that line in the same leaf.
- **P5 Existing sites go `HEADERS_STALE`.** Expected, same as HSTS. The Soris hand-added `/images/*` rule will be removed by the next build. The leaf's notice must say that.
- **P6 Second writer of `_headers`.** `.claude/skills/admin-client-handover/scripts/libraries/csp-edit.ts` rewrites CSP lines in `public/_headers` in place. It keeps other lines byte-identical, so a new rule survives it. Low confidence on how it interacts with the freshness gate. Not traced.
- **P7 Lighthouse ids rename about twice a year** (https://developer.chrome.com/blog/lighthouse-13-0, published 2025-10-10, against the 13.5.0 fixture). Removed by K4 O3. Where an id must be named, the record carries `lighthouse_version` already, and a missing diagnostic must be written as absent, not omitted.
- **P8 Record size.** Uncapped `details` can reach hundreds of KB per slot. Removed by a fixed cap on rows per audit and on snippet length.
- **P9 PSI lab LCP is simulated.** The #679 site could not reproduce 9.2 s locally (1.75 s). The breakdown explains the simulated number. Triage wording must keep the `lab` source label (`spider-findings-triage.md:144`).
- **P10 `foreign-host` false positives.** Staging crawls, `www` versus apex, and multi-domain brands. Removed by comparing against the manifest host with `www.` stripped, by limiting to identity properties (K6), and by one finding per foreign host with a page count, not one per value. Soris had 655 values.
- **P11 `incomplete-entity` merges properties across pages** (`extract-schema-values.ts:404-412`, agent read), so one real value hides an empty or placeholder one elsewhere. The placeholder rule must run per value, before the merge.
- **P12 Consent law.** Google's guide leaves the values to the site: "It is up to you to ensure the correct values are set for all consent types" (https://developers.google.com/tag-platform/security/guides/consent, read 2026-11-18). The framework can make banner and policy agree. It cannot decide that one accept button is valid consent for advertising in a given region. That is an operator decision (Q1).
- **P13 `external_cmp` already forwards whatever the CMP sends** (`consent-lifecycle.md:170`, agent read), while `:190-191` says analytics-only. The new field must state which wins for that mode, or the two lines contradict.
- **P14 Ad tags also need CSP hosts.** `csp_contributions` lists only Google analytics hosts (`config-schema.yaml:264-278`, agent read). The consent field does not make ads work. Keep that out of this leaf and say so.
- **P15 Image model limits are unverified.** The repo pins `gpt-image-2.5-flare-2026-09-08` at `1536x1024`. A web search today found official text that gpt-image-2 accepts custom `WIDTHxHEIGHT`, but no confirmed maximum and nothing for the pinned model. Low confidence. A larger size also changes price per image.
- **P16 Renderer versions are frozen bundles.** Live sites stay on their recorded version (`render-sites.ts:196-215`, agent read). A fix reaches a site only through an upgrade intent and new photos, which is a paid regeneration. The leaf fixes new networks. Existing ones need an operator call.
- **P17 `sizes="auto"` is valid only with lazy loading**, so it cannot fix the eager hero (HTML Standard, images section, read 2026-11-18; the loading condition was outside the excerpt I read, low confidence).

## 6. Proposed split

One leaf per mechanism (lock 7a). No hard dependency between any two. Order is by harm.

| Leaf | Seeds | Observable outcome |
|---|---|---|
| **L1 asset-cache-rule** | #681 | A static Astro build's `dist/_headers` holds a `/<assets prefix>/*` rule with `public, max-age=31536000, immutable`, the prefix comes from the Astro config value, and Cache-Control under `/*` is refused. One fixture passes, one with the rule missing fails freshness. |
| **L2 satellite-asset-cache** | #681 class | A rendered satellite `dist` ships a `_headers` with the same rule for `/assets/*`. New renderer version. |
| **L3 pagespeed-diagnostics** | #679 | Running `collect` against `recorded-psi-200.json` writes a lab slot that names the LCP element selector and the subpart durations, with no audit id named in code. The triage row tells the agent to cite both. Poor LCP findings in a replayed run name an element. |
| **L4 schema-value-flags** | #682 | A synthetic four-column export with a foreign-host `@id` and a `"[Email]"` value yields two flags. A clean export yields none. Triage row is generic. YAML pin and dead keys are gone. |
| **L5 consent-ad-signals** | #648 | With the opt-in set, the built accept handler grants all four signals and the verifier passes. With it unset, an accept handler that grants an ad signal fails. The rule is stated once. C2 and C3 are done. |
| **L6 hero-source-width** | #632 | A hero whose declared slot is 1920 CSS px gets a srcset candidate of at least 1920w, and a 640 px slot at 1x selects the 640w file. Intake accepts a photo up to the new ceiling. |

Soft links: L3's fixture shows `cache-insight`, which L1 removes on real sites, so L1 first makes L3's replay output easier to read. L6 changes photo intake, which `satellite-page-fit` also touched. Its chart is handed off and no open leaf touches photos (`ls issues/open/`, 20 leaves, none on these files).

Operations that need a charting proof:

- **CP1 (L6, blocking).** The largest landscape size the pinned image model accepts, and its price. Docs lookup first. A sample image is a paid call and needs an operator grant row (hard limit, N2).
- **CP2 (L1).** Cloudflare honours a `_headers` Cache-Control for static assets. Covered by the docs quote in P1 and the Soris live observation. No further proof needed.
- **CP3 (L3).** The recorded PSI response holds the element and subparts. Proven here by `jq` on the committed fixture (N3 holds).
- **CP4 (L4).** A hand-written CSV with columns `URL, Subject, Predicate, Object` is accepted by the extractor. The existing tests already build cases this way with `example.test` (agent read), so N4 holds.
- **CP5 (L6).** `Bun.Image` resize at widths above 1024 with `withoutEnlargement`. Already used for 640 and 1024. No proof needed.

## 7. Practitioner questions and surprises

Questions the chart should answer:

- **Q1** Is one accept button valid consent for advertising in the regions these sites serve, or does ad consent need its own control? This decides whether K8 is a boolean or a second banner choice.
- **Q2** Should L5 wait until a client runs ad tags? The seed says urgency is low and nothing is broken today. It is the only leaf that adds a config field.
- **Q3** Should an opportunity present on most pages of a site become a site-level finding above `info`? That would have surfaced #681 from the audit alone.
- **Q4** For L6, is a 2x-sharp full-bleed hero a goal, or is 1x sharpness at 1920 px enough? The first needs sources near 3840 px.
- **Q5** Satellite sites ship no `_headers`, so no CSP, HSTS or nosniff. Intended, or a separate seed?
- **Q6** Existing networks keep their renderer version and photos. Does the operator want any live network regenerated, given that it is paid?

Surprises:

- **X1** The framework's own audit saw #681 on 57 of 61 pages and ranked it `info`.
- **X2** `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` is documented and emitted by nothing. The accept handler's ad signals are checked by nothing.
- **X3** The intake cap (1600 px) sits 64 px above the generator width, so the "operator supplies a better photo" path cannot help.
- **X4** The #679 seed names an audit id the committed recording does not contain. Ids had already moved by the time the report was written.
- **X5** `setup.md:86` still says "Cloudflare Pages production" while deploys go to Workers static assets, and `dev-cf-pages-deploy` also deploys to Workers static assets (`SKILL.md:133`, agent read).
- **X6** The schema rules YAML header still says "Draft rule data", and the modernmedicalfl recordings never had a `schema-values.json`, so no recorded run has exercised flags end to end (agent read).

Not read: fork files of the earlier charts, saved design packages under any client repo, `rank-pagespeed` test bodies, `_shared/libraries/schema-plan`, the `issues/open` log hits for these file names.
