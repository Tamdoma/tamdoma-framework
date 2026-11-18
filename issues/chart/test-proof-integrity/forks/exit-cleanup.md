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

Correction 2026-11-18 (A under autopilot, leaf review): owned paths are under `.claude/skills/dev-build-astro/test/` and `.claude/skills/_shared/libraries/` (B, C, D, E). The setup-failure cleanup is proven by a planted throw in a disposable checkout (B, E). Scope is the five files only (B, C, D, E).

## Charting observations

- bun test never fires process.on('exit') or beforeExit (leaf bun-test-exit-cleanup): command `bun test <scratch probe registering exit and beforeExit writers>`; identity door A local shell (t1xr); target scratch directory; version bun 1.4.4; date 2026-11-18; result neither handler wrote its marker; plain bun run of the same file did; cleanup scratch probe deleted; limits Bun 1.4.4 only.
- afterAll runs under bun test (leaf bun-test-exit-cleanup): command `existing afterAll teardown in validate-handoff-schema.test.ts and context-embed.test.ts observed by slots B, C, D`; identity door A local shell (t1xr); target framework repo at 9ed11cb185; version bun 1.4.4; date 2026-11-18; result afterAll roots removed; leaking files without afterAll left roots (B saw 20 after one run); cleanup leaked roots removed by hand; limits does not time the largest root's removal.
