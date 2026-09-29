# Intake: extension-routing

## Scope
Make context injection resolve inserted extension phases. Prerequisite for the `emdash-cms` chart, split out by operator answer `5a` (2026-09-29).

## Provenance
- Operator: 2026-09-29, `/chart-issues` EmDash session, answer `5a` confirming the split

## Source: operator 2026-09-29
"5a"

(Presented as: "Chart 1, `extension-routing`, is a small framework fix. Without it, the EmDash steps can't load their instructions. Chart 2, `emdash-cms`, is the main project and starts after chart 1.")

## Agent findings
- `.claude/skills/_shared/scripts/inject-context.ts:129-140` resolves the route from the argument, then `handoff.route`, then the raw blueprint file phases. Inserted extension phases are not in the blueprint file, so an ordinary dispatch fails at `:137` with "phase ... not found in blueprint" (A; B and C confirmed the failing path).
- `.claude/hooks/infrastructure/handoff-route.ts:23-38` resolves the same handoff against `readEffectivePhases()` (`phase-actor.ts:510`), which includes extension phases. Two resolvers disagree.
- `.claude/workflow/orchestrator/handoff-schema.md:72,684` says ordinary phase dispatches omit `route`, so relying on the orchestrator to set it contradicts the contract.
- Extension phases declare `subroutines:` lists rather than `route:` (`.claude/extensions/redirect-continuity/extension.yaml:14-15`), and `handoff-schema.md:162` says selection uses the phase `route:` key. How a phase `subroutines:` list maps to route entries must be read from `subroutine-registry.ts resolveRouteEntries` by the implementer.
- B disputed the defect until the concrete path was named. Its consult (2026-09-29) accepts `:137` and says explicit route propagation is sufficient. A prefers one shared resolver because it removes the duplicate lookup.
- Territory maps with these findings: `issues/chart/emdash-cms/slots/map-{A,B,C}.md`.
