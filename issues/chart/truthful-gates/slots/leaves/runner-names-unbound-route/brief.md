# Brief: runner-names-unbound-route

## What

`.claude/hooks/scripts/run-verification-gates.ts` `main`: when no blocking gate in the skill's registry binds the dispatch route, print `no gate binds route <route> for <skill>; nothing verified by this run` and exit 0. The existing success line prints only when at least one gate applied and ran or was already recorded. A skill with no registry file prints `no gate registry for <skill>; nothing verified by this run`, and a skill whose dispatch route is null (phase-bound registries) prints `no gate binds phase <phase> for <skill>; nothing verified by this run`, both exit 0.

## Why

On a dev-build-astro `apply-change` dispatch the runner printed "dev-build-astro gates recorded for attempt …" and exited 0 while no gate ran, because none binds that route (Tamdoma/tamdoma-framework#812). 10 of 13 dev-build-astro routes bind no gate by design, and the same last step is in 7 skills, so the false success reaches every gateless route.

## Done-criteria

1. Running the runner where no registry gate applies prints the true line, never "gates recorded", and exits 0, in three cases: a route no gate binds (dev-build-astro `apply-change`), a phase-bound skill with no gate on that phase, and a skill with no registry file. Each prints "gates recorded" today.
2. A route with at least one applicable gate keeps today's output and exit codes, for both the run and the already-recorded paths.
3. `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` passes with a new case for the unbound route.
