# fold-shape proposed final shape (A's pick under full autopilot), corrections marked [Cn]

Q1 a. `admin-mini-blueprint` is `argument-kind: positional`, `context: fork`, `user-invocable: true`, `model: claude-opus-5-5`, `effort: high`, tools Read, Write, Glob, Grep, no `!` inject lines, no `output-type: log`.
1. The fork reads `$ARGUMENTS` as literal request text, reads `.spec/orchestrator/state.md` `workspace:` [C1 from B] and picks `.spec/workspaces/<ws>/user/mini-blueprint/` when a workspace is active, else `.spec/user/mini-blueprint/`.
2. File name `<UTC YYYY-MM-DDTHH-MM-SSZ>-<slug>.md`, slug lowercase with each run outside `a-z0-9` turned into one hyphen; the fork Globs the folder and appends the first free `-<n>` when the name exists, and never writes over an existing plan [C2 from C F2].
3. The fork writes the plan (`## Summary`, `## Phase Plan` with one fenced yaml block, `## Verification Notes`, `## Handoff Notes`) and replies with `Plan: <path>` (never a `Log:` label, which `skill-completion.ts` `resolveSkillLogPath` reads as a skill log [C3 from C]) and one line telling the operator to reply to start the approval step per `mini-blueprint-plan.md`.
4. It asks for a missing essential detail instead of guessing, since a fork has no caller history (B,C).
5. Prose requests: the agent calls `Skill(admin-mini-blueprint, "<request>")` with no planner handoff (B).

Runbook `.claude/workflow/orchestrator/mini-blueprint-plan.md`:
- `## Scope` names the trigger: a `Plan: <path>` reply from `admin-mini-blueprint`.
- `## Planner Log Location` becomes the plan-file location (both folders, name rule above).
- `## Plan Approval`: approval binds to the exact parsed plan file [C4 from C F3].
- `## Plan Edit Then Approval`: an edit is written to a new plan file by the same name rule, reparsed, presented and freshly approved before the first phase handoff [C4].
- `## Malformed Plan Recovery`: re-run `/admin-mini-blueprint` or accept a pasted YAML written to a new plan file; the runbook names which file is current.
- `## Session-Crash Resume`: locate the plan by the exact path in the handback or the approval record; if the path or the approval cannot be established, ask the operator and re-approve, never pick the newest file [C4, A,C].
- `## Plan Walking` step 3 points the Design Request Walk rules at `admin-mini-blueprint/SKILL.md`.
- `resume-round-trip-example.md` `## Mini-Blueprint` shows planning before the `phases:` block, no positional skill as a phase [C5 from B].

Q2 fold the quickref scheduling example into SKILL.md with `deliverable_dir`, delete `kit/quickref.md` and the `kit:` key; retarget `handoff-inputs-checked.test.ts` and `variant-handoff-examples.test.ts` (A,B,C).
Q3 rename the key in `EFFORT_ORACLE` and `OPERATOR_2026_09_23`, basis stays operator-2026-09-23 W3/H-A (A,B,C).
Q4 delete only the inline dispatching-entry paragraph; drop `admin-mini-blueprint` from `INLINE_POSITIONAL_SKILLS` and the phrase assertions in `mini-blueprint-entry.test.ts` (A,B,C).

Evidence added since the merged notes: P3 paid probe 2026-11-27 (`akrogon run-check --name typed-fork-next-turn-probe`, haiku, Claude Code 2.1.332): after the typed fork, `claude -p --resume <session>` answered with no tool call the exact plan path and the typed request text (`Plan "faq" page`); `num_turns` 1. So the main session sees the handback on the operator's next message. Limit: print mode; whether an interactive parent also continues on its own is not observed, and the design works either way (if it continues, it presents and waits).
