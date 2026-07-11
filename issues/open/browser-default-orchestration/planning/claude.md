# Position

The brief is correctly framed: this is a two-gap problem (instruction + enforcement), and the instruction gap is the root cause. The 2026-07-10 incident happened because the orchestrator's loaded context contains zero browser routing — the runbook's Runtime Model, Core Responsibilities, and Runbook Trigger Map cover spawning, state, and checkpoints but never web access `.claude/workflow/orchestrator.md`. The enforcement layer can only ever be a bounded backstop; the doc itself says the classifier "does not inspect Write/Edit payloads, prove arbitrary shell programs browser-free" `.claude/docs/browser-default.md`. So the position is: land the instruction layer as the primary fix, land the UA-spoof Bash block as a cheap high-signal backstop inside the existing classifier, and treat WebFetch/MCP runtime coverage as a feasible-but-new wiring job whose blocking mode must differ from the Bash rule.

Key grounded facts the plan should rest on:

1. The classifier is a pure-function surface with a closed allowance/violation vocabulary (`BrowserPolicyAllowance`, `BrowserPolicyViolationKind`) and segment-aware compound-command handling already proven for chrome launches (`hasBlockedChromeLaunch` splits on `&&|\|\||[;|]`) `.claude/hooks/infrastructure/browser-policy.ts`. A UA-spoof rule slots in as one new violation kind plus one new pattern — no new abstraction type needed.
2. The PreToolUse rule consuming the classifier applies to `tools: ['Bash', 'Skill', 'Task']` and emits blocks via `pushBlock` with the typed replacement `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts`. Extending Bash classification requires zero engine changes.
3. Runtime coverage of `WebFetch` and `claude-in-chrome` MCP calls is *not* currently wired: the PreToolUse matchers in `.claude/settings.json` are Write, Edit, Task, Agent, Skill, Read, Bash only — no `WebFetch` matcher and no `mcp__*` matcher exists `.claude/settings.json`. Coverage is feasible (Claude Code hooks can match any tool name), but it is new matcher + adapter + normalization work, not a classifier tweak.
4. The `claude-in-chrome`/`chrome-cdp` skill carve-out is an unconditional set membership check (`USER_BROWSER_SKILLS`) — the doc's "outside framework browser work" condition has no runtime representation `.claude/hooks/infrastructure/browser-policy.ts`.

# Recommended Direction

Four workstreams, in the brief's order, with these concrete shapes:

**A. Orchestrator directive (primary fix).** Add a `## Browser Access` section to `.claude/workflow/orchestrator.md` positioned with the other always-loaded policy sections (after Core Responsibilities, before or beside the Runbook Trigger Map), not as a lazily-triggered runbook row — the incident class is precisely "orchestrator acting without having loaded a sub-runbook" `.claude/workflow/orchestrator.md`. Content: Tier 1/2/3 precedence identical to `.claude/docs/browser-default.md`; plain `curl`/`wget` allowed only for non-rendered resources without identity headers; the escalation rule stated as cause-and-effect ("target blocks plain HTTP → use the connector, never a spoofed User-Agent"); applies to phase research, live-URL deliverable verification, and operator ad-hoc inquiries. Add one reference line in `orchestrator/invoke-contract.md`.

**B. Policy doc.** Two edits in `.claude/docs/browser-default.md`: (1) extend § What Counts As Framework Browser Work with orchestrator inline work and agent-executed general inquiries; (2) reword the carve-out to name the only allowed shape — the operator explicitly directing interaction with their own open tabs — and state that any agent-initiated use for research, verification, or fetching is framework browser work. That wording gives a reviewer a decidable test even where a hook cannot decide intent.

**C. Enforcement.**
- Bash UA-spoof rule (operator-locked hard block): add violation kind `ua-spoof-fetch` to `BrowserPolicyViolationKind` and a pattern in `classifyBrowserCommand` matching a fetch command (`curl`, `wget`, `Invoke-WebRequest`/`iwr`) in any shell segment that carries a browser-signature User-Agent value (`Mozilla/`, `Chrome/`, `Safari/`, `Gecko/`, `Edg/`) via `-A`, `--user-agent`, `-H "User-Agent: ..."`, or `-UserAgent` `.claude/hooks/infrastructure/browser-policy.ts`. Match on the UA *value* signature, not on the mere presence of a UA flag, so honest custom-client UAs (e.g. `-A "tamdoma-fetch/1.0"`) stay unrelated — this is what keeps the plain-curl constraint intact.
- WebFetch/MCP attempt (operator-locked attempt-then-document): wire two new PreToolUse matchers in `.claude/settings.json` — `WebFetch` and `mcp__claude-in-chrome__.*` — into the existing enforcement engine entrypoint, extending `appliesTo.tools` and normalization accordingly `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts`. Recommend **warn, not block**, for these two surfaces: a hook cannot distinguish operator-directed personal use of `claude-in-chrome` from framework use (intent is not in the tool input), and a hard block would break the standing personal-use carve-out the constraints protect. The warn emits `browser-path-policy` guidance naming the connector. If matcher-level wiring proves unreliable for MCP names in either runtime, document it under the doc's bounded-classifier limits section per the operator lock.
- Codex-side parity limit: these matchers live in Claude Code `settings.json`; the Codex runtime has no equivalent hook registration surface in this repo, so the doc's limits note must say WebFetch/MCP runtime coverage is Claude-Code-only.

