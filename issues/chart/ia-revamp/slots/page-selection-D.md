# Fork notes: page-selection, slot D

2026-11-15. Blind notes. No paid call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`, `I` = `/home/ivan/Work/infra/tamdoma/framework/integrations/dataforseo`. Tiers: T1 run proof, T2 inspected file or fetched page, T3 inference.

## Q1. Which services get their own page

### Pick O1a: page by default, merge only on measured overlap, volume names the owner

- Every `services/<stem>.md` is a candidate with one phrase.
- Overlap is measured on "<service> <office city> <state>" from the office coordinates. Bare terms return other cities' pages (P18-P21).
- A script compares the top 7 organic results by real URL and sorts each pair into three bands:
  - `same`: 3 or more shared, or 2 of the top 3. One page.
  - `distinct`: 0-1 shared. Two pages.
  - `review`: 2 shared. The model decides and records why.
- In a merged pair the higher-volume phrase owns the page. The other becomes a section, and its phrase joins the owner's keyword cell after ` / `, where the existing duplicate check guards it.
- Volume comes from bare terms at the office's Ads location. It names the owner and settles `review` pairs. A null ("not reported") never deletes a page alone.
- The operator's exceptions file overrides both ways.
- Cost per client: 1 volume task ($0.09) plus one SERP per service ($0.002), about $0.11 for 12 services.
- Patterns: S5. `R/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`, `keywordParts`. `R/skills/arch-create-ia/kit/contracts.md`, Keyword Ownership.

P22 under this rule: mouse and mice merge (5 of 8). Mouse and rodent control stay separate (1 of 8), so rodents does not cover mice in Buffalo.

### Rejected

- O1b Volume threshold alone. City-form volumes are 10-30 or null (P17), so it deletes real services. Pattern: prose only (`R/skills/arch-create-ia/subroutines/mapping/content-hub.md`).
- O1c Overlap on bare terms. Not local (P18-P21).
- O1d Model judges distinctness without data. Against S5.
- O1f Ahrefs (`R/skills/_shared/libraries/ahrefs-client/index.ts`, `serpOverview`). The pattern exists but cannot search from the office coordinates.

## Q2. Geo pages and location-service pages

### Pick O2a: same script, opposite default, volume first

- These pages do not exist by default. Today's trigger, "competitive markets", has no definition (`R/skills/arch-create-ia/kit/process-local.md`, PLB-3 and SAB-4).
- Geo page for a served place T (from `locations/<slug>/geo-areas.md`): compare "<primary category> T" with the office city's SERP. `same` means the office page covers T and no page is made.
- Location-service page (service S, place T): built only when "S T" has reported volume and its SERP is not `same` as T's geo page.
- Volume runs first (1000 phrases at one price), so SERP calls are paid only for phrases with reported volume.
- Every phrase is searched from the coordinates of the office that serves T.
- Cost: one more volume task per office, then $0.002 per surviving phrase.
- Patterns: `R/skills/arch-create-ia/libraries/location-page-guide.md` ("not every combination"). URL Rule `/<service>/<town>` unchanged. S2 and S3.

Unproven: whether a suburb's SERP overlaps the office city's (proof M2). If it never does, volume alone must gate geo pages.

### Rejected

- O2b Every service in every town. Doorway risk.
- O2c Keep the "Ask" steps. A fork skill cannot ask.
- O2d Page unless merged, as for services. Town SERPs differ by geography, so the page count explodes.

## Q3. Calls, step, output, check

### Pick O3a: existing `serp` plus one new volume command, counted by a script inside IA

- C1 Volume: new command `search-volume` on `keywords_data/google_ads/search_volume/live`, one task per office. One new file with the `PaidSpec` shape (`I/shared.ts`), registered in `I/index.ts` and `I/config.yaml`. None exists today.
- C2 SERP: existing `serp` command. Task `{keyword, location_coordinate: "lat,lng,radius", language_code, depth: 10, resolve_goto_urls: true}`. `resolve_goto_urls` is already an allowed field (`I/commands/serp.ts`). The `goto` token is opaque.
- C3 Step: one new subroutine in the `default` route before `mapping/plb-locations`. The model writes the candidate phrases, Bash runs `doctor` and the two commands, and the script counts.
- C4 Output: the script reads the saved answers, applies thresholds from one data YAML and writes `page-selection.json` in the deliverable directory. Pattern: `R/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `rankPagespeed`, with `data/cwv-thresholds.yaml`.
- C5 Check: inside the existing "Keyword Duplicate Check (BLOCKING, every route)" step. It refuses a `same` pair on two routes, a merged phrase missing from its owner's cell, and a page whose decision has no saved answer.
- C6 Reuse: answers cost $0 again only for identical task fields in the same `--out` directory. Wireframing can reuse them on those terms.

