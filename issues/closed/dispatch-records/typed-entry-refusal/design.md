# Design: typed-entry-refusal

## Binding decisions, verbatim

### Typed skill entry (Q1: When the operator types a handoff skill as a slash command, which skips the Skill pretool, what happens?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../chart/dispatch-records/slots/forks-merged.md) and [B's rebuttal](../../../chart/dispatch-records/slots/forks-rebuttal-B.md). Option "Refuse before any work" (A,B). C's register-at-submit option is rejected below.

1. Block at UserPromptExpansion when `command_name` resolves, aliases included, to a registered skill whose argument kind is handoff (`skill-registry.ts:242`, `:331`, `:381`). The reason tells the operator to have the agent dispatch it through the Skill tool. No record and no window are opened. Positional, setup and unrelated commands pass (A,B).
2. Rejected (A,B): registering at UserPromptSubmit. That hook cannot replace the prompt (docs), and a typed command never reaches the Skill pretool that opens the window.
3. Limit (A): the interactive block display was seen in the p7 pane but not saved. The `-p` block (p2) is captured, and p7 shows the same expansion payload in auto mode.

Dissent: none open.

### Terminal evidence
Excluded: owned by the sibling leaves fork-terminal-stop and completion-replay.

### Never-started dispatch
Excluded: owned by the sibling leaf denied-dispatch.

### Retry ownership
Excluded: owned by the sibling leaf retry-ownership.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs the new hook script on a UserPromptExpansion payload whose shape and fields come from the recorded rows (p1 rows 1-3, p7 rows 1-2 in `issues/chart/dispatch-records/probes/hook-logs/`), with `command_name` set to each case's skill. The block reply shape and its host effect are the ones p2 recorded (`p2-typed-block.out.json`: `num_turns: 0`, "UserPromptExpansion operation blocked by hook").
- The real skill registry of the framework is the boundary for name, alias and argument kind, so the test reads it rather than a copied list of skills.
- No auth, secret, browser or live call is involved, and no live model run is needed.

## Leaf architecture
Owned surfaces: a new UserPromptExpansion hook script under `.claude/hooks/userprompt/`, its registration under a `UserPromptExpansion` key in `.claude/settings.json`, the registry lookups it calls in `.claude/hooks/infrastructure/skill-registry.ts` (`resolveSkillAlias` and the skill lookup by name, unchanged), and a new test beside the existing hook tests.

Literal interfaces: input fields `command_name`, `command_args`, `command_source` and `expansion_type: slash_command`, and the reply `{"decision":"block","reason":"<text>"}` on stdout, as recorded in [EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md) H1 for Claude Code 2.1.302.

States and their consumers: none. The hook writes no hook state, record or window.

Exclusions: no registration of typed commands, no change to UserPromptSubmit handling, `pretool-skill.ts` or `validate-log-route.ts`.

Dependencies: none.

Open for the plan:
- The hook script's file name.
