# Seeded Issue

## Observed Behavior

`SKILL.md` frontmatter declares `model:` and `effort:` (write-content: `claude-fable-5-1`, `effort: low`; 56 skills declare `claude-opus-5`). On the framework's dispatch path these fields do nothing, and the five execution writers ran on the orchestrator's model and effort.

What the Anthropic docs say (code.claude.com/docs/en/skills, /sub-agents, /model-config, /env-vars, /hooks, fetched 2026-09-08):

- Skill frontmatter `model` and `effort` are real fields. `effort`: "Effort level when this skill is active. Overrides the session effort level. Options: low, medium, high, xhigh, max; available levels depend on the model." `model`: "With `context: fork`, the value sets the forked subagent's model."
- Subagent definitions (`.claude/agents/*.md`) accept the same two fields. `model` takes "sonnet, opus, haiku, fable, a full model ID such as claude-opus-5, or inherit". `effort` takes low, medium, high, xhigh, max. Opus 4.6 supports low, medium, high, max.
- The Agent tool's per-invocation `model` is documented as "Optional model alias to override the default". No per-invocation effort exists.
- `CLAUDE_CODE_SUBAGENT_MODEL` sets the default model for subagents that are not assigned one another way, and accepts a model ID. `CLAUDE_CODE_EFFORT_LEVEL` sets effort but is session-wide (orchestrator and workers alike).
- `/tasks` shows the effort "when the subagent's definition, or the skill it forked from, sets `effort`".

So the fields are honored only when the skill runs through the Skill tool with `context: fork` (the skill body becomes the subagent prompt and its `agent` field picks the definition), or when a subagent definition carries them. The framework does neither: skills set `disable-model-invocation: true`, `skill-shape-contract.md` states the native Skill tool ignores `context: fork`, and the orchestrator spawns `Agent` with `subagent_type: general-purpose` and a handoff path. `normalize.ts` copies only `tool_input.model` and the only rule that reads it is `haiku-model-guard`. No `.claude/agents/` definitions exist in the consumer project besides `_template`.

Net: the model and effort a skill declares never reach the worker on the framework's own spawn lane, and pinning a version or an effort per worker is only reachable through an agent definition, which the `subagent-skill-bypass` rule forbids for skill spawns, or through session-wide environment variables.

## Expected Behavior

The model and effort a skill declares are what its workers run on.

## Where It Happened

Consumer project D & R Maintenance, every spawn of the day. Noticed on `content-writing-execution` when cost was measured and the operator asked for Opus 4.6 at medium effort for writers.

## Reproduction Context

Set `model: claude-opus-4-6` and `effort: medium` in `write-content/SKILL.md`, dispatch through the framework's Agent lane, run `/tasks` or read `message.model` in the worker transcript.

## Urgency

High for cost. The writing phase is the largest spend and its model and effort are not controllable from the skill.

## Grounding Anchors

- `.claude/skills/write-content/SKILL.md:6-7` — `model`, `effort`
- `.claude/hooks/infrastructure/enforcement/normalize.ts:127-136` — `invocation.model`
- `.claude/hooks/infrastructure/enforcement/rules/haiku-model-guard.ts`
- `.claude/agents/_template/agent.md` — `model`, `effort` in agent frontmatter
- `.claude/workflow/skill-shape-contract.md:66` — permission posture, `context: fork` ignored by native Skill
- Docs: skills frontmatter table (`model`, `effort`, `context`, `agent`); sub-agents "Supported frontmatter fields" and "Choose a model"; model-config "Adjust effort level"; env-vars `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_EFFORT_LEVEL`
