# Intake: site-output-signal

## Scope

Built-site output and audit signal gaps: satellite hero photo resolution, ad-signal consent opt-in, PageSpeed LCP diagnostics, asset Cache-Control headers, schema-value flags.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#632 (mirrored seed issues/seeds/632-satellite-full-width-home-hero-photos.md)
- GitHub: Tamdoma/tamdoma-framework#648 (mirrored seed issues/seeds/648-analytics-config-v1-has-no-field-to-opt.md)
- GitHub: Tamdoma/tamdoma-framework#679 (mirrored seed issues/seeds/679-pagespeed-collect-keeps-only-metrics-and.md)
- GitHub: Tamdoma/tamdoma-framework#681 (mirrored seed issues/seeds/681-generated-headers-has-no-cache-control.md)
- GitHub: Tamdoma/tamdoma-framework#682 (mirrored seed issues/seeds/682-technical-seo-schema-value-flags-miss.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#632

# Satellite full-width home hero photos render soft on desktop: the 1536 px source is the largest srcset candidate, so a 1920 px or 2x-DPR hero slot upscales it 1.25x to 1.9x

Source: Tamdoma/tamdoma-framework#632
URL: https://github.com/Tamdoma/tamdoma-framework/issues/632

Origin repo: MDConsultingNY/ethos-training-academy

Unverified intake.

## Observation

Network `ethos-training-academy-2026-q4`, renderer 1.17.3, 5 live sites. The operator reported that some photos look blurry on the live sites.

Every photo source is the 1536x1024 generator output (WebP, quality 92). Every hero `<img>` ships `srcset` 640w, 1024w and 1536w with `sizes="100vw"`. Example from `seo/satellite-network/ethos-training-academy-2026-q4/site-1/07-build/dist/index.html`:

```html
<img src="/assets/home.33a1246cfb902aa5.webp" width="1536" height="1024" srcset="/assets/home-640w.….webp 640w, /assets/home-1024w.….webp 1024w, /assets/home.33a1246cfb902aa5.webp 1536w" sizes="100vw" loading="eager" fetchpriority="high" alt="…">
```

Rendered `figure.photo-hero img` sizes on the live sites (Playwright + Chromium, CSS px):

| Page | 1920x1000 @1x | 1440x1000 @2x | Upscale of the 1536 px source |
|---|---|---|---|
| theobservationroomnj.com `/` (site-4) | 1920x608 | 1440x608 | 1.25x at 1x, about 1.9x at 2x |
| chairsidecme.com `/` (site-3) | 1121x448 | 1121x448 | about 1.46x at 2x |
| injectorpathway.com `/` | 736x491 | 736x491 | none |
| firstsyringenotes.com `/` | 619x413 | 619x413 | none |
| askajerseyinjectortrainer.com `/` | 598x399 | 598x399 | none |
| injectorpathway.com article hero | 640x427 | 640x427 | none |

The browser picked the 1536w file in every case. Heroes in a column at or below about 768 CSS px look sharp. Full-width home heroes are upscaled and look soft on desktop and high-DPI laptops.

## Location

`dev-render-satellite` renderer 1.17.3 photo `<img>` output (`.claude/skills/dev-render-satellite/renderers/1.17.3/render.js`: `SRCSET_WIDTHS = [640, 1024]` plus the source width, and `sizes` set to `"100vw"` for eager photos or `"auto, 100vw"` otherwise). Photo sources come from the satellite-network-v2 `network-photo-gate` phase. Full-width hero layouts come from the site's homepage design.

## Reproduction

1. Build a satellite network whose homepage design puts `figure.photo-hero` in a full-width or wide slot (here site-4 full-bleed, site-3 about 1121 px).
2. Open the home page at 1920 px wide, or at 1440 px wide with a 2x device pixel ratio.
3. The hero shows the 1536 px source stretched to the slot.

This happened on 2 of 5 home pages in this network. It was not checked on other networks.

## Expected behavior

Not provided.

## Urgency

