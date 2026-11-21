# Review A: positional-fork-completion

- Base: `43177cfb5`. Reviewed head: `1cc397c66` (test commit `0ac3650a1`, fix commit `1cc397c66`).
- Verdict: **nits**

## Verification evidence

- Criteria 1–4: `check-c-notice-1795103429486-3940207.log`, 31 pass, 0 fail. Criteria 1, 2, 5 plus the existing `effort-i` and `taskstop-*` cases: `check-c-subagentstop-1795103434582-3940644.log`, 17 pass, 0 fail. Both ran on a tree whose code matches `1cc397c66`. No test or helper changed after those runs.
- `akrogon verify` on `1cc397c66`: green (checks.cheap).
- Red-before and deliberate breaks for each condition (C1–C6) are in `plan.md`.

## Diff against the plan and design

- D1: the positional arm sits after CONTEXT_DELIVERY, SKILL_FAILURE, the log-failure classes, HALT, STATUS_FAILED, GATE_FAILED and GATE_UNRUN. It requires `logPath === null`, so a returned `Log:` path is still judged by the log (criterion 4). It checks `effortEligible` explicitly. Unknown skills (`skill === null`) and handoff skills fall through to NO_LOG (criterion 3).
- D2: `log: string | null` on the passed variant. `formatCompletionNotice` is the only reader, and the typecheck is green.
- D3: TaskStop adds `skillFailure` only for positional skills. A handoff TaskStop is unchanged, and `effort-i` stays green.
- Design exclusions held:
  - no SKILL.md change
  - no change to `validate-log-route.ts`
  - no `processVerifiedSkillCompletion` call for a positional pass, so no progression
- Live surface: all 14 `argument-kind: positional` skills are `context: fork`, and none has `verification-gates.json`. The gate arms therefore cannot block them by accident.
- Shared lines with halt-outranks-residue: the residue and HALT arms are untouched. The positional HALT case is green.

## Docs

`invoke-contract.md` Step 6, lines 118 and 120, now matches the behavior:
- a positional pass with log `none`
- killed-run NO_LOG applies only when a log is named
- a positional TaskStop reports SKILL_FAILURE

No `AREA.md` is in the diff. No other doc describes NO_LOG.

## Test-Change trailers

`0ac3650a1` carries one trailer each for `completion-result-notice.test.ts` and `subagent-stop-completion.test.ts`. Both commits add cases only.

## Nits

- **N1.** A positional fork whose effort evidence stays unverified (for example, a SubagentStop with no transcript path) blocks `EFFORT_UNVERIFIED` with no deferred-progression recovery, because `putDeferredProgression` needs a log. The notice names no replay command.
  - Why deferred: criterion 2 asks only that it blocks, and a rerun of the skill recovers.
  - What would make it a Fix: a real run where an operator cannot clear the block without a rerun that has harmful effects.
- **N2.** A TaskStop of a positional fork records an execution hard-break triage problem through the SKILL_FAILURE path (plan D3 accepted this).
  - Why deferred: no admission or pretool path reads triage problems (`grep` of `.claude/hooks/pretool/` finds none), so nothing blocks today.
  - What would make it a Fix: a phase advance or admission found refusing on that problem.