**D. Verification.** New fixture pairs under `.claude/hooks/tests/fixtures/browser-policy/` (spoofed curl blocked; plain curl unrelated; custom-UA curl unrelated; compound-command spoof blocked; `Invoke-WebRequest -UserAgent` blocked) plus classifier cases in `test-browser-policy-classifier.ts`; keep every existing allowance case green `.claude/hooks/tests/fixtures/browser-policy/`. Update the `default-browser-policy` static-scan expectations only if doc wording changes trip its doc scan (it scans framework docs) `.claude/hooks/infrastructure/default-browser-policy.ts`. Run `bun run hooks:verify` and `bun run framework:verify`.

# Risks

1. **False positives on the UA-value signature (medium).** Legit E2E or API tests might set a browser UA against the project's own preview server. Mitigation: the existing allowances already whitelist `npm run test:e2e*` before violation checks run (`APPROVED_COMMANDS` is evaluated first) `.claude/hooks/infrastructure/browser-policy.ts`; add a negative fixture proving it.
2. **Variable-indirection bypass (accepted, low).** `curl -A "$UA"` defeats a static pattern. This is exactly the bounded-classifier posture the constraints mandate; document it, don't chase it.
3. **WebFetch warn fatigue (low).** An always-on warn fires on every WebFetch, including harmless ones. Acceptable: the operator chose always-on, and warn (not block) keeps friction bounded; the warn text should be one line.
4. **MCP matcher fragility (medium).** Hook matching on `mcp__claude-in-chrome__*` names depends on the host runtime's tool-naming; if it silently fails to match, coverage claims would be false. Mitigation: the spawned-adapter test pattern already used by `test-browser-path-policy-hooks.ts` can prove the matcher fires `.claude/hooks/tests/test-browser-path-policy-hooks.ts`.
5. **Doc scan self-trip (low).** Adding UA-spoof example strings to docs/fixtures could trip `default-browser-policy`'s static text scan; fixtures are already excluded (`.claude/hooks/tests/fixtures/**` is in the skip list) `.claude/docs/browser-default.md`.

# Simpler Alternative

Instruction-only: land Workstreams A and B, skip all hook work. It fixes the demonstrated root cause (the orchestrator had no directive) at near-zero regression risk. Rejected because the operator explicitly locked hard-block for UA-spoof fetches and attempt-first for WebFetch/MCP — and because the incident showed the agent escalating through three surfaces, which is exactly the behavior pattern instructions alone failed to stop for workers before the runtime boundary existed.

# Checklist

- [ ] A1: `## Browser Access` section in `.claude/workflow/orchestrator.md` (always-loaded placement, Tier 1/2/3, plain-fetch boundary, escalation rule, scope: research/verification/ad-hoc).
- [ ] A2: Reference line in `.claude/workflow/orchestrator/invoke-contract.md`.
- [ ] B1: Widen § What Counts As Framework Browser Work in `.claude/docs/browser-default.md`.
- [ ] B2: Reword the `chrome-cdp`/`claude-in-chrome` carve-out to operator-directed-own-tabs-only.
- [ ] C1: `ua-spoof-fetch` violation kind + browser-signature UA pattern in `classifyBrowserCommand`, segment-aware, hard block.
- [ ] C2: `WebFetch` + `mcp__claude-in-chrome__.*` PreToolUse matchers wired to the enforcement engine; warn-level `browser-path-policy` emission.
- [ ] C3: Documented classifier limits: variable indirection, Codex-side non-coverage, anything from C2 that proves infeasible.
- [ ] D1: Fixture pairs (positive/negative) under `.claude/hooks/tests/fixtures/browser-policy/`; classifier + adapter test updates.
- [ ] D2: `bun run hooks:verify` and `bun run framework:verify` green; all existing allowances preserved.

## Rebuttal Addendum

Written against Codex's independent planning position (its `# Position` through `# Checklist`), not its rebuttal.