The photos look soft on desktop on full-width home heroes, which is the first image a visitor sees. Narrow heroes and inline photos are not affected. There is no known workaround inside the workflow, because the photo gate gives no supported way to supply a source wider than the generator's 1536 px. The operator chose to leave the live sites as they are.

## Suspected cause

The hero slot can be wider than the largest source pixel width. The largest `srcset` candidate is the photo source itself (1536 px, the generator maximum), so any slot wider than 1536 device px upscales it. Homepage designs that make the hero full-width (site-4, 1920 CSS px at a 1920 viewport) or wide (site-3) create that slot. A contributing condition: `sizes="100vw"` does not describe the narrow slots (about 600 to 740 CSS px), so the browser downloads the 1536w file even where 640w or 1024w would fit. That affects page weight, not sharpness.

View: agent, from measurement. The operator reported the blur.

Files read: `.claude/skills/dev-render-satellite/renderers/1.17.3/render.js` (srcset and sizes construction), the built `dist/index.html` and `dist/assets/*.css` for all 5 sites (`.photo-hero img { width: 100%; height: auto }`), and the live pages measured above. This consumer's renderer copy is a vendored framework release. It also carries an uncommitted local port of the contact-form change, which does not touch photo output.

Not inspected: the photo-gate generation step and whether the generator can produce wider sources, other networks' homepage designs, and the renderer's latest upstream version. Evidence that would disprove this: a full-width hero that renders sharp at 1920 px from a 1536 px source.

Related reports: Tamdoma/tamdoma-framework#423 (closed, added srcset for hero and hub photos; that set has no candidate above the source width), Tamdoma/tamdoma-framework#417 (closed, designed homepage hero had no srcset), Tamdoma/tamdoma-framework#481 (closed, website photo intake widths, a different blueprint). Searched Tamdoma/tamdoma-framework with `--author @me created:>=2026-11-12` (all states, limit 20) and "hero srcset" (all states, limit 8). No open report covers this.

## Source: Tamdoma/tamdoma-framework#648

# analytics-config-v1 has no field to opt the consent banner into ad signals, so a site whose privacy policy asks consent for advertising (Google Ads, Meta) can only grant analytics_storage on accept

Source: Tamdoma/tamdoma-framework#648
URL: https://github.com/Tamdoma/tamdoma-framework/issues/648

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`dev-build-astro` `analytics/consent-lifecycle` builds a `simple_banner` whose accept control grants `analytics_storage` only and keeps `ad_storage`, `ad_user_data` and `ad_personalization` denied. The subroutine says ad-signal opt-in is a follow-up schema expansion and forbids inventing a field. `analytics/apply-config` checks "ad signals always denied".

On this site the written privacy policy (writer page `pravila-privatnosti`, data `src/data/pages/privatnost.json`, sections "Oglašavanje" and "Privola i kolačići") says consent is asked for analytics and advertising (Google Ads, Meta, Merchant Center) through Google Consent Mode. The operator's sister project on the same framework (same client and legal entity) grants all four signals on accept. Its 2026-11-10 fix found that granting only `analytics_storage` left the ad signals denied after the visitor accepted. The Korvat build cannot follow that without editing framework files, so the banner text names advertising cookies while accept grants analytics only. No ad tags run yet, so nothing is broken today.

## Location

- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md:159-162`, `:180-182`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md:418-431` (per plan reading)
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` (analytics-config-v1, no ad-signal consent field)
- Consumer config: `.spec/workspaces/website/deliverables/architecture/analytics-config/korvat/analytics-config.yaml`
- Consumer components: `website/src/components/Analytics.astro`, `website/src/components/ConsentBanner.astro`
- Plan: `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-17-korvat-prep-gate-fixes.md` (F7, Q1)

## Reproduction

On an ecommerce project with `consent.mode: simple_banner`, `default: denied`, try to make accept grant the three ad signals through the analytics config. No field exists, and the subroutine forbids granting them. Every time.

## Expected behavior

Not provided by the reporter beyond: a site whose consent text and privacy policy cover advertising should be able to declare that, so the accept control grants the ad signals too.

## Urgency

Low today, because no ad tags are configured in GTM. It blocks Google Ads and Meta measurement on consented visitors once ad campaigns start. Workaround: none inside the framework rules. Accept grants analytics only until the field exists. Related carry-forward: when ad tags are added, their hosts also need `csp_contributions` in the analytics config, or the CSP blocks them.

## Suspected cause

Both views. The analytics-config-v1 schema predates ad-signal consent, and the consent-lifecycle subroutine encodes an analytics-only grant until that field exists.
Files read: `consent-lifecycle.md:155-185`, the consumer config and privacy page data, and the sister project's consent defaults, banner strings and fix commit message (read-only). These are installed copies in the consumer repo, not the destination source.
Not inspected: `config-schema.yaml` content, `gtm.md:418-431`.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: "consent ad_storage" (limit 8), "ad signals consent" (limit 8).

## Source: Tamdoma/tamdoma-framework#679

# pagespeed collect keeps only metrics and top opportunity ids, dropping the LCP element and LCP breakdown, so technical SEO audits cannot diagnose a poor lab LCP

Source: Tamdoma/tamdoma-framework#679
URL: https://github.com/Tamdoma/tamdoma-framework/issues/679

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

The 2026-11-17 audit of glowbyelenareitmanmd.com reported mobile lab LCP of 9.2 s on /contact/ and 7.8 s on /gallery/ (E1), plus 3.3-3.4 s on four more pages (W2). `pagespeed.json` held only metric values, the score, and up to five opportunity ids with LCP savings. The remediation plan could only say "Run Lighthouse on these 3 pages, read the LCP element".

That diagnosis took four extra rounds. A local Lighthouse run could not reproduce the numbers (1.75 s). A popup hypothesis was tested and disproved. A one-line change shipped based on a guess. Only a manual full PSI call showed the actual cause: the LCP element was a decorative hero `<img>`, with resource load about 130 ms and element render delay 1.1-2.0 s, so PSI's simulation counted all third-party requests (GTM, Facebook, Google Maps) started before it. Replacing the image with a CSS gradient took the five pages to about 0.9 s.

The PSI response already carries this (`largest-contentful-paint-element`, `lcp-breakdown-insight` subparts, `lcp-discovery-insight`). The collector throws it away.

## Location

`integrations/pagespeed/commands/collect.ts` (lab result builder around lines 180-212: keeps `metrics`, `score`, top-5 `opportunities` by LCP savings, `run_warnings`), `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:144-146` (pagespeed rows).

## Reproduction

1. `bun run integration pagespeed collect --site <slug> --run <run-id>` on any site with a poor lab LCP.
2. Inspect `<run>/pagespeed.json`: no LCP element selector or snippet, no breakdown (TTFB, load delay, load duration, render delay).
3. The ingest and triage pass this gap through, and the remediation plan can only suggest re-running Lighthouse by hand.

Frequency: every audit with a poor or needs-improvement LCP.

## Expected behavior

Not provided.

## Urgency

Moderate. LCP findings come out as unactionable leads, and operators must make their own PSI calls (which here needed the operator to run a shell command, since the agent cannot read `.env`). Workaround: a manual PSI API call per page.

## Suspected cause

The collector's lab result schema stores only numbers and opportunity ids. Diagnostic audits (`largest-contentful-paint-element`, `lcp-breakdown-insight`, and the layout-shift culprits for CLS) are not in the schema, so downstream triage cannot name an element or a phase.
Whose view: agent.
Files read: `collect.ts:180-212`, `spider-findings-triage.md:144-146`, the audit's `remediation-plan.md` E1, and two full PSI responses for /contact/ (element `section.pt-36 > img.absolute`, render delay 1,086 ms and 2,024 ms). `collect.ts` is unchanged on `tamdomasource/main`.
Not inspected: whether `rank-pagespeed.ts` would accept extra fields without a schema change.
Related reports: Tamdoma/tamdoma-framework#376 (closed, pagespeed data previously ignored by triage), #336 (closed, opacity-0 reveal delaying LCP). Searched Tamdoma/tamdoma-framework, all states, limit 5: "pagespeed LCP element", "pagespeed lcp breakdown".

## Source: Tamdoma/tamdoma-framework#681

# Generated _headers has no Cache-Control rules, so Cloudflare serves content-hashed /_assets/* and /images/* with max-age=0, must-revalidate and PageSpeed reports cache-insight on most pages

Source: Tamdoma/tamdoma-framework#681
URL: https://github.com/Tamdoma/tamdoma-framework/issues/681

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

On sorispainvascular.com (Astro static site on Cloudflare Workers static assets, built by `local-business-website` / `dev-build-astro`), every static asset was served with:

```
cache-control: public, max-age=0, must-revalidate
```

That includes the content-hashed bundles under `/_assets/` (for example `/_assets/ClientRouter.astro_astro_type_script_index_0_lang.CDGfc0hd.js`) and the photos under `/images/`.

The PageSpeed lab run from the framework's own `pagespeed collect` (technical-seo-audit, run `2026-11-17T14-30-41Z-348a72f6`) listed `cache-insight` on 57 of 61 mobile pages, with about 1.0 s of estimated savings per page.

The site's `public/_headers` held only the `/*` security block (CSP, HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy) and no Cache-Control rule. The operator added `/_assets/* → public, max-age=31536000, immutable` and `/images/* → public, max-age=604800` by hand, and the live responses picked them up.

## Location

`dev-build-astro` setup → `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts --out-headers [output_path]/public/_headers` (described in `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, "Pre-build CSP policy"). Framework release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`.

## Reproduction

1. Build any static Astro site through `dev-build-astro`, which writes `public/_headers` with `write-policy.ts`.
2. Deploy it to Cloudflare Workers static assets.
3. `curl -sI https://<site>/_assets/<any>.js` returns `cache-control: public, max-age=0, must-revalidate`.

Seen on one production site. Every site built this way is expected to behave the same (see Suspected cause).

## Expected behavior

Not provided as a spec. The reporter's expectation is that content-hashed build output can be cached long-term by browsers, so repeat visits don't re-download unchanged bundles and fonts.

## Urgency

Medium. It affects page speed (repeat views and Lighthouse `cache-insight`) on every framework-built static site, and nothing in the build or audit flow flags it as a site defect.

The workaround is to add Cache-Control path blocks to `public/_headers` by hand. That conflicts with the framework, though. `write-policy.ts` writes the whole `_headers` file, and setup.md says the post-build `csp-freshness` check (`verify-csp-freshness.ts`) exits `HEADERS_STALE` when the writer's current render differs from `dist/_headers`. A hand edit is therefore expected to be overwritten or flagged on the next framework build of this site (not verified).

## Suspected cause

Supported hypothesis (agent view): `renderHeaders()` in `write-policy.ts` (lines ~430-450 in this release) returns exactly two rules. The first is `/*` with the CSP line plus the merged baseline security headers. The second is the workers.dev `X-Robots-Tag: noindex` rule. The function has no slot for path-scoped Cache-Control rules. Analytics `security.headers` can only override the four baseline names under `/*`, which can't express per-path caching. Cloudflare Workers static assets then apply their default revalidate-every-time policy.

Whose view: agent.

Files read (the consumer's installed copies at the release above, not the destination source):
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (`renderHeaders`, `WORKERS_DEV_RULE`, usage)
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` ("Pre-build CSP policy" paragraph)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (the only `cache-control` value found is `private, no-store` for a review path)

Not inspected: `verify-csp-freshness.ts` itself, and whether Workers Builds or a `wrangler.jsonc` assets setting is meant to supply caching instead. Disproof would be a framework-owned caching rule elsewhere that this site's older build missed.

Related reports (searched `Tamdoma/tamdoma-framework`, states all, queries "write-policy headers", "cache headers assets", "_headers", "max-age", limit 4-8 each):
- #329 (closed): generated `_headers` had no HSTS. Same writer, different header.
- #254 (closed): write-policy left `_headers` no slot for preview noindex/security headers. Same structural limit, different headers.
- None found covering Cache-Control.

## Source: Tamdoma/tamdoma-framework#682

# Technical SEO schema-value flags miss JSON-LD that points to another domain and template placeholder values like "[Email]", so schema-values.json reports 0 flags and the findings fall outside findings.json

Source: Tamdoma/tamdoma-framework#682
URL: https://github.com/Tamdoma/tamdoma-framework/issues/682

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

A `technical-seo-audit` run on https://sorispainvascular.com (crawl `2026-11-17T10-28-07Z-24e65dce`, Screaming Frog 24.3, structured-data extraction enabled) wrote `schema-values.json` for 82 pages with **0 flags** and 0 unplaced rows.

Two conditions were present in that same data:

1. **Foreign host in JSON-LD on every page:** 655 schema values use `https://www.vascspecialists.org/` (273 BreadcrumbList `item` URLs, 236 `@id`s such as `https://www.vascspecialists.org/#organization`, 145 `url`s and 1 `parentOrganization`), while every canonical, sitemap entry and link is on `sorispainvascular.com`.
2. **Template placeholders as values on the homepage MedicalClinic entity:** `"email": "[Email]"`, `"priceRange": "[PriceRange]"` and `"sameAs": ["[Facebook_URL]", "[Instagram_URL]"]`.

The `seo-analysis` triage noticed both only by reading `schema-values.json` and listed them under "Reviewer Observations (not in findings.json)". Its Data Gaps table states that `schema-value-rules.yaml` has no foreign-host or placeholder rule. Neither condition got a finding ID, severity or fixability.

(On this site the operator later marked the foreign host and placeholders as intentional per the client. The report is about detection, not about this site's decision.)

## Location

`test-audit-technical-seo`, crawl/analysis: `scripts/extract-schema-values.ts` driven by `data/schema-value-rules.yaml`. The ingest emits `schema-review` findings only from `flags[]`. Framework release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`.

## Reproduction

1. Crawl a site whose JSON-LD `@id`/`url`/`item` values use a host other than the crawled site's, and/or whose schema holds bracketed template tokens as values.
2. Run the crawl phase (schema-values extraction) and `seo-analysis`.
3. `schema-values.json` shows 0 flags, and `findings.json` has no schema finding for either condition.

Seen once.

## Expected behavior

Not provided as a spec. The reporter expects both conditions to reach `findings.json` as classified findings, rather than relying on the triage agent noticing them.

## Urgency

Medium. A JSON-LD base URL pointing to another domain affects every page's breadcrumbs and entity identity in search. Placeholder values are published as real structured data. Both pass the audit silently unless a reviewer reads the raw values. Workaround: manual review of `schema-values.json`.

## Suspected cause

Supported hypothesis (agent view): `data/schema-value-rules.yaml` defines rule families `identity`, `main_entity`, `self_rating`, `hours_conflict` and `incomplete_entity`. `incomplete_entity` checks only whether required and recommended properties are **present** (for example `email`, `priceRange` and `sameAs` on Organization/LocalBusiness), so a placeholder string counts as present. No rule compares schema URL hosts against the crawled site's host. With no rule firing, `extract-schema-values.ts` pushes no `flags[]` entry, and the ingest contract emits `schema-review` findings only for flags.

Whose view: agent. The triage output itself also names the gap.

Files read (the consumer's installed copies at the release above):
- `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` (rule families, lines ~176-215)
- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` (`flags.push` sites only)
- The run's `remediation-plan.md`, "Reviewer Observations" and "Data Gaps" sections

Not inspected: the full flag logic in `extract-schema-values.ts`. Disproof would be an existing rule meant to catch either condition that failed to fire on this data.

Related reports (searched `Tamdoma/tamdoma-framework`, states all, queries "schema-values flags", "JSON-LD domain", "placeholder schema", "extract-schema-values", limit 4-6 each):
- #592 (closed): old hosts left in satellite JSON-LD after a domain change, "no check catches it". Same missing host check, but on the satellite renderer side, not the technical SEO audit.
- #487 (closed): unresolved slot markers shipped in satellite JSON-LD with the audit passing. Similar placeholder-as-value pattern in a different pipeline.

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

pending map
