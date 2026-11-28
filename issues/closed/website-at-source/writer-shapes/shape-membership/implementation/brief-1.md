# Brief 1 — U1: shared declaration rule in the contract

## 1. Goal
Add the shared `componentRequiresShape` export to the section-shape contract (plan D1). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u1`.

## 2. Acceptance criteria
- `section-shape-contract.ts` exports `SHAPE_OPTIONAL_CATEGORIES`, an `EntryShape` type, and `componentRequiresShape(componentId, entry)` with union semantics: `false` when `entry.category` is an optional category; else `true` when `entry.content_rendering === true`, `componentId` starts `comp-section-`/`comp-block-`, `entry.source === 'content'`, `entry.contentArea` is truthy, or `Array.isArray(entry.consumes_shape)`; else `false`.
- `section-shape-contract.md` gains a short section naming the function as the one declaration rule's home.

## 3. Read-first
- `.claude/skills/_shared/schemas/section-shape-contract.ts` and its `.md` sibling
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (`validateShapeMembership` already calls `componentRequiresShape`)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: `.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/schemas/section-shape-contract.md`.
Interface to honor: `componentRequiresShape(componentId: string, entry: EntryShape): boolean` where `EntryShape = { category?: string; source?: string; contentArea?: unknown; content_rendering?: boolean; consumes_shape?: unknown }` (fields unknown-typed except the two string ones; validate `consumes_shape` with `Array.isArray`). `SHAPE_OPTIONAL_CATEGORIES` = `['atoms','navigation','form-elements','layout','overlays']`. Blocks on: nothing. Created at commit: `98bfa1d0c3245da0ae42b809502fbb4e99ce9d6c`.

## 5. Do-not
- Do not touch any caller, fixture, or test — consumers are other units.
- Do not rename existing exports or change the vocabulary.
- A planned test that is red for missing later units is expected; return a mismatch only if the rule itself is contradicted.
- Never run `git stash`; commit WIP and `git reset --soft 98bfa1d0c3245da0ae42b809502fbb4e99ce9d6c` into one commit before returning.

## 6. Steps
1. Read the contract file end to end; add the type, constant, and function after the vocabulary exports.
2. Add a short paragraph in the `.md` sibling under Migration Notes naming the function as the single declaration rule.
3. Run section 7 commands; the shape-membership fixture asserts and the union case table must be green.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` — expect red only in: "both consumers call componentRequiresShape…" (U2/U3 pending), and all three `components-step` tests (U5/U6 pending). Everything else must pass.
- `bun .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` — expect red only in the two `docs: COMPONENT_SHAPE_*` assertions (U4 pending); all fixture cases incl. `shape-membership-*` must pass.

## 8. Done-when / report
Exports exist, union cases green, one commit on the worktree head. Report: commit id, the two command results citing expected-vs-actual reds.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
