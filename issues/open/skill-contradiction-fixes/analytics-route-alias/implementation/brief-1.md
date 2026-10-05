# brief-1: classify row C9 (proposer evidence record)

## 1. Goal

Classify row C9 for leaf `analytics-route-alias` (plan.md D1-D4): the `default` and `plan` routes of `.claude/skills/arch-create-analytics-config/SKILL.md` list identical subroutines. Produce an evidence record a second agent can accept or reject. You are the proposing agent. You do not edit code.

## 2. Acceptance criteria

- `implementation/row-record.md` in the leaf folder (path in section 8) contains: both route lists quoted verbatim with file lines, the proposed verdict (true or look-alike), every evidence item with its file/line or commit cite, and a K11 dead-text note for `default` if it proves unreachable.
- No worktree file is modified, staged or committed by you.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/analytics-route-alias/.claude/skills/arch-create-analytics-config/SKILL.md` — `routes:` block (~line 157-175)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/analytics-route-alias/.claude/hooks/tests/analytics-config-contracts.test.ts` — route expectations
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/analytics-route-alias/.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries` ~lines 155-166
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/analytics-route-alias/.claude/skills/_shared/scripts/inject-context.ts` — route resolution comment ~lines 9-11
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/analytics-route-alias/.claude/workspaces/*/blueprints/*.md` — `analytics-config` phase `route:` values
- `<skill folder of implement-issue>/ponytail.md`

Your worktree cwd is the leaf worktree `analytics-route-alias` checkout (spawn cwd); use it for all reads and git commands.

## 4. Change list and needed interfaces

- You own no worktree paths. You write exactly one file: `implementation/row-record.md` under the leaf folder (section 8 gives the absolute path).
- Interfaces to inspect: `resolveRouteEntries(skillName, {route})` exact-key lookup; blueprint frontmatter `phases[].route`; SKILL.md `inputs.mode` enum `[plan, apply]` default `plan`.
- Evidence commands: `git log -S`/`git show e4c2ee9ef` (routes block origin), `git show 8803fbefb` (blueprint `route: plan` replacing inline `subroutines:`), `grep -rn "route: default" .claude/workspaces/` (which skills `default` dispatches).
- Chunks that must land first: none. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit, stage or commit anything in the worktree: classification only; the fix unit (if any) is a separate worker. Exception: none.
- Do not delete or propose deleting the `default` route: dead-text retention rule (leaf design, K4 round 5) keeps text no test requires absent. Exception: none.
- Do not run a judge agent or decide ties yourself: the second agent accepts or rejects; count rule applies only on a recorded real tie. Exception: none.
- Return a mismatch with evidence instead of changing scope if the row's framing proves wrong (e.g. the lists are not actually identical in live text). Exception: a revised brief from A.

## 6. Ordered steps

1. Read the routes block; paste both `default` and `plan` lists verbatim into the record with line numbers. (criterion 1)
2. Read `resolveRouteEntries` and `inject-context.ts`; record whether `default` is an implicit fallback (it is not: exact-key lookup, "No implicit default route"). (criterion 1)
3. Grep every blueprint's `analytics-config` phase for its `route:` value and every `route: default` dispatch to see which skill each targets. Record each cite. (criterion 1)
4. Check `analytics-config-contracts.test.ts` for assertions on `default`/`plan` routes (there are none; record that absence plus the routes it does pin). (criterion 1)
5. `git show e4c2ee9ef` and `git show 8803fbefb` for origin history; record that the two lists were created identical and that blueprints dispatched `plan` by name. (criterion 1)
6. State the proposed verdict with the reasoning: identical lists cannot state conflicting steps; `plan` is the dispatch key matching `mode: plan` default; `default` is convention-paired text with no discovered caller. Propose look-alike unless your evidence shows a missing step. (criterion 1)

Advisory size: 1 artifact, ~10 reads/greps, under 25 turns.

## 7. Commands

No changed-test command applies: this unit edits no code. A runs criterion proof and checks separately.

## 8. Done-when, evidence and report

Write the record to `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/analytics-route-alias/implementation/row-record.md`, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
