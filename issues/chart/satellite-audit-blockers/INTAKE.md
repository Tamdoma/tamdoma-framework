# Intake: satellite-audit-blockers

## Scope

Four network-build audit halts in test-audit-satellite-network audit-core.ts, each blocking every network.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#306
- GitHub: Tamdoma/tamdoma-framework#307
- GitHub: Tamdoma/tamdoma-framework#308
- GitHub: Tamdoma/tamdoma-framework#309
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#306

# satellite-network: cross_site_content_overlap_threshold ships as RECOMMENDED_DEFAULT_PENDING_CALIBRATION and no phase ever sets it

Source: Tamdoma/tamdoma-framework#306
URL: https://github.com/Tamdoma/tamdoma-framework/issues/306

Unverified intake.

## Observation
The network-build audit halts every site with `THRESHOLDS_NOT_CALIBRATED` for `cross_site_content_overlap_threshold`. The value in `satellite-network-config.json` is the placeholder `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, and no blueprint phase calibrates or writes it, so every network reaches network-build with the placeholder still in place.

## Location
Blueprint `satellite-network-v2`, phase network-build. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (threshold check near line 349). Observed halt: `HALT NETWORK_BUILD_FAILED site=site-1: site site-1 audit: cross_site_content_overlap_threshold`.

## Reproduction
Run satellite-network-v2 through to network-build without hand-editing the config. Happens every time.

## Expected behavior
Either a phase calibrates and writes the threshold, or the config ships a usable numeric default.

## Urgency
Blocks network-build for every network. Workaround: hand-set a numeric value in the network config (operator used 0.3).

## Source: Tamdoma/tamdoma-framework#307

# satellite-network: default lighthouse_sample_size_per_site (5) is smaller than the number of page kinds, causing LIGHTHOUSE_SAMPLE_TOO_SMALL

Source: Tamdoma/tamdoma-framework#307
URL: https://github.com/Tamdoma/tamdoma-framework/issues/307

Unverified intake.

## Observation
The network-build audit halts with `LIGHTHOUSE_SAMPLE_TOO_SMALL` (`5 < 6`). Sampling requires one page per page kind, and sites have 6 or 7 page kinds, but the default `lighthouse_sample_size_per_site` is 5, so the default can never satisfy the sampler.

## Location
Blueprint `satellite-network-v2`, phase network-build. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (sample size check near line 365, `sampledPageFiles` near line 892).

## Reproduction
Run network-build with the default config on sites with 6+ page kinds. Happens every time.

## Expected behavior
The default sample size covers every page kind, or the sample size is derived from the page kinds present.

## Urgency
Blocks network-build. Workaround: set `lighthouse_sample_size_per_site` to the largest page-kind count (7 here).

## Source: Tamdoma/tamdoma-framework#308

# satellite-network: Lighthouse SEO floor always fails on noindex thank-you pages (LIGHTHOUSE_FLOOR_FAILED)

Source: Tamdoma/tamdoma-framework#308
URL: https://github.com/Tamdoma/tamdoma-framework/issues/308

Unverified intake.

## Observation
The network-build audit halts with `LIGHTHOUSE_FLOOR_FAILED` on `virtual-consult/thank-you:seo`. Thank-you pages carry `<meta name="robots" content="noindex">` by design, and Lighthouse scores noindex pages low on SEO, so the seo floor (90) can never pass. `sampledPageFiles` requires one sampled page per page kind including `thank_you`, and `checkLighthouse` has no noindex exemption. All other sampled pages passed.

## Location
Blueprint `satellite-network-v2`, phase network-build. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `checkLighthouse` and `sampledPageFiles`.

## Reproduction
Run network-build on any site with a thank-you page. Happens every time.

## Expected behavior
Deliberately noindex pages skip only the seo floor and keep every other floor.

## Urgency
Blocks network-build for every network. Workaround: local patch to `checkLighthouse` that skips the seo floor for pages with a noindex robots meta. Lowering the seo floor to about 65 also works but weakens the check for all pages.

## Source: Tamdoma/tamdoma-framework#309

# satellite-network audit: identityBindingFor crashes when region is set only at network level (geography.region.toLowerCase on undefined)

Source: Tamdoma/tamdoma-framework#309
URL: https://github.com/Tamdoma/tamdoma-framework/issues/309

Unverified intake.

## Observation
The network-build audit crashes on the first site with `HALT NETWORK_BUILD_FAILED site=site-1: site site-1 audit: undefined is not an object (evaluating 'geography.region.toLowerCase')`. `identityBindingFor` builds geography with `region: site.region as string`, but sites may omit `region` and inherit the network `geography.region`. The shared helpers `siteRegion` / `siteGeography` in `lib/pool-paths.ts` do this fallback and the rest of the pipeline uses them, while the audit re-derivation does not, so `geoKey` receives an undefined region.

## Location
Blueprint `satellite-network-v2`, phase network-build. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `identityBindingFor` (geography construction). `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`, `geoKey`.

## Reproduction
Use a network config where `geography.region` is set at network level and sites list only `target_city`. Run network-build. Happens every time.

## Expected behavior
The audit derives region the same way as the planner (site region, falling back to the network region) and re-derives the identity binding hash without crashing.

## Urgency
Blocks network-build for every network that sets region only at network level. Workaround: local patch using `siteRegion(site, config.geography.region)` in `identityBindingFor`.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

All four reports confirmed at HEAD c71f316ec (A,B; map in [slots/map-merged.md](slots/map-merged.md), B rebuttal [slots/map-rebuttal-B.md](slots/map-rebuttal-B.md)).

- #306: `audit-core.ts:349-350` halts on the marker in every mode; only the network pairwise gate uses the value (`:1858`), and it would read the marker as NaN. Schema default and both examples carry the marker.
- #307: preflight `|| 0` refusal at `:364-365`; the sampler covers every kind first and then truncates to the configured size (`:892-905`).
- #308: `checkLighthouse` (`:1292-1302`) has no exemption; the sitemap `noindex` flag drives the rendered meta (`render-page.ts:50,448`). A real Lighthouse 12.8.2 run scored a noindex page seo 0.63 (`forks/audit-repairs.md` Proof).
- #309: `:1683` uses raw region and raw target_city. The writer uses override target_city and inherited region (`site-draws.ts:145-159`, `network-plan.ts:183`), so overridden cities also mismatch (A, verified 2026-10-19).
- Workaround hazard: the whole config is hashed at plan time (`network-plan.ts:525-533`, `audit-core.ts:1682`), so the reporters' hand edits at network-build would break identity binding. Every fix lives in code.
