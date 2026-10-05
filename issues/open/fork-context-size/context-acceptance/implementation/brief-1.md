# Brief 1 (unit U1): permission-capable launcher option in session-trace.ts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/context-acceptance-u1`

## 1. Goal

Let `launchSkillSession`/`launchSkillSessionAsync` run `claude -p` without
`--dangerously-skip-permissions` for the context-acceptance leaf (plan D4). Existing
callers must see zero behavior change.

## 2. Acceptance criteria

1. `SkillLaunch` gains `skipPermissions?: boolean` (default `true`). When
   `skipPermissions === false`, the spawned argv omits `--dangerously-skip-permissions`
   and appends `--allowedTools Skill` (the Skill tool must be usable; all other tool
   permission comes from consumer settings).
2. `launchSkillSession` keeps its signature and delegates to the async variant;
   `SessionRecord.argv` reflects the actual argv so receipts show which mode ran.
3. All existing call sites compile and their tests still pass (no call site changes).
4. A test exists that asserts argv composition both ways: construct the argv through
   the real code path (export a small argv-builder if that is the smallest honest
   seam; prefer adding `buildArgv(launch: SkillLaunch): string[]` and having
   `launchSkillSessionAsync` use it) — no child spawn needed.

## 3. Read-first

- `.claude/workflow/scripts/lib/session-trace.ts` — the file you edit.
- `.claude/workflow/scripts/check-slot-scratch-run.ts` — consumer of `SkillDispatchRecord`.
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` — pattern for testing script surfaces (line 38 constructs a launch argv; check whether it imports session-trace or inlines argv).
- `.claude/hooks/tests/harness/run-hook.ts` — test harness conventions.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- Edit: `.claude/workflow/scripts/lib/session-trace.ts` only, plus one test file.
- New test location: `.claude/workflow/scripts/` tests live beside scripts in this repo? No — hook tests live in `.claude/hooks/tests/` and script-level tests like `run-test-changed.test.ts`, `run-manifest-validator.test.ts`, `run-satellite-update-replay.test.ts` live in `.claude/workflow/scripts/`. Follow that convention: name it `lib/session-trace-argv.test.ts` if tests under `lib/` run, else `session-trace-argv.test.ts` in `scripts/`. Check `package.json` test globs / `bunfig.toml` to confirm which paths `bun test` picks up before choosing.
- Interface added: `buildArgv(launch: SkillLaunch): string[]` (exported) — used by `launchSkillSessionAsync` in place of the inline argv literal.
- Owned paths: `.claude/workflow/scripts/lib/session-trace.ts` and your one new test file.
- Consumes/produces for the wave: none (independent unit).

## 5. Do-not

- Do not change any caller (`run-*.ts`, tests) or the `SessionRecord` shape beyond argv content; downstream checkers parse receipt argv.
- Do not remove or repurpose the `--dangerously-skip-permissions` flag from the default path — the default stays `true`.
- Do not add env-var plumbing, config keys, or a second launcher function; one option field is the whole change.
- Return a mismatch with evidence rather than widening scope.

## 6. Ordered steps

1. Read `session-trace.ts` fully; note the argv literal inside `launchSkillSessionAsync`.
2. Check where `bun test` picks up script tests (`package.json`, `bunfig.toml`); pick the test file location that actually runs.
3. Write the failing test for `buildArgv` (both modes).
4. Implement `buildArgv` + `skipPermissions` field; make `launchSkillSessionAsync` use it.
5. Run the changed-test command; paste results.

Advisory size: 2 files, under ~15 turns.

## 7. Commands

```
AKROGON_BASE=63829b3293997a97649cc8df207fde97d30265df bun run hooks:parity && bun run contracts:verify
```
plus `bun test` on your new test file.

## 8. Done-when, evidence and report

Commit your chunk on the detached worktree HEAD with message
`feat(context-acceptance): skipPermissions launcher option in session-trace`.
If your commit touches an existing file matched by the path rule in `src/test-files.ts`, end the message with a `Test-Change: <path> <source and reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
