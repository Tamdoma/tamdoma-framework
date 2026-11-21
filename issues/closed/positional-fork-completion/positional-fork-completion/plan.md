# Plan: positional-fork-completion

Base: `43177cfb5` (AKROGON_BASE). Worktree: `/home/ivan/.akrogon/worktrees/framework/positional-fork-completion`.

## Read first

- `.claude/hooks/posttool/skill-completion.ts:162-182` (codes, `CompletionResult`, `formatCompletionNotice`), `:218-219` (`skill`, `isHandoffSkill`), `:272-305` (killed-run arm, handoff-only by declared/resolved log), `:348-431` (signal, failure evidence, effort eligibility, result chain).
- `.claude/hooks/posttool/posttool-taskstop-skill.ts:154-185` (TaskStop completion call).
- `.claude/hooks/posttool/subagentstop-skill.ts:180-200` (SubagentStop passes the handback or last message as `terminalEvidence`).
- `.claude/hooks/posttool/posttool-failure-skill.ts:73-96` (only producer of `skillFailure`, exits with no dispatch).
- `.claude/workflow/orchestrator/invoke-contract.md:118,120` (Step 6 positional sentence and the notice paragraph).
- Tests: `.claude/hooks/tests/completion-result-notice.test.ts` (block `positional completion`), `.claude/hooks/tests/subagent-stop-completion.test.ts` (cases `positional-*`, plus existing `effort-i`, `taskstop-synth`, `taskstop-space`).
- Grounding: `docs/reference-index.md` → `.claude/hooks/AREA.md`. Lesson `learnings/LESSONS.md:88` (TaskStop is its own terminal event, fires no SubagentStop). No other lesson applies. Gap: none.

## First plan step (design): which path printed #738

Answered by the spawned case `positional-pass-named` before the change (log `implementation/check-plan-red-c1-subagentstop-1795103271543-3877508.log`): real `pretool-skill.ts` admission plus the forked receipt creates a dispatch record keyed by the bare argument, bound to the agent, carrying `expected_pin {claude-opus-5-5, medium}` (asserted in `positional-effort`). SubagentStop then completes it and queues exactly #738's text: `Skill test-positional-worker blocked: NO_LOG — file: none, field: outputs.log_path — skill output and handoff name no log path. Log: none`. So #738 came from the SubagentStop path through `completeDispatch` with a record, and the effort clause of criterion 2 applies (a record exists).

## Decisions

- **D1 Positional pass arm.** In the result chain (`skill-completion.ts:423`), before the `logPath === null` NO_LOG arm, add one arm: `logPath === null && skill?.argumentKind === 'positional'` → `effortEligible ? passed (log null) : blocked EFFORT_UNVERIFIED (file null, field null, detail "effort evidence unverified", log null)`. It sits after every failure class (context delivery, skill failure, log failure, HALT, STATUS_FAILED, GATE_FAILED, GATE_UNRUN), so any fired class wins. Handoff skills and unknown skills (`skill === null`) still fall to NO_LOG. A positional run whose output names `Log: <path>` has `logPath` set and is judged by the log exactly as today. No `processVerifiedSkillCompletion` call, no deferred progression, no phase progression for a positional pass (design exclusion).
- **D2 Nullable passed log.** `CompletionResult` passed variant becomes `log: string | null`. `formatCompletionNotice` prints `Skill <s> passed — log: none` for null. Only the formatter reads `log` on the passed variant (`:179`). The existing passed construction at `:429` keeps `log: logPath`.
- **D3 TaskStop failure signal (design open question).** `posttool-taskstop-skill.ts` passes `skillFailure: 'stopped by TaskStop'` to `completeDispatch` when `getSkillByName(dispatch.skill)?.argumentKind === 'positional'`; handoff dispatches keep today's call unchanged. Reason: a positional TaskStop has no log, so after D1 nothing else would block it; a handoff TaskStop already blocks NO_LOG without a log and, with a complete log, is judged by that log (existing `effort-i` expects progression), so widening the signal to handoff runs would change behavior outside this leaf. Effect accepted: SKILL_FAILURE records `failure_evidence` and one execution hard-break triage problem for the stopped positional dispatch, the same treatment a harness Skill failure gets. Update the `skillFailure` field comment at `skill-completion.ts:128-129` to name both producers.
- **D4 Empty `$ARGUMENTS` (design open question).** Proven, no change: `positional-pass-empty` runs pretool, receipt and SubagentStop with args `""` and reaches the same completion (red today with the same NO_LOG notice, so the record keyed `""` is created, bound and completed). It must pass after D1.
- **D5 Doc.** `invoke-contract.md:118`: replace "its log carries frontmatter facts per log-facts-contract.md" with: a positional skill names no log path; its completion passes when no failure class fires and effort is verified, and a `Log:` path it returns is read and judged as for handoff skills. `:120`: "`passed` with the log path" gains "(or `none` for a positional run with no log)", and the killed-run sentence is scoped to a run whose handoff or output names a log; a positional fork stopped by TaskStop reports SKILL_FAILURE.
- **D6 Shared lines with leaf halt-outranks-residue.** That leaf reorders the residue and HALT arms of the same chain (`:415-423`). No blocked-by. D1 adds an arm below GATE_UNRUN and does not touch the residue/HALT arms. The positional HALT case here (criterion 2) stays green under either order; the second leaf to merge rebases and keeps both leaves' fixtures green.

