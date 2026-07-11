# Position

The planning brief has the correct root-cause model and should preserve all four operator-locked decisions. The failure was not merely one missing sentence or one weak regular expression: the framework currently has three disconnected layers that must agree for the default to be real.

1. The policy says framework browser work begins inside skills, subroutines, blueprint phases, validation, and development checks, but it does not explicitly bind orchestrator-owned research or general inquiries. `.claude/docs/browser-default.md` (`## What Counts As Framework Browser Work`)
2. The default orchestrator context explains delegation, handoffs, and verification without carrying a browser-access rule, while `invoke-contract.md` is skipped when the orchestrator answers directly. `.claude/workflow/orchestrator.md` (`## Runtime Model`, `## Core Responsibilities`); `.claude/workflow/orchestrator/invoke-contract.md` (`## Scope`)
3. Runtime enforcement reaches only Bash, Skill, and Task/Agent for browser policy; `WebFetch` is permitted but has no PreToolUse matcher, and direct MCP tool calls have no browser-policy hook lane. `.claude/settings.json` (`permissions.allow`, `hooks.PreToolUse`); `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (`rule.appliesTo`)

The implementation therefore needs one coherent routing contract across instruction, classification, hook registration, and regression proof. A docs-only repair would repeat the incident. A Bash-only repair would still leave `WebFetch` and direct user-browser tooling as silent bypasses.

One important omission must be added before synthesis: always-on `WebFetch` enforcement has migration consequences. Eight live skill manifests still declare `WebFetch`, and several skill-local instructions explicitly prescribe it for page or sitemap access. An unconditional runtime block without updating those consumers would convert the policy fix into delayed failures in existing workflows. `.claude/skills/dev-cf-domain-purchase/SKILL.md`; `.claude/skills/dev-cf-pages-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-setup/SKILL.md`; `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/test-audit-backlink-portfolio/SKILL.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/skills/write-content/SKILL.md`

That inventory does not mean all `WebFetch` use becomes browser work. The issue's plain-resource carve-out should be expressed by target semantics: rendered web-page access routes through the connector; APIs, sitemaps, raw files, and other non-rendered resources may use an honest HTTP client without browser identity spoofing. Existing instructions must be migrated accordingly, not grandfathered as a hidden second path. `.claude/docs/browser-default.md` (`## What Counts As Framework Browser Work`, `### Standing Carve-Outs`); `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`

# Recommended Direction

Implement the issue as a single acceptance-coupled change, but order it as five explicit workstreams.

## 1. Make the instruction contract load by default

Add a compact `## Browser Access` section directly to `.claude/workflow/orchestrator.md`. It should state:

- all orchestrator-driven rendered-page access uses `connectors/browser-automation`, whether it occurs during a phase, between phases, during live verification, or while answering an operator's general inquiry;
- a matching `browser_packs:` recipe remains the deduplicated Tier 2 path;
- APIs, sitemaps, raw files, and other non-rendered resources may use plain HTTP clients without browser identity spoofing;
- a blocked or challenged plain request escalates to the connector, never to a spoofed browser User-Agent;
- operator-directed interaction with the operator's already-open personal tabs remains outside framework work only when the operator explicitly requests that interaction.

Reference that section from `invoke-contract.md`, but do not duplicate its wording there. The root orchestrator runbook is the default context, whereas the invoke contract explicitly says it is skipped for direct answers; placing the full rule only in the sub-runbook would preserve the general-inquiry gap. `.claude/workflow/orchestrator.md` (`# Orchestrator Instructions`); `.claude/workflow/orchestrator/invoke-contract.md` (`## Scope`)

## 2. Sharpen the canonical policy without changing its architecture

