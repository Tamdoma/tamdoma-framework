# Lesson: `afterAll` registered inside `beforeAll` is skipped when `beforeAll` throws

Case: bun-test-exit-cleanup (2026-11-18). The leaf needed route-fixture cleanup armed before the first fixture write in `validate-handoff-schema.test.ts`'s `beforeAll`. Moving `afterAll(cleanupRouteFixtureSkill)` to the top of `beforeAll` looked like the direct translation of the dead `process.on('exit', ...)` line.

Evidence: probe under bun 1.4.4 — a file whose `beforeAll` registers `afterAll` then throws produced no afterAll marker and left the fixture dir; the same registration with a succeeding `beforeAll` fired normally; an `afterAll` registered at file scope does run after a `beforeAll` throw. The leaf used a `try`/`catch` arm covering the writes instead (commit `6bc88ee8e1`), and the criterion-3 planted throw inside `writeRouteFixtureSkill` left no fixture dir.

Learning: under `bun test` 1.4.4, an `afterAll` registered inside `beforeAll` survives but is skipped when that `beforeAll` fails. Cleanup that must cover setup failure cannot be registered mid-setup by hook; put it in a `try`/`catch` in the same `beforeAll`, or rely on an `afterAll` declared before `beforeAll` runs (file scope), which does fire on `beforeAll` failure.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/977
