# Merged territory map, 2026-09-18 (A merges; tags (A) (B) (both))

## #15 fork declared-output window
- (both) posttool-skill.ts:489 closes the window at the Skill tool return; forked skills return a launch receipt, so the worker writes into a closed window. 71 context: fork skills. Regression from terminal-skill-return (1865e8bd3); B's 2026-09-13 rebuttal was right.
- (B) Decisive: skills docs "The forked subagent runs in the background ... Set `background: false` in the frontmatter to instead wait for the result in the turn that invoked the skill. Before v2.1.218, forked skills always blocked the turn until they finished." (A re-read 2026-09-18, code.claude.com/docs/en/skills.md). Also: non-interactive -p waits, and "when you invoke a forked skill while an earlier invocation of the same skill is still running" it waits.
- (B) Ten batch workers set `background: true` explicitly (line 6) and parallel.md:82 requires it; template _template/SKILL.md:34 leaves scheduling unspecified.
- (A) Docs also: a backgrounded fork gets the narrower background-subagent tool set; and same-skill concurrent invocations wait anyway, so batch concurrency across N workers of one skill is host-limited regardless.
- (A) Alternative completion path without receipt detection: absent log at Skill return = running; pending_log_read set at dispatch; posttool-read runs window close + gates + progression when the log is read. (B, R3/R4) any async design must correlate run identity and settle TTL vs run length; SubagentStop supplies agent_id, not handoff.
- (A) Even the removed branch never completed work; TTL was the only close.

## #14 forms.yaml
- (both) Single verified dual-root route; reporter's split is the fix; no multi-root authority.
- (B) The new route must be dispatched: five blueprints (local-business-website:158, national-brand-website:154, ecommerce-website:154, advertising-landing-page:117, _template.md:98) go finalize -> render verification with no forms step. Inputs go on the routed subroutine (manifest replacement, validate-handoff-schema.ts:1178-1196; LESSONS 2026-09-12). Update forms-config.md:79-82 and page-assembly.md:131 single-writer references.
- (B) Same subroutine also writes undeclared in-root paths (archetype stamps :150-156, src/utils/section-content.ts :204); not the denial mechanism.
- (both) Secondary diagnostics: list active windows/handoffs in the BLOCK; (B, R5) never claim one owning route.

## #13 browser-core
- (both) Installed payload (Jul 22 / Sep 8) predates dd6670f2d (probe, --port) and e8a5925c7 (launch); verify-install checks presence only.
- (B, A verified) HEAD still wrong: getWsUrl (cdp-core.mjs:326-353) probes /json/version then returns the port-file path at :348, so a live port with a stale UUID still fails; applyPortOverride :364-391 already uses the live webSocketDebuggerUrl. Tests discovery.test.mjs:116-120 and port-override.test.mjs pin file identity.
- (A) Payload class fix: run the in-repo adapter `.claude/browser-core/scripts/browser-core.mjs`; consumers vendor `.claude/`, adapter has no runtime deps; delete install/uninstall/verify and the global-copy story. (B) Alternative: keep installer and make verify check connector-required capabilities.
- (both) Policy keys on text: allow anchored at :57, raw unanchored at :63 over heredoc bodies; per-segment classification of command word + adapter path; static skill-text scan separate. (B) exact blocked tilde command not reproduced from source; a plain tilde command should match the allow.
- (both, practitioner: Chrome blog remote-debugging-port, Will Harris) Chrome 136+ ignores the debug switches on the default user-data-dir; attaching to the operator's personal open browser is impossible; launch uses a dedicated profile (cdp-core :430-435).
- (B) Personal MCP WARN is deliberate policy (browser-default.md:66-69,119-128); "browser-core only" would be a policy change.

## #6/#10/#11
- (both) Locked to fixer 2026-09-15, not landed. (A) `background: false` touches the same 71 frontmatters. (B) do not fold in; coordinate.

## Grouping
(A) three charts by destination: skill-fork-lifecycle (#15), forms-declaration-route (#14), browser-core-runtime (#13: endpoint+payload leaf, policy leaf). (B) five issues incl. separate diagnostics leaf; A folds diagnostics into #14's leaf as a criterion. No blocked-by anywhere.
