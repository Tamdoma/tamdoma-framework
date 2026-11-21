# Report: undeclared-agent-refusal

Mode: serial-solo (one unit). A implemented with no workers.

## Refresh

- Prior base 7556d9d9b, prior head ca54a883a (test commit). New base caa15235b (`origin/main`), rebased test commit bb297f91c. Main's changes since 7556d9d9b touch none of the owned or read-first paths.
- Final: base caa15235b, committed head 3569893ff. `origin/main` was rechecked before verify and had not moved.

## Changed files

- `.claude/hooks/pretool/pretool-agent.ts` (new): implements plan D3 and D6. It allows when there is no caller `agent_id`, takes a bound dispatch through `resolveDispatchByAgent`, and otherwise takes the session's open dispatches with `completed_at` and `agent_id` unset whose skill is not inline. Zero candidates means allow. Several are refused with `ambiguous-running-skill`. Exactly one is checked against its declared tools, and a skill that omits Agent is refused with `undeclared-agent`. An invalid payload, or an `agent_id` without `session_id`, is refused with `agent-lookup-failed`.
- `.claude/hooks/infrastructure/skill-registry.ts`: adds the `getSkillDeclaredTools` export (D5). It returns the union of `tools:` and `allowed-tools:`, and null when the frontmatter is unreadable. The fork check reuses the existing `isInlineSkill` (D4).
- `.claude/settings.json`: adds a PreToolUse `Agent` entry with `timeout: 8` and `onFailure: "block"` (D2).
- `.claude/hooks/AREA.md`: one Key files line for the new hook (39 lines).
- `.claude/hooks/tests/pretool-agent.test.ts`: the planned test, unchanged since the plan.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1, 2 (and brief What cases) | `akrogon run-check --name pretool-agent -- bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` | 3569893ff tree (run before commit on identical content) | 9 pass 0 fail. `check pretool-agent: 0 implementation/check-pretool-agent-1795108974011-2559752.log` |
| Red first (main) | same test | 7556d9d9b + test | 9 fail. `implementation/check-pretool-agent-red-1795108855413-2436035.log` |
| Deliberate break (real code, foreground-only filter) | same test | working tree, reverted | 8 pass 1 fail (the `claude -p` case). `implementation/check-deliberate-break-foreground-only-1795108968518-2557806.log` |
| 3 | `grep -rniE "agent tool\|subagent_type\|launch(es)? ...agents?\|spawn(s)? ...agents?\|task tool\|run_in_background" .claude/skills/*/SKILL.md` | 3569893ff tree | no match (grep exit 1). `implementation/check-criterion-3-grep-1795108979446-2562206.log`. No SKILL.md tells its model to launch agents, so no SKILL.md changed (D7). |
| Settings neighbours | `bun test --isolate` browser-hook-registration, hook-runtime-overhead, hook-syntax, admission-timing | 3569893ff tree | 44 pass 0 fail. `implementation/check-settings-registration-1795108968123-2556582.log` |
| Typecheck | `bun run hooks:typecheck` | 3569893ff tree | exit 0. `implementation/check-hooks-typecheck-1795108958825-2549632.log` |
| Configured checks | `akrogon verify` | 3569893ff | `verify leaf 3569893ff884f6eab0dc55a7e8e236397eaa5882: green`, wall 30s |

The plan's per-condition violation reds (8 cases, each failing only its own case) are recorded in `plan.md`.

## Deviations

- During the deliberate break, `git checkout` could not restore the untracked hook file. A restored it from a `$TMPDIR` backup, confirmed the break marker was gone (count 0), and reran the test green (9 pass) before the commit.

## Limitations

- No live capture of a PreToolUse `Agent` event from inside a forked skill. The test feeds the parsed field shape that shipped hooks rely on.
- Accepted by the design: a non-skill background subagent launched before a fork skill and still running during it is refused, naming that skill. A corrupted hook-state file reads as empty upstream, so the hook allows.
- The `Task` tool name is not matched. This host emits `Agent` (plan D2).

## check.fix 2026-11-19 (review-B F2, handed to A)

Refresh: the prior reviewed base was caa15235b and the reviewed head 3569893ff. B's check.repair added ecec5afbf and 47fd67f6f (F1). Rebased onto `origin/main` de201daef. The four leaf commits became 98fc91c12, 23bd0ca50, 3723399fa and 446a2d59c, with no conflicts. Main's changes since caa15235b touch none of the owned paths or `effort-guard.ts`. Handed-off base de201daef, handed-off head 1ff741e4b. `origin/main` was rechecked before verify and had not moved.

