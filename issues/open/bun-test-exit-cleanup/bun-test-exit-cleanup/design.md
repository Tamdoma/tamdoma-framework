# Design: bun-test-exit-cleanup

## Binding decisions, verbatim

From issues/chart/test-proof-integrity/forks/exit-cleanup.md, `## Taken` (A's pick under full autopilot):

Binding decisions: `afterAll` cleanup in `composition-page-map.test.ts`, `css-layer-imports.test.ts`, `verify-form-delivery.test.ts`; the dead exit lines in `validate-handoff-schema.test.ts` and `context-embed.test.ts` deleted; `validate-handoff-schema.test.ts` registers its route-fixture cleanup before writing into the checkout; `createFixtureRoot` unchanged. Lesson line stays (instances fixed, mechanism still reachable).

Reason: signpost 3a ("a lesson-mined seed fixes its instance and adds no notices check"). Foreclosed: a lint rule. Standing dissent: C, E (the 2026-11-18 copy shows inflow).

Exclusions: no lint rule. `.claude/skills/_shared/libraries/fixture-install/index.mjs` `createFixtureRoot` stays unchanged. Its `bun test` callers already dispose explicitly through `afterAll`, `afterEach` or `finally` (for example `csp-spine.test.ts:65-66`, `emdash-kit/cache-response.test.ts:15-16`), and its plain-`bun` callers fire `exit` (B, C, E). Type errors in `context-embed.test.ts` belong to `hook-tests-typecheck` (textual overlap; whichever lands second rebases). (A,B,C,E)

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: no committed test for cleanup itself. The fix uses Bun's documented lifecycle hook, and the proof is an observed before-and-after temp listing and one planted failure in a disposable checkout. The `learnings/LESSONS.md` line for `learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md` stays, because no mechanical guard covers new test files and the Retire clause is not met.

## Leaf architecture

- Owned: `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (exit line at :33), `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` (:28), `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` (:21), `.claude/hooks/tests/validate-handoff-schema.test.ts` (dead lines near :1838 and :3356; existing route cleanup near :2905-2907 and :5447-5449), `.claude/hooks/tests/context-embed.test.ts` (:114). (A,B,C,D,E)
- Pitfall: heavy `rmSync` in `afterAll` can exceed Bun's hook timeout; the plan checks run time on the largest root.
- The leaf report records a repo-wide grep at base for other exit-only cleanup in `*.test.*` files as an observation. Any new find goes back to the door, not into this leaf. A handler inside a spawned child script run by plain `bun` (for example `effort-evidence-reconcile.test.ts:566`) is not an instance. (A,D,E)
