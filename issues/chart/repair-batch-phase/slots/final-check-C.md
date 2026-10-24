# Final-shape check: repair-skill-admission (slot C)

One disagreement remains. The rest of the correction resolves LR1-LR4 as written: criterion 6 is replaced with a discriminating pending-checkpoint scenario, the named-phase-first lookup makes the checkpoint site reachable, the formatter is owned at the declaration guard, and the route helper covers the posttool consumer I named.

## FC1 The drafter still stamps the gate phase's route onto a repair handoff, reintroducing LR2 through the explicit-route door

The correction lists every phase-route reader that must use the new helper: `resolveRouteEntries`, `resolveDispatchRoute`, `context-build.ts` phase route resolution, and the schema route contract check. It misses `.claude/hooks/infrastructure/handoff-resolver.ts:1098-1099`:

```ts
if (draftHandoff.route === undefined && parsedPhase?.route) {
  draftHandoff.route = parsedPhase.route;
}
```

This runs after `resolveExplicitPhaseIdentity` admits the repair skill (the same file the leaf already owns for the predicate). A drafted repair handoff for `content-verify` / `write-satellite-batch` (criterion 5's shape) therefore leaves the drafter carrying `route: 'verify'`, the gate skill's route, as an explicit handoff route.

That undoes the route correction for any drafted repair handoff, because every corrected reader treats an explicit `route` as winning over the helper: `resolveRouteEntries` prefers the override (`.claude/hooks/infrastructure/subroutine-registry.ts:160`, `routeOverride ?? phase?.route`), and `resolveDispatchRoute` returns the override before consulting the phase route (`.claude/hooks/posttool/skill-completion.ts:1210-1212`). Criterion 7 then classifies the dispatch as "with an explicit `route` that route is used", so all criteria pass while a drafted repair completion is still judged under the gate's route in verification-gate binding, the exact LR2 effect.

Fix shape: `handoff-resolver.ts:1098-1099` reads the phase route through the same helper (stamp only when the drafted skill is the phase's own skill), and criterion 5 or 7 should observe that a drafted repair handoff carries no `route` field. The `batch-lane.ts repair` lane does not pass through the drafter, so this does not affect criterion 1; it affects only the drafting path the leaf itself brings into scope.

Most important point: FC1 is the only remaining breakage I can cite. With the drafter's route stamp on the helper, the corrected shape resolves my review without breaking anything else I inspected.
