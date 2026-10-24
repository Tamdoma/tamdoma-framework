# Design: same-package-call-refusal

## Binding decisions, verbatim

### Same-workspace call handling (issues/chart/seo-fix-call/forks/same-workspace-call.md)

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

### Chart Off route (issues/chart/seo-fix-call/CHART.md), carried as exclusions

- Code fixes from `technical-seo-fix` go live only on a manual push, because no phase deploys after `apply-approved-fixes`. This leaf adds no deploy step and does not change that.
- Consumer walks parked at `seo-fix-call` when this change syncs into a consumer repo: the saved phase name no longer exists and reconcile refuses loudly. That is a consumer-repo operator step. This leaf adds no migration for it.
- Real same-workspace call/return and inlining the fix phases are rejected (see the fork above). This leaf adds no hook-state code.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is blueprint text, one protocol paragraph and one check. Criterion 1 is proven by `contracts:verify`, which the repo's `checks` already run (`framework:verify:cheap`), plus the existing phase-order readers. (B,C) Criterion 2 is proven in the call-reference suite's own synthetic-workspace style: a same-package blueprint call and a same-package extension call each fail with the new reason, a cross-package call passes, and the shipped tree passes. The deliberate break is the shipped builders before this change, which the new check refuses (`seo-fix-call` is same-package). Criterion 3 is proven by the existing manual-phase-close cases, which already span the three builders: C5 approval after the audit (`ecommerce-website`), C6 abort (`local-business-website`) and C6 decline (`national-brand-website`). Each now expects the tuple at `url-indexing` and no armed checkpoint gate, because `armManualCheckpointGateForPhase` in `hook-state-checkpoint.ts` arms on entry only for manual checkpoint phases and `url-indexing` is a `dev-index-urls` worker phase. The expectation change carries the reason "seo-fix-call removed". (A,B,C) Criterion 4 is a text check where an existing runbook-text case already reads `blueprint-call.md` (C6 runbook). No browser, live call, model run or deployment is needed, and no machinery is built. Tests that pin the builders' checkpoint list change their expectation in the same diff. No test keeps a hand-copied list where it can read the parsed blueprint instead.

## Leaf architecture

Owned surfaces:

- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`:
  - Front matter phase list: the `seo-fix-call` phase is removed, so `url-indexing` follows `seo-audit-call`.
  - Phase tables (local-business, national-brand phase rows; ecommerce row 6e): the `seo-fix-call` row is removed, and later rows are renumbered only where the table numbers them.
  - Contract rows: remove the `seo-fix-call` return gate (PCC-LBW-914, PCC-ECOM-036, PCC-NBW-036) and re-point the fix-to-indexing handoff (PCC-LBW-915, PCC-ECOM-037, PCC-NBW-037) to `seo-audit-call` → `url-indexing`. The offer-to-indexing decline rows (PCC-LBW-916, PCC-ECOM-038, PCC-NBW-038) and the offer-to-audit-call rows stay. Open for the plan: whether `contracts:verify` requires a re-pointed row to keep its id or take a new one.
  - SEO tail prose ("Accept path evidence from `seo-fix-call`", "Both terminal handoff paths reach `url-indexing`") and the User Checkpoints list ("After `seo-fix-call`" item) are rewritten for the shorter path.
  - The `url-indexing` checkpoint presentation gains the decision-4 text.
- `.claude/workflow/orchestrator/blueprint-call.md`: one rule stating that a callee whose package equals the caller's package is not a call and runs as its own walk after the caller completes, and that the call-reference check refuses it.
- `.claude/hooks/tests/blueprint-call-refs.test.ts`: `collectBlueprintCallRefErrors` gains a `same_package` reason, raised when a call phase's resolved target has the same `workspace_package` as the blueprint being checked. The loop reads each blueprint's phases through the exported `parseAllSelectablePhases` in `phase-actor.ts` instead of `parseBlueprintPhases`. That function composes every extension the blueprint offers through its `extension_points`, so an extension-inserted call phase is checked against the package of each blueprint offering it, and those phases also get the existing `bad_pattern`, `parallel_mix`, `non_manual`, `not_found` and `nested_call` checks. No `phase-actor.ts` change is needed. An `unavailable` result is reported as `parse_failed`. (A,C)
- `.claude/hooks/tests/manual-phase-close.test.ts`: C5, C6 abort and C6 decline expect the tuple at `url-indexing` where they expected `seo-fix-call`, and expect no armed checkpoint gate where they expected a gate at `seo-fix-call`. Test titles change to match. (A,B,C)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`: drop `seo-fix-call` from the three builders' checkpoint lists.

Consumers of the changed state:

- Phase-order readers (`parseBlueprintPhases`, `composeEffectivePhases` in `phase-actor.ts`) read the shorter list with no code change.
- `reconcileChecked` in `hook-state-checkpoint.ts` refuses a saved phase that no longer exists. This is the intended loud refusal for parked consumer walks (Off route). This leaf does not change it.
- `extensions/journey-strategy-buildout/extension.yaml` calls `strategy/journey-strategy-audit` from the `website` builders. It is cross-package and must keep passing.
- `website/technical-seo-fix` and the `seo/technical-seo-audit` call are unchanged.

Exclusions: no hook-state, `enter-blueprint.ts` or `hook-state-checkpoint.ts` change, no change to `technical-seo-fix`, `dev-index-urls` or any deploy skill, and no edit under `.spec/`.
