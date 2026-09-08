# Seeded Issue

## Observed Behavior

`SKILL.md` frontmatter declares `model:` and `effort:` (write-content: `claude-fable-5-1`, `effort: low`; 56 skills declare `claude-opus-5`). Nothing reads these fields at spawn time:

- `normalize.ts` copies only `tool_input.model` from the Agent call into the invocation; the only rule that looks at it is `haiku-model-guard`.
- The Agent tool accepts `model` as a family alias (`sonnet`, `opus`, `haiku`, `fable`) and has no effort field. A specific version such as Opus 4.6 or an effort level can only come from a `.claude/agents/*/agent.md` definition, and the `subagent-skill-bypass` rule requires skill spawns to use `general-purpose`.
- No agent definitions exist in the consumer project besides `_template`.

Result: all five execution writers ran on whatever model the orchestrator passed or inherited, at the orchestrator's effort, regardless of the skill's declaration. The operator asked for writing workers to run on Opus 4.6 at medium effort because the declared model was unaffordable for 188 pages. The closest available control is `model: "opus"` on the Agent call, which selects the harness's current Opus, not a pinned version, and cannot set effort.

## Expected Behavior

The model and effort a skill declares are what its workers run on, and the orchestrator does not have to remember to pass them.

## Where It Happened

Consumer project D & R Maintenance, every spawn of the day. Noticed on `content-writing-execution` when the cost was measured.

## Reproduction Context

Set `model:` in any SKILL.md to something other than the session model, dispatch it, check the worker transcript's `message.model`.

## Urgency

High for cost. The writing phase is the largest spend and its model is not controllable from the framework.

## Grounding Anchors

- `.claude/skills/write-content/SKILL.md:6-7` — `model`, `effort`
- `.claude/hooks/infrastructure/enforcement/normalize.ts:127-136` — `invocation.model`
- `.claude/hooks/infrastructure/enforcement/rules/haiku-model-guard.ts`
- `.claude/agents/_template/agent.md` — `model`, `effort` in agent frontmatter
- `.claude/workflow/skill-shape-contract.md:66` — permission posture, `disable-model-invocation`
