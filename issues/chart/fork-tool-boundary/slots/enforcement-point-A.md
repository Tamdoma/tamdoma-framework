# enforcement-point, slot A notes (2026-11-08)

## Q1 Where is the personal-browser ban enforced for framework workers?

### Pick: subagent-scoped PreToolUse deny, classified by the existing browser token rule

One new PreToolUse entry in `.claude/settings.json` with matcher `mcp__.*`, running a small hook (`.claude/hooks/pretool/pretool-mcp-browser.ts`). It denies when both hold:

1. the payload carries `agent_id` (the call comes from a subagent: a forked skill, an Agent-dispatched batch slot, or any other subagent of a framework session), and
2. the MCP server segment of `mcp__<server>__<tool>` matches the browser token rule already in `.claude/hooks/infrastructure/browser-policy.ts` (`BROWSER_TOKEN_PATTERN`, matches `claude-in-chrome`, `chrome-devtools`, `playwright`, `puppeteer`, `cdp`), exported as one classifier for tool names.

The deny reason uses the existing `browser-path-policy` code and `CANONICAL_BROWSER_REPLACEMENT` (blepsis via `connectors/browser-automation`). Main-session calls (no `agent_id`) pass, so operator-directed use of the operator's own tab stays possible, as orchestrator.md:74 allows.

Reason: it stops the reported call at the one point every dispatch path shares (the harness's PreToolUse), reuses the framework's existing caller attribution (`index.ts` preWriteValidation already tells fork from main by `caller.agentId`) and existing browser classifier, and adds no per-skill edits. A new browser MCP server is caught by the same token rule the static verifier already uses, so there is no hand-kept tool list.

Cost: one hook file, one settings entry, one exported classifier and their tests. Main-session agent-initiated personal-browser use (Tier 4 still forbids it) stays instruction-only; the docs must say so.

Docs narrowed in the same leaf (signposts 1a): `.claude/docs/browser-default.md` lines 71-73 ("an interactive agent uses whatever browser tool its harness provides... The framework adds no stop") apply to the main session only, and the runtime-enforcement list gains the subagent deny. Tier 4 text in orchestrator.md stays, with the enforced scope named.

### Rejected

- Per-skill native restriction (skill `agent:` pointing to custom subagents with `tools`/`disallowedTools`): Claude Code reads agents from `.claude/agents/*.md`, while this repo's `.claude/agents/[prefix]-[agent]/agent.md` folders are framework docs, not harness agents. It needs a harness agent per tool profile, an `agent:` edit in every forked skill (22 already say `agent: general-purpose`) and Agent-dispatch prompts, and a new skill that forgets it is open again. More parts, same outcome.
- Relying on skill `tools`/`allowed-tools`: docs say `allowed-tools` pre-approves and does not restrict (map, Shared evidence (B)); the frontmatter `tools` key is not a harness key for skills. This is the reported failure.
- Project-wide `permissions.deny` for `mcp__claude-in-chrome__*`: blocks operator-directed use in the main session, which orchestrator.md:74 keeps. It also loses to nothing: it is the simplest, but it removes a permitted behavior.
- Deny every `mcp__` call in subagents: wider than the rule (astro-docs, Context7 and other non-browser MCP are not banned), adds a new rule instead of enforcing the existing one.
- A generic allowed-tools interpreter that denies any tool outside the dispatched skill's declared list: rejected in the map (A,B). It needs per-dispatch skill resolution for every tool call and turns a declarative list into a runtime contract nobody wrote for that purpose.

### Evidence

- better-than-training, repo, read 2026-11-08: `.claude/settings.json` PreToolUse matchers are Write, Edit, Skill, Read, Bash only; no `mcp__` matcher.
- better-than-training, repo: `.claude/hooks/infrastructure/browser-policy.ts` `BROWSER_TOKEN_PATTERN` and `classifyBrowserMcpRecord`; `IGNORED_BROWSER_SKILLS` holds `claude-in-chrome` for the Skill path (the harness browser skill is not blocked as a skill name).
- better-than-training, repo: `.claude/hooks/index.ts` preWriteValidation uses `caller.agentId` to tell a fork write from a main-session write; `hook-logger.ts` reads `agent_id`/`agent_type` from payloads.
- better-than-training, repo: `.claude/docs/browser-default.md` "Without a dedicated browsing harness... adds no stop" carve-out and the PreToolUse runtime-enforcement list (Skill and Agent only).
- better-than-training, repo: `.claude/hooks/tests/fixtures/browser-policy/native-browser-tools.json` already names `mcp__claude-in-chrome__read_page` and `navigate`.
- better-than-training, docs (map, Shared evidence (B), fetched 2026-11-08): settings hooks run inside subagents; restriction lives in agent `tools`/`disallowedTools`.
- operator: ~/.claude/settings.json allows `mcp__claude-in-chrome__*` globally, so no permission prompt stands between a worker and the tool.
- No free recording found of a PreToolUse hook firing on an MCP call inside a subagent: no MCP matcher has existed in this repo or the operator's global settings.

### Pitfalls and what removes each

- A deny that misses forked skills because their payload lacks `agent_id`: removed by charting proof p1 observing `agent_id` on the MCP PreToolUse payload in a real `context: fork` skill and a real Agent subagent.
- The harness's built-in Chrome tools skipping hooks: p1 must call the real `mcp__claude-in-chrome__*` tool name path, not only a stub server, or record the limit.
- Blocking the operator's own tab work: removed by the main-session pass (no `agent_id`), proven in the leaf's own hook tests with a main-session payload and in p1 by reading a main-session payload.
- A worker that loops on retries after the deny: the deny reason names the connector replacement; the Maps-route fork gives the providers step a sanctioned path so the worker has no reason to reach for a browser.
- Consumer repos: the settings entry ships with the vendored framework snapshot, so each consumer gets it on update with no shared state (3a).
- Hook failure open: a crashing hook must not allow; the entry carries the same `onFailure: block` the Skill matcher uses (verify it applies to PreToolUse in p1 or keep it as the existing pattern).

### Open questions

- Does the deny need to show in the worker's dispatch record (`hook-state`) so the orchestrator sees why a worker halted? Probably the deny text in the transcript suffices; a halt comes from the Maps fork's failure rule.
- Should `IGNORED_BROWSER_SKILLS` stay for the Skill path? Yes for the main session; a subagent invoking the claude-in-chrome skill is already caught by the MCP deny when it calls the tools.

## Proof plan

p1 (paid, one Claude Code invocation on Haiku, waits for the operator's grant per signposts 3a): in a throwaway project folder holding the proposed settings entry and a logging copy of the hook, one headless session invokes one `context: fork` skill and one Agent subagent, each told to call `mcp__claude-in-chrome__tabs_context_mcp` once. Pass: both PreToolUse payloads carry `agent_id`, both calls are denied with the reason text visible to the subagent, and a main-session Bash payload in the same run carries no `agent_id`. Cleanup: delete the folder. Limits: it does not prove other browser MCP servers, nor main-session reach of Chrome.
