# Deployed persona keep

## Question

Q1 What does an update run do with a deployed site's persona after the name rule or the identity text changes?
- 1a (recommended) An update keeps each snapshot-covered site's recorded persona: when the snapshot covers `01-persona/persona.json`, network-plan stages the recorded persona (after checking its cell equals the preview cell) instead of the redraw, so pool and rule edits never reach deployed personas. Fresh sites and sites without a snapshot draw as today.
- 1b Keep the byte-identical redraw and let `checkDrift` halt `PLAN_DRIFT`; the operator replans each deployed network.
- 1c Version the pools and keep old pool files for old networks.

### Carries

- satellite-plan-fit replan lock: "Frozen personas, identities and allocations stay."
- satellite-page-titles home-title lock: a snapshot-covered home keeps its recorded title.

## Findings

- Raised by B ([rebuttal](../slots/map-rebuttal-B.md) F3). Verified by A, better-than-training, read 2026-10-21: `network-plan.ts` `checkDrift` falls through to a whole-file `canonical` compare for `01-persona/persona.json` and halts `PLAN_DRIFT: file content changed`; update runs redraw affected deployed sites through `generatePersona`; `network-plan.test.ts` (the replanned-site case) relies on byte-identical redraw from unchanged pools.
- So the identity rewrite would halt every update over every network planned before it, and the name rule would halt updates on deployed sites whose names now clash.
- Open for the plan: the operator replan path must still be able to change a persona when the operator asks; the plan names how a replan differs from an update so the keep rule does not block it.

## Taken

2026-10-21, A's pick in autopilot (not an operator answer).

1a. Reason: one rule removes the whole class (any future pool or rule edit) and states the replan lock in code instead of relying on pools never changing. Rejected: 1b turns a data fix into an operator stop on every deployed network; 1c keeps dead pool copies and multiplies with every edit. Standing dissent: none recorded; B proposed the regression, C was not asked (focused check at leaf review).

2026-10-21 correction, A's pick in autopilot after [leaf review B](../slots/leaf-review-B.md) F4, F5 and [leaf review C](../slots/leaf-review-C.md) D1, D2, D3:

1. No distinct persona-changing replan path exists: the network-plan CLI takes only config, control root, artifact root and time, and a snapshot is attached only in update mode (`site-draws.ts` `previewSiteDraws`). The cited replanned-site test is an update with no snapshot (B,C). The replan path is therefore a fresh plan, which never consults a snapshot and draws as today. The leaf builds no new replan lever (A, C's first option).
2. The recorded identity ids of snapshot-covered affected sites are reserved before any fresh identity draw, so an earlier fresh site never takes a later kept site's identity; unchanged draws stay unchanged where no reserved id is hit (B F5).
3. A snapshot-covered site whose configured `business_name_override` differs from its recorded `business_name` halts naming the site; silent ignore hides operator intent and silent honouring breaks the replan lock (C D2, A agrees).
4. A recorded persona that does not parse under the current persona schema halts with a named error naming the site; today the same site already halts `PLAN_DRIFT` after its redraw, so this is no regression (C D3, A agrees).
