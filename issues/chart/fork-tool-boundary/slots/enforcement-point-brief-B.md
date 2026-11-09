# Fork notes brief: enforcement-point (slot B)

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. The door runs under full autopilot: A picks each fork after merging your blind notes with its own. Work read-only except your return file.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review of anyone.

## Fork question

Where is the personal-browser ban enforced for framework-dispatched workers (#568)? Today a forked `arch-discover-providers` worker called `mcp__claude-in-chrome__*` tools although its SKILL.md frontmatter says `tools: Read, Write, Bash, WebSearch` and `allowed-tools: [Read, Write, Bash, WebSearch]`, and orchestrator.md Browser Access Tier 4 forbids personal-browser MCP tools for framework work while keeping operator-directed use of the operator's own tab. Say which mechanism stops the call, which callers it covers (forked skills, Agent-dispatched batch slots, the orchestrator's own session), how operator-directed use stays possible, what the worker sees when it is stopped, and which real observation proves it before handoff.

## Permitted context

- Intake (verbatim report): /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#568`.
- Signposts (locks, A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/signposts.md. Binding here: 1a the named owner enforces a rule whose breach ships to a client or the operator, and a behavior the operator rejected (personal-browser use) stays forbidden even where a claim is narrowed; 3a charting proofs are free only, a part needing a paid call (a Claude Code model session counts, subagents included) waits for the operator's grant and is otherwise cut, consumers stay runnable on their own; 5a fix at the source, no cross-cutting meta-checker; 6a a check whose failure would ship silent wrong output halts with a named fix, no waiver flags.
- Shared opening map you co-wrote: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/map-merged.md, sections `## Shared evidence`, `## fork-tool-boundary (#568)` and `## Systemic classes (A,B)`.
- Related fork in this chart (question only, not taken): /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/maps-route.md.
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/settings.json (`hooks`, `permissions`), .claude/hooks/ (pretool/, posttool/subagentstart-lifecycle.ts, infrastructure/hook-state-core.ts dispatch attribution by `agent_id`), .claude/workflow/orchestrator.md section `## Browser Access`, .claude/docs/browser-default.md, .claude/skills/arch-discover-providers/SKILL.md frontmatter, skills declaring `context: fork` and `agent: general-purpose`, .claude/skills/meta-batch-slot-*/SKILL.md, .claude/agents/ (README.md, _template). The operator's ~/.claude/settings.json allows `mcp__claude-in-chrome__*` globally. Claude Code 2.1.319 is installed; its docs on hooks, sub-agents and skills are fair game.

Questions to settle in your notes, at minimum: does a PreToolUse hook with an MCP matcher fire inside a forked skill and an Agent-dispatched subagent, and what payload field tells a framework worker from the orchestrator session; whether skill frontmatter `tools`, `allowed-tools` or `agent:` with a custom subagent's `tools`/`disallowedTools` can do the job natively and what that costs across the 22+ forked skills; which personal-browser tool names are covered (claude-in-chrome now, others later) and how the rule avoids a hand-kept tool list drifting; whether the hook should deny by worker identity or by `mcp__` name pattern; the cheapest proof that observes the deny inside a real fork, and whether any free existing recording already shows MCP PreToolUse payloads inside a subagent.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/enforcement-point-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/enforcement-point-B.md"
