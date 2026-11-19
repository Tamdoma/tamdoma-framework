# Multi-office home on one office landing (#704)

## Question

Q1. How does check-page-plan accept `home` plus one `city/*` on `/` on a multi-office site, and what decides when that is right?
Q2. What happens to Buffalo's 12 service routes that hold `service/<s>` + `city/buffalo/<s>`?

### Carries

Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-704.md. Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-696.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/main-keyword.md. Signposts 3a, 7a.

## Findings

- Research (tier: code, 2026-11-19): `sharingAllowed` sees only page keys, and accepts home + one city only when the site has one city page (`arch-create-ia/scripts/ia-plan.ts:365-368`). The business-info responses carry the GBP website (`url`: Buffalo office `https://buffaloexterminators.com/`, Sanborn and Niagara Falls `/locations/<office>/`, `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-*.json`), kept as `raw.website` by `build-gbp-profiles.ts:127`.
- B (map F3), A verified: the Buffalo IA Decisions put each Buffalo service page on `/<service>` (operator client-spec review 2026-11-18), so 12 routes stay MERGE_REFUSED after the lock lands.
- D rebuttal: merging `service/<s>` with `city/buffalo/<s>` puts two locked keywords on one URL (#696: `/<service>` = main + region, office service page = main + city).
- C rebuttal: gate the accept on GBP website path `/` or a Decisions line.
- Notes: slots/map-merged.md K5, LF2; slots/map-rebuttal-{B,C,D}.md.

## Taken

A's pick under full autopilot, 2026-11-19 (seed decision #704; signposts 3a; operator values: simplicity). Proposed final shape, pending the peers' check.

1. `sharingAllowed` receives the entry. On route `/` with role `gbp_landing_page`, it accepts `home` + exactly one `city/*` at any office count. Everything else is unchanged: home + two cities, or home + city off `/`, stay MERGE_REFUSED.
2. `contracts.md`: `/` holds one office's landing only when that office's live landing URL is `/` or an operator record says so, and the IA names that office and source under Handoff Notes Decisions. This is the model's planning rule from the lock, with no script gate (signposts 3a). The route's keyword is the landing cell (homepage term + city, main-keyword.md point 4).
3. Buffalo's service-route merges are out of scope. Extending the accept would clash with the #696 lock (two keywords on one URL). This is recorded under seed-decision-704.md Findings for the operator.

Rejected: a check on the GBP website path (C; buildable from `raw.website`, but it is a new gate the lock does not name, and the lock's "or the operator records" branch would still need prose). Standing dissent: C.
