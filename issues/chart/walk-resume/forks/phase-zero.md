# Phase zero

## Question
Q1: How does a fresh walk get past phase 0 project-init?
- Delete phase 0 from all four blueprints, since entry already ran its commands (C, and B when setup is already done).
- Keep it and complete it at entry with a real dispatch record (A, 2026-10-15).

Q2: What stops a blueprint from shipping another phase that nothing can close?
- One check over every blueprint that refuses a `skill: manual` phase with `checkpoint: false` unless something named closes it.
- No check. Fix the four blueprints only.

### Carries
- [phase-reconcile](phase-reconcile.md): deleting shifts every index by one, so walks in progress need the reconcile first or together (C).
- Consumers parked at project-init need explicit handling (B).
- `.claude/workflow/orchestrator/workspace-activation.md:59`: "A dedicated activator creates or reuses workspace runtime state from resolved blueprint metadata. `project-init` is not the activator for curated workspaces."

## Findings
Re-grounded at `e5c0d452d`, 2026-10-17 (door Explore, A checked the lines a decision depends on):
- project-init is phase 0 with `skill: manual` and `checkpoint: false` in advertising-landing-page, ecommerce-website, local-business-website and national-brand-website. Only advertising-landing-page and local-business-website set `actor: system`, which corrects the 2026-10-15 "all four" line.
- Nothing closes it: posttool matches a phase only when its skill matches (`posttool-core.ts:126-141`), manual checkpoints arm only with `checkpoint: true` (`hook-state-checkpoint.ts:217`), and advance-phase refuses "this phase advances from its completion" when no record completed (`advance-phase.ts:764`) (B,C, cites re-located).
- Phase 0 prose asks the operator to run commands that already ran before entry (C).
- Same shape elsewhere (A): `skill: manual` with `checkpoint: false` is also fixture-extension-proof `fixture-setup` (phase 0 of 2), data-led-pr-campaign `pr-final-review` (last phase), technical-seo-fix `consumption-finalize` (last phase), and `seo-audit-call` mid-walk in ecommerce, local-business and national-brand (`invokes_blueprint: seo/technical-seo-audit`). How an invoked blueprint or a walk's last phase closes was not checked.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Q1: keep project-init and set `checkpoint: true` in the four blueprints, so it closes on the operator's approval (A, B conceded R1). Entry arms a manual checkpoint (`hook-state-checkpoint.ts:839`) and approval advances without a dispatch (`:356`, `:390`). Phase 0 prose drops only commands proven to run before entry, and its business-input setup stays (B's E9).
   Rejected: deleting the phase (index shift, setup move, parked-walk migration) and a nominal dispatch record (A,B).
2. Q2: one blueprint check that every `skill: manual` phase has `checkpoint: true`, so every manual phase has one close path. It also flips `fixture-setup`, `pr-final-review`, `consumption-finalize` and the three `seo-audit-call` phases (A).
   1. Each kind is proven, not assumed from the flag: fresh entry, a terminal phase finishing the walk, and a cross-workspace call where the parent presents the caller's approval only after the callee's final step commit, plus the runbook's decline and abort paths (B R3, `blueprint-call.md` Drive and Abort rules).
   2. Walks already parked at project-init are repaired by the [phase-reconcile](phase-reconcile.md) operation, which arms the missing gate (B R2).
   Rejected: no check, because the next blueprint would ship the same trap. Rejected: a position or prose allowlist (B).
