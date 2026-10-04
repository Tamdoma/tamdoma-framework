# Fork: Direct-mode route (Z3)

## Question
When the orchestrator dispatches a handoff with no blueprint (Direct mode), must the handoff name a route, or may it fall back to the skill's `default`?

## Carries
- Taken routeless 5a: blueprint phases must name a route, the silent `default` fallback is removed, Direct mode and batch are exempt, explicit `route: default` allowed, unknown routes error everywhere.
- Map/routeless (C, routeless-C.md:62-66): `default` today is what any handoff with no `blueprint` and no `route` gets (`inject-context.ts:107`), plus replay and test callers. Whole-skill defaults stay for Direct mode. dev-build-astro `default` is 207K and fits 280K. C: "The name `default` is the problem, not the content. A route that loads the most should not be the one you get by saying nothing." C recommended keeping it for now.
- Taken component-build split: `default` lists the new subroutines in place of moved text.
- Taken scope 19a: pretool-skill refuses below the host floor before launch.

## Open
- Q20 Direct handoffs: name a route always, keep the `default` fallback, or something between.

## Round (2026-10-04)

Views: slots/direct-A.md, direct-B.md, direct-C.md. Merge: slots/direct-merged.md. No rebuttal round, all three recommend 20a.

Presented: Q20 (20a require route when the skill has a routes map, 20b keep fallback, 20c only for whole-skill defaults). Q21 refusal help (21a list each route with its subroutines from `routes:`, 21b a new purpose line per route, 21c names only).

## Answer (2026-10-04)

Operator: "20a | 21a". Asked first: "routes are what? A series of subroutines in order?" (yes: a named ordered list of subroutines in the skill's `routes:` map, delivered and run exactly).

- 20a: every handoff without `blueprint` to a non-batch skill with a `routes:` map must name `route`. `route: default` allowed when written. Missing route refused before launch at handoff validation and again in the injector. Fallback removed from `inject-context.ts:107`, `subroutine-registry.ts:160`, `validate-log-route.ts:176`. Direct detected by no `blueprint`, not by `mode`. Mini-blueprint plan validation requires `route` for such phases. The docs in direct-merged M4 state one rule. Callers in M6 add the field. Old handoffs are not migrated.
- 21a: the refusal lists each route with its subroutine names, read from `routes:`. No new field.
- Reason: a missing route silently selected the largest route (F2: two small analytics fixes got the 81K plan).
