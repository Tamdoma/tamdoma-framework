# Recommended mechanism

Declare one static framework contract, `argument-kind: positional | handoff`, and remove handoff machinery from positional skills. Do not infer invocation intent from file existence, `user-invocable`, or `context: fork`.

This resolves my previous F-signal uncertainty for admin-activate-workspace. Its callers pass names at `.claude/workflow/orchestrator/startup.md:20` and `.claude/workflow/orchestrator/blueprint-call.md:42`, and its own input contract accepts names at `.claude/skills/admin-activate-workspace/SKILL.md:61`. The same skill has `context: fork` at `:17`. Forking therefore does not establish a handoff argument.

The proposed field is new framework metadata, not an existing Claude Code feature. Make it a required enum for registered framework skills, parsed once through the existing registry boundary at `.claude/hooks/infrastructure/skill-registry.ts:177` and exposed in SkillInfo at `:17`. Classify each skill from its actual input contract, not its admin prefix. This adds one necessary fact, not independent injection/pre-hook/post-hook flags.

## D1. Generate the correct skill shape

For positional skills, emit neither handoff injection nor a Load Handoff step. Use normal body text for the argument. For handoff skills, retain strict handoff loading and validation. The current universal assumptions are visible in `.claude/skills/_template/SKILL.md:137` and `:140`, and `.claude/skills/meta-create-skill/kit/skill-template.md:123` through `:135`.

The declaration drives the generator's choice once. It should not generate conditional shell guards or instructions asking every skill to decide which argument kind it received. Existing positional skills need the same deletion. No positional branch belongs in inject-context.ts because positional skills should never call it. Its required-handoff checks at `.claude/skills/_shared/scripts/inject-context.ts:14`, `:67`, and `:68` remain valid for its real callers.

For the handoff branch, remove the separate shell cat and have the existing inject-context script emit the handoff text it already reads and parses before emitting context. Its path resolver is already at `inject-context.ts:57` and its read at `:68`. This leaves one strict injection call using bare `$ARGUMENTS`, removes `${ARGUMENTS#/}` from generated shell code, and addresses #6 without another helper or file-existence guard. Verify that call through the actual Skill lane before claiming the substitution failure fixed.

## D2. Interpret arguments once at the hook boundary

Use the registered argument kind before assigning handoffPath or preparing ownership at `.claude/hooks/infrastructure/enforcement/normalize.ts:66` through `:73`. Positional arguments remain raw arguments. They never become candidate filesystem paths. Handoff skills still receive missing/invalid-handoff failures from `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:35` and `:43`, even when the referenced file is missing.

Select handoff enforcement from that same contract. Do not bypass the entire pre-hook for positional skills. The hook contains other enforcement at `.claude/hooks/pretool/pretool-skill.ts:108`. Also account for resume-dispatch validation at `:56`: passing null alone does not disable it, because `.claude/hooks/validation/validate-orchestrator-work.ts:335` reads workspace state before inspecting any handoff. Its applicability must follow the intended operation, not an accidental null-path convention.

Use the same contract when the post-hook currently treats args as a handoff at `.claude/hooks/posttool/posttool-skill.ts:480` and `:487`. Stop parsing positional names and closing a handoff window under those names at `:489`. Keep ordinary direct logging and applicable verification behavior. Log absence is already a warning at `:62`, not a reason to invent a handoff.

## D3. Let Claude Code deliver body arguments

Claude Code itself substitutes `$ARGUMENTS` in skill text. If no placeholder receives an argument, it appends the arguments to the skill content. Shell injection instead replaces its command with command output. These are separate host features. A positional skill needs no `!` line to transmit arguments. Primary source: [Claude Code skills documentation](https://code.claude.com/docs/en/skills#pass-arguments-to-skills), retrieved 2026-09-15, document lines 596–612 and 645–664.

The repository currently puts admin-activate-workspace's only `$ARGUMENTS` references inside the two shell blocks at `.claude/skills/admin-activate-workspace/SKILL.md:22` and `:25`. The body begins at `:28` and describes inputs at `:59` without embedding their value. That supports the reported loss mechanism, but does not independently prove the installed host's preprocessing order. Explicit body substitution avoids relying on automatic append behavior.

# Minimal admin-activate-workspace diff

At `.claude/skills/admin-activate-workspace/SKILL.md`:

1. **A1:** Add `argument-kind: positional` beside the existing frontmatter at `:19`.
2. **A2:** Delete both complete handoff `!` blocks at `:22` and `:25`, including their excess blank separation.
3. **A3:** Replace the existing first process instruction at `:79` with the same instruction naming the actual input:

   `1. Validate $ARGUMENTS and resolve the target through /.claude/hooks/infrastructure/blueprint-resolution.ts, or locate the package manifest directly when the input is already a workspace/package name.`

This adds no body line and no shell command. Keep its existing required-target and package checks at `:68` through `:70`. The shared registry/hook changes above are necessary for this local diff to work through the Skill tool. Deleting the blocks alone cannot bypass today's unconditional handoff-schema rule.

# Disagreement with removing the blocks

None for positional skills. Those blocks do not belong there. I disagree only with treating their deletion as the whole framework fix, or deleting context loading from handoff skills without preserving that context through the existing injector.

Declare the argument contract once, remove the wrong machinery, and use ordinary `$ARGUMENTS` body substitution. No file-existence guess, no `|| true`, and no third shell line.