Update `.claude/docs/browser-default.md` rather than creating another policy document. Extend `## What Counts As Framework Browser Work` to include orchestrator-owned inline research and agent-executed general inquiries. Define the rendered-page versus non-rendered-resource boundary in the policy itself. Narrow the `chrome-cdp` / `claude-in-chrome` standing carve-out to explicit operator-directed personal-tab interaction, and state that the carve-out does not authorize agent-selected research for framework work. Preserve every other carve-out and the Hyperframes exception unchanged. `.claude/docs/browser-default.md` (`## What Counts As Framework Browser Work`, `## Exceptions`)

The policy should also distinguish instruction coverage from runtime coverage. It must not claim that arbitrary MCP calls are blocked unless a live hook matcher and fixture prove that path. The existing verifier already describes itself as a bounded mechanism classifier; retain that honest limit. `.claude/docs/browser-default.md` (`## Verifier Overview`)

## 3. Extend the existing classifier and enforcement engine

Reuse `.claude/hooks/infrastructure/browser-policy.ts` as the pure decision layer and the existing priority-18 `browser-path-policy` rule as the enforcement result layer. Do not create a parallel policy engine. `.claude/hooks/infrastructure/browser-policy.ts` (`classifyBrowserCommand`, `classifyBrowserSkillName`); `.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES`)

For shell commands, add one typed violation kind for browser-identity-spoofed fetches and classify command segments, not only the whole command. Cover `curl`, `wget`, and PowerShell `Invoke-WebRequest` / `iwr` when the same command segment supplies a browser-shaped User-Agent through their native header or user-agent options. Preserve plain HTTP calls and ensure an allowed prefix cannot hide a blocked suffix, following the current compound-command regression style. `.claude/hooks/infrastructure/browser-policy.ts` (`SHELL_COMMAND_BOUNDARY`, `classifyBrowserCommand`); `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` (`blockedCommands`, `unrelatedCommands`)

For host-native tools, add an invocation classifier based on exact normalized tool identity rather than scanning arbitrary prompt text. `normalizeInvocation` already preserves unknown tool names and raw inputs, so it can carry `WebFetch` or a direct MCP tool into the same engine once a PreToolUse adapter is registered. Extend the rule's declared tool set only for tool identities that are actually wired in `.claude/settings.json`. `.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`); `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (`classifyInvocation`, `rule.appliesTo`)

Add the smallest dedicated PreToolUse adapter that reads hook stdin, normalizes the invocation, runs the shared engine, and emits the existing formatted typed halt. Do not route these tools through `.claude/hooks/index.ts`, which is explicitly the Write/Edit validation orchestrator. Register an exact `WebFetch` matcher. For `claude-in-chrome` / `chrome-cdp` MCP calls, first prove the concrete runtime tool names and that settings matchers receive them; register exact or bounded matchers only when that proof succeeds. `.claude/hooks/index.ts` (`HOOK ORCHESTRATOR`, hook invocation branch); `.claude/settings.json` (`hooks.PreToolUse`)

The operator locked "attempt, then document" for host-native and MCP enforcement. Therefore:

- if a `WebFetch` matcher is proven, hard-block it for rendered-page framework work with `browser-path-policy` and the connector replacement;
- if the hook API cannot distinguish a raw-resource fetch from a rendered-page fetch using structured input, do not invent URL heuristics as a fallback; remove page-fetch use from framework instructions and document the remaining boundary precisely;
- if direct MCP calls cannot be matched or normalized reliably, keep the tightened instruction rule, remove the unconditional `user-browser-tool` assumption from framework-work language, and record the exact runtime limitation in the policy and tests.

## 4. Reconcile live `WebFetch` consumers before enabling the block

Add a bounded migration checklist for the current `WebFetch` declarations and instructions. Classify each occurrence as one of:

- rendered-page research: replace with `connectors/browser-automation` invocation through the established connector contract;
- raw API, sitemap, or file retrieval: replace with the permitted honest HTTP path and name that boundary explicitly;
- unused tool declaration: remove it from `tools` / `allowed-tools`.

At minimum, reconcile the eight manifests listed in the Position plus the directly prescriptive subroutines and libraries found under `dev-index-urls`, `test-audit-technical-seo`, and `write-content`. This is required for acceptance, not a later cleanup, because `.claude/settings.json` currently permits `WebFetch` and those files form live execution instructions. `.claude/settings.json` (`permissions.allow`); `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`; `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`

