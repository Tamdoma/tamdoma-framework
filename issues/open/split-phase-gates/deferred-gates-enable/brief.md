# Brief: deferred-gates-enable

## What
The architecture, sitemap, consent and schema gates in `.claude/skills/dev-build-astro/verification-gates.json` turn on, bound to their routes. On a correct build they pass, and on a broken build they fail for a functional reason. Each gate reads its prerequisites' outputs:
- gate-route-binding: the route-bound gate list and pre-launch input validation.
- dist-root-binding: the published completed-build root passed as `inputs.dist_root`.
- schema-machine-plan: the marked schema plan and plan-aware `verify-schema-conformance.js`.
- verifier-function-repairs: the repaired architecture, sitemap and consent verifiers whose form verdicts no longer block.

## Why
#172: these four gates were held off because their verifiers failed correct builds on form and read guessed folders. Turning them on before their fixes would block every build. Once the fixes land, they must actually run on every build-producing route.

## Done-criteria
1. A correct fixture build completing a build-producing route passes the architecture, sitemap, consent and schema gates through the hook and through `post-build-gate.md`.
2. Each gate fails a build broken in its own function: lost content for architecture, a missing indexable route for sitemap, an open consent lifecycle for consent, and a missing planned route for schema.
3. With two populated build folders present, every one of the four gates reads only the published build passed as `inputs.dist_root`.
4. Composition coverage runs before architecture in the same gate run.
