# Brief 2 (U2): the log-route gate on pending bytes

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/log-facts-reader-u2`

## 1. Goal

Rewrite `.claude/hooks/validation/validate-log-route.ts` onto the shared reader (plan D4): keep path classification, skill resolution and subroutine-existence checks; drop the `## Summary`/Route-line/Coverage-line form rules; call `parseLogFacts` on the proposed content with context from `logFactsContextForLogPath`. Prove pending-write semantics with spawned PreToolUse Write/Edit payloads through `.claude/hooks/index.ts` in `validate-log-route.test.ts`.

## 2. Numbered acceptance criteria

1. A first Write of a log with valid frontmatter facts is allowed while no file exists on disk — proven by a spawned `bun .claude/hooks/index.ts` PreToolUse Write payload (exit 0) with a declared-output window opened and the handoff JSON present.
2. An Edit whose `old_string`/`new_string` change valid facts into invalid ones (e.g. `coverage: complete` → residue with empty obligations, or a `result` dropped from `done` to `not_run` contradicting `written`) is blocked (exit 2, block message naming the fact) although the disk revision is valid.
3. An Edit repairing an invalid disk log (adds the missing `coverage`) is allowed.
4. A Write whose `units` omit or add a `unit_id` vs the handoff's `work.items[].unit_id` is blocked naming the differing ids.
5. A `units[].result` value outside `done|failed|not_run` is blocked naming the value.
6. The #136-shaped compact batch body (frontmatter facts present, no `## Summary`) is allowed; a log with neither frontmatter facts nor the old body format is blocked; an old-format body (`## Summary` + last `Coverage:` line, optional `Route: local-plan:`) is allowed through the conversion boundary.
7. Function checks survive: unknown skill name → `log-route-skill-unknown`; context route naming an unresolvable subroutine id or `local_plans` id with no subroutine file → `log-route-file-missing` naming the id; `whole-skill` on a skill whose route resolves non-empty stays blocked (`log-route-unknown`).
8. `git grep -n "## Summary\|logSummaryRegion\|Route:" .claude/hooks/validation/validate-log-route.ts` shows no body-parsing remnants.
9. `bun test ./.claude/hooks/tests/validate-log-route.test.ts` passes with the new spawned cases; `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/validation/validate-log-route.ts` (current file; salvage path classification, `subroutineFileExists`/`missingSubroutines`, `whole-skill` rule)
- `.claude/hooks/infrastructure/log-facts.ts` (the new module — land in lane commit first; if absent in your worktree, wait for A)
- `.claude/hooks/index.ts:180-280` (stdin dispatch, Edit reconstruction at `getContent`, exit codes: `exitAllow` = 0, `exitBlock` = 2)
- `.claude/hooks/tests/write-lane-reachability.test.ts:530-560` (spawnSync pattern: `env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }`, `cwd: SOURCE_ROOT`)
- `.claude/hooks/tests/harness/temp-project-root.ts` + `.claude/hooks/tests/declared-output-window.test.ts:390-460` (opening a window in-process after `createTempProjectRoot`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts:45-80` (`openDeclaredOutputWindow` signature: normalized handoff path, `{handoff_path, exact_paths, directory_roots}`, optional dispatch identity — supply `{session_id:'s', skill:'<name>', log_path}` so a dispatch record also exists)
- `.claude/hooks/infrastructure/paths.ts` (`normalizeRepoRelative` for paths stored in the window)
- `.claude/hooks/tests/validate-log-route.test.ts` (existing file to rewrite)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`.claude/hooks/validation/validate-log-route.ts` — replace the body. Keep: `isSkillLogPath`, `extractSkillName`, skill resolution and its block, `subroutineFileExists`, `missingSubroutines`, `block()` and `LogRouteResult`. Remove: `logSummaryRegion` import, `ROUTE_LINE_PATTERN`, `COVERAGE_LINE_PATTERN`, `LOCAL_PLAN_PREFIX`, `coverageResult`, `logBody`, and the Route-line scan. New flow after skill resolves: `const context = logFactsContextForLogPath(filePath)`; on `null` return block `log-facts-context-missing` with repair "log_path is not the declared output of a dispatched handoff"; `const facts = parseLogFacts(content, context)` inside no try — import the class and call directly, letting `UnresolvedLogFacts` map to `block('log-facts-unresolved', error.message, filePath)` via a narrow `catch (e) { if (e instanceof UnresolvedLogFacts) return block(...); throw e; }`; then the kept checks: `missingSubroutines(skill.name, context.entries)` and `missingSubroutines(skill.name, facts.local_plans)` → `log-route-file-missing`; `whole-skill` context route still resolves only when valid (subroutines dir absent or `routes['whole-skill']` empty) → else `log-route-unknown`. The empty-content early return stays (unreconstructable Edit).

`.claude/hooks/tests/validate-log-route.test.ts` — rewrite around a `createTempProjectRoot` root. Fixture skills: keep `dev-test-skill` (routes `default: [phases/one, phases/two]`, `quick: [phases/one]`), `dev-ws-skill` (`whole-skill: [phases/one]`), `dev-nosub-skill` (no subroutines, no routes). For gate tests needing a handoff: write `handoff.json` under `tempRoot/.spec/orchestrator/handoffs/`, open the window in-process via `openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), {handoff_path: <rel>, exact_paths: [normalizeRepoRelative(logPath)], directory_roots: []}, Date.now(), {session_id:'t', skill:'<skill>', log_path: <rel>})`, then spawn `bun .claude/hooks/index.ts` with the PreToolUse payload on stdin and assert `status === 0|2` and the block text. Keep pure-function tests that call `validateLogRoute` directly for skill-unknown and whole-skill paths (they need no context when the gate short-circuits before context — verify: unknown skill blocks before context lookup; keep that ordering).

New fixture logs under `.claude/hooks/tests/fixtures/log-facts/`: `batch-136.md` (the #136 compact body with valid facts frontmatter including `units`), `slot-audit-142.md` (facts + free-prose body mimicking composition-slot-audit's shape), `old-format.md` (## Summary + Coverage last, no facts), `contradictory.md` (`coverage: complete` + `status: partial`), `neither-format.md` (no facts, no Summary/Coverage).

## 5. Do-not, reasons and exceptions

- Do NOT touch `log-facts.ts`, post-write consumers, `context-build.ts`, templates or SKILL.md files — other units own them. Exception: none.
- Do NOT weaken kept function checks (skill resolution, subroutine existence, whole-skill rule).
- Do NOT spawn the hook with `cwd` = the leaf worktree (checkpoint-gate-worktree-destruction lesson: use the temp root as `CLAUDE_PROJECT_DIR` and run `bun <abs index.ts>` with `cwd: SOURCE_ROOT` like write-lane-reachability).
- Do NOT keep any test asserting `## Summary`, Coverage-last or Route-line placement — those rules are retired (brief criterion 6 replaces them).
- If the window lookup cannot work in a spawned test (state file shape mismatch), return a mismatch with evidence, never a stubbed context.

Reasons restated: the gate judges proposed bytes only, and its tests must exercise the real PreToolUse path.

## 6. Ordered steps

1. In the worktree, confirm `log-facts.ts` exists (A cherry-picks U1 first; if missing, stop and report).
2. Write the new `validate-log-route.test.ts` spawned cases first (they will fail against the old gate — record one fail-first paste in your report).
3. Rewrite `validate-log-route.ts` per section 4.
4. Add the fixture logs.
5. Run `bun test ./.claude/hooks/tests/validate-log-route.test.ts`, `bun run hooks:typecheck`, `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`.
6. Commit: `log-facts-reader U2: log-route gate reads facts from pending bytes`. Existing test file is rewritten wholesale — add `Test-Change: .claude/hooks/tests/validate-log-route.test.ts rewritten per leaf brief: body-form rules retired by log-facts contract (brief/design: facts live in frontmatter; Route/Summary/Coverage placement rules removed)` trailer.

Advisory size: ~4 files, under 40 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/validate-log-route.test.ts
bun run hooks:typecheck
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify
```

`bun install --frozen-lockfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
