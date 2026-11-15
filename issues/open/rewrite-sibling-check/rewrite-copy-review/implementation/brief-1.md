# Brief 1: rewrite emits create's items (U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/rewrite-copy-review-u1

## 1. Goal

`batch-lane.ts rewrite` emits, for each selected unit, the same item `create` emits, with no sibling text and no `SIBLING_HERO_MISSING` refusal (plan D1, D2, D3). Fixes #617: ecommerce product pages open with `product-title`, not `hero`, so rewrite refused; and ~140 siblings overflowed the batch limit.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts` passes 8/8 (tests 4 and 5 are red today: `SIBLING_HERO_MISSING:pelvic-floor`; item 688 vs 988 bytes).
2. `bun test ./.claude/hooks/tests/output-dir-identity.test.ts` passes 5/5 (the "no sibling_heroes key" test is red today).
3. `grep -rnE 'sibling_heroes|siblingHeroes|SIBLING_HERO_MISSING|## Rewritten units' .claude/skills .claude/workflow .claude/workspaces` prints nothing. (Your files cover all 5 current matches.)

These tests are A's. Do not edit any test.

## 3. Read first

- `.claude/skills/_shared/scripts/batch-size-fit.ts` (`batchItems`, `SiblingHero`, `routeParent`, `siblingHeroes`, `rewriteBatchItems`, the `parseSections` require).
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 1-50 (header comments, imports) and 340-366 (`selectUnits`, `rewriteItemsFor`, `rewrite`).
- `.claude/skills/write-batch/SKILL.md` line 73.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

- `batch-size-fit.ts`: `export const batchItems` (signature unchanged: `(b: { unit_ids: unknown[] }, manifest: Unit, outdirRel: string, chosen: ReadonlySet<string>): Unit[]`). Delete `SiblingHero`, `routeParent`, `siblingHeroes`, `rewriteBatchItems` and their comments, the `parseSections` require and its comment, the `resolveInRepo` import, and `readFileSync` from the `node:fs` import if nothing else uses them (verify with grep). `fileExists` stays. Keep the file header accurate.
- `batch-lane.ts`: import `batchItems` instead of `rewriteBatchItems`; `rewriteItemsFor` returns `(b) => batchItems(b, manifest, outdirRel, selected)` after `selectUnits`. Fix any comment that mentions sibling text or route parents.
- `write-batch/SKILL.md`: delete the whole paragraph starting "A unit that carries `sibling_heroes` is a rewrite." (one line plus the blank line after it).

Owned paths: those three files. Prereqs: none. Shared test resource: none.

## 5. Do-not

- Do not edit tests or fixtures: they are A's planned proofs. Exception: none; a wrong test is a mismatch returned to A.
- Do not change `selectUnits` refusals or `createBatchItems`: other tests lock them. Exception: none.
- Do not touch other docs (`parallel.md`, write-review-copy): another worker owns them.
- A scope or interface change returns a mismatch with evidence; exception: a revised brief from A.

Reasons restated: tests are locked proofs; refusals are existing behavior; docs belong to brief 2; scope changes go through A.

## 6. Steps

1. Edit `batch-size-fit.ts` (criteria 1-3).
2. Edit `batch-lane.ts` (criteria 1, 2).
3. Edit `write-batch/SKILL.md` (criterion 3).
4. Run the commands in section 7; `bun install --frozen-lockfile --backend=copyfile` first in the worktree.
5. Commit with message `rewrite-copy-review U1: rewrite emits create's items, drop sibling_heroes` (no co-author line).

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u1-batch-lane -- bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts`
- `akrogon run-check --name u1-grep -- sh -c "! grep -rnE 'sibling_heroes|siblingHeroes|SIBLING_HERO_MISSING|## Rewritten units' .claude/skills .claude/workflow .claude/workspaces"`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Report

Return the commit id, the `check <label>: <exit> <path>` lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
