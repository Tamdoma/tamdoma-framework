# Brief 1: U1 tree has_child_pages (plan D8)

## 1. Goal
`map-unit-types.ts` decides `has_child_pages` by tree nesting whenever any parsed IA row carries a tree prefix (plan D8, build-routes criterion 5). With no tree, today's URL descent stays.

## 2. Numbered acceptance criteria
1. When any parsed row's leading prefix contains one of `│├└─`, tree mode is on for every row. In tree mode a row's `has_child_pages` is true exactly when the next parsed row's prefix is longer than its own. Depth is read by prefix length, never a fixed width.
2. The hyphen does not count as a tree mark (inventory bullets are `- `). With no tree mark, `has_child_pages` is the current `strictDescendant` URL descent.
3. `classify`, `unit_id` and every other output field are unchanged. Unmapped rows keep `has_child_pages: null`.
4. Planned tests (already committed; do not edit): `.claude/hooks/tests/map-unit-types.test.ts`, especially the describe "tree IA: has_child_pages follows tree nesting (build-routes criterion 5)", plus `.claude/hooks/tests/keyword-duplicates.test.ts`. All of them pass.

## 3. Read-first list
- `.claude/skills/write-content/scripts/map-unit-types.ts` (`parseIaRows`, `mapRows`, `strictDescendant`)
- `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (imports `IaRow`)
- `.claude/hooks/tests/map-unit-types.test.ts` (last describe)
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owned path: `.claude/skills/write-content/scripts/map-unit-types.ts` only. No prerequisite. No shared test resource.
- `IaRow` gains `prefix: string`, the leading `/^[\s│├└─-]*/` match. The row body is `line.slice(prefix.length)`, which replaces today's `line.replace(/^[\s│├└─-]+/, '')`.
- A candidate the planner showed green:
```ts
const TREE_MARK = /[│├└─]/;
const childFlags = (rows: readonly IaRow[]): boolean[] => rows.some((row) => TREE_MARK.test(row.prefix))
  ? rows.map((row, index) => index + 1 < rows.length && rows[index + 1].prefix.length > row.prefix.length)
  : rows.map((row) => rows.some((other) => other !== row && strictDescendant(row.route, other.route)));
```
  `mapRows` computes `childFlags(rows)` once and uses `children[index]` for `has_child_pages` when `unitType !== null`.
- Update the header comment line in the file that describes rows if it becomes false. Add no other comments.

## 5. Do-not, reasons and exceptions
- Do not edit any test or fixture. Tests are locked after planning, and a red planned test is a mismatch you return to A.
- Do not change `classify`, `strictDescendant` or unit_id logic. Criterion 5 says `classify` is unchanged.
- Do not add a URL-descent fallback for a tree IA, and do not add a refusal. Both are locked design decisions (BR-1).
- Exception: a revised brief from A authorizing the change.
Reasons restated: locked tests, locked classify, locked tree rule. The only exception is a revised brief from A.

## 6. Ordered steps
1. Edit `map-unit-types.ts` per section 4 (criteria 1-3).
2. Run the commands in section 7. All pass.
3. Commit with the message `feat(write-content): tree IA decides has_child_pages by nesting (build-routes D8)`. Do not add a co-author line.
Advisory size: 1 file, under 6 turns.

## 7. Commands
- `akrogon run-check --name u1-map-unit-types -- bun test ./.claude/hooks/tests/map-unit-types.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts`
- Run `bun install --frozen-lockfile --backend=copyfile` first in your worktree.

## 8. Done-when, evidence and report
Done when every test in both files passes and the commit exists. Return the commit ID and the `check u1-map-unit-types:` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
