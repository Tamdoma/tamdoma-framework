# enforcement-point, merged notes (A, B) — 2026-11-08

Sources: slots/enforcement-point-A.md, slots/enforcement-point-B.md.

## Options

- **Project PreToolUse hook that denies personal-browser MCP calls carrying `agent_id`** (A,B). Covers forked skills, Agent-dispatched batch slots and their children with no per-skill edit. Deny does not depend on a dispatch-registry lookup (B; A agrees, `agent_id` presence alone). Cost: one settings entry, one handler, tests, doc changes.
  - Matcher scope, differs:
    - exact current server namespace `^mcp__claude-in-chrome__.*$`, new personal-browser servers added at the same owner when observed (B). Names do not prove a tool drives a personal browser; a keyword rule both misses renamed servers and catches unrelated ones (B O7).
    - matcher `mcp__.*` plus the existing `BROWSER_TOKEN_PATTERN` from browser-policy.ts on the server segment, so chrome-devtools, playwright, puppeteer and cdp servers are caught with no list (A). Cost: hook runs on every MCP call; catches non-personal browsers (Playwright MCP) that Tier 4 does not name as personal.
  - Main session (no `agent_id`), differs:
    - pass; main-session autonomous personal-browser use stays forbidden by instruction only, and the docs say so (A). Keeps the operator's per-call-free use of their own tab.
    - `permissionDecision: "ask"` with a reason naming the exception; unattended runs refuse (B D3). Removes autonomous main-session calls despite the global allow; costs one prompt per call.
- Skill `tools`/`allowed-tools` as a restriction (rejected A,B): `allowed-tools` pre-approves, `tools` is not a harness skill key. The reported cause.
- Custom agent with `tools`/`disallowedTools` per fork (rejected A,B): 85 fork skills, 22 with explicit `agent: general-purpose`; every new skill and Agent launch must remember it; main session uncovered.
- Skill `disallowed-tools` everywhere (rejected B): duplicates the ban across skills, clears on next user message, misses inline orchestrator work.
- Dispatch-registry lookup as the permission test (rejected A,B): binds after launch, so a first child call would escape.
- Deny all `mcp__` in workers (rejected A,B): turns a browser rule into a general MCP ban.
- Project-wide `permissions.deny` for the Chrome server (rejected A,B unless same-session personal-tab work is dropped): blocks orchestrator.md:74's operator-directed exception; a hook `ask` cannot override it.

## Evidence

- (A,B) `.claude/settings.json` PreToolUse matchers: Write, Edit, Skill, Read, Bash; no MCP matcher.
- (B) `browser-hook-registration.test.ts:20` asserts native-browser tools match no framework hook, and `browser-default.md:71` permits the harness-default path: contrary behavior the leaf changes.
- (A) `browser-policy.ts` `BROWSER_TOKEN_PATTERN`, `classifyBrowserMcpRecord`; `IGNORED_BROWSER_SKILLS` holds `claude-in-chrome`.
- (A,B) Hooks attribute fork calls by `agent_id`: `index.ts` preWriteValidation `caller.agentId`; recording `issues/chart/dispatch-records/probes/hook-logs/p6-fork.log:5` shows a PreToolUse Agent call inside a skill fork with `agent_id` (B).
- (B) Hooks reference (code.claude.com/docs/en/hooks#match-mcp-tools): MCP names, regex matchers, `agent_id`, deny/ask, `onFailure: block`; plugin-bundled servers get plugin-scoped names.
- (B) Sub-agents docs: settings hooks run inside subagents. Skills docs: `allowed-tools` grants, `disallowed-tools` removes.
- (B) 158 recorded PreToolUse payloads under `.claude` and dispatch-records logs, none with an `mcp__` tool name: no free recording of the MCP-in-subagent case.
- (A,B) Operator's ~/.claude/settings.json allows `mcp__claude-in-chrome__*`.

## Pitfalls and what removes each

- Fork payload without `agent_id`, or MCP calls skipping hooks inside subagents: charting proof p1 in a real fork and a real Agent child (A,B).
- Touching the operator's real tabs during the proof: a local disposable stub MCP server registered under the exact name `claude-in-chrome` in a throwaway project, logging invocations; pass needs zero stub invocations from subagents (B). Limit: does not prove the harness's built-in Chrome path (A,B).
- Hook crash or timeout allowing the call: `onFailure: "block"`, strict payload parsing, no parse-error-to-allow helper (B; A).
- Worker treating the deny as "no data": the deny is a tool error naming `connectors/browser-automation`; the maps-route fork owns the providers failure rule (A,B).
- Paid proof: p1 is a model session, so it waits for the operator's grant (3a) and the chart parks; cutting it leaves #568's outcome unproven, so no cut (A,B).

## Open questions

- (B Q1) Must personal-tab work stay in the same framework conversation? Decides pass vs ask vs native deny for the main session.
- (A) Does hook `ask` prompt under `--dangerously-skip-permissions` / bypass mode, which the akrogon claude harness uses? Unobserved.

## Where slots differ

1. Matcher scope: exact namespace (B) vs token rule (A).
2. Main session: pass (A) vs ask (B).
