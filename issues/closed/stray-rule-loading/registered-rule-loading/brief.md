# Brief: registered-rule-loading

## What
- `.claude/hooks/infrastructure/enforcement/engine.ts` `loadRules`: walk `RULE_PRIORITIES` in priority order and require `rules/<id>.ts` for each registered id. A file in `rules/` that is not a registered id is never required, so its top-level code never runs. (A,B; operator 2026-10-18)
- A registered rule still blocks every Skill call, as today, when its file is missing, fails to load, exports a different id, or has no run function. The thrown message names the file and the id, and the existing pretool catch turns it into the block. (closed lock, `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md:5-6`)
- Cut, not kept beside the new path: the `readdirSync` scan, the unregistered-id throw, the duplicate-id check (one file per id cannot duplicate) and the `?? 50` priority fallbacks (every loaded id is registered). (operator: "cutting extra pointless bloat code")
- `.claude/hooks/tests/engine.test.ts`: the cases that pin the old refusal (`:91-97` rogue file throws, `:107-113` two files one id) are replaced by the new criteria below, citing the operator's decision. A shipped-folder test reads the real `rules/` folder and `RULE_PRIORITIES` and fails when a shipped `.ts` file name is not a registered id, so a rule added without registering it is caught in the framework, not by consumers.

## Why
`loadRules` requires every `.ts` file in `rules/` before checking its id (`engine.ts:56-75`), so one leftover file blocks every Skill call (#283). `pending-halt.ts` was retired on main (`e5c0d452d`) and in release `fe615c77c`. A consumer that keeps a copy (markerless install, or a locally edited file the updater keeps) is blocked on every Skill call after adoption.

## Done-criteria
1. A temp rules folder with every registered rule plus a stray `.ts` whose top level writes a marker file: `loadRules(dir)` returns the registered rules in priority order, and `pretool-skill` with `TAMDOMA_RULES_DIR` set to that folder exits 0 for the registered framework Skill input and isolated spec root of the existing `admin-factory-update` case (`engine.test.ts:120-131`). The marker file is absent after both. (A,B F1)
2. Temp folders where one registered rule's file is missing, throws on load, exports a different id, or has no run function: `loadRules` throws naming that file or id, and the same `pretool-skill` invocation as criterion 1 exits 2 naming it on stderr. (A,B F1)
3. The shipped-folder test fails on a planted `rules/stray.ts` in a copy of the shipped folder and passes on the real folder. The other direction (a registered id with no shipped file) is `loadRules` on the real folder throwing, already exercised by every suite that loads the real rules.
4. `bun test --isolate .claude/hooks/tests/engine.test.ts .claude/hooks/tests/rule-pipeline-order.test.ts .claude/hooks/tests/failure-path-close.test.ts` and `bun run hooks:verify` pass. (operator 2026-10-18: `--isolate` matches the hooks:verify runner. The shared-process run of these files is red at base from a test-state leak between rule-pipeline-order and failure-path-close, which is outside this leaf.)
5. Deliberate break: restore the folder scan, and criterion 1 turns red.

Not promised: removing stale rule files from consumers (framework-update-clean retired-files), changes to any rule's behavior.