**Where Codex is right and the plan should adopt it.**

1. **The live `WebFetch` consumer inventory is a genuine brief omission.** Verified this pass: exactly eight skill manifests declare `WebFetch` (`dev-index-urls`, `write-content`, `test-audit-technical-seo`, `test-audit-backlink-portfolio`, `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `dev-cf-workers-deploy`, `dev-cf-workers-setup` — each at `.claude/skills/<name>/SKILL.md`), and `WebFetch` sits in `permissions.allow` in `.claude/settings.json`. My independent position missed this entirely. The incident's first bypass surface *was* `WebFetch`; skills that prescribe it for rendered-page access contradict the widened policy regardless of what the hook does. The rendered-page-prescription migration and unused-declaration removal belong in the plan.
2. **A dedicated PreToolUse adapter, not `.claude/hooks/index.ts`.** Codex's placement argument is correct against the live layout — `index.ts` is the Write/Edit validation orchestrator, and routing WebFetch/MCP through it would overload an existing module's contract `.claude/hooks/index.ts`. My position said "wire matchers to the enforcement engine entrypoint" without naming the adapter shape; Codex's smallest-dedicated-adapter shape is the better-specified version of the same move.
3. **Prove-the-matcher-first for MCP names.** Codex's demand that MCP matchers be registered only after a spawned hook test proves the runtime tool names actually reach settings matchers is stricter than my "wire it, test it" phrasing and matches the operator's attempt-then-document lock more faithfully. Adopt.
4. **Rendered-page vs non-rendered-resource as the policy's boundary vocabulary** is a cleaner formulation than my "non-rendered resources without identity headers" and should be the wording Workstream B uses.

**Where Codex's recommendation doesn't hold together.**

5. **The WebFetch hard-block collapses under Codex's own feasibility rule.** Codex's Workstream 3 says: hard-block `WebFetch` "for rendered-page framework work," but also — correctly — forbids URL heuristics when structured hook input cannot distinguish a rendered-page fetch from a raw-resource fetch. Hook input for `WebFetch` is a URL and a prompt; nothing in it carries the rendered/raw distinction, and Codex names no structured field that does. So its own fallback branch fires, and the position degrades to: no runtime WebFetch signal at all, migration plus documentation only. That outcome is *weaker* than my warn recommendation: an always-on one-line warn is implementable today with no intent inference, and it is what makes the brief's Done Means ("never silently successful") literally true for the incident's first bypass surface. Warn does not require the migration to be a blocking precondition either — which keeps Codex's highest-rated risk (breaking eight live skills) from ever materializing.
6. **Codex's MCP branch contradicts its own Risk 4.** Risk 4 concedes a tool name cannot prove personal vs framework use; Workstream 3 still steers toward blocking proven MCP matchers. A hard block on `mcp__claude-in-chrome__*` breaks the operator-directed personal-tab carve-out the brief's Constraints protect — the hook would block the operator's own explicitly requested tab interaction. Warn is the strongest mode consistent with the carve-out; my position holds.
7. **Migration as acceptance-gating is scope expansion that needs an operator gate, not silent adoption.** The brief's Scope, Deliverables, and Acceptance Criteria contain no skill-manifest migration; Codex itself files this under "planning contract corrections." Under warn mode the migration is not technically load-bearing, so the right synthesis shape is: adopt the bounded inventory (eight manifests + the three prescriptive subroutine/library surfaces Codex names) as an explicit new workstream, flag it at synthesis as a plan-contract addition for operator acknowledgment, and scope it to instruction/declaration edits — not a runtime precondition.
8. **The static stale-instruction regression is worth keeping only if bounded.** Codex's proposal (verifier check that no framework instruction prescribes host-native rendered-page fetching) is attractive but must stay within the existing `default-browser-policy` scan architecture and skip-list conventions `.claude/hooks/infrastructure/default-browser-policy.ts`; a new free-text semantic scan of all skill prose would violate the bounded-classifier constraint the brief locks.

**Net position after rebuttal.** Adopt Codex's items 1–4 into the plan (inventory workstream, dedicated adapter, matcher-proof gate, rendered/raw vocabulary). Hold warn-not-block for both `WebFetch` and MCP surfaces — Codex's block path either breaks live consumers, breaks the personal-use carve-out, or self-collapses to no-signal; warn is the only mode that is implementable, carve-out-safe, and satisfies Done Means. Keep migration in scope as instruction-level work gated on operator acknowledgment at synthesis, not as an enforcement precondition.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Independent planning position written against the grill-sharpened brief.
- 2026-07-11: Rebuttal addendum written against Codex's independent position; WebFetch consumer inventory verified live (8 manifests + settings permission).
