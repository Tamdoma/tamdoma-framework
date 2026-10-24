# Chart: workers-go-live

## Destination

Bring-up completes when one sitemap root redirects to the other, and go-live on a remotely built site verifies its served CSP and records completed_at, live_commit_sha and evidence, with every missing precondition shown before the domain is attached.

Route: lifecycle, debate no

## Forks taken

- [Sitemap alias](forks/sitemap-alias.md): manual redirect for every sitemap fetch; a root redirecting (301/302/303/307/308) to exactly the other root, which answers 200, is one served sitemap; evidence unchanged (A's pick 1a 2a).
- [Go-live preconditions](forks/go-live-preconditions.md): dry runs halt on missing smoke; EmDash expected CSP from committed `src/emdash/csp-policy.json`; local-input halts move before the first mutation; `live_commit_sha` from the built commit once readiness passes (A's pick 1a 2a 3a).

## Open forks

None.

## Fog

None.

## Off route

- S7 shape: an EmDash Worker serving `sitemapindex` at `/sitemap.xml` is classified `flat` and halts `SITEMAP_MALFORMED`; separate defect, not in either report (B,C).
- Join-mode go-live (`runJoinGoLive`): separate offer-hub path, not in either report (C).
- An age bound on config-sync smoke: no code or report defines one (B,C).
- Restoring DNS on post-attach CSP halts: recreating old records over an attached Worker is not a rollback (B).
- Moving see-beyond to the framework's EmDash CSP shape (enforcing header, `src/emdash/csp-policy.json`): consumer work in MDConsultingNY/see-beyond.

## Pending steps

None.

## Mode record

- mode 2026-10-21T15:51:41Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: on; handed all 21 open seeds: #336, #342-#356 split into 11 charts: handback-offer-withdrawn, satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; #112, #149, #232, #269, #300 recorded only in their existing charts; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:14:29Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: handover 2026-10-21T16:14:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/door-reset-2026-10-21T16:14:29Z.log: handed satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:28:50Z wA:pMT 57b81966-b3e0-4170-b293-7ba8aa383453: handover 2026-10-21T16:28:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57b81966-b3e0-4170-b293-7ba8aa383453/scratchpad/door-reset-2026-10-21T16:28:50Z.log: handed workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:29:28Z wA:pMT d17e3318-9eb3-4710-b322-957797a54a33: continue autopilot (handover 2026-10-21T16:28:50Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS codex, C wA:pTE pi; both restarted 2026-10-21T15:54:13Z before the shared opening map
- consultant: B, C restarted 2026-10-21T16:32:51Z on entry to this chart (B session none until its first exchange)
- fork go-live-preconditions: blind notes B, C, merged, rebuttals B, C collected; A's pick 1a 2a 3a; B withdrew 3c; dissent B (identity-carry decision, live EmDash proof) recorded in the fork
- fork sitemap-alias: blind notes B, C, merged, rebuttals B, C collected; A's pick 1a 2a; B, C accepted all five redirect statuses; dissent B (chunk follow, disposable Worker proof) recorded in the fork
- friction: A truncated a `budget` outcome line and recovered B's codex boundary from its rollout; a wrong redirect path once aborted a prompt before it was sent
- route: lifecycle, debate no (A's pick: two small code fixes in one file with local tests, no live run); no seats block, no model-sensitive work
- split: A's pick, one issue `workers-go-live` with parallel leaves `sitemap-root-alias` and `go-live-preflight`, both sourcing #351 and #352; no dependency between them; no grants, no live-run criteria
- leaf review: B (slots/leaf-review-B.md) F1 transport failures keep `SITEMAP_FETCH_FAILED`; F2 a failed rerun's `completed_at` rule; F3 inner-helper failure context and static records without a build UUID. C (slots/leaf-review-C.md) shared test harness changes in-leaf; EmDash preflight checks keep the `config_declared` condition. All applied with tags. A's pick on F2: preserve an earlier `completed_at` on failure, since removing it would flip a live hub to create mode (deploy-core.ts:1962, hub-check.ts:129)
- recorded only: Tamdoma/tamdoma-framework#357 (design-variant-batch) seed is outside the handed list
- handed off 2026-10-21T16:52:45Z: issues/open/workers-go-live at origin/main ff9c9a8ea, `akrogon status` shows both leaves at plan.synthesis, no pause; dispatch waits for the operator's watcher
- usage: chart workers-go-live - operator wait 23.1 min, operator turns 1; A=70369, C=32003, B=10012 output; outcome done

Handed off 2026-10-21
