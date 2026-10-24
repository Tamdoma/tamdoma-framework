# Chart: focus-order-identity

## Destination

The rendered-review focus-order capture continues past different elements that share tag, id and text, and stops only when focus returns to an element already visited or at its stated bound.

Route: lifecycle (debate no)

## Forks taken

- [focus-walk-identity](forks/focus-walk-identity.md): page-held WeakSet identity with setup and cleanup evals; 20-press bound unchanged; a back-to-back repeat is skipped, an earlier element stops the walk (A's pick)

## Open forks

None.

## Fog

None.

## Off route

- The 20-Tab-press bound and a "hit the cap" field: #355 is a false cycle; a field would change `MeasuredPage`, `review-variants.mjs` and both review subroutines (A,B,C).
- The `document.body` entry Chromium focuses after the last control: recorded as at main; dropping it changes evidence content outside #355 (B; C would drop it).
- Descent into open shadow roots and same-origin frames to record inner controls: a separate traversal contract (B,C).
- `captureMenuOpen`'s own 40-press walk: it checks a selector, not an identity key, and is unaffected (B).

## Pending steps

None.

## Mode record

- mode 2026-10-21T15:51:41Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: on; handed all 21 open seeds: #336, #342-#356 split into 11 charts: handback-offer-withdrawn, satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; #112, #149, #232, #269, #300 recorded only in their existing charts; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:14:29Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: handover 2026-10-21T16:14:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/door-reset-2026-10-21T16:14:29Z.log: handed satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:28:50Z wA:pMT 57b81966-b3e0-4170-b293-7ba8aa383453: handover 2026-10-21T16:28:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57b81966-b3e0-4170-b293-7ba8aa383453/scratchpad/door-reset-2026-10-21T16:28:50Z.log: handed workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:53:05Z wA:pMT d17e3318-9eb3-4710-b322-957797a54a33: handover 2026-10-21T16:53:05Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d17e3318-9eb3-4710-b322-957797a54a33/scratchpad/door-reset-2026-10-21T16:53:05Z.log: handed review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:05:39Z wA:pMT 8b093802-a6c3-4c45-8e34-7de92ca2010e: handover 2026-10-21T17:05:39Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8b093802-a6c3-4c45-8e34-7de92ca2010e/scratchpad/door-reset-2026-10-21T17:05:39Z.log: handed spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:23:30Z wA:pMT 82c4793c-7d7e-4a5c-9504-b5c9062e31d4: handover 2026-10-21T17:23:30Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/82c4793c-7d7e-4a5c-9504-b5c9062e31d4/scratchpad/door-reset-2026-10-21T17:23:30Z.log: handed focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:24:13Z wA:pMT 0795feab-e752-48f8-b5e5-6cce05c17737: continue autopilot (handover 2026-10-21T17:23:30Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS codex, C wA:pTE pi; both restarted 2026-10-21T15:54:13Z before the shared opening map
- consultant: B, C restarted 2026-10-21T17:24:33Z on entry to this chart (B session none until its first exchange)
- fork focus-walk-identity: blind notes B, C, merged, rebuttals B, C collected; A's pick 1a 2a 3a; standing dissent B on Q3
- pick against recommendation: none; Q3 follows C's probe over B's stop
- leaf review: B (slots/leaf-review-B.md) and C (slots/leaf-review-C.md): design states why the proof drives page-measure's own blepsis walk rather than a Playwright flow (A,B); C no disagreement
- route: lifecycle, debate no (A's pick: one small function fix); no seats block, no model-sensitive work
- split: A's pick, one issue `focus-order-identity` with leaf `focus-walk-identity`, sourcing #355; no grants, needs, retained fixtures or live-run criteria; one recorded local proof (blepsis eval and press_key, fe67110ec, blepsis 39a9b86a)
- friction: the leaf review exchange ran before the handoff review was written; the drafts stayed in the scratchpad until the review's approval
- handed off 2026-10-21T17:39:38Z: issues/open/focus-order-identity at origin/main fe67110ec, `akrogon status` shows focus-walk-identity at plan.synthesis, no pause; dispatch waits for the operator's watcher
- usage: chart focus-order-identity - operator wait 15.4 min, operator turns 1; A=36409, C=27802, B=6598 output; outcome done

Handed off 2026-10-21
