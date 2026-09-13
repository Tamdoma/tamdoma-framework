# Implementation brief: mandatory-rule-loading

## 1. Goal

Make `loadRules` in `.claude/hooks/infrastructure/enforcement/engine.ts` fail closed: throw on a missing rules directory, a rule file that throws on load, an unknown rule id, a missing `run`, a duplicate id, or a registered id with no loaded rule. The existing `pretool-skill.ts` catch turns the throw into a block naming the file. Implements plan decisions D1–D8.

## 2. Acceptance criteria

1. Rules dir containing one `.ts` file that throws on import → `loadRules()` throws; message contains the file name and the import error.
2. One file whose id is not in `RULE_PRIORITIES` → throws naming the file and the id.
3. One registered id absent from the directory → throws naming the missing id.
4. Shipped rules dir → returns exactly the `RULE_PRIORITIES` set in priority order (existing tests keep passing).
5. `pretool-skill.ts` spawned against a broken rules dir → exit 2, stderr names the broken file.
6. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## 3. Read-first

- `.claude/hooks/infrastructure/enforcement/engine.ts` — `loadRules`, `RULE_PRIORITIES`, `ALLOWED_RULE_IDS`.
- `.claude/hooks/tests/engine.test.ts` — existing tests; module-level `loadRules()` must keep passing.
- `.claude/hooks/pretool/pretool-skill.ts` — enforcement try/catch → `exitBlock`.
- `.claude/hooks/tests/harness/run-hook.ts` — `runCliHook(hookPath, stdinJson, { env })` for the e2e test.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `TAMDOMA_TEST_SPEC_ROOT` convention.
- `.claude/hooks/types/index.ts` — `Rule` shape.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `tool_input.args` → `handoffPath`; missing file is safe.
- `.claude/hooks/tests/` — copy the temp-dir and `runCliHook` patterns already used there.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `engine.ts`: `loadRules(rulesDir?: string): Rule[]`. Directory resolution order: explicit param → `process.env.TAMDOMA_RULES_DIR` → `path.join(__dirname, 'rules')`. Missing dir throws. Per-file catch rethrows `Failed to load rule <file>: <cause>`. Post-require: unknown id or missing `run` throws naming file and id; duplicate id throws naming the id. Post-loop: missing registered ids throw naming them. Keep priority sort and `TAMDOMA_DEV_MODE` cache clearing. No other signature changes.
- `engine.test.ts`: new negative tests using `fs.mkdtempSync` temp dirs, plus the e2e spawn test. Existing tests untouched.
- `pretool-skill.test.ts` and `pretool-web-surface.test.ts`: copy `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` into each test's temp root (same copy pattern `pretool-skill.test.ts` already uses for `.claude/schemas`). Required because `integration-write-non-canonical.ts` reads that file at module load via `resolveInRepo`, and fail-closed now surfaces the missing fixture instead of swallowing it. Fixture completion only — no assertion or logic changes in these files.
- No new files, no new exports, no changes to rule files or `pretool-skill.ts`.

## 5. Do-not, reasons and exceptions

- Do not change `runEnforcement`, `getApplicableRules`, `listRules`, `normalize.ts`, `pretool-skill.ts`, or any file under `rules/` — plan D7; the design owns `engine.ts`/`engine.test.ts` plus the two fixture completions named in section 4.
- Do not add a custom Error subclass — plan D6; the only consumer reads `.message`.
- Do not restore removed rules or change rule contents — design exclusion.
- Do not write anything under `issues/` in the worktree — artifacts live only in the registered checkout.
- Do not weaken or delete existing tests.
- If a requirement conflicts with actual code, return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: scope is the two owned files plus the two named fixture completions; interfaces are locked by the design; artifacts outside the worktree would fail the clean-tree gate. Exception: a revised brief from B.

## 6. Ordered steps

1. Write the failing tests first in `engine.test.ts` (criteria 1, 2, 3, 5): temp-dir cases for throwing file, unknown id, missing `run`, missing registered id, nonexistent dir; e2e `runCliHook('pretool/pretool-skill.ts', { tool_name: 'Skill', tool_input: { skill: 'admin-pre-update-check' }, session_id: 'test' }, { env: { TAMDOMA_RULES_DIR: tmp, TAMDOMA_TEST_SPEC_ROOT: tmpSpec } })` asserting exit 2 and the file name on stderr. Run `bun test --isolate ./.claude/hooks/tests/engine.test.ts` and capture red output.
2. Edit `engine.ts` `loadRules` per section 4 (criteria 1–4). Rerun the same test file; capture green.
3. Add the schema fixture copy to `pretool-skill.test.ts` and `pretool-web-surface.test.ts` temp-root setup (criterion 6). Run `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/pretool-web-surface.test.ts` and capture green.
4. Run the section-7 command; capture output.

Advisory size: 4 files, under 16 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394`.

## 8. Done-when, evidence and report

All six acceptance criteria verified with pasted command output: red-then-green for the new tests, the e2e spawn showing exit 2 with the file name, and the section-7 command exiting 0.

Changed files and reasons: `.claude/hooks/infrastructure/enforcement/engine.ts` (fail-closed `loadRules(rulesDir?)` with `TAMDOMA_RULES_DIR` fallback); `.claude/hooks/tests/engine.test.ts` (7 new tests: missing dir, throwing file, unknown id, missing `run`, duplicate id, missing registered ids, e2e spawn); `.claude/hooks/tests/pretool-skill.test.ts` and `.claude/hooks/tests/pretool-web-surface.test.ts` (fixture completion: copy `lens-connector-handoff.schema.json`, plus `operator-invariant.schema.yaml` in web-surface, into temp roots — fail-closed surfaced module-load reads previously swallowed).
Tests run: `bun test --isolate ./.claude/hooks/tests/engine.test.ts` red 5 pass/7 fail → green 12 pass/0 fail; `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/pretool-web-surface.test.ts` 26 pass/0 fail; `bun run hooks:selftest` 1323 pass/0 fail; `bun run hooks:typecheck` exit 0; `bun run hooks:parity` 13 pass/0 fail; `bun run contracts:verify` ok (pre-existing warnings).
Known limitations: `loadRules` reports the first bad file rather than aggregating; new-test temp dirs are not cleaned up (matches suite convention); `TAMDOMA_RULES_DIR` is process-global (documented in plan).
Unverified criteria: none.