F2 fix (`plan.md` Implementation notes refines D2/D6):
- Bug: on admitted hosts 2.1.280-2.1.294 (`HOST_VERSION_FLOOR`, `effort-guard.ts:10`), `onFailure: "block"` is not honored. A throwing lookup exited 1, and those hosts treat exit 1 as allow. Realistic source: a session whose cwd is in a different git checkout than `CLAUDE_PROJECT_DIR` makes `detectRepoRoot` throw (this session's own cwd moved between checkouts), and a worktree without `bun install` fails loading `js-yaml` (seen in this leaf at plan time).
- Reproduction commit 4170e19c1 (`Test-Change:` trailer) adds one case to `pretool-agent.test.ts`. Red on 446a2d59c: `check fix-f2-red: 1 implementation/check-fix-f2-red-1795109559135-2841614.log` (exit 1, `detectRepoRoot` error).
- Fix commit 1ff741e4b: `main().catch` refuses with `agent-lookup-failed`, and the lookup modules load inside `main`.
- Proof: `check pretool-agent: 0 implementation/check-pretool-agent-1795109613379-2899665.log` (11 pass). `check fix-f2-typecheck: 0 implementation/check-fix-f2-typecheck-1795109625838-2900913.log`.
- Load failure, manual check with `node_modules/js-yaml` moved aside and restored: the hook printed `agent-lookup-failed ... Cannot find package 'js-yaml'` and exited 2. No log kept, because this was a direct hook invocation, not a test.
- `akrogon verify` on 1ff741e4b: `verify leaf 1ff741e4ba23c75be26d7a0fe56f55ef0316bd7b: green`, wall 32s.
- Criterion 3 inputs (SKILL.md files) are unchanged since B's run.

Open limitation: on 2.1.280-2.1.294, a hook timeout or a hook that cannot start is still left to the host, because only `onFailure` handles those. The Skill and Chrome entries share this. Closing it means raising `HOST_VERSION_FLOOR` to 2.1.295, a framework host contract change outside this leaf (it changes `effort-guard.test.ts` and `pretool-skill.test.ts` expectations).

## check.fix 2026-11-19, second pass (review-B "Handed to A" after the operator correction)

Refresh: prior reviewed base de201daef, reviewed head 1ff741e4b. B's repair added e77ed57a9, 612117dec and b7161cfbb. Rebased onto `origin/main` d30126676 with no conflicts (nine leaf commits). Handed-off base d30126676, handed-off head d950b86b5. `origin/main` was rechecked before verify and had not moved.

Repairs (all under brief criterion 4: live Skill dispatch below 2.1.295 is refused, and historical effort verification keeps 2.1.280):
- 64a514a31: live admission inputs in `pretool-skill`, `admission-scratch-479`, `admission-timing`, `gate-runs-outside-hooks`, `lost-receipt-replay`, `phase-advance-replays`, `session-lease-replay`, `slot-dispatch`, `subagent-stop-completion` and `posttool-skill` tests now carry 2.1.295 (one `Test-Change:` trailer per file). In `pretool-skill.test.ts` the below-floor and latest-stamp cases name 2.1.295, the admit cases use 2.1.295/2.1.296, the latest-stamp pair straddles 2.1.294/2.1.295, and the checked-in 2.1.289 transcript is now refused naming 2.1.289. `posttool-skill.test.ts` was not on B's list. A found it by running every test file holding a stamp below 2.1.295 (5 red cases, all `host-version-below-floor`). `effort-guard.test.ts` keeps its 2.1.280 historical cases unchanged.
- 7450bec93: `effort-preflight.ts` reports `LIVE_SKILL_HOST_VERSION_FLOOR`, and its test asserts that.
- d950b86b5: the full selftest found `hooks-selftest-hermeticity` red on A's own F2 case (`pretool-agent.test.ts:202`, from 4170e19c1): a `CLAUDE_PROJECT_DIR` override with no sandbox binding beside it. The case now names `TAMDOMA_TEST_SPEC_ROOT` explicitly, with the same refusal expectation. This failure was already present on 1ff741e4b, because `akrogon verify`'s checks do not run the hooks selftest.

Proofs on d950b86b5:

| Proof | Result |
|---|---|
| Criterion 4 (plan command) | 89 pass. `check live-skill-floor: 0 implementation/check-live-skill-floor-1795112425278-378837.log` |
| Criteria 1-2 | 11 pass. `check pretool-agent: 0 implementation/check-pretool-agent-1795112425678-380366.log` |
| Before the fix (rebased head, before edits) | 70 fail. `check floor-baseline: 1 implementation/check-floor-baseline-1795112102723-60399.log` |
| Neighbour suites | 265 pass `implementation/check-live-skill-floor-related-1795112223492-139367.log`, 291 pass `implementation/check-live-skill-floor-stamp-neighbours-1795112307557-204269.log` (both on the working tree, now committed unchanged) |
| Full hooks selftest | 5775 pass 0 fail, wall 73s. `check hooks-selftest: 0 implementation/check-hooks-selftest-1795112506356-382195.log` |
| Typecheck | `check live-skill-floor-typecheck: 0 implementation/check-live-skill-floor-typecheck-1795112433957-380683.log` |
| `akrogon verify` | `verify leaf d950b86b5945f97466bdaa9fb3cb11d5510b6742: green`, wall 25s |

Criterion 3 inputs are unchanged. The earlier "Open limitation" (timeout or start failure on 2.1.280-2.1.294) is closed by criterion 4: those hosts can no longer dispatch a framework skill.
