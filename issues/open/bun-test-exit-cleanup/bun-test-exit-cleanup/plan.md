# Plan: bun-test-exit-cleanup

Fix the dead-cleanup defect from #671: `bun test` exits natively, so `process.on('exit')`/`beforeExit` handlers never run (bun 1.4.4, readiness proof + lesson `2026-10-15`). Five test files rely on or carry them. Replace with `afterAll` where cleanup is real, delete where redundant, and give `validate-handoff-schema.test.ts`'s route fixture a cleanup path that exists before its first write.

## Read-first

- `learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md` — mechanism: bun test 1.4.3/1.4.4 never fires exit/beforeExit; `afterAll` does run, including inside preload and on failing runs.
- `issues/chart/test-proof-integrity/forks/exit-cleanup.md` — door record, proofs taken.
- `.claude/guides/testing.md` — cheaper-proof rule.
- Standing design `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md` — no committed test for cleanup itself; proofs are observed runs and one planted failure.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (target regions: 1835-1838, 2853-2910, 3338-3390, 5447-5453), `.claude/hooks/tests/context-embed.test.ts` (109-115), the three leaking files.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `setRepoRootOverride`/`rootSpecDir`/`TEST_SPEC_ROOT_ENV`: the route fixture lands under the tmp mirror (`repoFixtureRoot`), not the live tree.

## Decisions

D1. `composition-page-map.test.ts`, `css-layer-imports.test.ts`, `verify-form-delivery.test.ts`: swap each `process.on('exit', …)` root-drain for `afterAll(() => { …same body… })`, add `afterAll` to the `bun:test` import. No other change; each file keeps its `roots`/`tmp()`/`makeDist` plumbing.

D2. `context-embed.test.ts:114` — delete the `process.on('exit', cleanup)` line; `afterAll(cleanup)` at :115 already covers the same function.

D3. `validate-handoff-schema.test.ts:1838` — delete `process.on('exit', cleanupFixture)`; the same-describe `afterAll` at :2080 calls `cleanupFixture`.

D4. `validate-handoff-schema.test.ts` `beforeAll` (3338+): move `setupTestDir()`, `writeRouteFixtureSkill()` and `writeBlueprintState()` inside the existing `try`, delete `process.on('exit', cleanupRouteFixtureSkill)`, and add `cleanupRouteFixtureSkill()` to the `catch` (before `cleanupTestDir(); cleanupFixture();`). Reason: the door requires a cleanup registration that precedes the first route-fixture write. Probe (bun 1.4.4): `afterAll` does run after a `beforeAll` throw, but an `afterAll` registered *inside* `beforeAll` never runs, and `process.on('exit')` never runs — so only the `catch` arm can cover a throw mid-`writeRouteFixtureSkill`. `ROUTE_FIXTURE_DIR` is assigned before the `try` so the `catch` can always name it; `rmSync force` and `existsSync` guards tolerate partial/absent state.

D5. No new committed tests. Standing design: "no committed test for cleanup itself" — criterion 1 is a before/after temp listing, criterion 2 is the diff plus an existing-run pass, criterion 3 is one uncommitted planted throw. Every criterion's proof is an observed command the leaf runs anyway.

D6. Waves: single unit, serial-solo. All five files are owned by one unit; splitting edits across the same `beforeAll`/`afterAll` block gains nothing. A implements directly, no workers.

## Interfaces used (all existing)

- `afterAll`, `beforeAll` from `bun:test`.
- `cleanupFixture`, `cleanupTestDir`, `cleanupRouteFixtureSkill`, `setupTestDir`, `writeRouteFixtureSkill`, `writeBlueprintState`, `ROUTE_FIXTURE_DIR` in `validate-handoff-schema.test.ts`.
- `mkdtempSync`/`rmSync` patterns already in each file.

## Checklist (wave 1, unit U1 — serial-solo)

- [ ] `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — D1
- [ ] `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` — D1
- [ ] `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — D1
- [ ] `.claude/hooks/tests/context-embed.test.ts` — D2
- [ ] `.claude/hooks/tests/validate-handoff-schema.test.ts` — D3, D4
- [ ] Docs: none affected (test-internal cleanup only).

## Criterion proofs and red evidence at planning

### Criterion 1 — three leaking files clean up via a working hook

