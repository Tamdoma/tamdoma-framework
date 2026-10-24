# Chart: seo-fix-call

## Destination

A blueprint call whose callee shares the caller's workspace package runs the callee and returns the caller to its call phase, or the call protocol states how a same-workspace callee is handled, so `seo-fix-call` can run without losing the caller's progress.

Route: lifecycle (debate no)

## Forks taken

- [Same-workspace call handling](forks/same-workspace-call.md): 1b (A's pick): drop same-workspace calls. `seo-fix-call` leaves the three builders, `url-indexing` follows `seo-audit-call`, the protocol says a same-package callee runs as its own walk after the caller, and the call check refuses same-package targets (blueprint and extension-inserted call phases).

## Open forks

None.

## Fog

None.

## Off route

- Code fixes from `technical-seo-fix` go live only on a manual push, because no phase deploys after `apply-approved-fixes`. This holds under every route and is outside this destination. Recorded only, since autopilot imports nothing new.
- Consumer walks parked at `seo-fix-call` when this change syncs into a consumer repo: the saved phase name no longer exists, and reconcile refuses loudly. The operator answers or skips that phase's gate before syncing. It is a consumer-repo step, not leaf work.
- Real same-workspace call/return (park and restore the workspace orchestrator state set) and inlining the fix phases were rejected in the fork. See its Taken.

## Pending steps

None.

## Mode record

- mode 2026-10-21T12:29:40Z wA:pMT 7558c1d7-ccf5-4890-8142-caad6f16ad82: handover 2026-10-21T12:29:40Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7558c1d7-ccf5-4890-8142-caad6f16ad82/scratchpad/door-reset-2026-10-21T12:29:40Z.log: handed denied-dispatch-scan, spider-triage-rows, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T12:30:44Z wA:pMT 9924d1f6-a2d5-445a-be46-93060f8eb39b: continue autopilot (handover 2026-10-21T12:29:40Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session 9924d1f6) restarted B and C at entry 2026-10-21T12:30Z, both `restarted`. Both returned the opening map, the map rebuttal, the fork notes and the fork rebuttal (`done`, signal proven).
- recorded only: destination check 2026-10-21 `akrogon pull` ok (28 open issues). Seed #332 is this chart's own full match (A confirmed). No other seed matches the scope, and no other chart or leaf holds #332.
- pick against recommendation: none. The fork pick 1b reverses the June operator decision (commit e9beae750, §7 Fallback) on new evidence: its restore was never proven and is now refused, and no deploy follows the fixes. B dissents (1a).
- split (A's pick): one issue `seo-fix-call` with one leaf `same-package-call-refusal`, sourcing Tamdoma/tamdoma-framework#332. The builder change and the refusal must land together, because the refusal fails on the shipped builders until `seo-fix-call` is gone. Needs sheet: none (no keys, files, accounts or outside calls).
- recorded only: no phase deploys code fixes after `apply-approved-fixes` (see Off route).
- consultant: leaf review returned by B (`slots/leaf-review-B.md`) and C (`slots/leaf-review-C.md`), both `done`, signal proven. Taken: criterion 1 states the outcome only (B,C); criterion 3 is builder-neutral and expects no gate armed at `url-indexing` (A,B,C); the check reads `parseAllSelectablePhases` so extension call phases need no `phase-actor.ts` change (A,C).
- handoff review (A's answer): approve. Tree `issues/open/seo-fix-call/same-package-call-refusal`, repo framework, grants none, no paid launches, no seats block, no live-run criterion, route lifecycle debate no. Destination check 2026-10-21 `akrogon pull` ok (28 open issues), only seed #332 matches. Preflight exit 0, presence gaps [], `akrogon status` shows the leaf at plan.synthesis.
- handed off: same-package-call-refusal
- usage: chart seo-fix-call - operator wait 24.2 min, operator turns 1; A=62359, C=38289, B=13956 output (outcome done)

Handed off 2026-10-21
