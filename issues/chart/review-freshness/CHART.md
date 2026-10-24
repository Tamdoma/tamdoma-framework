# Chart: review-freshness

## Destination

rendered-review-verify halts SITE_REVIEW_STALE or PEER_REVIEW_STALE whenever a review's recorded hashes no longer match the files on disk, whether the review passed or failed, and a failed review never becomes approvable.

Route: lifecycle, debate no

## Forks taken

- [Freshness and verdict](forks/freshness-verdict.md): freshness is hash-only (`fresh | missing | stale`) for passed and failed reviews; a current failed peer still halts `PEER_REVIEW_STALE` (`peer review failed`); live replay fails `review-failed` on a non-pass entry (A's pick 1a 2b 3a).

## Open forks

None.

## Fog

None.

## Off route

- Remedy text for a current failed peer: the phase lock defines no recovery; the detail stays `peer review failed` (C raised, B agreed it is undefined).

## Pending steps

None.

## Mode record

- mode 2026-10-21T15:51:41Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: on; handed all 21 open seeds: #336, #342-#356 split into 11 charts: handback-offer-withdrawn, satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; #112, #149, #232, #269, #300 recorded only in their existing charts; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:14:29Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: handover 2026-10-21T16:14:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/door-reset-2026-10-21T16:14:29Z.log: handed satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:28:50Z wA:pMT 57b81966-b3e0-4170-b293-7ba8aa383453: handover 2026-10-21T16:28:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57b81966-b3e0-4170-b293-7ba8aa383453/scratchpad/door-reset-2026-10-21T16:28:50Z.log: handed workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:53:05Z wA:pMT d17e3318-9eb3-4710-b322-957797a54a33: handover 2026-10-21T16:53:05Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d17e3318-9eb3-4710-b322-957797a54a33/scratchpad/door-reset-2026-10-21T16:53:05Z.log: handed review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:53:50Z wA:pMT 8b093802-a6c3-4c45-8e34-7de92ca2010e: continue autopilot (handover 2026-10-21T16:53:05Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS codex, C wA:pTE pi; both restarted 2026-10-21T15:54:13Z before the shared opening map
- consultant: B, C restarted 2026-10-21T16:54:06Z on entry to this chart (B session none until its first exchange)
- fork freshness-verdict: blind notes B, C, merged, rebuttals B, C collected; A's pick 1a 2b 3a; B and C agreed on 1a and 2b; dissent B on 3a (keep `review-hash-mismatch`) recorded in the fork
- route: lifecycle, debate no (A's pick: one small type change with a known caller list, local tests only); no seats block, no model-sensitive work
- split: A's pick, one issue `review-freshness` with one leaf `hash-only-freshness` sourcing #349; no grants, needs, proofs or live-run criteria
- leaf review: B (slots/leaf-review-B.md) and C (slots/leaf-review-C.md) both found the replay fixture harness cannot express a failed envelope entry without refreshing `repairs_sha256`; the leaf now owns a new `applyFixture` mutate kind (B,C)
- recorded only: seed #349 is the handed work itself (full match, A confirmed)
- handed off 2026-10-21T17:05:02Z: issues/open/review-freshness at origin/main ff9c9a8ea, `akrogon status` shows hash-only-freshness at plan.synthesis, no pause; dispatch waits for the operator's watcher
- usage: chart review-freshness - operator wait 11.2 min, operator turns 1; A=26936, C=18672, B=6495 output; outcome done

Handed off 2026-10-21