### Rejected

- O3b Standard queue (`task_post`, `task_get`). Real URLs at $0.0006 (P21). Polling does not exist in the integration.
- O3c Compare by breadcrumb. No new part. Truncation splits one page (P22 limits).
- O3d Paid read in the main session during `info-gathering`. The phrases do not exist yet.

## Evidence

- T1 by the door, `slots/page-selection-measurements.md`, 2026-11-15: P17-P22.
- T2 one raw answer in `serp-city/out`, read 2026-11-15: `url` is `google.com/goto?url=<token>`, breadcrumb holds host and crumbs.
- T2 DataForSEO docs, fetched 2026-11-15:
  - https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/: `resolve_goto_urls` "adds up to 40 seconds to the turnaround time".
  - https://docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/: 1000 keywords at one price, 12 requests per minute.
- T2 Keyword Insights docs, undated, fetched 2026-11-15, https://docs.keywordinsights.ai/learning-center/the-features/keyword-clustering/: default 40% overlap, top 7 compared because Google no longer shows 10 links. "Selecting the correct location is essential".
- T2 Ahrefs, Joshua Hardwick, 2023-10-31, https://ahrefs.com/blog/keyword-clustering/: "high = cluster, low = don't, middle = take your best guess". No numeric cutoff.
- T2 Whitespark, Darren Shaw, 2025-11-06, https://whitespark.ca/local-search-ranking-factors/: local organic factor 1 "Dedicated Page for Each Service", factor 2 geographic keyword relevance.
- T2 Google spam policies, fetched 2026-11-15, https://developers.google.com/search/docs/essentials/spam-policies: doorway example "pages targeted at specific regions or cities that funnel users to one page".
- T2 `I/shared.ts`, `fingerprintTask` and `runPaidBatch`: reuse is per `--out`. `tag` is in the fingerprint. The cap cannot stop the first request.
- T3 The band numbers: one city, one day.

## Proofs to run

- M1 `serp`, 2 tasks, `resolve_goto_urls: true`, office coordinates, $0.004. Proves real URLs on the existing command and the added seconds. A failure makes O3b the fallback.
- M2 `serp`, 3 tasks: "pest control buffalo ny" and two served suburbs, $0.006. Decides whether the geo test prunes.
- M3 Volume, 1 task of "<service> <suburb> ny" phrases, $0.09. Shows whether any town phrase reports volume.

## Pitfalls

- PF1 Directories give each query its own URL, so overlap runs low (rodent exterminator and rodent control share 2 of 8). Removed by the `review` band going to the model.
- PF2 Time. Tasks run one at a time and M1 may add 40 seconds each. Measure M1 first.
- PF3 Changing `tag`, depth or `--out` pays again. One task builder removes it.
- PF4 A one-task batch ignores `--max-cost`. Not removed here.
- PF5 Editing `arch-create-ia/SKILL.md` triggers a paid re-record of the `keyword-intent` fixture (`R/hooks/tests/fixtures/keyword-intent/README.md`).

## Questions the fork does not ask

- Q-a Which office decides service pages for a multi-office client?
- Q-b Where does the spend cap for an IA run come from? No skill passes `--max-cost` today (N3).
- Q-c Which directory holds SERP answers so wireframing reuses them?
- Q-d Does the county rule for service-area businesses (`R/skills/arch-create-ia/libraries/geo-hierarchy-guide.md`) stay, or does overlap pick the level?
- Q-e Is a decision frozen after the first run, or re-measured on rebuild?
