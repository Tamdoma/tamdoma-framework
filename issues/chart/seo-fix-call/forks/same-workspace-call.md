# Same-workspace call handling

## Question

### Q1

`local-business-website`, `ecommerce-website` and `national-brand-website` each run `seo-audit-call` (cross-workspace, `seo/technical-seo-audit`, works) and then `seo-fix-call` (same workspace, `website/technical-seo-fix`, cannot return). Which route should the framework take?

- (a) Build a checked same-workspace call/return: a new hook-state primitive parks the caller's whole orchestrator state set and restores it on return or abort, plus the protocol words.
- (b) Drop same-workspace calls. Remove `seo-fix-call` from the three builders, so `url-indexing` follows `seo-audit-call`. `blueprint-call.md` states that a callee in the caller's own package is not a call: it runs as its own walk after the caller completes. The call-reference check refuses a same-package target.
- (c) Refuse same-workspace calls and inline technical-seo-fix's five phases (with their contracts, `redirect-continuity` attachment and EmDash branch) into the three builders.

### Carries

- Locks: none on this chart. Destination repo framework. Leaves never edit `issues/`.
- Related: `slots/map-merged.md` (opening map, agreed facts and slot differences).
- History, inspected 2026-10-21: the June design `git show e9beae750:issues/open/switch-workspace-blueprint/planning/plan.md` wanted a same-workspace call with mid-walk return (Scope, Decision §3 and §6). It rejected "run the fix as a later walk" (§7 Fallback). It also pinned "no changes to hook-state.ts advancement paths or any hook enforcement code" (Non-Goals) and planned a hand-written tuple restore. That restore was never proven, and the September tuple guard (afe70c7c6) refuses it. No operator correction exists on this chart.

## Findings

Merged notes: [slots/same-workspace-call-merged.md](../slots/same-workspace-call-merged.md). Blind notes: [A](../slots/same-workspace-call-A.md), [B](../slots/same-workspace-call-B.md), [C](../slots/same-workspace-call-C.md). Rebuttals: [B](../slots/same-workspace-call-rebuttal-B.md), [C](../slots/same-workspace-call-rebuttal-C.md). Opening map: [slots/map-merged.md](../slots/map-merged.md).

- Research, better-than-training, read 2026-10-21: the June design (`git show e9beae750:issues/open/switch-workspace-blueprint/planning/plan.md`, Non-Goals and Decision §3) planned a hand-written tuple restore with no hook code. That restore was never proven, and `afe70c7c6` refuses it. (A,B,C)
- A real same-workspace return needs a new hook-state primitive. `mutateHookStateStrict` persists its read object after the callback. The state set is four files, and `.hook-state.json.bak` recovery can resurrect the other side. `step_commits` must be unioned and the callee archived. Torn swaps need recovery. (`hook-state-core.ts`, `step-commit.ts`, `hook-state-tracking.ts`) (B,C)
- No phase redeploys after `apply-approved-fixes`. `technical-seo-fix.md` has no deploy phase, `apply-change.md` edits locally, `step-commit.ts` commits without push, and deploys run from Workers Builds on push. `url-indexing` submits the live sitemap URL list (`dev-index-urls/SKILL.md`), so the in-build order benefits only the URL list. (A,C) The exception is EmDash content fixes, which publish through the content API (`dev-build-emdash/scripts/run-content-fix-apply.ts`, `content-update.ts`). (B)
- Inlining (c) cannot re-offer `redirect-continuity` without double insertion (`phase-actor.ts` effective-phase composition). (C)
- The call-reference check (`hooks/tests/blueprint-call-refs.test.ts`) does not enumerate extension-inserted call phases. (B,C)
- Practitioner, Camunda call activities (https://docs.camunda.io/docs/components/modeler/bpmn/call-activities/) and Temporal child workflows (https://docs.temporal.io/child-workflows), read 2026-10-21: a called process is a separate execution instance with its own state. The same-workspace call violates that. Engines solve it with separate instances, which here costs either the state primitive or no call. (B,C)

## Taken

A's pick under autopilot, 2026-10-21: **1b, drop same-workspace calls.**

- Reason: it removes the bug class with no state code. The only gain of mid-build return is that `url-indexing` follows the fixes, and that gain is limited to the submitted URL list, because nothing redeploys code fixes before indexing. Simplicity, removing over adding, speed and price all favour removal.
- Binding decisions:
  1. Remove the `seo-fix-call` phase from `local-business-website`, `ecommerce-website` and `national-brand-website`. `url-indexing` follows `seo-audit-call`. The `seo-fix-call` return-gate and indexing-handoff contract rows go, and the audit path reaches `url-indexing` through a re-pointed handoff contract. The decline path from `seo-audit-offer` stays.
  2. `blueprint-call.md` states that a callee whose package equals the caller's package is not a call. It runs as its own walk after the caller completes.
  3. The call-reference check refuses a same-package target, for blueprint phases and for extension-inserted call phases, checked against the package of each blueprint offering the extension.
  4. In each builder, the `url-indexing` checkpoint presentation says: when the audit ran, start `website/technical-seo-fix` next, and after its fixes are live, resubmit changed URLs through `dev-index-urls` Direct Mode.
  5. `technical-seo-fix` is unchanged and stays standalone.
- Rejected: 1a, a real call with whole-state park and restore. It is a permanent tax in hook-state code for one callee, and it breaks June's own no-hook-code pin. 1c, inlining. It creates four drifting copies and double-inserts `redirect-continuity`. The package move and per-call orchestrator directory are rejected in the opening map.
- Standing dissent: B holds 1a. B says the in-build fix review before indexing is real behavior, and EmDash content fixes publish live before return. C moved from 1c to 1b on condition of decision 4.
- This reverses the June operator decision that rejected the later-walk fallback (§7). The reversal rests on evidence June lacked: its restore was never proven and is now refused, and no deploy follows the fixes.
