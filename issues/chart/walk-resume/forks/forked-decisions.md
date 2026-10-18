# Forked decisions

## Question
Q1: How does a forked skill get the operator's approvals, secrets and choices, given that a fork cannot ask?
- They arrive before dispatch, in the handoff or a recorded file, as in #179. Both skills drop AskUserQuestion from `tools` and `allowed-tools`, the asking prose becomes "report the item or HALT", and the legacy 0.3.0 approval matrix reads a recorded approval or HALTs. One check refuses any `context: fork` SKILL.md that lists AskUserQuestion.
- The two skills run inline, so they can ask.

### Carries
- Precedent: `issues/closed/analytics-apply-run/preflight-inputs/design.md`, the orchestrator asks before the run and the answer travels in the preflight handoff (#179).
- HALT is failure evidence on main (`.claude/workflow/orchestrator/halt.md`). The orchestrator gathers the inputs and re-dispatches.
- `.claude/hooks/tests/analytics-preflight-election.test.ts:221` already bans AskUserQuestion in analytics files only.

## Findings
Re-grounded at `e5c0d452d`, 2026-10-17 (door Explore, A checked the lines a decision depends on):
- `dev-cf-workers-setup/SKILL.md` and `dev-cf-domain-purchase/SKILL.md` list AskUserQuestion in `tools` (`:9`) and `allowed-tools` (`:13`) and set `context: fork` (`:12`). They are the only forked skills that list it. `_shared/libraries/humanizer-contract/SKILL.md` lists it without a fork.
- workers-setup says it asks the operator (`:46`), while its process emits a five-class readiness report with `operator_secret`, `operator_approval` and `operator_dashboard_action` classes (`:77`, `:97`). Reporting already exists, so the asking line is the outlier.
- domain-purchase's current contract makes the human gate the sole approval with no selection prompt (`subroutines/phases/per-network.md:35-39`). The legacy 0.3.0 step still says "present one network-level operator approval matrix" (`:53`).
- Host documentation: a forked skill runs as a subagent, and the sub-agents page says non-fork subagents lose AskUserQuestion (read 2026-10-16 in analytics-apply-declined). That a `context: fork` skill is such a subagent is inferred, not quoted.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Keep both skills forked. The parent collects choices and approvals before dispatch or the fork reads a current approval record. AskUserQuestion leaves both `tools` and `allowed-tools`, and asking prose becomes a report or a HALT the parent recovers from (A,B). Secrets stay in their holder and only names travel (B).
   1. The workers-setup doctor report is completed work, not a HALT. A mutating step missing an input or approval stops before mutation (B).
   2. One frontmatter check: a skill with `context: fork` cannot list AskUserQuestion in `tools` or `allowed-tools`. No word ban in procedure text (A,B).
   3. Legacy 0.3.0 new-mode purchase: the fork shapes the matrix (`prep/operator-approve.md`) and HALTs with it. The parent records the operator's answer naming each site's domain, account, price, currency and the caps, and the re-dispatched fork refuses a missing or mismatched record before any billable call. The record's file and shape are the plan's, and the 0.4.0 `purchase_approval` schema is not reused unchecked (B Q5).
   Rejected: running the skills inline (A,B).
