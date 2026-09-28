# Line-numbered ownership exclusions drift

Date: 2026-09-23
Leaf: isolated-variant-workers (check.review, slot A)

## Case

The leaf's design marked sibling-owned surface in `design-variant-batch/SKILL.md` by line numbers ("36-44 except 42", "the `repairs:` block and `reads.repair`"). The Work-section rewrite then deleted the Turn 2 repair sentence — a line the merged sibling leaf `rendered-variant-review` had added (its plan D13) and depended on. The diff broke the live `repairs_with: design-variant-batch` contract declared in all three website blueprints: repair units get no injected brief (`inject.create` skips them), Turn 1 reads only `reads.create` keys, and the text bans reading `spec_path`.

## Evidence

- Base `.claude/skills/design-variant-batch/SKILL.md` Turn 2 carried the repair sentence; head drops it while `repairs:`/`reads.repair` frontmatter remains.
- Rendering a repair-item handoff produces zero `## Unit brief` sections.
- `check-batch-reads.ts` still validates repair items against `reads.repair` keys the worker never reads.

## Learning

Mark ownership by content ("the repair sentence", "the `repairs:` keys"), never by line numbers — a rewrite inside an owned range silently swallows sibling-owned lines. When a plan says "drop repair-turn language" while the repair contract stays live, the instruction contradicts the contract; flag it instead of following it.