Brief/design conflict: none found.

## Done-criteria, proofs and conditions

Runner: `bun test --isolate <file>` (the repo's `test:*` script form). Size: seconds (notice file ~0.2s, subagent-stop file ~10s). Rerun trigger: any change to `skill-completion.ts`, `posttool-taskstop-skill.ts`, `subagentstop-skill.ts`, `pretool-skill.ts` admission or the two test files. No model stage, no recording, no paid or live call. No credentials (`akrogon status` shows no `Missing:` lines).

P1 = `akrogon run-check --name c-notice -- bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts`
P2 = `akrogon run-check --name c-subagentstop -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts`

| # | Observable result | Boundary | Test (file › case) | Proof |
|---|---|---|---|---|
| 1 | Positional fork, no log, no failure signal → `passed`; notice has neither `blocked` nor `NO_LOG` | `completeDispatch` with a record (both channels); real hook processes pretool → receipt → SubagentStop | notice › `a positional run with no log and no failure signal passes on a {background,foreground} dispatch`; subagent-stop › `positional-pass-named`, `positional-pass-empty` | P1, P2 |
| 2 | Positional HALT (via terminalEvidence), failed status, skill failure → blocked with that code; record + unverified effort → `blocked: EFFORT_UNVERIFIED` | same | notice › `a positional HALT…`, `…failed status…`, `…skill failure…`; subagent-stop › `positional-halt`, `positional-failed-status`, `positional-effort` | P1, P2 |
| 3 | Handoff skill with no log path, unknown skill → `blocked: NO_LOG` | `completeDispatch` | notice › `a handoff skill with no log path…`, `an unknown skill with no log path…` (plus existing `run without its log`) | P1 |
| 4 | Positional `Log: <path>` to FAILED log → `blocked: LOG_RESULT_FAILED` | `completeDispatch` with `toolOutput` | notice › `a positional run returning Log: to a FAILED log…` | P1 |
| 5 | Positional fork stopped by TaskStop → `blocked` | real `posttool-taskstop-skill.ts` process | subagent-stop › `positional-taskstop` | P2 |

Regression held by existing cases in the same files: `effort-i` (handoff TaskStop with log still progresses, guards D3's scope), `taskstop-synth`, `taskstop-space`, `effort-g`, all `completion result notice` kinds.

### Conditions checked per criterion (decision → case → red evidence)

Each red was produced by a temporary edit to `skill-completion.ts`, discarded (file restored from a copy; `git status` shows only the two test files modified).

- C1 (criterion 1, main result): before D1 every positional no-log run ends NO_LOG. Red: `check-plan-red-c1-notice-b-1795103329196-3909254.log` (2 notice cases, received `blocked: NO_LOG … Log: none`), `check-plan-red-c1-subagentstop-1795103271543-3877508.log` (`positional-pass-named`, `positional-pass-empty`, `positional-effort`).
- C2 (criterion 2 and 4, "pass sits after every failure class"): violation V1 = positional pass placed first in the chain. Red: `check-plan-red-v1-notice-1795103278737-3884396.log` (HALT, STATUS_FAILED, SKILL_FAILURE, LOG_RESULT_FAILED cases, both channels: 8 fail) and `check-plan-red-v1-subagentstop-1795103285445-3884651.log` (`positional-halt`, `positional-failed-status`, `positional-effort`, `positional-taskstop`).
- C3 (criterion 2 effort clause, "checks effort explicitly"): violation V2 = pass at the NO_LOG arm with no effort check. Red: `check-plan-red-v2-subagentstop-1795103297593-3890645.log` (`positional-effort`, plus `positional-taskstop` without D3).
- C4 (criterion 3, "only positional skills pass"): V2 also tested `!isHandoffSkill` in place of `argumentKind === 'positional'`: unknown skill passes. Red: `check-plan-red-v2-notice-1795103291351-3890474.log` (unknown-skill cases). V3 = pass any no-log run: `check-plan-red-v3b-notice-1795103328915-3909107.log` (handoff and unknown cases, 4 fail).
- C5 (criterion 5, "TaskStop never passes"): without D3, D1 alone passes the stopped run. Red: `positional-taskstop` in V1 and V2 logs above. D3 scope (handoff TaskStop unchanged) is held by existing `effort-i`; traced reason it cannot regress: D3 adds `skillFailure` only for `argumentKind === 'positional'`, and `effort-i` dispatches a handoff slot skill.
- C6 (criterion 4, "Log: path still read"): D1 condition includes `logPath === null`, so a resolved log never reaches it; V1 (which ignores `logPath`) turns the LOG_RESULT_FAILED cases red (C2 log).
- Not-between conditions: completion is one synchronous call per claimed record (`claimDispatch` at `:202`); no loop or batch carries state into a later iteration, so no cross-iteration case is needed.

`positional-halt`, `positional-failed-status` and `positional-taskstop` are green before the change because today's NO_LOG also blocks; their red is the violation evidence above, not the base run.

Typecheck: `check-plan-typecheck-1795103338495-3909400.log` (exit 0 with the new tests).

## Checklist (serial-solo: one unit, one wave)

Wave 1
- **U1** owns `.claude/hooks/posttool/skill-completion.ts` (D1, D2, D3 comment), `.claude/hooks/posttool/posttool-taskstop-skill.ts` (D3), `.claude/workflow/orchestrator/invoke-contract.md` (D5). Shared test resource: none (temp project roots). Prerequisite: the test commit on this branch.
  - [ ] D1 arm + D2 type/formatter
  - [ ] D3 positional-only `skillFailure` in the TaskStop hook
  - [ ] D5 doc lines 118 and 120
  - [ ] P1 green, P2 green (all cases, including `effort-i`)
  - [ ] `akrogon run-check --name typecheck -- bun run hooks:typecheck` green
  - [ ] `checks.cheap` green

Every wave holds one unit, so the run is serial-solo: A implements with no workers.

Docs affected: `.claude/workflow/orchestrator/invoke-contract.md` (agent doc, D5). No human doc affected.

## Open limitation (kept)

A positional fork that ends with no tool failure, no TaskStop, no HALT and no failed status passes even if it did not do its work (design cost, B low confidence; C's standing dissent prefers 2b). No positional output is checked by this leaf.

## Implementation notes

- 2026-11-19: Resolve Log: markers in positional fork terminal evidence and cover the failed-log return through SubagentStop under P2, as required by brief criterion 4.
