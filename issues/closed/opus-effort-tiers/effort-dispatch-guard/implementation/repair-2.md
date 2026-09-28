# Repair brief 2: thread skill and tool_use_id through fork bind (check.fix round 1)

## 1. Goal

Close the two gaps repair-1 left as limitations: fork-bind records with empty `skill` (positional-fork mismatch failures unmatchable by the re-run rule, a permanent block since mismatch is never reconciled) and missing `tool_use_id` (sequential same-args forks share one `dispatch_id`, colliding failure keys). Refines D7 identity.

## 2. Numbered acceptance criteria

1. A positional-fork mismatch failure records the real skill name, and a re-run of that skill, phase, and handoff path is allowed. Test added.
2. Two sequential forked positional dispatches with identical args produce evidence records with distinct `dispatch_id` values. The existing two-records test is strengthened to assert distinct ids.
3. Handoff fork binding behavior unchanged: existing pretool skill and `tool_use_id` values are identical to the binding values, so unconditionally setting them when provided is a no-op there. Existing fork tests green.
4. `hooks:verify`, `hooks:parity`, `contracts:verify`, `hooks:typecheck` green; checksums regenerated last; no new lint errors.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/posttool/posttool-skill.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/hook-state-tracking.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/subagent-stop-completion.test.ts`
- Pattern to copy: the repair-1 `expected_pin` threading through the same binding param.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit only:

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindDispatchAgent` binding gains `skill?: string` and `tool_use_id?: string`. On create: use binding values (`skill` default `''`). On existing-unclaimed mutate: set each when the binding provides it. On existing-claimed replace: fresh record takes binding values for skill, `tool_use_id`, agent binding, and `expected_pin`.
- `.claude/hooks/posttool/posttool-skill.ts` — fork-receipt branch passes `skill: skillName` and the stdin `tool_use_id` (read the same way the sync path does) into `bindDispatchAgent`.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — positional-fork re-run allow test (criterion 1); strengthen the sequential-fork test to assert distinct `dispatch_id` (criterion 2).
- `.claude/hooks/checksums.json` — regenerate last.

Do not change the rule, completion, evidence builders, or CLIs.

## 5. Do-not, reasons and exceptions

- Do not weaken any existing assertion. Reason: repair must not hide regressions. Exception: return a mismatch with the failing output if an assertion legitimately conflicts.
- Do not add other binding fields or new state maps. Reason: minimal diff. Exception: none.
- Do not touch `.claude/settings.json`, matchers, or pins. Reason: design exclusions. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no weakening edits, no extra fields or maps, no matcher/settings/pin edits, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Write the two tests first (positional re-run allow, distinct ids), watch fail. File plus criteria 1, 2.
2. Thread the fields through bind and the fork-receipt call to green. Files plus criteria 1-3.
3. Regenerate checksums, run typecheck, targeted tests, and the changed-test gate. Advisory size: 4 files, under 12 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/effort-failures.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
