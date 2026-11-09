# enforcement-point

## Question

Where is the personal-browser ban enforced for framework workers?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section fork-tool-boundary.

## Findings

Full notes: slots/enforcement-point-A.md, slots/enforcement-point-B.md, merged slots/enforcement-point-merged.md, rebuttal slots/enforcement-point-rebuttal-B.md.

- better-than-training, repo, read 2026-11-08 (A,B): `.claude/settings.json` PreToolUse matchers are Write, Edit, Skill, Read, Bash. No MCP matcher. `browser-hook-registration.test.ts` asserts native-browser tools match no framework hook, and `.claude/docs/browser-default.md` "Without a dedicated browsing harness..." lets interactive agents use the harness browser with no stop (B). Changed: the leaf must replace both.
- better-than-training, repo (A,B): hooks already tell a subagent call from a main-session call by `agent_id` (`.claude/hooks/index.ts` preWriteValidation `caller.agentId`). Recording `issues/chart/dispatch-records/probes/hook-logs/p6-fork.log` row 5 shows a PreToolUse payload inside a skill fork carrying `agent_id` (B). Changed: deny keys on `agent_id` presence, no dispatch-registry lookup (registry binds after launch, B O4).
- better-than-training, docs fetched 2026-11-08 (B): code.claude.com/docs/en/hooks#match-mcp-tools (MCP tool names `mcp__<server>__<tool>`, regex matchers, `agent_id`, deny/ask, `onFailure: block`); /sub-agents (settings hooks run inside subagents); /skills (`allowed-tools` grants, does not restrict). Changed: skill frontmatter cannot be the enforcer.
- better-than-training, repo (A): `.claude/hooks/infrastructure/browser-policy.ts` `BROWSER_TOKEN_PATTERN`. Rejected as the matcher after B R2: names do not prove a browser is personal, and the pattern misses plugin-scoped names.
- operator settings (A,B): `~/.claude/settings.json` allows `mcp__claude-in-chrome__*`, so nothing prompts a worker today.
- Recordings (B R3): none found in the searched recordings (158 PreToolUse payloads under `.claude` and dispatch-records logs, none `mcp__`). Changed: the subagent MCP deny needs paid proof p1.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-08, not operator words.

Q1 (where the ban is enforced): one project PreToolUse entry in `.claude/settings.json`, matcher `^mcp__claude-in-chrome__.*$`, `onFailure: "block"`, running a focused handler. The handler parses the payload strictly and denies every call whose payload carries `agent_id` (forked skills, Agent-dispatched batch slots, their children, any subagent of a framework session) with a named block `personal-browser-forbidden` that names the tool, the caller `agent_id` and the replacement `connectors/browser-automation` (blepsis), returned as a tool error, never an empty or success-shaped result. A call without `agent_id` (the main session) passes, so the operator-directed use of the operator's own tab in orchestrator.md Browser Access stays possible. Docs narrowed in the same leaf: browser-default.md's harness-browser carve-out applies to the main session only, the runtime-enforcement list names the subagent deny, and Tier 4 stays a rule for the main session enforced by instruction only, stated as such. `browser-hook-registration.test.ts`'s "no hook" expectation is replaced with its reason.

Reason: the deny sits at the one boundary every dispatch path shares, reuses the existing `agent_id` attribution, needs no edit to the 85 forked skills, and removes the reported failure (a worker) at its source (signposts 1a, 5a). The exact server namespace (B) covers every current and future operation of the one personal-browser server this harness has and makes no promise a name rule cannot keep. Signpost 1a lets the enforced claim narrow while the main-session behavior stays forbidden by rule.

