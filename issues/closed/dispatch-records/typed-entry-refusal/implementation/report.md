# Implementation report: typed-entry-refusal

Mode: serial-solo (every plan wave holds one unit). Base `916a0e59b`, head `4b4495488`, branch `typed-entry-refusal`, one rebase refresh ran 2026-10-17, already current.

## Changed files

- `.claude/hooks/userprompt/typed-entry.ts` (new): UserPromptExpansion hook. Reads `command_name`, resolves it through `resolveSkillAlias` into the live `nameMap`, and replies `{"decision":"block","reason":…}` on stdout when the skill's `argumentKind === 'handoff'`. Positional, kindless and unregistered commands exit 0 with no output.
- `.claude/settings.json`: `UserPromptExpansion` registration for the hook (no matcher, per the recorded probe shape).
- `.claude/hooks/tests/hook-syntax.test.ts`: `userprompt/typed-entry.ts` added to `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS`.
- `.claude/hooks/tests/typed-entry.test.ts` (new, committed at plan.synthesis): the five planned criterion tests.

## Commands run

- `bun test ./.claude/hooks/tests/typed-entry.test.ts` — 5/5 pass on head `4b4495488` (`check typed-entry: 0`, `implementation/check-typed-entry-1792267179324-506894.log`). Earlier run at plan.synthesis was the recorded red (`check-typed-entry-1792267122847-393130.log`).
- `bun test ./.claude/hooks/tests/hook-syntax.test.ts` — 29/29 pass on `4b4495488` (`check hook-syntax: 0`, `implementation/check-hook-syntax-1792267182382-510742.log`), including `settings.json configured hook scripts resolve` and the typed-entry entrypoint spawn.
- `bun run hooks:typecheck` — clean on `4b4495488` (`check hooks-typecheck: 0`, `implementation/check-hooks-typecheck-1792267190459-516265.log`).
- `akrogon verify` — `verify leaf 4b44954885cd4d27ffd464e298ab009d552871a6: green`; receipt log `implementation/check-cheap-1792267241955-545815.log`.

## Criterion proof

- DC1 (typed handoff skill by name or alias refused before expansion): `typed-entry.test.ts` cases "by name" and "by alias" — stdout `{decision:'block'}`, reason names the resolved skill and the Skill tool, exit 0, stderr `[tamdoma][BLOCK]`. Block reply observed at the real registry boundary; host effect `num_turns: 0` recorded in probe p2, and the hook writes no record or window by construction.
- DC2 (positional / no-kind / unregistered commands expand): `typed-entry.test.ts` cases positional, kindless fixture (scratch root, `argumentKind: null`), unregistered name — exit 0, no `decision:"block"` in stdout.

## Limitations

- The real registry contains no kindless skill today, so DC2's no-kind case runs against a one-skill scratch root (the `argumentKind: null` parse surface the hook must pass), as planned.
- Interactive block display was probed live but not saved (design limit, unchanged).
- `merge_checks` not run — merge-only by the lifecycle.
