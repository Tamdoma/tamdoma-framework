# Brief: mandatory-rule-loading

## What
Change `loadRules` in `.claude/hooks/infrastructure/enforcement/engine.ts` so it throws, with a message naming the file and the cause, when a rule file throws on load, when a rule exports an id not in `RULE_PRIORITIES` or lacks `run`, or when any id in `RULE_PRIORITIES` has no loaded rule. The existing catch in `pretool-skill.ts` turns the throw into a block. Extend `engine.test.ts` with negative cases using a temporary rules directory: a file that throws, a file with an unknown id, a missing registered rule. Outcome: a broken rule blocks every Skill dispatch with a message that says which file, instead of running silently without it.

## Why
Today a rule that fails to load is logged to a console nobody reads and dispatch proceeds without it. Two removed rules failed this way on every spawn and nobody was blocked. The count test only runs when verify runs.

## Operator inputs
None.

## Done-criteria
1. With a rules directory containing one file that throws on import, `loadRules()` throws and the message contains that file name and the import error.
2. With one file whose id is not in `RULE_PRIORITIES`, `loadRules()` throws naming the file and the id.
3. With one registered id absent from the directory, `loadRules()` throws naming the missing id.
4. With the shipped rules directory, `loadRules()` returns exactly the `RULE_PRIORITIES` set in priority order (existing test).
5. Running `pretool-skill.ts` against a temporary broken rules directory exits with a block whose message names the broken file.
6. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
