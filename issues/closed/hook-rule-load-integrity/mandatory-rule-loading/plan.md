# Plan: mandatory-rule-loading

Debate off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1: `loadRules(rulesDir?: string)` resolves its directory as: explicit param, else `process.env.TAMDOMA_RULES_DIR`, else `path.join(__dirname, 'rules')`. The env var is the only injection seam reachable from a spawned `pretool-skill.ts`, since `runEnforcement`/`getApplicableRules` signatures stay unchanged per the design. This is not a signature change beyond the sanctioned optional param.
- D2: Missing rules directory throws instead of returning `[]` (design: zero rules is the same failure).
- D3: A `.ts` file whose `require` throws aborts the load with `Failed to load rule <file>: <cause>` — the per-file try/catch is kept only to attach the file name, then rethrows.
- D4: A loaded module whose `id` is not in `RULE_PRIORITIES`, or that lacks a callable `run`, throws naming the file and the id. After the loop, any `RULE_PRIORITIES` id with no loaded rule throws naming the missing id(s).
- D5: Two files exporting the same id throw naming the id. Same silent-drift class as the other checks; the existing `no duplicate rule IDs` test already asserts the invariant.
- D6: Plain `Error` with a precise message. The only consumer is the `pretool-skill.ts` catch, which reads `.message`; nothing discriminates on error type.
- D7: Sorting, `getApplicableRules`, `runEnforcement`, `listRules`, and all rule files are unchanged.
- D8: The end-to-end case spawns `pretool-skill.ts` via the existing `runCliHook` harness with `env: { TAMDOMA_RULES_DIR: <tmp>, TAMDOMA_TEST_SPEC_ROOT: <tmp-spec> }`. The temp spec root makes `activeWorkspace()` return null so `validateResumeDispatch` allows; a real registered skill name (`admin-pre-update-check`) passes `getSkillByName`; `runEnforcement` then throws inside the enforcement try and the hook exits 2 with the file name on stderr.

## Read-first

- `.claude/hooks/infrastructure/enforcement/engine.ts` — `loadRules` at ~line 50, `RULE_PRIORITIES`, `ALLOWED_RULE_IDS`.
- `.claude/hooks/tests/engine.test.ts` — existing smoke tests; module-level `loadRules()` call must keep passing.
- `.claude/hooks/pretool/pretool-skill.ts` — enforcement try/catch that turns the throw into exit 2.
- `.claude/hooks/tests/harness/run-hook.ts` — `runCliHook(hookPath, stdinJson, { env })`.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `TAMDOMA_TEST_SPEC_ROOT` convention.
- `.claude/hooks/types/index.ts` — `Rule` shape (`id`, `appliesTo`, `run`).
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `tool_input.args` becomes `handoffPath`; missing file parses to null safely.

## Interfaces

- `loadRules(rulesDir?: string): Rule[]` — throws on any malformed rule set; returns the full `RULE_PRIORITIES` set in priority order otherwise.
- Env: `TAMDOMA_RULES_DIR` — absolute path to a rules directory; honored only when no explicit param is passed.

## Checklist

1. `engine.ts`: add the `rulesDir` param and `TAMDOMA_RULES_DIR` fallback; missing dir throws; per-file catch rethrows with file name and cause; post-require validation throws on unknown id, missing `run`, or duplicate id; post-loop check throws on missing registered ids. Keep the priority sort and `TAMDOMA_DEV_MODE` cache-clearing.
   - Criterion: brief 1, 2, 3; design missing-dir throw.
2. `engine.test.ts`: add negative tests using `fs.mkdtempSync` directories — (a) a `.ts` file that throws at module scope, asserting the message contains the file name and the thrown cause; (b) a file exporting an id absent from `RULE_PRIORITIES`, asserting file name and id; (c) a file exporting a registered id without `run`; (d) a directory missing a registered id, asserting the missing id is named; (e) a nonexistent directory. Existing shipped-directory tests stay untouched.
   - Criterion: brief 1, 2, 3, 4.
3. `engine.test.ts`: add the end-to-end test — temp rules dir with one throwing file, `runCliHook('pretool/pretool-skill.ts', { tool_name: 'Skill', tool_input: { skill: 'admin-pre-update-check' }, session_id: 'test' }, { env: { TAMDOMA_RULES_DIR: tmp, TAMDOMA_TEST_SPEC_ROOT: tmpSpec } })`; assert `exitCode === 2` and stderr contains the broken file name.
   - Criterion: brief 5.
4. Run `bun test --isolate ./.claude/hooks/tests/engine.test.ts` (the `./` prefix is required — bare paths are name filters that run zero tests green), then `bun run hooks:selftest`, `bun run hooks:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`.
   - Criterion: brief 6 plus configured checks.

## Acceptance criteria

1. Rules dir with one file throwing on import → `loadRules()` throws; message contains file name and import error.
2. One file with id not in `RULE_PRIORITIES` → throws naming file and id.
3. One registered id absent from the directory → throws naming the missing id.
4. Shipped rules dir → returns exactly the `RULE_PRIORITIES` set in priority order (existing tests).
5. `pretool-skill.ts` against a broken rules dir → exit 2, stderr names the broken file.
6. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## Open limitation

`TAMDOMA_RULES_DIR` is process-global: any environment that sets it redirects rule loading for every hook in that process. Accepted as the test seam; it is documented here and in the code so a future operator-set value is diagnosable rather than silent.

## Dependencies

None.
