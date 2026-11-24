# Brief 4 — U4: membership refusal in composition finalize prose

## 1. Goal
Document the shape-membership refusal beside the shape declaration rules in `composition-validator.md` and mirror it in `design-create-compositions/kit/contracts.md` (plan D2). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u4`.

## 2. Acceptance criteria
- `composition-validator.md` gains a membership rule in the content-rendering group (right after the "Section shape declaration"/vocabulary items ~L195-205): for every section whose declared roles are `shape` or `content_atoms[].role` and whose `component` resolves to an entry in the `_component-map.json` at `component_library_path`, every declared role must appear in that entry's `consumes_shape`. Missing role → `HALT: COMPONENT_SHAPE_MISMATCH: [page]/[sectionId] shape=[roles] component=[component]`; bound entry with absent/empty `consumes_shape` → `HALT: COMPONENT_SHAPE_UNDECLARED: [page]/[sectionId] component=[component]`. A map entry the shared rule requires (`componentRequiresShape` in `section-shape-contract.ts`) that declares no `consumes_shape` → `HALT: COMPONENT_SHAPE_UNDECLARED: [component]`. Unknown component or absent map defers to the bindings check — state that explicitly. This rule must read as its own check beside Gates 12/13, never inside `check-candidate-bindings.js`.
- `kit/contracts.md` gains a matching numbered contract row after the existing Section shape declaration/vocabulary rows (~L352-353).
- Both `HALT: COMPONENT_SHAPE_MISMATCH` and `HALT: COMPONENT_SHAPE_UNDECLARED` appear literally in `composition-validator.md`.

## 3. Read-first
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` L170-210 (rule style), L180-205 (declaration group)
- `.claude/skills/design-create-compositions/kit/contracts.md` L340-360 (numbered rules)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` `validateShapeMembership` (the executable mirror — its halt strings are the text to document)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/skills/design-create-compositions/kit/contracts.md`.
Blocks on: nothing (prose only). Created at commit: `3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37`.

## 5. Do-not
- Do not edit `check-candidate-bindings.js`, scripts, or fixtures.
- Do not renumber or rewrite existing gates; insert the rule.
- Keep the halt strings identical to the verifier's (`COMPONENT_SHAPE_MISMATCH`, `COMPONENT_SHAPE_UNDECLARED`) — the docs assertion checks `HALT: <CODE>` literally.
- Never `git stash`; WIP commit then `git reset --soft 3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37` into one commit.

## 6. Steps
1. Insert the membership rule in the validator's declaration group.
2. Add the contracts.md row.
3. Run section 7.

## 7. Commands
- `bun run test:composition-rules` — fully green including `docs: COMPONENT_SHAPE_* documented` and `shape-membership-*` fixtures.

## 8. Done-when / report
One commit; `test:composition-rules` prints `[PASS] composition rules fixtures verified`. Report commit id and result.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
