# Chart: spaced-path-output

## Destination

From a checkout whose path or ignored file names contain spaces, prepare-rendered-review prints each full handoff path and hooks:verify passes its checkout guard.

Route: lifecycle, debate no

## Forks taken

- [Spaced path readers](forks/spaced-path-readers.md): batch-lane prints the path alone and every reader takes the whole line; one shared NUL porcelain parser serves both guard readers; git failure in the ignored snapshot throws (A's pick 1c 2b 3b 4a).

## Open forks

None.

## Fog

None.

## Off route

- `gate-repairs.ts` `WRITTEN <path> <unit-count>`: a different producer with no report and no inspected reader failure (C raised).
- Hook readers `git-ops.ts` `parsePorcelainPath` and `step-baseline.ts` `parsePorcelainLine` run porcelain without `-z` and unquote with `JSON.parse`: spaces and tabs decode, git's octal escapes for non-ASCII names do not (C, leaf review). Not reported and outside this destination.
- Newline or non-UTF8 bytes in paths: line output and utf8 decoding cannot carry them; outside the destination (B,C).

## Pending steps

None.

## Mode record

- mode 2026-10-21T15:51:41Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: on; handed all 21 open seeds: #336, #342-#356 split into 11 charts: handback-offer-withdrawn, satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; #112, #149, #232, #269, #300 recorded only in their existing charts; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:14:29Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: handover 2026-10-21T16:14:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/door-reset-2026-10-21T16:14:29Z.log: handed satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:28:50Z wA:pMT 57b81966-b3e0-4170-b293-7ba8aa383453: handover 2026-10-21T16:28:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57b81966-b3e0-4170-b293-7ba8aa383453/scratchpad/door-reset-2026-10-21T16:28:50Z.log: handed workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:53:05Z wA:pMT d17e3318-9eb3-4710-b322-957797a54a33: handover 2026-10-21T16:53:05Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d17e3318-9eb3-4710-b322-957797a54a33/scratchpad/door-reset-2026-10-21T16:53:05Z.log: handed review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:05:39Z wA:pMT 8b093802-a6c3-4c45-8e34-7de92ca2010e: handover 2026-10-21T17:05:39Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8b093802-a6c3-4c45-8e34-7de92ca2010e/scratchpad/door-reset-2026-10-21T17:05:39Z.log: handed spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:06:42Z wA:pMT 82c4793c-7d7e-4a5c-9504-b5c9062e31d4: continue autopilot (handover 2026-10-21T17:05:39Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS codex, C wA:pTE pi; both restarted 2026-10-21T15:54:13Z before the shared opening map
- consultant: B, C restarted 2026-10-21T17:06:58Z on entry to this chart (B session none until its first exchange)
- fork spaced-path-readers: blind notes B, C, merged, rebuttals B, C collected; A's pick 1c 2b 3b 4a; B and C converged in rebuttal, no standing dissent
- leaf review: B (slots/leaf-review-B.md) and C (slots/leaf-review-C.md): repair's disposition lines and earlier-round handoffs narrowed criteria 1 and 2 (B,C); rename criterion uses a `!! `-prefixed source name so a lost source-field consume fails (B,C); typecheck coverage scoped, fixture capture scripts grep-only (C)
- recorded only: seed #357 (blueprint field mismatch) pulled at the pre-review check, no match with this work
- route: lifecycle, debate no (A's pick: two small local fixes, fork settled with no dissent); no seats block, no model-sensitive work
- split: A's pick, one issue `spaced-path-output` with parallel leaves `handoff-path-lines` and `ignored-path-reader`, both sourcing #345 and #356; no grants, needs, retained fixtures or live-run criteria; one recorded local proof (git status -z, git 2.56.0)
- handed off 2026-10-21T17:23:18Z: issues/open/spaced-path-output at origin/main fe67110ec, `akrogon status` shows both leaves at plan.synthesis, no pause; dispatch waits for the operator's watcher
- usage: chart spaced-path-output - operator wait 16.5 min, operator turns 1; A=37784, C=29396, B=8510 output; outcome done

Handed off 2026-10-21
