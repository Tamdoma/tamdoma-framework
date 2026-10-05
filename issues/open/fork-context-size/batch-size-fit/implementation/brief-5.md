# Brief U3: spine stage test — batch-fit and slot-render

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-size-fit-u3` (detached at the leaf HEAD + U1's landed commit; run `bun install` if `node_modules` is absent).

## 1. Goal

Add the leaf's spine stage (leaf `batch-size-fit`, plan D6, brief criterion 6): one new file `.claude/hooks/tests/batch-size-fit.test.ts` that `bun run hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`) picks up automatically. It proves criteria 1-5 against the real builder, real pager and real worker frontmatter. `batch-lane.ts fit`, the `emitHandoffs` backstop and repair size-chunking already exist on your base — test what is built; a behavior differing from this brief is a mismatch you return with evidence, not something you patch.

Worker reference: all 12 batch skills (`arch-template-build-batch`, `design-compose-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `dev-assemble-batch`, `dev-extract-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `write-batch`, `test-rendered-satellite-batch`, `write-satellite-batch`). Each has `batch:` frontmatter (`units`, optional `repairs`, `inject.create`, `reads`); read the real keys per worker like `slot-render.test.ts` does.

## 2. Numbered acceptance criteria (each = one or more tests)

1. **Helper/pager page-count equality** (brief criterion 1): for a fixture manifest+assignments for `write-batch` with units whose `spec_path` files exist under the fixture root, `batch-lane.ts fit` prints `pages=<n>`; then `batch-lane.ts create` emits a real handoff and `inject-context.ts --render <slot> <handoff> --page 1..10` yields exactly `n` pages with non-fingerprint body (a page whose text, minus its fingerprint line, is non-empty — i.e. `n` = number of pages from `paginate` semantics). Assert equality. Use a pool sized to span ≥2 batches and ≥2 pages.
2. **Sized-pool fit per writer's worker** (brief criterion 2 machinery): one `fit` pass per worker (12), manifest/assignments fixtures shaped to that worker's `batch.units` key(s) with realistic-size unit spec files (~5-20KB each, few units) → exit 0. Oversize pool case (one worker suffices, e.g. `write-batch` with a ~300KB injected spec): `fit` refuses `context-over-limit`, and after splitting its `unit_ids` into singleton batches, `fit` either passes or refuses `unit-over-limit` — asserting the loop terminates in the documented vocabulary. Test names/messages carry the writer→worker mapping comment so review can see the enumeration.
3. **`emitHandoffs` backstop** (criterion 3): `batch-lane.ts create` with a candidate batch whose render exceeds 10 pages (multi-unit with big `spec_path` files under `batch.inject.create` coverage — `write-batch` injects `spec_path`) exits 1, stderr matches `reason=context-over-limit`, and the handoff dir contains zero files.
4. **Repair chunking** (criterion 4): a `batch-lane.ts repair` fixture (repairs envelope with `units_per_batch` high enough that size binds first) whose items' `spec_path` files make a 3-item prefix fit and the 4th overflow → batches cut at 3 then continue; assert emitted handoff `work.items` counts and stable unit order. A repairs envelope whose first unit is singleton-oversize → exit 1, `unit-over-limit` naming that `unit_id`, no handoffs.
5. **Refusal words** (criterion 5): singleton oversize via `create` → `unit-over-limit unit=<id>`; empty-items overhead probe → `handoff-over-limit` with `batch=shared` — build this with a temp worker skill (copy `slot-render.test.ts` `writeTempSkill`, give it a `batch:` frontmatter and an injected library/body >280,000 chars) so shared overhead alone overflows. One `line-over-page` passthrough: a multi-unit batch where one injected spec file has a single line >27,871 chars → `reason=line-over-page`.
6. **Runtime-data statement** (spine rule): one test named or messaged `batch briefs are runtime data` proving `fit` re-reads live unit briefs: same manifest, grow one `spec_path` file between runs, assert `pages`/`size` changes. This marks that the static gate covers fixtures while this leaf covers runtime batches.
7. **Deliberate break** (standing design): flip one assertion input (e.g. truncate the joined rendered text by one character in the equality test) and show the test goes red; revert. Paste both runs.
8. **Fixture repair for the new backstop** (leaf-caused): the `emitHandoffs` backstop now refuses handoffs the worker cannot render, so suites whose fixtures were never renderable are red. Fix the fixtures, never the assertions' intent:
   - `.claude/hooks/tests/batch-scripts.test.ts` (13 fails): its `SKILL = 'test-schema-batch'` maps only `unit_type: schema` and declares no `repairs:`, but fixtures use `core-homepage`/`service-page`/`core-about`/`legal-page` units and `kind: violations` repairs. Fix by adding a module-scope temp worker skill (pattern: `writeTempSkill` in `slot-render.test.ts`) — e.g. `_bsf-worker` with `batch: {parent: write-content, units: {core-homepage: units/core-homepage, service-page: units/service-page, core-about: units/core-about, legal-page: units/legal-page}, repairs: {violations: targeted/violations}}` (all those subroutine files exist under `write-content`), `model: claude-opus-5-5`, `effort: medium`, `argument-kind: handoff`, and the ten `inject-context.ts` page lines so `buildSlotRender` accepts it — then point `SKILL` at it. No `reads:`/`inject:` keys keeps every fixture unchanged. If cross-test temp-skill races appear under `--isolate`, scope-unique naming is the fix. Alternative you may choose if simpler: map every fixture's `unit_type`/`kind` onto an existing opus-pinned worker's real vocabulary — measure the diff size first.
   - `.claude/hooks/tests/step-commit.test.ts` (1 fail, `batch isolation`): its temp `u4-skill` SKILL.md has no `batch:` frontmatter, so `buildSlotRender` refuses. Give the fixture a `batch:` block pointing at real subroutine files (`parent: write-content`, `units: {page: units/service-page}` or equivalent — check where the test runs `batch-lane` from and which skill tree `context-build` reads; the builder's root is the checkout containing `inject-context.ts`, not necessarily the fixture's tmpDir). Paste the failing-then-passing pair.
   - Both edits are `Test-Change:` trailer commits: `Test-Change: .claude/hooks/tests/batch-scripts.test.ts fixture worker now maps emitted unit types/kinds — leaf backstop refuses unrenderable batches` (same idea for step-commit), citing the leaf criterion (new behavior refuses handoffs the worker cannot render).
   - If `validate-handoff.ts` (paged-injection's D6 check) also refuses the fixtures on a second axis, that is the same class of repair.

Harness shape: copy `batch-lane-fixtures.test.ts` — `fixtureRoot = <repo>/.temp/batch-size-fit-test`, `Bun.spawnSync` the real CLIs with `cwd: repoRoot`, `TAMDOMA_TEST_SPEC_ROOT` env support (read `inject-context.ts`/`context-build.ts` to see how `.spec` paths resolve: fixture spec files can live under the fixture root and be passed as repo-rooted `/...` paths the way `batch-lane-fixtures.test.ts` `rootRef()` does). Manifest fixture shape: `blueprint`, `skill`, `output_dir`, `units_per_batch`, `units:` with `unit_id`/`unit_type`/`path`/`status` (+ `spec_path`, `group` where the worker needs them); assignments fixture: `batches: [{batch_id, unit_ids}]`. Clean up in `afterAll` like the sibling test.

## 3. Read-first list

- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — harness to copy (manifest/assignments/repairs fixtures, `run()`, `rootRef()`).
- `.claude/hooks/tests/slot-render.test.ts` — `writeTempSkill` pattern, `firstUnitType`, `createReadsKeys`, worker list.
- `.claude/skills/_shared/scripts/batch-lane.ts` — built `fit`/backstop/repair behavior, refusal line.
- `.claude/skills/_shared/scripts/context-pages.ts` — `paginate`, `checkFit`, `PAGE_USABLE`, fingerprint format (read-only).
- `.claude/skills/_shared/scripts/context-build.ts` — `buildSlotRender`/`buildContext` inputs (`unit_type` mapping, `inject.create`, `reads`).
- The 12 worker SKILL.md frontmatters (just the `batch:` block each).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns only `.claude/hooks/tests/batch-size-fit.test.ts` (new file), `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/hooks/tests/step-commit.test.ts` (fixture repairs per criterion 8). Must land first: U1 (landed). Shared resource: none — but you read every worker SKILL.md, so do not edit them.

## 5. Do-not, reasons and exceptions

- Do not edit any other test file, source file, doc or script — mismatch goes back to A with evidence; exception: a revised brief.
- Do not duplicate page constants or the fingerprint regex in the test — import them from `context-pages.ts` (peer rule: one copy) where the assertion needs them; deriving `n` by parsing `fit`'s stdout is fine and preferred.
- No network, no real model calls — fixtures only.
- Restated: red existing behavior is evidence for a mismatch return, never an excuse to patch source.

## 6. Ordered steps

1. Read the two harness tests and `batch-lane.ts`; write the fixture builders.
2. Criterion 1 equality test first (it proves the spine stage wiring).
3. Per-worker sized-pool sweep + oversize/regroup case (criterion 2 machinery, criterion 6 message).
4. Backstop, repair chunking, refusal words, runtime-data test (criteria 3-6).
5. Deliberate-break demo, revert, paste.
6. `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` (note the `./` prefix lesson — a bare path runs zero tests green) and `bun test --isolate ./.claude/hooks/tests` for the stage.

Advisory size: 1 file (~400-600 lines), under ~50 turns.

## 7. Commands

Changed-tests command (run inside your worktree):

`AKROGON_BASE=0514c5619831d630aac50d1fbf29fa9ee5f07fe4 bun run hooks:parity && bun run contracts:verify`

Plus `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` — paste output.

## 8. Done-when, evidence and report

Done when: the test file proves criteria 1-6, the deliberate break turns it red and reverts, both commands pass. New file → no `Test-Change:` trailer. Commit (`test(batch-size-fit): <what>`), return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