Do not remove global `WebFetch` permission unless the implementation proves there is no legitimate non-browser use left and the operator explicitly expands scope to permission policy. The requested contract is routing and enforcement, not a global host-tool removal.

## 5. Prove the complete chain

Extend existing fixture and test surfaces rather than introducing a second test suite:

- classifier fixtures: positive UA-spoof cases for every supported shell family, quoting variants, mixed option order, and compound-command positions;
- negative classifier fixtures: plain API, sitemap, and raw-file requests; non-browser custom User-Agents; ordinary PowerShell HTTP calls; canonical adapter commands; existing install/E2E carve-outs;
- rule tests: typed violation kind, replacement, and no false positive for unrelated invocations;
- hook-process tests: Bash, `WebFetch`, and each proven MCP matcher actually terminate with the formatted `browser-path-policy` block inside configured timeouts;
- settings contract: every newly claimed live surface has an exact PreToolUse registration pointing at the tested adapter;
- static verifier: the repo contains no stale agent instructions that prescribe host-native rendered-page fetching after migration;
- full regression: `bun run hooks:verify` and `bun run framework:verify` pass.

The existing verification chain already runs the classifier, static scanner, path-policy rule, hook-process proof, and browser-default-chain test under `hooks:selftest`; extending those same surfaces keeps the proof aligned with the current architecture. `package.json` (`scripts.hooks:selftest`, `scripts.hooks:verify`, `scripts.framework:verify`)

# Risks

1. **Highest: breaking existing skills by blocking `WebFetch` before migration.** The current brief does not list the live consumers as deliverables. Make their classification and repair a precondition to enabling runtime enforcement. `.claude/skills/write-content/SKILL.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/skills/dev-index-urls/SKILL.md`
2. **False positives from broad User-Agent matching.** Many legitimate API clients identify themselves. Block browser impersonation only when a supported fetch command carries a browser-shaped identity, and lock negative cases before implementation.
3. **False confidence about direct MCP enforcement.** Static MCP registry classification is not runtime call enforcement. The current `classifyBrowserMcpRecord` scans registrations, while the runtime rule sees only Bash, Skill, and Task. Acceptance must distinguish registration blocking from direct-call blocking. `.claude/hooks/infrastructure/default-browser-policy.ts` (`scanMcpRegistry`); `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (`rule.appliesTo`)
4. **Unenforceable personal-use context.** A tool name alone cannot prove whether a browser interaction is personal or framework-owned. The primary boundary for operator-personal tabs is explicit user intent; runtime enforcement should only claim what structured invocation data proves.
5. **Compound-shell evasion.** The current approved-command checks are whole-command matches, while blocked engine patterns consider shell boundaries. UA-spoof classification must retain segment-aware coverage so an allowed command cannot mask a later fetch. `.claude/hooks/infrastructure/browser-policy.ts` (`APPROVED_COMMANDS`, `SHELL_COMMAND_BOUNDARY`)
6. **Documentation drift.** The framework overview already presents the connector as the default browser lane, while live skill instructions still prescribe `WebFetch`. The static verification scope must gain a focused stale-instruction check or this mismatch can recur. `.claude/docs/framework-overview.md` (`## Quick Reference - Key Concepts`); `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`

# Simpler Alternative

The smallest acceptable implementation is narrower than a universal semantic detector:

- add the root orchestrator directive and policy clarification;
- hard-block the exact UA-spoof shell families with the existing Bash hook;
- wire and hard-block exact `WebFetch` runtime calls only to the extent structured hook input permits;
- migrate the current rendered-page `WebFetch` instructions and declarations;
- attempt exact direct-MCP matchers, then document a tested limitation if the host hook surface cannot observe them.

