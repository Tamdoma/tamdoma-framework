# Intake: satellite-slugs

## Scope

Accented names (provider, service city, topic, geo scope) draw clean ASCII page slugs, so the hand rename that broke the fit binding is no longer needed.

Split of the six handed seeds (A's pick under autopilot, recorded in CHART.md): #402 here; #401, #395, #394 each their own chart; #404 and #416 recorded as delivered by existing open leaves with a close step after their merge.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#402

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#402

# Satellite sitemap slugs split or drop accented letters ("Arōe Health" becomes /ar-e-health), and a hand rename then halts the dilutor swap PLAN_FIT_STALE

Source: Tamdoma/tamdoma-framework#402
URL: https://github.com/Tamdoma/tamdoma-framework/issues/402

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network `apollo-house-nyc-2026-q4` (blueprint satellite-network-v2, framework release `063376a0f4b71a27e5ec33648416397ef512886e`), the site-5 `provider_review` page for provider "Arōe Health" was drawn with slug `ar-e-health`. The accented letter became a hyphen in the public URL.

The page had been hand-renamed on disk to `/aroe-health` (sitemap, schema, link plan, dilutors, photos, slot plan, brief). Later, replacing a dead dilutor URL (`https://www.endocrine.org/...`, HTTP 503) before deploy failed:

```
bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts apollo-house-nyc-2026-q4 <failed_url>
HALT: PLAN_FIT_STALE: apollo-house-nyc-2026-q4/dilutor-eligibility.json: pages differs
```

`dilutor-fit.ts --check` printed `OK 247 pages` for the same file at the same time. Comparing the `--preview` pages with the on-disk `03-ia/sitemap.json` files showed a single difference: site-5 `ar-e-health` (preview) vs `aroe-health` (disk).

## Location

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:209` `slugify`
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts:83` `pagesHash`
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`--preview` / `--freeze` / `--check`)
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:66-82` (`assertFitCurrent`)

## Reproduction

1. Have a provider (or service city, topic or geo scope) name with an accented letter, e.g. "Arōe Health".
2. Draw the sitemap: the slug comes out `ar-e-health`.
3. Rename the page to a clean slug on disk.
4. Run `dilutor-fit.ts --preview`, judge, `--freeze`, then `predeploy-dilutor-swap.ts <network_id> <failed_url>`: it halts `PLAN_FIT_STALE ... pages differs`.

Seen once, deterministic.

## Expected behavior

Slugs transliterate accented letters (Arōe → `aroe-health`), so draws give clean URLs and nothing needs a hand rename that later disagrees with a redraw.

## Urgency

Every name with é, ō, ñ, ü and the like gets a split or truncated public URL. A hand rename to fix it blocks the predeploy dilutor swap (and any other `assertFitCurrent` consumer), so a dead dilutor cannot be replaced before deploy. Workaround used: a local edit of `slugify` to `value.normalize('NFKD').replace(/\p{M}+/gu, '')` before lowercasing. After it, the redraw matched all 10 on-disk sitemaps, the fit was refrozen and both swaps ran.

## Suspected cause

Main condition: `slugify` (generate-sitemap.ts:209) is `value.toLowerCase().replace(/[^a-z0-9]+/g, '-')...` with no Unicode normalization, so any non-ASCII letter becomes a separator. It builds `provider_review`, `service_city`, `topic_cluster` and `geo_cluster` slugs (generate-sitemap.ts ~624-633).

Contributing condition: the fit binding is computed from two different sources of truth. `dilutor-fit.ts` binds `pages_sha256` to a fresh `previewSiteDraws` redraw (`fitInput` → `pagesHash(preview.sites)`, dilutor-contract.ts:117). `predeploy-dilutor-swap.ts` hashes the on-disk `03-ia/sitemap.json` pages. Any post-draw sitemap edit makes them disagree permanently, and `--check` (which compares against the redraw) still reports OK. `network-plan.ts:863` calls `assertFitCurrent` too (not inspected whether it uses the preview or disk pages).

Whose view: agent, from reading the code and confirming the workaround removed the mismatch.

Files read: generate-sitemap.ts (slugify, slug assignment), dilutor-contract.ts (pagesHash, fitInput, assertFitCurrent), dilutor-fit.ts (runCheck, boundFitInput), predeploy-dilutor-swap.ts (main, fit binding). These are the vendored framework copies in the consumer repo.

Not inspected: the other `slugify` copies (`write-satellite-content/scripts/update-units.ts:112`, `prepare-briefs.ts:102`, `workspaces/seo/satellite-network/lib/pool-paths.ts:75`, `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:565`) and whether they disagree with each other on accented input. Would disprove: a draw path that normalizes names before calling `slugify`.

Related reports: Tamdoma/tamdoma-framework#327 (closed) fixed `display_title` from the provider name for the same "Arōe Health" page and explicitly left the slug uninspected. That is a related but different defect. Searched Tamdoma/tamdoma-framework, all states: author @me created >= 2026-10-24 (limit 30), "slugify generate-sitemap" (limit 10), "slug accent" (limit 10). No other match.

## Agent findings

- Opening map for all six seeds: `slots/map-A.md`, `slots/map-B.md`, `slots/map-merged.md`, rebuttal `slots/map-rebuttal-B.md`.
- `generate-sitemap.ts` `slugify` builds provider_review, service_city, topic_cluster, geo_cluster slugs and the new-site id. `pool-paths.ts` `geoKey` runs an identical copy over the city name and is already imported by generate-sitemap.ts and `_shared/scripts/site-draws.ts`.
- `update-units.ts` and `prepare-briefs.ts` copies build dilutor-choice unit ids from cycle and idea ids, not names. `domain-purchase-core.ts` has its own variant for domain candidates.
- Fit binds `pages_sha256` to the preview redraw (`dilutor-contract.ts` `fitInput`); `predeploy-dilutor-swap.ts` hashes the on-disk `03-ia/sitemap.json` pages; `network-plan.ts` checks against the preview. `dilutor-fit.ts` `runCheck` compares only the preview, so a disk edit passes `--check`.
- No local consumer network checkout holds a non-ASCII page title (search of /home/ivan/Work/personal/MDConsultingNY, 2026-10-26). The only known affected network is apollo-house-nyc-2026-q4, which already applied the NFKD workaround locally.
- Lens app: nothing here touches Lens.
