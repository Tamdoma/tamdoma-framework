# Implementation report: positional-fork-completion

Mode: serial-solo (one unit, one wave). A implemented with no workers.
Base: `43177cfb5` (refresh: fetched origin, branch already on `origin/main`, no move). Test commit `0ac3650a1`, fix commit `1cc397c66` (committed head).

## Changed files

- `.claude/hooks/posttool/skill-completion.ts`
  - D1: a new result-chain arm before NO_LOG. When the skill is positional and has no log path, it passes if effort is eligible, else it blocks `EFFORT_UNVERIFIED` with log `none`. It comes after every failure class.
  - D2: the passed result's `log` can be null, and the formatter prints `none`.
  - The `skillFailure` comment now names both producers.
- `.claude/hooks/posttool/posttool-taskstop-skill.ts`
  - D3: passes `skillFailure: 'stopped by TaskStop'` only when the stopped dispatch's skill is positional. Handoff stops are unchanged.
- `.claude/workflow/orchestrator/invoke-contract.md`
  - D5: the Step 6 positional sentence (line 118) and the notice paragraph (`none` log for a positional pass, killed-run NO_LOG scoped to runs that name a log, positional TaskStop reports SKILL_FAILURE).

## Proofs (all on 1cc397c66 working tree before commit; code identical to the committed head)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1–4 | `akrogon run-check --name c-notice -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts` | 31 pass, 0 fail | `implementation/check-c-notice-1795103429486-3940207.log` |
| 1, 2, 5 (+ `effort-i` D3 scope, `taskstop-*`) | `akrogon run-check --name c-subagentstop -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` | 17 pass, 0 fail | `implementation/check-c-subagentstop-1795103434582-3940644.log` |
| typecheck | `akrogon run-check --name typecheck -- bun run hooks:typecheck` | exit 0 | `implementation/check-typecheck-1795103442868-3946524.log` |
| checks (cheap) | `akrogon verify` | `verify leaf 1cc397c66…: green` (wall 24s) | verify receipt |

Red-before evidence and the deliberate breaks for each condition are recorded in `plan.md` (C1–C6). D4 (empty `$ARGUMENTS`) is proven by `positional-pass-empty`, which now passes, and needed no change.

## Criterion links

1. Notice cases `a positional run with no log and no failure signal passes…`, plus `positional-pass-named` and `positional-pass-empty`.
2. Notice cases for HALT, STATUS_FAILED and SKILL_FAILURE, plus `positional-halt`, `positional-failed-status` and `positional-effort`.
3. Notice cases `a handoff skill with no log path…` and `an unknown skill with no log path…`.
4. Notice case `a positional run returning Log: to a FAILED log…`.
5. `positional-taskstop`.

## Limitations

- Design cost stands: a positional fork that ends with no tool failure, no TaskStop, no HALT and no failed status passes, even if it did no work.
- A stopped positional run records one execution hard-break triage problem through the SKILL_FAILURE path (plan D3).
- No unverified criteria. No test edited after planning. No grants, no paid or live runs.