This meets the operator's locked direction without adding session detection, URL-content inference, arbitrary shell analysis, or a second enforcement subsystem. A docs-only alternative is not acceptable because it leaves the demonstrated runtime bypass intact.

# Checklist

## Planning contract corrections

- [ ] Add `.claude/settings.json` and the new PreToolUse adapter to deliverables and concrete target surfaces.
- [ ] Add live `WebFetch` consumer reconciliation to scope, checklist, and acceptance criteria.
- [ ] Separate rendered-page access from raw-resource retrieval in policy and tests.
- [ ] State that runtime MCP blocking is accepted only when an exact matcher is proven by a spawned hook test.
- [ ] Preserve the four operator-locked decisions, all unrelated standing carve-outs, and the Hyperframes exception.

## Instruction and policy proof

- [ ] Put the complete Browser Access directive in `.claude/workflow/orchestrator.md`.
- [ ] Reference, but do not duplicate, that directive in `orchestrator/invoke-contract.md`.
- [ ] Extend `.claude/docs/browser-default.md` scope and narrow the personal-browser carve-out.
- [ ] Verify the direct-answer path receives the rule even though `invoke-contract.md` is skipped.

## Runtime proof

- [ ] Add typed UA-spoof fetch classification to `browser-policy.ts`.
- [ ] Preserve whole-command allowances and segment-aware blocking.
- [ ] Add structured invocation classification for each proven host-native tool identity.
- [ ] Register and test exact PreToolUse matchers in `.claude/settings.json`.
- [ ] Preserve priority-18 behavior and earlier lifecycle-gate precedence.
- [ ] Emit the existing `browser-path-policy` code and canonical replacement for every new blocked family.

## Migration proof

- [ ] Inventory every live `WebFetch` declaration and instruction in the bounded `.claude/skills/` surfaces.
- [ ] Route rendered-page cases through the shared connector.
- [ ] Convert raw-resource cases to the explicitly permitted honest HTTP lane.
- [ ] Remove unused `WebFetch` tool declarations.
- [ ] Add a static regression that prevents prescriptive rendered-page `WebFetch` instructions from returning.

## Regression proof

- [ ] Add positive and negative classifier fixtures for Bash UA-spoof patterns.
- [ ] Add rule-level cases for new invocation identities.
- [ ] Add process-level hook tests for Bash, `WebFetch`, and each proven MCP matcher.
- [ ] Lock settings matcher names, adapter paths, timeouts, formatted diagnostics, and termination behavior.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent position confirms the same architectural center: put the complete rule in the always-loaded orchestrator runbook, keep the canonical policy in `browser-default.md`, add the UA-spoof violation to the existing classifier, and extend the existing enforcement engine rather than introducing a parallel subsystem. Those points should carry directly into synthesis. `.claude/workflow/orchestrator.md` (`## Core Responsibilities`, `## Runbook Trigger Map`); `.claude/docs/browser-default.md` (`## What Counts As Framework Browser Work`, `## Verifier Overview`); `.claude/hooks/infrastructure/browser-policy.ts` (`BrowserPolicyViolationKind`, `classifyBrowserCommand`); `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (`rule`)

The material disagreement is Claude's recommendation to warn for both `WebFetch` and direct personal-browser MCP calls. Those surfaces do not share the same exception:

- A direct `claude-in-chrome` / `chrome-cdp` call can represent the standing operator-personal-tab carve-out, and the structured tool name alone cannot prove whether the call is personal or framework-owned. An always-on warning is therefore a defensible maximum when the matcher cannot observe explicit user intent. `.claude/docs/browser-default.md` (`### Standing Carve-Outs`); `.claude/hooks/infrastructure/browser-policy.ts` (`USER_BROWSER_SKILLS`)
- `WebFetch` has no equivalent personal-use carve-out. It is a globally permitted host fetch surface with no current PreToolUse matcher, so leaving it warning-only would preserve a second rendered-page path after the instruction repair. The cleaner boundary is to migrate legitimate raw-resource retrieval to honest HTTP, migrate rendered-page work to `connectors/browser-automation`, remove unused declarations, and then hard-block exact `WebFetch` invocations if the hook matcher is proven. `.claude/settings.json` (`permissions.allow`, `hooks.PreToolUse`); `.claude/docs/browser-default.md` (`## What Counts As Framework Browser Work`, `### Standing Carve-Outs`)