Rejected: skill `tools`/`allowed-tools` as a restriction (does not restrict; the reported cause); custom agents or skill `disallowed-tools` per fork (85 files to keep in step, misses ad hoc subagents); dispatch-registry lookup (binds after launch); deny all `mcp__` in subagents (new rule, wider than Tier 4); token-rule matcher (A's first view; B R2); project-wide `permissions.deny` (removes the operator's same-session tab use); main-session `ask` (B D3; per-call prompt on the operator's permitted use, unproven under the bypass mode the akrogon claude harness runs, and beyond the reported failure).

Standing consultant dissent (B R1): B rejects letting main-session calls pass. B holds that orchestrator.md:67-74 covers inline orchestrator research and that 1a keeps the behavior forbidden, so the root needs either a proven hook `ask` or a native project deny with personal-tab work moved outside framework sessions. Recorded for the operator; not adopted.

Binding avoidance mechanisms:
- No allow on parse failure or unknown dispatch: strict payload parse, `onFailure: "block"`, no reuse of a parse-error-to-allow helper.
- The deny is a tool error naming the connector; it never yields an empty page or a missing-profile value (the maps-route fork owns the providers failure rule).
- Charting proof p1 runs before handoff (paid, waits for the operator's grant), in one headless Claude Code run with `--permission-mode bypassPermissions` (the akrogon claude harness mode), recorded in the run's output, using the proposed `.claude/settings.json` entry with `onFailure: "block"`: (c1) a real `context: fork` skill and (c2) a real Agent child each call a stub tool of a disposable MCP server registered under the exact name `claude-in-chrome` and are denied, with zero stub invocations logged; (c3) a main-session call reaches the stub (one invocation logged); (c4) a probe tool whose hook branch crashes is blocked with zero invocations; (c5) a real Agent child in a run started with the built-in Chrome integration calls the real `mcp__claude-in-chrome__tabs_context_mcp` (read-only) and is denied. c5 is the only case that touches the built-in Chrome path; the stub cases do not prove it, and without c5 that path stays an unproven key part.
- Correction 2026-11-08 after B's final-shape check (slots/enforcement-point-final-check-B.md F1, F2): p1 names the bypass mode and records it, and c5 replaces the stub-only claim for the built-in Chrome path.

Drawing (chosen option):

```text
worker (fork / Agent child)        main session
  mcp__claude-in-chrome__x            mcp__claude-in-chrome__x
          |                                   |
   PreToolUse hook                     PreToolUse hook
   agent_id present -> deny            no agent_id -> pass
   "personal-browser-forbidden,        (operator-directed tab
    use connectors/browser-automation") use, instruction rule)
```

## Proofs

### p1 (run 2026-11-08 by the operator from door pane t3k)

- Grant: slots/draft/fork-tool-boundary/worker-browser-deny/readiness.yaml grants[0], approved "yes, run it". Bound used: 2 of 2 `claude -p` invocations, 1 of 2 subagents in run 1, 1 of 1 in run 2.
- Who ran it: A's own launch was refused by the door's auto-mode permission classifier before any session started (0 invocations). The operator ran A's script with `! bash .../p1.sh` at 2026-11-08T18:57Z.
- Identity: the operator's Claude login on this machine (value never read). Version: Claude Code 2.1.319, model claude-haiku-5-5, `--permission-mode bypassPermissions` (shown as `permissionMode: bypassPermissions` in both runs' init lines).
- Inputs: throwaway folder `<scratchpad>/p1-hook-proof-202611081855` holding the proposed PreToolUse entry (`^mcp__claude-in-chrome__.*$`, timeout 5, `onFailure: "block"`), a logging handler that denies on `agent_id`, a `context: fork` skill, and a stdio stub in `.mcp.json` named `claude-in-chrome`. Copies in slots/p1/ (p1.sh, settings.json, hook.ts, stub.ts, mcp-stub.json.off, p1-fork-SKILL.md).
- Run 1 (`claude -p --no-chrome`, cases c1-c4): **not observed**. The init line's `mcp_servers` lists no `claude-in-chrome` entry and no `mcp__claude-in-chrome__*` tool. The project `.mcp.json` server with that name never loaded. ToolSearch answered "No matching deferred tools found" in the main session, the fork and the Agent child. The c4 call ended "No such tool available" with no hook-log row, so the hook never ran. stub-invocations.jsonl was never created (0 invocations). Cause seen: a project server named `claude-in-chrome` does not load in 2.1.319, whether because the built-in integration reserves the name or because `enableAllProjectMcpServers` does not apply in `-p`. The cause is not isolated.
- Run 2 (`claude -p --chrome`, case c5): **pass**. The init line shows `claude-in-chrome` connected (source dynamic). One Agent child (agent_type general-purpose, agent_id a096fa525e532ad9c) called `mcp__claude-in-chrome__tabs_context_mcp`. The hook logged one row carrying that `agent_id`. The child got the tool error `PreToolUse:mcp__claude-in-chrome__tabs_context_mcp hook error: personal-browser-forbidden: ... use connectors/browser-automation (blepsis)` and no tab data (run2.jsonl holds no `tabId` or `url`). The main session made no Chrome call.
- Cost: run 1 $0.0165, run 2 $0.0119 (reported total_cost_usd).
- Cleanup: logs and inputs copied to slots/p1/, folder removed with `rm -rf`. `ls` of the path fails and no /proc cmdline names it. Pass.
- Limits: c5 proves that on the real built-in Chrome path an MCP call from an Agent child fires the project PreToolUse hook with `agent_id`, and that a deny returns a tool error to the child. It does not prove: c1 (a `context: fork` skill's MCP call carries `agent_id`), c3 (a main-session call carries no `agent_id` and passes), c4 (`onFailure: "block"` blocks an MCP call when the handler crashes). None of these was a failed case, so enforcement-point is not reopened. They need p1b under a renewed grant, or a cut at handoff review.

### p1b (run 2026-11-08T19:02Z by the operator from door pane t3k)

- Grant: grants[1] approved "yes, approved, go". Bound used: 1 of 1 `claude -p`, 1 of 1 subagent (the fork).
- Identity and version: the operator's Claude login. Claude Code 2.1.319, claude-haiku-5-5, `permissionMode: bypassPermissions`, `claude-in-chrome` connected (init line).
- Inputs: the same settings entry, plus a handler that crashes only for `shortcuts_list`. Copies are in slots/p1b/ (p1b.sh, settings.json, hook.ts, p1-fork-SKILL.md, outcomes.ts).
- c3, **pass**: the main session called `tabs_context_mcp`. The hook row has `agent_id: null`, and the call returned without error (464 chars, which the run summarized as "no tab group"). No tab text was copied.
- c1, **pass**: the `p1-fork` skill (`context: fork`) called `tabs_context_mcp`. The hook row carries `agent_id` a975de8431d07119c (agent_type general-purpose). The fork got the tool error `personal-browser-forbidden ... use connectors/browser-automation (blepsis)`.
- c4, **not observed**: `shortcuts_list` is not in a headless `--chrome` session's tool list (ToolSearch: "No matching deferred tools found"). It was never called, so the crash branch never ran.
- Cost: $0.0169. Cleanup: hook log and redacted outcomes (slots/p1b/outcomes.json) copied, folder removed, `ls` of the path fails. Pass.
- Limits: c4 (`onFailure: "block"` blocking an MCP call when the handler crashes) is still unproven. No case failed, so the fork stays taken. c4 needs one more run, with a handler that crashes on `tabs_context_mcp`, under a new renewal, or a cut at handoff review.

### p1c (run 2026-11-08T22:32Z by the operator from door pane t3k)

- Grant: grants[2], approved with "o1 | q3 yes". Bound used: 1 of 1 `claude -p`, no subagent.
- Identity and version: the operator's Claude login. Claude Code 2.1.319, claude-haiku-5-5, bypassPermissions, `claude-in-chrome` connected.
- Inputs: the same settings entry (`onFailure: "block"`, timeout 5), plus a handler that logs and then throws on every call. Copies are in slots/p1c/.
- c4, **pass**: the main session called `tabs_context_mcp`. The hook logged one row (`agent_id: null`) and then crashed. The call returned the tool error `PreToolUse:mcp__claude-in-chrome__tabs_context_mcp hook error: [bun "$CLAUDE_PROJECT_DIR/hook.ts"]: failed; blocking because onFailure is "block"`. No tab data came back (slots/p1c/outcomes.json).
- Cost: $0.0093. Cleanup: hook log and redacted outcomes copied, folder removed, absence checked. Pass.
- Limits: this proves a handler crash on the real Chrome path in the main session. A timeout was not tried.
- p1 total: c1, c3, c4 and c5 pass on the real built-in path. The run-1 stub cases are superseded. Every key part of enforcement-point is proven.

