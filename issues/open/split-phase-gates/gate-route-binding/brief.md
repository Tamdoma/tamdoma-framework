# Brief: gate-route-binding

## What
`.claude/skills/dev-build-astro/verification-gates.json` binds each gate to dev-build-astro route names instead of `phases: ["development"]`. The route is resolved through the existing handoff and phase resolution. Every build-producing route is covered: `default`, `build-verify`, `page-assembly-finalize`, and the route a resumed build resolves to. Source-only routes (`apply-change` and repairs) do not match post-build gates, and the build that follows them runs those gates.

Each gate's input contract is validated before launch, with no empty arguments. Composition coverage stays ordered before architecture. One gate list feeds both the skill-completion hook and `post-build-gate.md`.

Gates without Round 23 dependencies turn on now. Architecture, sitemap, consent and schema stay bound but off until deferred-gates-enable. `mockup-prefix` leaves the consumer gate list because it is a self-test.

This leaf consumes the final dev-build-astro route set:
- offer-prep-route adds `offer-data-extraction-prep`.
- apply-change-routes retires the mixed `targeted` route.

The gate list and the route-name check bind to the routes those leaves leave behind.

Built-output gates take their `dist_root` from the completed-build record that dist-root-binding publishes. The completion hook reads that record through dist-root-binding's shared reader at completion time and accepts it only when it belongs to the build this dispatch produced. The dispatched handoff cannot carry the folder of a build that had not happened yet when it was written. (B)

## Why
#172: all 16 dev-build-astro gates declare `phases: ["development"]`. The hook matches the exact handoff phase (skill-completion.ts:556-557), no blueprint has a `development` phase, and direct mode passes `direct-mode` (:159), so no gate runs anywhere. The template resolver drops unknown arguments as empty (:505, 719). post-build-gate.md:159-196 runs a second, hand-kept copy of the same scripts.

## Done-criteria
1. A split blueprint run completing `page-assembly-finalize` runs every enabled dev-build-astro gate. The prep, component-build, extraction and assembly-prep routes run none of the post-build gates.
2. A direct-mode run on the `default` route, a `build-verify` run and a resumed build each run the same enabled gates.
3. A source-only `apply-change` repair runs no post-build gate, and the build that follows it runs them.
4. A gate whose required input is unbound stops before launch with a named input error naming the gate and the input. No gate runs with an empty argument.
5. A gate list entry naming a route the skill does not declare is refused with a named error, so renaming a route without updating the list fails.
6. The hook and `post-build-gate.md` run the same gate set from one list. Composition coverage runs before architecture whenever both are enabled.
7. Gates of other skills (pitch, analytics, design system, emdash) keep their phase binding and behavior.
8. The first build of a fresh project completes and its enabled built-output gates read that build's published root, with no `dist_root` in the dispatched handoff. (B)
9. A build with a changed output directory completes and its built-output gates read the changed root. (B)
10. A completion whose project has no record published by this dispatch's build stops before launch with a named error naming the gate. That covers no build, and an earlier build's record left from a previous dispatch. A preloaded handoff input or the conventional folder never stands in for the record. (B)
11. Real run (A,B): one recorded real dev-build-astro `build-verify` run on the fixture project shows the agent following the changed `post-build-gate.md` run exactly the enabled gates from the one list, with composition coverage before architecture. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
