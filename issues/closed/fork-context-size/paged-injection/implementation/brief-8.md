# Sub-brief U8: static walk of every route, phase binding and fixture batch through the real pager

## 1. Goal

The blocking static gate of done-criterion 7: run every route, every blueprint × phase × attached-extension binding, and every fixture batch case through the real builder and pager; over ten pages fails naming the case, needing the tenth page warns and passes; any injected source-file line over `PAGE_USABLE` fails. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u8`.

## 2. Acceptance criteria

1. New file `.claude/hooks/tests/context-paging-walk.test.ts`, runnable by `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts`.
2. Route cases: for every handoff SKILL.md (`argument-kind: handoff` in frontmatter) with a `routes:` map, run `buildContext({skillName, handoffPath, routeArg: <route>})` for every route key, direct-mode synthetic handoff. Assert `status: 'ok'`, then `paginate(text)`: `pages.length <= 10` fails naming skill/route; `pages.length === 10` logs a console warning naming skill/route and page count and passes.
3. Blueprint cases: for every `.claude/workspaces/*/blueprints/*.md` (skip `_template.md`), parse frontmatter `phases:`; for each phase with a `skill`, write a blueprint handoff (`mode: 'blueprint'`, that blueprint path, phase name, skill) into a `$TMPDIR` spec root with `writeState`/`writeBlueprintState` (copy helpers from `inject-context.test.ts`), set `TAMDOMA_TEST_SPEC_ROOT`, run `buildContext` and `paginate`; same <=10 fail / ==10 warn. Phases `skill: manual` or missing `skill` are skipped (no dispatch).
4. Extension bindings: for every extension `extension.yaml` under `.claude/extensions/*/`, when its `extension_points` bind a phase into a blueprint, run that blueprint-phase build through `readEffectivePhases`-style state (copy the `selected_extension_ids` state write from `inject-context.test.ts`); same checks. If the fixture set has no real bindings, assert the enumeration runs and say so in the report.
5. Fixture batch cases: for the ten `WORKERS` in `slot-render.test.ts` copy its `writeHandoff`/`firstUnitType`/`createReadsKeys` construction, run `buildSlotRender('meta-batch-slot-1', handoff)` and `paginate`; same <=10 fail / ==10 warn.
6. Source-line walk: for every file the builders may read (skill `_principles/principles-*.md`, kit files named by `kit.quickref`/`kit.contracts`, `libraries/*.md` under each skill dir, `subroutines/**/*.md`), assert every line is at most `PAGE_USABLE` chars; failure names file and line.
7. A comment or test name records that live batch briefs are runtime data — the gate covers fixtures; batch-size-fit's regroup covers real batches (design D10).
8. `bun run hooks:parity && bun run contracts:verify` passes; the walk itself finishes under the test timeout (run in-process, never spawn per case).

## 3. Read-first list

- `.claude/hooks/tests/inject-context.test.ts` — `writeHandoff`, `writeState`, `writeBlueprintState`, `mkSpecRoot` helpers and `TAMDOMA_TEST_SPEC_ROOT` usage; copy the shape.
- `.claude/hooks/tests/slot-render.test.ts` — `WORKERS`, `firstUnitType`, `createReadsKeys`, `writeHandoff` for batch fixtures.
- `.claude/skills/_shared/scripts/context-build.ts` (`buildContext`, `buildSlotRender`, `BuildResult`) and `context-pages.ts` (`paginate`, `PAGE_USABLE`, `PAGE_COUNT`) — in-process imports via `../../skills/_shared/scripts/...`.
- `.claude/workspaces/*/blueprints/*.md`, `.claude/extensions/*/extension.yaml` — your case enumerations; parse frontmatter with `js-yaml`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/context-paging-walk.test.ts` (new). Nothing else.

In-process imports only (the suite runs hundreds of cases). `process.env.TAMDOMA_TEST_SPEC_ROOT` per-case or once for a shared spec root; restore after. Batch fixture handoffs need `spec_path` real files (write stubs under `$TMPDIR` like slot-render.test.ts does, or reuse its fixture shape exactly).

## 5. Do-not / reasons / exceptions

- Do not edit source, SKILL.md, settings, or other test files — a real failure in a real route returns as a mismatch naming skill/route and the page count, not a code fix.
- Do not spawn `bun` per case — in-process imports only (runtime).
- Do not hand-build stand-in contexts — every case goes through `buildContext`/`buildSlotRender` (standing design: no vanity tests; synthetic handoffs are allowed because they are the dispatch envelope, the injected content is real).
- Do not count `skill: manual` phases or skills without inject `!` lines — nothing pages them.
- The exception is a revised brief from A.

## 6. Ordered steps

1. Read the three helper sources and both context modules; write the enumeration + walk (criteria 2–6).
2. Run the file; expect all green with possible page-10 warnings — record any warnings verbatim in your report.
3. Deliberate break: temporarily cap the walk at a synthetic 2-page fixture or lower `PAGE_USABLE` reading to confirm a >10 case names its case; revert.
4. Run the changed-test command; commit once. New file, no `Test-Change:` trailer.

Advisory size: 1 file (~300 lines), under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts`.

## 8. Done-when, evidence, report

Criteria green, checks pass, one commit on the worktree HEAD. Report names every page-10 warning case verbatim. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
