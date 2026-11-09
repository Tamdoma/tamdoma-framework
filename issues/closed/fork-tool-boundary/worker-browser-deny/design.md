# Design: worker-browser-deny

## Binding decisions, verbatim

From issues/chart/fork-tool-boundary/forks/enforcement-point.md, Taken (A's pick under full autopilot, 2026-11-08, not operator words):

Q1 (where the ban is enforced): one project PreToolUse entry in `.claude/settings.json`, matcher `^mcp__claude-in-chrome__.*$`, `onFailure: "block"`, running a focused handler. The handler parses the payload strictly and denies every call whose payload carries `agent_id` (forked skills, Agent-dispatched batch slots, their children, any subagent of a framework session) with a named block `personal-browser-forbidden` that names the tool, the caller `agent_id` and the replacement `connectors/browser-automation` (blepsis), returned as a tool error, never an empty or success-shaped result. A call without `agent_id` (the main session) passes, so the operator-directed use of the operator's own tab in orchestrator.md Browser Access stays possible. Docs narrowed in the same leaf: browser-default.md's harness-browser carve-out applies to the main session only, the runtime-enforcement list names the subagent deny, and Tier 4 stays a rule for the main session enforced by instruction only, stated as such. `browser-hook-registration.test.ts`'s "no hook" expectation is replaced with its reason.

Reason: the deny sits at the one boundary every dispatch path shares, reuses the existing `agent_id` attribution, needs no edit to the 85 forked skills, and removes the reported failure (a worker) at its source (signposts 1a, 5a). The exact server namespace (B) covers every current and future operation of the one personal-browser server this harness has and makes no promise a name rule cannot keep. Signpost 1a lets the enforced claim narrow while the main-session behavior stays forbidden by rule.

Rejected: skill `tools`/`allowed-tools` as a restriction (does not restrict; the reported cause); custom agents or skill `disallowed-tools` per fork (85 files to keep in step, misses ad hoc subagents); dispatch-registry lookup (binds after launch); deny all `mcp__` in subagents (new rule, wider than Tier 4); token-rule matcher (A's first view; B R2); project-wide `permissions.deny` (removes the operator's same-session tab use); main-session `ask` (B D3; per-call prompt on the operator's permitted use, unproven under the bypass mode the akrogon claude harness runs, and beyond the reported failure).

Standing consultant dissent (B R1): B rejects letting main-session calls pass. B holds that orchestrator.md:67-74 covers inline orchestrator research and that 1a keeps the behavior forbidden, so the root needs either a proven hook `ask` or a native project deny with personal-tab work moved outside framework sessions. Recorded for the operator; not adopted.

Binding avoidance mechanisms:
- No allow on parse failure or unknown dispatch: strict payload parse, `onFailure: "block"`, no reuse of a parse-error-to-allow helper.
- The deny is a tool error naming the connector; it never yields an empty page or a missing-profile value (the maps-route fork owns the providers failure rule).

Charting proofs (forks/enforcement-point.md ## Proofs, readiness.yaml `proofs`), Claude Code 2.1.319, `--permission-mode bypassPermissions`, real built-in Chrome path:
- c5 (p1): an Agent child's `tabs_context_mcp` reached the hook with `agent_id` and was denied with a tool error.
- c1 (p1b): a `context: fork` skill's call reached the hook with `agent_id` and was denied.
- c3 (p1b): a main-session call reached the hook with no `agent_id` and passed.
- c4 (p1c): a handler crash under `onFailure: "block"` blocked the call with "failed; blocking because onFailure is \"block\"".

Session signposts (issues/chart/fork-tool-boundary/forks/signposts.md, A's picks): 1a narrow the enforced claim honestly, 5a remove the failure at its source. The other signposts do not shape this leaf.

Excluded here: the providers Maps route and its failure rule (owner: leaf providers-maps-read). No hook `ask`, no `permissions.deny`. No change to the operator's `~/.claude/settings.json`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Criteria 1 and 2 are proven by tests that run the real handler command as a subprocess with hand-written PreToolUse payloads on stdin, asserting the decision JSON and exit status. No live model call: charting proofs p1, p1b and p1c already observed the harness side (that subagent payloads carry `agent_id`, that the main session's do not, and that `onFailure` blocks). No re-run is needed unless the matcher, the handler contract or the Claude Code version contract changes.
- Criterion 3 is proven by `.claude/hooks/tests/browser-hook-registration.test.ts`, which replaces its outdated "harness-default browser tools match no framework tool hooks" expectation, with the reason, by reading `.claude/settings.json` and asserting the matcher property (A,B) against representative tool names (the existing `fixtures/browser-policy/native-browser-tools.json` plus non-Chrome names such as `mcp__ide__getDiagnostics`, `Read` and `mcp__claude-in-chromex__a`). It keeps no hand-copied list of the settings entries.
- New behavior shows one deliberate break turning red: removing the `agent_id` branch turns criterion 1's deny case red.
- Criterion 4's proof is the doc text plus `.claude/hooks/tests/default-browser-policy.test.ts` (which drives `scanDefaultBrowserPolicy`) passing on the leaf head. Repo-wide checks are left to the lifecycle, and no whole-repo command is a criterion (A,B).
- No vanity tests: one case per criterion clause.

## Leaf architecture

Owned surfaces:
- `.claude/settings.json`: one new PreToolUse entry `{ "matcher": "^mcp__claude-in-chrome__.*$", "hooks": [{ "type": "command", "command": "bun \"$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-personal-browser.ts\"", "timeout": 5, "onFailure": "block" }] }`. The file name is the planner's choice within `.claude/hooks/pretool/`.
- The new handler: strict parse of stdin. When `agent_id` is a non-empty string, it emits `hookSpecificOutput` with `permissionDecision: "deny"` and the reason. Otherwise it exits 0 with no output. On a parse or shape failure it exits non-zero, or denies, with the error. It may reuse `hook-logger.ts` output helpers (`writeHookSpecificOutput`, `exitBlock`) only where they keep this contract. `readRequiredHookStdinJson` returns `{ok:false}` on parse failure, and the handler must treat that as a block, never an allow.
- `.claude/hooks/tests/browser-hook-registration.test.ts`: replace the "match no framework tool hooks" expectation with criterion 3's property and its reason.
- New handler tests beside the existing hook tests in `.claude/hooks/tests/`.
- `.claude/docs/browser-default.md`: the carve-out line ("Without a dedicated browsing harness...") narrowed to the main session, and the runtime-enforcement list ("PreToolUse runtime enforcement is limited to...") gains the subagent deny.
- `.claude/workflow/orchestrator.md` Browser Access: one sentence stating that the subagent deny is runtime-enforced and the main-session Tier 4 is instruction-only.

Consumers of changed state:
- Every PreToolUse hook already registered keeps its matcher. The new entry matches only `mcp__claude-in-chrome__*`.
- `scanDefaultBrowserPolicy` (exercised by `.claude/hooks/tests/default-browser-policy.test.ts`) scans docs and `.claude/settings.json`. Open for the plan: confirm that the new matcher string and doc wording raise no new finding there, and adjust only the leaf's own text if they do.
- `browser-policy.ts` `BROWSER_TOKEN_PATTERN` and `IGNORED_BROWSER_SKILLS` are unchanged and not used as the matcher.

Exclusions: no paths under `issues/`. No change to skill frontmatter, the dispatch registry or the operator's global settings.
