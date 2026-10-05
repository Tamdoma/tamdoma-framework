# Position A: render-ready-loud

## Recommendation

Convert `standardPageSlugs` in `.claude/skills/test-content-quality/scripts/render-ready-core.ts` into an exported, path-parameterized reader that throws a named `RenderReadyTableError` on the three failure conditions, keeps the three named skip rules exactly as designed, and adds one extra loud guard the design implies: a result of zero slugs after skips is an error, and a row with fewer than two cells is an error rather than a TypeError.

Verified live facts:

- Reader body is `render-ready-core.ts:56-77`; path constant `iaSkillPath` at `:24`; sole call `standardPageSlugs()` at `:39` inside `taxonomyParticleViolations` args.
- Marker `**Classification rules:**` sits at `SKILL.md:302` (0-indexed findIndex 301); the table is `:303-312` as the brief states.
- Running today's reader logic verbatim on today's file yields `["home","about","pricing","404","privacy","terms","contact"]` — matches done-criterion 2. Today's table already exercises every skip rule (Named template row, `When uncertain` row, two header rows), so no extra skip test is needed beyond proving those rows never error.
- The fixture runner `test:content-quality` (`run-fixtures.ts:1066-1072` and following) drives `validateRenderReadyFields` through `content-quality-core.ts:85` for all render-ready cases. Today's code path already calls `standardPageSlugs()` on every run, so the fixture suite is the criterion-4 regression proof and also proves the default path still works end to end.

## Concrete changes

Owned files only: `render-ready-core.ts` plus one new test `.claude/hooks/tests/render-ready-slugs.test.ts`.

1. `export class RenderReadyTableError extends Error` carrying `path` and a `reason` discriminant (`missing-marker` | `missing-table` | `unparseable-row` | `no-slugs`), message includes the path and the offending line text where relevant. One class with a reason field beats three subclasses: same distinguishability for tests, less surface.
2. `export function standardPageSlugs(iaSkillPath: string = <today's path>): Set<string>`. Reuse the existing `iaSkillPath` constant as the default and export it, so the rewrite-proof-harness leaf gets the default path without duplicating the resolution logic.
3. Call site `:39` stays `standardPageSlugs()`; `taxonomyParticleViolations` signature untouched.
4. Throw sites:
   - `markerIndex === -1` → `missing-marker`.
   - `tableRows.length === 0` after collection → `missing-table`. A marker with no following `|` line, or only a blank gap, both land here.
   - Inside the row map: fewer than two cells → `unparseable-row`; no list match and `stripped === condition` (or empty) → `unparseable-row`. This converts today's silent drop and today's raw TypeError on short rows into named errors.
   - Final `slugs.size === 0` → `no-slugs`. Covers a table reduced entirely to skippable rows, which today returns `new Set()` silently.
5. Skip rules kept verbatim, in this order: `splice(0, 2)` for header+separator; `pageType.includes('Named template')`; `condition === 'When uncertain'` exact match. Keep `includes` for the marker and keep every regex byte-identical — criterion 4 forbids verdict drift, and the pin test guards output drift.

Test file (bun:test, `mkdtemp` variants, one test per criterion):

- missing marker → throws `RenderReadyTableError` (`missing-marker`).
- marker, no `|` row → `missing-table`; marker + headers only → `no-slugs`.
- unparseable row (`| When unsure | \`CUSTOM\` |` — a reworded real row that no named rule skips) → `unparseable-row`. This is the arch-create-ia rewrite mistake the guard exists to catch.
- short row (`| orphan |`) → `unparseable-row`.
- today's real `arch-create-ia/SKILL.md` → exactly the literal `Set(['home','about','pricing','404','privacy','terms','contact'])`; explicit path argument and no-argument default both asserted.
- a valid variant containing `Named template` and `When uncertain` rows → parses without error (skip rules named, not accidents).

Criterion-1 "fails before the fix": before the change the function is not exported, so the new test file fails at collection. Implementation report records that run.

## Risks

- R1: The `splice(0, 2)` named rule accepts any first two `|` lines as "headers". A table starting directly with data rows loses its first two slugs — silently wrong, not loud. Mitigated, not eliminated, by the pin test (today's table is pinned) and `no-slugs`. Do not add header-shape validation; it is outside the locked skip list.
- R2: A second `|` table immediately after the first is merged into `tableRows` by the collection loop and its header row throws `unparseable-row`. Fail-loud is the intended posture; flag, don't fix.
- R3: `When uncertain` exact-match skip means a legit reword of that row errors. Intended by design (a reworded real row cannot hide); recorded so reviewers don't read it as a bug.
- R4: `validateRenderReadyFields` now propagates `RenderReadyTableError` through `content-quality-core.ts:85`. With today's file intact nothing changes; if the table breaks, every fixture run halts loudly — correct, but the fixture runner's error output becomes the first place reviewers look.

## Simpler alternative

Keep the function unexported and add a `console.warn`. Rejected: criterion 1 requires a thrown named error and criterion 3 requires an exported path argument for the proof harness. The only real simplification on the table is a bare `Error` with message text instead of a named class; rejected because tests would then match substrings, which is exactly the silent-drift pattern this leaf removes. The chosen shape is minimal: one class, one export, four throw sites, no new helpers.

## Acceptance evidence

- Criterion 1: new test file under `.claude/hooks/tests/` fails before the fix (export missing) and passes after; each negative case asserts `RenderReadyTableError` with its reason.
- Criterion 2: pin test asserts the literal seven-slug set against the live file.
- Criterion 3: export + default-path + explicit-path assertions in the same test.
- Criterion 4: `bun run test:content-quality` before and after, identical verdict list, recorded in the implementation report. `bun run hooks:selftest` passes (the new test lives in its glob).

## Rebuttal-worthy forks I anticipate

- Peer may propose validating header/separator row shape. Position: that edits the locked named-skip list; the pin test plus `no-slugs` already bounds the blast radius.
- Peer may propose per-case error subclasses or a sentinel return type. Position: single class with `reason` preserves test distinguishability with the least surface; a sentinel reintroduces silent handling at the call site.
