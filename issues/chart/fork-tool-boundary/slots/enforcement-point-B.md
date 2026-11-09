# enforcement-point: blind notes B

2026-11-08. Read-only research, except this return. No model sessions, subagents, browser calls or proof fixtures launched.

## Pick, reason and cost

D1. Put the enforcement at project `PreToolUse`, before a personal-browser MCP call executes. Match the current server namespace with `^mcp__claude-in-chrome__.*$`, not a list of its individual tools. Use a focused handler and `onFailure: "block"`. Keep ordinary MCP tools outside this rule. This is one source enforcement point across skill forks, batch workers and the main session, without changing 85 skill definitions or interpreting their frontmatter.

D2. For every matching call with `agent_id`, deny. Cover all subagents in a framework project, including forked skills, Agent-dispatched batch slots and their children. Do not require a successful dispatch-registry lookup before denying. `agent_id` identifies a subagent, not specifically a framework dispatch. `agent_type: general-purpose` cannot distinguish the two either. The broader subagent restriction is deliberate: explicit personal-tab work belongs in the operator's main conversation. Existing dispatch attribution can label diagnostics, but must not decide whether the call escapes the ban.

D3. For a matching main-session call without `agent_id`, return `permissionDecision: "ask"`, with the reason stating that only explicit operator-directed work on the operator's own tab is permitted and framework research must use the connector. This prevents autonomous root calls despite the user's existing global allow rule and preserves the existing exception without an agent-written permission marker. The operator decides the exception for each call. Do not return unconditional allow merely because `agent_id` is absent. In unattended execution, an unanswerable prompt must refuse the call.

This is a hard worker deny plus a human gate for the top-level exception. It is **not** a machine-enforced judgment of the main session's purpose. If the requirement instead means that even an operator mistakenly approving framework research must be impossible, deny matching calls in the main session too and move explicit personal-tab tasks to a separate non-framework session. A worker-only hook that silently allows the main session does not enforce orchestrator.md:67.

D4. Report a named block, for example `[personal-browser-forbidden]`, including tool name and caller identity. Tell the worker to use `connectors/browser-automation`, or halt if the required observation cannot be obtained there. Return a tool error, never an empty page, missing-profile result or success-shaped response. An exit-2 stderr denial fits the existing `exitBlock` helper. Hook failure must also stop the call. The block prevents the tool execution, not necessarily the worker's next reasoning turn. Successful handoff must not count browser facts the worker never obtained.

Cost: one registration, one focused handler, replacement of the existing test/documentation that deliberately exempts harness-native browser calls, and runtime proof. Main-session personal-tab work gains a human permission prompt per call. No dispatch binding repair, skill migration or generic tool-permission framework is needed.

## Rejected options

O1. Treat skill `tools` or `allowed-tools` as a restrictive allowlist. Skill `tools` is not a documented Claude Code skill restriction. `allowed-tools` grants permission and leaves other tools callable. This is the cause of the mistaken expectation in #568.

O2. Give every fork a custom agent with restrictive `tools` or `disallowedTools`. Native agent restrictions are real. A shared custom worker could deny `mcp__*`, or deny a named server. But choosing it requires replacing or supplying `agent:` across the forked skills and ensuring every direct Agent launch uses it. Locally there are 85 `context: fork` skill files, 22 explicitly selecting `general-purpose`, including the ten batch slots. The count includes the template. This still leaves the orchestrator's main session uncovered. An allowlist of built-in tools additionally removes unrelated MCP capabilities and requires capability maintenance.

O3. Add skill `disallowed-tools` everywhere. Current official skill docs now document this field, so saying skills have no native removal mechanism is too broad. It removes tools while the skill is active and clears on the next user message. It still duplicates the browser ban across skill definitions, misses inline orchestrator work and does not establish every Agent dispatch's restriction. Installed-host behavior needs observation before choosing it.

O4. Use `resolveDispatchByAgent(session_id, agent_id)` as the permission test. Its implementation matches only the receipt-bound `dispatch.agent_id`. The Skill response binds the worker after launch. A first child call or an ordinary Agent child must not become allowed because that registry entry is absent. `SubagentStart` currently records lifecycle evidence, not a complete framework-role authorization boundary.

O5. Deny all `mcp__.*` calls from workers. This automatically covers future browser server names, but also blocks non-browser MCP tools. It changes a browser rule into a general MCP ban. Neither the report nor existing policy authorizes that scope expansion.

O6. Project-wide native `permissions.deny` for the Chrome server. This is simpler than a hook if personal-tab work can move outside framework sessions. It blocks the same-session operator exception too. Choose it only with that changed interaction contract made explicit. A hook returning `ask` cannot override a native deny.

O7. Classify arbitrary future personal browsers from tool-name keywords. Names do not prove whether a tool drives a personal browser. A `chrome|browser|cdp` heuristic both misses renamed servers and captures unrelated names. Do not promise this as complete enforcement.

## Evidence, tier and date

All inspections below were made 2026-11-08.

F1. Operator-placed intake: `INTAKE.md`, Source #568, reports Chrome MCP calls from worker `a329f2a20d13a519f` and rejected provider data. This is an unverified consumer observation, not a fresh reproduction. Binding signposts require source enforcement, preserve the forbidden behavior even if claims narrow, and forbid unapproved paid probes.

