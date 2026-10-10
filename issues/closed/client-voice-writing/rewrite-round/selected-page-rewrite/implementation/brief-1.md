# Brief 1: batch-lane rewrite subcommand (U1)

## 1. Goal

Add a `rewrite` subcommand to the batch lane. It emits handoffs for a selected subset of manifest units, and each item carries the text of its sibling pages' heroes. This covers plan decisions D1, D2, D3, D4 and D9 (lane cases), plus the D13 red run. The plan is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/rewrite-round/selected-page-rewrite/plan.md`. The binding facts are copied below.

## 2. Acceptance criteria

New file `.claude/hooks/tests/batch-lane-rewrite.test.ts`. It runs the real `batch-lane.ts` CLI against a temp repo, the way `batch-scripts.test.ts` and `batch-lane-fixtures.test.ts` do. Copy their temp-repo setup.

The fixture is a 6-unit write-content writer manifest:
- Units: `homepage` route `/`, `sports-injury` `/services/sports-injury/`, `pelvic-floor` `/services/pelvic-floor/`, `post-surgical-rehab` `/services/post-surgical-rehab/`, `summit` `/locations/summit/`, `contact` `/contact/`.
- A published `_batch-assignments.yaml` covering all 6 in at least 2 batches.
- One page file per unit under the manifest `output_dir`, each with a `hero` section in the marker format `parseSections` reads.
- An outcome store marking all 6 complete and current, written through the real `unit-outcomes.ts` API.

Criteria:
1. `rewrite ... --units sports-injury,summit` emits handoffs whose `work.items` are exactly those 2 units. The other 4 page files are byte-identical afterwards.
2. `--units` with a dangling id, a duplicate id, or empty or missing input exits non-zero, and no handoff file appears in the handoff dir.
3. `create` on the same manifest emits nothing. After 2 outcome records are removed, it emits exactly those 2 units.
4. For one unit, the rewrite item with `sibling_heroes` deleted deep-equals the create item for the same unit (create run with that unit's record removed).
5. `sibling_heroes` rules:
   - sports-injury's list has pelvic-floor and post-surgical-rehab, each as `{ unit_id, route, text }` with `text` equal to that page's `hero` section from `parseSections`. Selected units are excluded.
   - The list is `[]` for `homepage` and for the lone location `summit`.
   - A sibling page with no `hero` section makes the command fail with `SIBLING_HERO_MISSING:<unit_id>`.
   - A sibling whose page file does not exist is skipped.
   - A manifest whose units have no `route` gets no `sibling_heroes` key at all.
6. A top-level `rewrite: { unit_ids, prep_run }` key added to the manifest leaves `requestIdFor` unchanged, and `create` still emits nothing.

Fail-first: run the new test file against a detached worktree of base `d112fde3ade107402c0655d4e1670fa62ac36ae1` (`git worktree add --detach "$(mktemp -d)" d112fde3a`, then `bun install --frozen-lockfile`, then copy in only the test file). Save the red output tail for the report, then remove that worktree.

## 3. Read first

- `.claude/skills/_shared/scripts/batch-lane.ts`:
  - `validatePartition` :90-142
  - `emitHandoffs` :153-192
  - `loadDeclaredBatches` :220-261
  - `create` :263-300
  - dispatch at about :616
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (`batchHandoffJson` :62-90, `createBatchItems` :98-120)
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `requestIdFor`, `unfinishedUnits`, `recordOutcomes`, and the store at `<manifest-dir>/unit-outcomes.json`
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`: `parseSections` at about :192, and the `main();` call at the end of the file, which is unguarded
- Patterns to copy: `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/hooks/tests/batch-lane-fixtures.test.ts`, `.claude/hooks/tests/batch-size-fit.test.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `batch-lane.ts`: add the subcommand
  `rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> --units <id>[,<id>...]`
  - Load through `loadDeclaredBatches`, so the full partition check on the published assignments still runs unchanged.
  - Then validate the selection, refusing with `fail(...)` before any write:
    - non-empty
    - every id a manifest `unit_id`, else `unmatched rewrite unit_ids: <ids>`
    - no repeats, else `duplicate rewrite unit_ids: <ids>`
  - Emit the published batches filtered to the selected ids, keeping their `batch_id`, ignoring outcome status and dropping empty batches. Pass them through `emitHandoffs` with the same fields create passes.
  - Takes no `--batch-type`.
  - Update the usage and dispatch lines.
- `batch-size-fit.ts`:
  - Make one item builder that takes the chosen id set. create passes `unfinishedUnits(...)`, and rewrite passes the selection. Status drop and path rebasing stay in that one place.
  - Rewrite items additionally get `sibling_heroes` per section 2 criterion 5.
    - Siblings: other manifest units whose `route` parent equals this unit's route parent. The parent of `/services/a/` is `/services/`, and `/` has no parent.
    - Exclude selected units.
    - The sibling page path is `<outdir>/<unit.path>`, resolved the way the item's `path` is.
    - Text: the `hero` entry of `parseSections(body, page)`.
  - Keep `createBatchItems` as create's entry point, so existing callers and tests still pass.
- `extract-template-family.ts`: `export` `parseSections` and change the final `main();` to `if (import.meta.main) main();`. Nothing else in that file changes.
- New `.claude/hooks/tests/batch-lane-rewrite.test.ts`.

Owned paths: those four files only. Lands first: nothing (wave 1). Shared test resource: none. Unit U2 runs in parallel and owns the skill markdown files, so do not touch them.

## 5. Do-not

- Do not change `create`'s emitted set, `validatePartition` or the outcome store. Siblings' complete records must stay current (D4).
- Do not add a lane flag for writer vs extraction. Whether `sibling_heroes` exists follows from whether units carry `route`.
- Do not edit any skill markdown, `validate-spec-path.ts` or other test files. U2 owns the markdown, and a changed path rule is out of scope.
- Do not add a new assignments file. The published file is filtered in memory.
- On a conflict with the plan's interfaces, return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

Reasons restated: create's behavior and the request id are what keep untouched pages from re-running. The marker files belong to the parallel unit. The exception is a revised brief.

## 6. Steps

1. Write `batch-lane-rewrite.test.ts` covering criteria 1-6. Run it and see it red (the subcommand is missing).
2. Export and guard `parseSections`. Run `bun run test:extract-template-family`, which must stay green.
3. Refactor the item builder in `batch-size-fit.ts`, then add `sibling_heroes`.
4. Add `rewrite` to `batch-lane.ts`.
5. Make the new test green, and run the existing batch tests (section 7).
6. Do the fail-first run on base (section 2) and record the tail.
7. Commit once, with message prefix `feat(batch-lane):` and no co-author line.

Advisory size: 4 files, under 20 turns.

## 7. Commands

Install deps in your worktree first: `bun install --frozen-lockfile`.

Changed tests:
`bun test --isolate .claude/hooks/tests/batch-lane-rewrite.test.ts .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts .claude/hooks/tests/batch-size-fit.test.ts .claude/hooks/tests/unit-outcome-spine.test.ts && bun run test:extract-template-family && bun run hooks:typecheck`

with `AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1`.

## 8. Done-when and report

Every command in section 7 is green, the fail-first red tail is captured, and there is one commit. Return the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
