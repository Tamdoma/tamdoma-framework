# Exit cleanup (#671)

## Question

1. How do `bun test` files clean their scratch?
   - 1a (recommended) `afterAll` in the three leaking files, delete the three dead exit lines, register the route-fixture cleanup before the write into the checkout; no lint rule.
   - 1b 1a plus a scoped Biome grit rule in `lint`. Cost: a "notices" check for a lesson-mined seed, against lock 3a.

### Carries

Signpost 3a. Lesson `learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md`.

## Findings

- measured (A, 2026-11-18, Bun 1.4.4) · scratch probe: `process.on('exit')` and `beforeExit` never fire under `bun test`, one- and two-file runs; `afterAll` fires (C, D the same).
- measured (B) · one green run of `verify-form-delivery.test.ts` in a private TMPDIR left 20 roots.
- better-than-training · leaking, no teardown: `composition-page-map.test.ts:33`, `css-layer-imports.test.ts:28` (added 2026-11-18), `verify-form-delivery.test.ts:21` (B,C,D); dead beside working teardown: `validate-handoff-schema.test.ts:1838,3356`, `context-embed.test.ts:114` (B,C; D R4).
- better-than-training · `createFixtureRoot`'s exit handler is a commented safety net for standalone callers; bun-test callers dispose with `afterAll` (C R4, E R5).

## Taken

A's pick under full autopilot, not operator words: 1a. Decided by signpost 3a ("a lesson-mined seed fixes its instance and adds no notices check").

Binding decisions: `afterAll` cleanup in `composition-page-map.test.ts`, `css-layer-imports.test.ts`, `verify-form-delivery.test.ts`; the dead exit lines in `validate-handoff-schema.test.ts` and `context-embed.test.ts` deleted; `validate-handoff-schema.test.ts` registers its route-fixture cleanup before writing into the checkout; `createFixtureRoot` unchanged. Lesson line stays (instances fixed, mechanism still reachable).

Rejected: 1b lint rule. Standing dissent: C, E (the 2026-11-18 copy shows inflow).