F2. Primary local source: `.claude/settings.json:92` registers PreToolUse only for Write, Edit, Skill, Read and Bash. A free Python JSON/regex inspection returned no matching registration for all four reported Chrome tool names. `browser-hook-registration.test.ts:20` positively asserts that native-browser tools match no framework hooks. `browser-default.md:71` explicitly permits the harness-default path. These are intentional contrary behavior that the fix must change, not unrelated cleanup. `orchestrator.md:67-74` also applies to inline and ad-hoc orchestrator work.

F3. Primary local source: `arch-discover-providers/SKILL.md:8-12` has the reported declarations. `meta-batch-slot-1/SKILL.md:4-9` uses `context: fork`, `agent: general-purpose` and `allowed-tools`. A free frontmatter inventory found 85 forks, 22 explicit general-purpose selections, and no actual fork frontmatter naming MCP tools except the template's example. That last observation is not evidence that runtime MCP access is unnecessary everywhere. User settings contain `mcp__claude-in-chrome__*` in permissions.allow.

F4. Primary host documentation: [Hooks reference](https://code.claude.com/docs/en/hooks#match-mcp-tools) documents MCP names, regex matchers, `agent_id`, denial/ask results and `onFailure: block`. A plugin-bundled server has a plugin-scoped name. Thus the current namespace covers every current Chrome operation without a per-tool list, but does not automatically cover renamed servers. New supported browser providers must add their observed server namespace at the same owner. There is no documented personal-browser category in the payload. This proposal makes no arbitrary-future-name guarantee.

F5. Primary host documentation: [Subagents](https://code.claude.com/docs/en/sub-agents#define-hooks-for-subagents) says settings hooks run inside subagents and documents native agent tool restriction. Combined with MCP event matching, the documented answer is yes for both forked skills and Agent children. This is documentation support, not an observed MCP deny in this host.

F6. Primary host documentation: [Skill tool permissions](https://code.claude.com/docs/en/skills#pre-approve-tools-for-a-skill) distinguishes `allowed-tools` grants from `disallowed-tools` removal. A custom agent selected by a fork supplies actual agent tool restrictions. Neither documented facility makes the main orchestrator obey a skill's tool declaration when working inline.

F7. Existing free recordings: `issues/chart/dispatch-records/probes/hook-logs/p6-fork.log:5` records PreToolUse Agent inside a skill fork with `agent_id: a4d074602992e0d9f`, the main session_id and the main transcript_path. Rows 3 and 6 record distinct SubagentStart identities for the fork and its child. This proves project hook delivery and caller identity for those built-in tool calls. It does not prove MCP matching or a browser denial. `hook-state-tracking.ts:1063` implements receipt-bound dispatch lookup. `posttool-skill.ts:95-126` obtains and binds the fork receipt. `subagentstart-lifecycle.ts` only records starts.

F8. Free recording search: parsed captured JSON under `.claude` and the dispatch-records hook logs, selecting objects with `hook_event_name == PreToolUse`. Found 158 payloads and zero whose `tool_name` starts `mcp__`. This bounded search found no reusable MCP-in-subagent PreToolUse recording. It does not establish that none exists elsewhere on the machine. Local `claude --version` returned `2.1.319 (Claude Code)` without launching a model session.

## Pitfalls and what removes them

R1. A unit test that pipes invented JSON into a handler proves the handler branch, not host delivery or suppression of the MCP execution. Before handoff, observe the actual call boundary in a real fork and a direct Agent child. Existing recordings cover only part of that claim.

R2. Cheapest sufficient new observation: use an isolated throwaway consumer with the real proposed settings and handler. Register a local disposable MCP stub under the exact `claude-in-chrome` server name, exposing a harmless tool and logging invocations. Have one real `context: fork` skill attempt it, then a direct Agent child attempt it. Retain the raw PreToolUse inputs, each child's denial result and the stub's zero invocation count. This reaches the real host MCP boundary without accessing the operator's tabs. Also observe a main-session ask with the global allow still present, and an unrelated MCP tool passing. Record host version, identities, fixture config, results, cleanup and limits. A stub proves dispatch and blocking, not Chrome extension connectivity or Maps access.

R3. The real fork/Agent observation invokes paid model work. No grant was supplied for this exchange, so I did not run it. Before promising runtime enforcement, A needs the operator's scoped grant with explicit parent/child session bounds, or a matching existing recording. If neither is available, hold the enforcement handoff. Cutting the enforcement proof leaves #568's useful outcome unproven. Do not rename a synthetic test a real-fork proof. Maps proof belongs to maps-route and cannot stand in for this proof.

R4. A hook crash or timeout otherwise permits the action. Use `onFailure: block`, strict payload parsing, and a named repair message. Do not reuse `readHookStdinJson()`'s parse-error-to-allow pattern for this permission boundary. Verify malformed payload, missing executable and timeout handling locally, then observe the kept host setting before handoff.

R5. The main-session exception cannot be inferred from a missing agent_id. A human gate removes autonomous use but leaves purpose judgment with the operator. No allow-on-unknown-dispatch branch, prompt-text classifier, agent-set bypass flag or persistent approval file should be introduced.

R6. Namespace coverage and launch coverage are different. Match a server namespace to avoid new Chrome operations escaping. Observe and add any plugin-scoped or newly supported browser server at integration time. Do not claim a namespace matcher identifies all possible future personal-browser tools. If that stronger guarantee is mandatory, resolve its capability model before implementation.

## Additional question

Q1. Must explicit personal-tab work remain in the very same framework conversation? If yes, my pick uses a human gate and explicitly leaves purpose judgment with the operator. If a separate non-framework session is acceptable, prefer a native project deny instead: it is smaller and gives the orchestrator the same hard ban as its workers. This choice determines whether a hook is needed at all.
