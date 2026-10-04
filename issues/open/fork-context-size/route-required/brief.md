# Brief: route-required

## What
Every blueprint, template, extension and composed phase names `route:`, and every Direct handoff to a skill with a `routes:` map names `route`. Missing routes are refused before launch with the list of routes and their subroutines. The silent `default` fallback is removed everywhere. The routeless rows get their routes, and `contracts:verify` joins `hooks:verify:core`.

Consumes: `route: substrate-coverage` on `r0-substrate-verify` from substrate-verify-route, and `route:` on every inserted extension phase (rows W2, W4, N1, N6, and `invariant-adherence` on `fixture-evidence-review`) from extension-routes. Without them the new commit check fails on those phases.

## Why
A phase or Direct handoff with no route silently gets the skill's whole default (dev-build-astro 207K; two small analytics fixes got the 81K plan). Workers then run work owned by other phases, or the wrong checks (N1, N2).

## Done-criteria
1. `bun run contracts:verify` fails, naming file and phase, when any blueprint, template, raw extension or composed phase lacks `route:`, and passes on the repository. `hooks:verify:core` runs `contracts:verify`.
2. Handoff validation refuses a blueprint phase with no `route:` before the fork starts, even when the handoff sets `route`.
3. A handoff with no `blueprint` to a non-batch skill with a `routes:` map and no `route` is refused before launch by handoff validation and by the injector, listing each route with its subroutine names. `route: default` written explicitly is accepted. An unknown route errors everywhere. Mini-blueprint plan validation requires `route` for such phases.
4. The fallback to `default` is gone from `inject-context.ts`, `subroutine-registry.ts` and `validate-log-route.ts`.
5. Blueprint rows W3, W5, W6, N2, N5 and N7 resolve to the routes in the routeless rows (After rebuttals), with W6's composition audit on its own `composition-slots` route and the log fixes at `composition-slot-audit.md:126` and `SKILL.md:87`. `development-component-build` names `route: component-build` if component-build-split has landed, otherwise an explicit `route: default`.
6. The docs listed in direct M4 plus `skill-shape-contract.md:88,100` and `handoff-schema.md:162` state one rule, and the M6 callers set `route`.
