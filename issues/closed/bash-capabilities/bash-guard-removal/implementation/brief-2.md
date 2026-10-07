# Brief 2: align tests and fixtures after the Bash guard removal

## 1. Goal

Delete tests of removed code, trim mixed test files to their Write/Edit/Skill/Read cases, and add the lease-observer test. Plan decisions D6–D10. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u2` (you are in it; it is based on the lane commit that already contains U1's deletions and the new `pretool/pretool-bash-lease.ts`).

## 2. Numbered acceptance criteria

1. `bun run hooks:selftest` exits 0 (all tests under `.claude/hooks/tests/`).
2. `bun run hooks:typecheck` exits 0.
3. `git grep -l "pretool-bash-astro-init\|classifySpecBashMutation\|variant-builder-no-browser\|integration-write-non-canonical" .claude/` is empty outside `learnings/`.
4. New `tests/pretool-bash-lease.test.ts` proves at the real spawned-hook boundary: (a) payload `session_id` matching the lease file's `session_id` advances `last_seen` past `LEASE_REFRESH_THROTTLE_MS`; (b) a payload `session_id` different from the lease's leaves `last_seen` unchanged; (c) malformed stdin (`{`) exits 0; (d) no lease file / absent `.spec` exits 0. All four exit 0.
5. `pretool-bash-lease` payload cases for the prescribed command forms (`blepsis screenshot T dir/shot.png`, `blepsis html T > dir/page.html`, `bun run integration lens upload --dir x --agent-acknowledged-write true`, `sed -i 's/a/b/' f.md`, `paste a b | grep x`, `bun -e 'require("fs").writeFileSync("f","x")'`) all exit 0 — fold into the new test file's spawning section.
6. `integrations/tests/lens-closure-proof.test.ts` keeps its runner and closure assertions green: `bun test --isolate integrations/tests/lens-closure-proof.test.ts` (or its exclusion note if the file is already covered by selftest only).

## 3. Read-first list

- `.claude/hooks/tests/harness/temp-project-root.ts` and `harness/run-hook.ts` — spawn/env helpers and `TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` env pattern.
- `.claude/hooks/tests/session-lease-replay.test.ts` — lease file shape (`{session_id, last_seen}`), `TAMDOMA_TEST_NOW_MS` override usage.
- `.claude/hooks/infrastructure/session-lease.ts` — `refreshLease` throttle (:31), `leaseNow` (:73).
- Each file listed below at its named lines.
- `ponytail.md` in the implement-issue skill folder (read it).

## 4. Change list and needed interfaces

Delete: `tests/classify-spec-bash-mutation.test.ts`, `tests/variant-builder-no-browser.test.ts`, `tests/integration-write-non-canonical.test.ts`.

Create `tests/pretool-bash-lease.test.ts` (criteria 4-5): temp project root, write a lease file at `<temproot>/.spec/orchestrator/session-lease.json` (`{session_id:'sess-a', last_seen: <now-120000>}`), spawn `bun .claude/hooks/pretool/pretool-bash-lease.ts` with `env { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: <temproot>/.spec, TAMDOMA_TEST_NOW_MS: <now>, TAMDOMA_TEST_MODE: 'true' }`; re-read lease. Foreign-lease case: lease file `session_id:'sess-b'`, payload `session_id:'sess-a'`, `last_seen` unchanged. Follow `run-hook.ts`/`spawnSync` patterns used by `business-write-process.test.ts`.

Trim `.claude/hooks/tests/write-lane-reachability.test.ts`:
- Remove `classifySpecBashMutation` require (:32) and every fixture constant used only by removed tests (`INVALID_SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER`, `SCHEMA_EFFECTIVE_STDIN_CASES`, `QUOTED_HEREDOC_LIKE_SCRIPT_ARGUMENT`, `QUOTED_HERE_STRING_LIKE_SCRIPT_ARGUMENT`, `COMMENTED_*`, `NON_STDIN_INTERPRETER_REDIRECTIONS`, `SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER` if classifier-only — verify each by grep before deleting).
- `workspace namespace boundaries` test (:523): drop the `classifySpecBashMutation` loop and the spawned `pretool-bash-astro-init.ts` half; keep `decideSpecPath` assertions and the spawned Write `index.ts` half.
- Delete tests at ~:590-1073 (all `Bash classifier …` and `spawned Bash hook …` tests) and `batch-lane module commands pass the guard` (:1175).
- `enforcement PreToolUse entrypoints block malformed JSON and protocol shapes` (:1075): drop the `{ path: 'pretool/pretool-bash-astro-init.ts' }` scripts entry; keep index.ts + pretool-skill.ts entries. The observer is intentionally fail-open and covered by its own test, not this block-on-bad-input list.
- `hook stdin aliases preserve precedence and observational readers stay fail-open` (:1101): replace the two `pretool-bash-astro-init.ts` spawns with `pretool-bash-lease.ts` spawns and flip expectations to exit 0 for both snake_case and camelCase payloads (observer never blocks); keep the `pretool-read` `'42'` and userprompt cases.
- `batch-lane module commands pass the guard` (:1175): delete — it calls only the removed classifier. Its lane behavior is still proven by `check-batch-lane-trace`/`batch-*` tests; name that kept coverage in your report.

Trim `.claude/hooks/tests/browser-policy-hooks.test.ts`: remove `blockedBash`/`allowedBash`/`scaffoldingCommand` from `HookCases`, `bashHookPath`, both Bash tests and the scaffolding test; keep the three Skill tests and the timeout test rewritten as: Bash matcher exists, hook count 1, timeout 8 — read from `settings.json` only, no spawn of the deleted path (or spawn the new observer path if you keep a spawn, expecting exit 0).

Trim `.claude/hooks/tests/browser-policy.test.ts`: drop `classifyBrowserCommand` import and the three command tests plus the chrome-launch test; keep `classifyBrowserSkillName`/`classifyBrowserMcpRecord` loops. Trim `browser-path-policy.test.ts`: drop `BlockedCommandCase`, the two Bash tests, and the `normalizeInvocation('Bash',…)` imports; keep the Skill/Agent loop and WebFetch test.

Trim `tests/fixtures/browser-policy/hook-cases.json`: remove `blockedBash`, `allowedBash`, `scaffoldingCommand`; keep `blockedSkill`, `allowedSkills`. Trim `tests/fixtures/browser-policy/classifier-cases.json`: remove `allowedCommands`, `blockedCommands`, `unrelatedCommands`; keep `skillCases`, `mcpCases` — check `browser-policy.test.ts` and `browser-path-policy.test.ts` interfaces match.

Trim `.claude/hooks/tests/business-write-process.test.ts`: delete `runBash` helper (:119), the `AC3 cp` test (:176), the `AC4 … mkdir -p … cp` test (:227), the `FIX1 AC7 truncate` test (:241), and update the stale header comment (:7-16) to describe Write/Edit-only coverage (drop the dev-lens-connector subtree copy ONLY if nothing else needs it — `runEnforcement` is not invoked by index.ts, so the copy is probably dead; verify by removing it and running the file).

Trim `.claude/hooks/tests/batch-assignment-staging.test.ts`: remove the `classifySpecBashMutation` require (:10) and its two calls (:21-22); keep `validateSpecPath`/`decideSpecPath` lines.

Trim `.claude/hooks/tests/rule-pipeline-order.test.ts:171-172`: delete the two removed rule IDs from the expected `listRules()` join string; keep `browser-path-policy` in position.

Trim `.claude/hooks/tests/hook-syntax.test.ts`: replace `'pretool/pretool-bash-astro-init.ts'` with `'pretool/pretool-bash-lease.ts'` in `HOOK_FILES` (:43) and `ENTRYPOINT_HOOKS` (:169).

Trim `integrations/tests/lens-closure-proof.test.ts` (:849-858): delete the `canonicalCommand`/`hookPath`/`spawnSync` hook-stage assertions; keep the `handoffPath` write (it still feeds `--connector-handoff`? — check: the runner does NOT require `--connector-handoff`; if the only consumer of `handoffPath`/`handoffArgument` was the hook stage and the runner args include the flag anyway for shape, keep the args as-is unless the flag is now rejected — verify `integrations/_runner.ts` argument handling; runner ignores unknown flags per parseCliArgs) and the runner/closure assertions.

Owned paths: the listed test files and fixtures only. Do not touch source under `hooks/`, `settings.json`, docs, `checksums.json`.

## 5. Do-not, reasons and exceptions

- Do not resurrect or stub the deleted source files; tests asserting their behavior are deleted with them — the brief outcome (remove all Bash PreToolUse enforcement) is the cited source for every deleted expectation.
- Do not raise any `timeout:` value — #133's slow case is gone with its code; raising a timeout is foreclosed.
- Do not keep Bash cases "to be safe" — kept Write/Edit/Skill/Read cases are the regression guards; report which kept test covers which kept behavior.
- Do not edit `engine.test.ts` — it derives expectations from `RULE_PRIORITIES` and stays green.
- A source file you must change (e.g. an unexpected type the removed fixture needs) is a mismatch — return it, do not patch around.

Restated: test deletions cite the leaf's removal outcome; no timeout changes; any needed source edit is a mismatch back to A.

## 6. Ordered steps

1. `bun install` if needed. Delete the three test files; write `pretool-bash-lease.test.ts`; run it alone: `bun test .claude/hooks/tests/pretool-bash-lease.test.ts` (criteria 4-5).
2. Trim `write-lane-reachability.test.ts` per list; run `bun test .claude/hooks/tests/write-lane-reachability.test.ts` (criterion 1 partial).
3. Trim browser-policy trio + fixtures; run those three files.
4. Trim `business-write-process`, `batch-assignment-staging`, `rule-pipeline-order`, `hook-syntax`; run each.
5. Trim `lens-closure-proof.test.ts`; run `bun test integrations/tests/lens-closure-proof.test.ts` (criterion 6).
6. Full `bun run hooks:selftest` and `bun run hooks:typecheck` (criteria 1-2); `git grep` sweep (criterion 3).

Advisory size: ~12 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062`, plus `bun run hooks:selftest` and `bun run hooks:typecheck` as above.

## 8. Done-when, evidence and report

Done when criteria 1-6 pass with pasted outputs. One commit on this detached HEAD. Every changed old test file needs a `Test-Change: <exact path> <source and reason>` trailer citing this leaf's removal outcome; the new test file commit notes it adds a case, no existing expectation changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