- Observation: `TMPDIR=<scratch>` private dir listed before (empty) and after one `bun test --isolate` run of the three files; after-listing empty, run green. Plus a scratch probe file registering cleanup only on `process.on('exit')` leaves one root — the mechanism the fix avoids (already proven at the door: neither `exit` nor `beforeExit` writes under bun 1.4.4; re-run in implementation for the report pair).
- Command: `env TMPDIR=<scratch> bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`; listing via `ls -A <scratch>`.
- Product failure caught: any surviving `process.on('exit')` reliance or an `afterAll` that skips the last root leaves dirs in the after-listing.
- Size: ~75 s (one navigation_timeout case sleeps ~35 s). Rerun trigger: any change to the three files' teardown.
- Red at planning (`check c1-pre`, log `implementation/check-c1-pre-…-1500506.log`): same command on the unfixed head — 34 pass 0 fail, after-listing held 35 leaked roots (12 composition-page-map, 3 css-layer-imports, 20 form-delivery). Removal measured: all roots ≤120 K, `rm -rf` of the full 35-root scratch <1 ms — the `afterAll` timeout pitfall does not apply at these sizes.
- Conditions checked: "no temp root behind" traced — `roots` is module-level, every tmp/makeDist pushes into it, `afterAll` drains the whole array once at file end; a partial drain would show in the listing. Case: the after-listing itself.

### Criterion 2 — no exit/beforeExit cleanup in the five files; each still passes

- Observation: `git diff` shows the deleted/rewritten lines; grep of the five files finds zero matches; `bun test --isolate` of the two hooks tests passes (the three-file pass is criterion 1's run).
- Commands: `grep -nE "process\.on\(['\"]exit['\"]|beforeExit" <5 files>` (expect empty, exit 1); `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/context-embed.test.ts`.
- Product failure caught: a kept `exit`/`beforeExit` cleanup or a deleted line that breaks teardown shows as a grep hit or a red suite.
- Size: ~2 s (the schema file ran 1.1 s at planning). Rerun trigger: edits to the five files.
- Red at planning (`check c2-pre`, log `implementation/check-c2-pre-…-1533654.log`): grep on the unfixed head returns all six dead/leaking lines (composition :33, css-layer :28, form-delivery :21, validate-handoff :1838/:3356, context-embed :114).
- Conditions checked: "still passes" — D1 keeps the drain body identical (moved, not rewritten), D2/D3 delete only registrations whose function runs in an existing `afterAll`. Traced: `cleanup` (:115) and `cleanupFixture` (:2080, :5447-5453 block) already run post-suite; deleting the dead registrations cannot change the success path.

### Criterion 3 — setup failure after first route-fixture write still removes the fixture

- Observation: in a disposable checkout, plant `throw` inside `writeRouteFixtureSkill()` after the first `fs.mkdirSync`, run `bun test --isolate` of the file once; `<tmp>/handoff-schema-repo-fixture-*/.claude/skills/test-route-fixture` absent at process exit. Plant discarded, never committed.
- Command: `env TMPDIR=<scratch> bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`, then `find <scratch> -type d -name test-route-fixture` (expect empty). The fixture lives under `repoFixtureRoot` (tmp mirror); TMPDIR pins the mirror into the listing scratch.
- Product failure caught: without the `catch`-arm cleanup (D4) the dead `process.on('exit')` provides no removal — only the incidental `afterAll` would; the criterion locks that cleanup is registered before the first write, which the `try` boundary proves by construction and the planted run observes.
- Size: ~2 s. Rerun trigger: edits to the `beforeAll`/fixture-write block.
- Red at planning (`check c3-pre`, log `implementation/check-c3-pre-…-1530743.log`): planted the throw on the unfixed head — suite reported 1 fail at `handoff-schema-subroutine-contracts > (unnamed)` as intended, and the fixture dir was absent at exit because the already-registered `afterAll` (:5447) ran. Recorded honestly: the incidental `afterAll` covers a mid-`beforeAll` throw today, but cleanup registration is not established before the write — the `catch` arm in D4 is the explicit mechanism the design locks.
- Conditions checked: "after its first route-fixture write" — the plant lands between the first `mkdirSync` and `SKILL.md` write, the earliest post-write point; the `catch` runs `cleanupRouteFixtureSkill` synchronously, so coverage does not depend on bun hook timing.

### Observation for the report (design)

- Repo-wide grep at base: `check repo-grep` (log `implementation/check-repo-grep-…-1533729.log`) found only the five leaf files plus `effort-evidence-reconcile.test.ts:566`, which is `process.on('exit')` inside a spawned child script run by plain `bun` — not an instance per the design. No new find goes back to the door. Implement reruns this grep on the leaf head for the report.

## Env / credentials

None — `env_names: []`, no grants, no produces. `akrogon status` not required.

## Boundaries

- Edit only the five files; `createFixtureRoot` and the hook-tests-typecheck leaf's `context-embed.test.ts` type work are out of scope (design exclusions).
- Lesson line `2026-10-15` stays — Retire clause not met.
- No committed tests, no lint rule, no merge_checks additions.