Claude's position omits that migration prerequisite. A bounded live scan confirms eight skill manifests declaring `WebFetch`: `dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `dev-cf-workers-setup`, `dev-index-urls`, `test-audit-backlink-portfolio`, `test-audit-technical-seo`, and `write-content`. Several live instructions prescribe `WebFetch` for rendered pages, while `dev-index-urls` prescribes it for a sitemap, so enabling always-on coverage without classifying and migrating those consumers would create regressions rather than complete the routing change. `.claude/skills/dev-cf-domain-purchase/SKILL.md`; `.claude/skills/dev-cf-pages-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-setup/SKILL.md`; `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/test-audit-backlink-portfolio/SKILL.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/skills/write-content/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`

The proposed MCP matcher `mcp__claude-in-chrome__.*` is also too specific to accept as a planning fact before runtime proof. The repo currently registers only exact Write, Edit, Task, Agent, Skill, Read, and Bash matchers; it contains no direct MCP matcher example establishing the concrete server/tool identity or wildcard semantics for this integration. Synthesis should retain "discover the emitted tool name, register the narrowest matcher, and prove it with a spawned hook process" rather than preselecting a pattern. `.claude/settings.json` (`hooks.PreToolUse`); `.claude/hooks/tests/test-browser-path-policy-hooks.ts` (`runHook`, configured matcher test)

Claude is right that the hook engine already supports warnings, but the browser decision vocabulary currently has only `unrelated`, `allowed`, and `blocked`, and the browser rule only calls `pushBlock`. A personal-browser warning therefore needs an explicit typed severity design and process-level proof that the adapter emits the warning while allowing the tool; it is not achieved merely by extending `appliesTo.tools`. `.claude/hooks/infrastructure/browser-policy.ts` (`BrowserPolicyDecision`); `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (`classifyInvocation`, `rule.run`); `.claude/hooks/infrastructure/hook-logger.ts` (`pushWarn`)

Finally, the claimed Codex-side non-coverage should not become a durable policy statement from `.claude/settings.json` alone. The shared connector explicitly supports both runtime install roots; this issue can truthfully document which repo-local Claude hook surfaces were proven without asserting a universal absence of Codex enforcement that the consulted surfaces do not establish. `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (`## Runtime shape`, `## Notes`); `.claude/settings.json` (`hooks`)

The synthesis should therefore adopt Claude's A/B structure and UA classifier details, split host-native enforcement by actual carve-out semantics, add the eight-consumer migration gate, require exact matcher proof, and extend the static verifier to reject prescriptive rendered-page `WebFetch` instructions. The existing static classifier does not detect `WebFetch` text today, so Claude's "update only if wording trips the scan" posture would not prevent the documented instruction drift from returning. `.claude/hooks/infrastructure/browser-policy.ts` (`classifyStaticBrowserText`); `.claude/hooks/infrastructure/default-browser-policy.ts` (`gatherSkillMarkdown`, `scanTextFile`)

### Rebuttal Round 2

Claude's round-2 response closes the original policy forks correctly. Codex accepts the converged direction: exact `WebFetch` hard-block only after all eight consumers are migrated in the same change; warning-only treatment for proven personal-browser MCP matchers; runtime discovery of the concrete MCP tool identity; rendered-page versus non-rendered-resource vocabulary; and proven-surfaces-only wording for runtime parity. Current official Claude Code documentation also confirms that `WebFetch` receives only a URL and extraction prompt, so a selective rendered/raw `WebFetch` classifier would have no structured discriminator; the total-block-after-migration design is the coherent way around that limit. [Claude Code tools reference](https://code.claude.com/docs/en/tools-reference#webfetch-tool-behavior)

The deeper pass does, however, reveal a prerequisite neither earlier position modeled. The repository's shared `exitBlock()` helper exits with status 1, and every browser hook-process test asserts status 1. Current Claude Code documents status 2 as the PreToolUse blocking signal and explicitly treats status 1 as a non-blocking error; the installed runtime is Claude Code 2.1.202. Therefore the existing process tests prove that the hook script terminates and prints a diagnostic, but they do not prove that Claude Code refuses the tool call. `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock`); `.claude/hooks/tests/test-browser-path-policy-hooks.ts` (`assertEqual(result.status, 1, ...)`); [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#exit-code-output)

This changes the implementation contract for every proposed hard block. Before adding UA-spoof or `WebFetch` cases, implementation must repair the shared blocking protocol (prefer correcting the existing `exitBlock` primitive to the documented blocking signal over introducing browser-only exit logic), update process tests to expect the host blocking status, audit every existing `exitBlock` callsite for newly effective behavior, and run the complete hook regression suite. Because the shared helper is already the declared blocking primitive used by Bash, Skill, Task, and Read adapters, correcting it is reuse and root-cause repair, not a parallel browser subsystem. `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock`); `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/pretool/pretool-task.ts`; `.claude/hooks/pretool/pretool-read.ts`

Claude's correction of the warning cost is only partly sufficient for the same protocol reason. `pushWarn` exists and mixed rule severity has precedent, but `pushWarn` emits ordinary stdout. Current Claude Code documents ordinary PreToolUse stdout as debug-log-only; a warning intended to make the MCP bypass visible must exit successfully with structured JSON such as `systemMessage` for the operator and/or `hookSpecificOutput.additionalContext` for the agent. The dedicated adapter therefore needs one warn-shaped browser decision plus a tested structured-output path. This remains a small extension, but `pushWarn` alone does not satisfy "never silently successful." `.claude/hooks/infrastructure/hook-logger.ts` (`pushWarn`, `writeHookSpecificOutput`); `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`; `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`; [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#json-output)

Official hook documentation confirms Claude's proposed MCP matcher grammar (`mcp__<server>__.*`) is valid, so Codex withdraws the narrower concern about wildcard semantics. The remaining proof gate is the concrete installed server name and emitted tool identities; those still must be discovered from the active runtime and locked by a configured matcher test. [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#match-mcp-tools); `.claude/settings.json` (`hooks.PreToolUse`)

One bounded-scanner detail remains: a literal ban on every `WebFetch` token is too broad because negative policy guidance and documented migration language may legitimately name the forbidden tool. Reuse the current line scanner's negation-context convention and add bounded declaration/prescription cases on the execution surfaces it owns; do not implement semantic prose classification, and do not flag explicit prohibition text. `.claude/hooks/infrastructure/default-browser-policy.ts` (`NEGATION_MARKERS`, `gatherSkillMarkdown`, `scanTextFile`); `.claude/hooks/infrastructure/browser-policy.ts` (`classifyStaticBrowserText`)

Net round-2 position: the browser-policy disagreements are resolved and require no operator fork, but synthesis must add the host-hook protocol repair and visible-warning output as acceptance prerequisites. Without them, the plan could ship classifiers whose "blocks" still allow execution and warnings visible only in debug logs.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Codex wrote the detailed independent planning position from the planning brief and live browser-policy, orchestrator, hook, settings, connector, test, and legacy-consumer surfaces without reading Claude's position.
- 2026-07-11: Codex planning rebuttal round 1 accepted the shared instruction/classifier architecture, separated `WebFetch` from the personal-browser carve-out, confirmed eight live manifests require migration review, and required proven matcher identities before runtime enforcement claims.
- 2026-07-11: Codex planning rebuttal round 2 accepted the resolved browser-policy forks, corrected its MCP wildcard concern against current host documentation, and added the blocking-exit plus structured-warning protocol prerequisites discovered against Claude Code 2.1.202.
