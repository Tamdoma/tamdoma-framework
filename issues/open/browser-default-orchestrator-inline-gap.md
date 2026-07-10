# Browser-Core Default Path Does Not Bind Orchestrator Inline Work

## User Intent Snapshot

The operator requires that all agent-driven web access — including the orchestrator's own inline research between phases and ad-hoc "general inquiry" fetches requested mid-session — routes through the canonical `browser-core` path (`connectors/browser-automation` → `browser-core.mjs` adapter). Operator statement (2026-07-10): "browser core has to be used even outside of subroutines, even for general inquiries."

## Observed Symptom

During the `website` workspace information-architecture revision (2026-07-10), the orchestrator was asked to study a reference site (`longisland-officecleaning.com`) to model geo-service pages. It attempted, in order: (1) host-native `WebFetch` (blocked 403 by the target), (2) `claude-in-chrome` MCP browser tools (extension not connected), (3) `curl` with a spoofed Chrome user-agent via Bash, which succeeded. At no point did the orchestrator consider or route through `connectors/browser-automation`. No hook warned or blocked any of the three attempts.

## Expected Behavior

Any agent-driven web-page access initiated inside a blueprint phase, an orchestrator research step, or an operator ad-hoc inquiry resolves to the shared connector `connectors/browser-automation` (Tier 1) or a matching `browser_packs:` entry (Tier 2), per `.claude/docs/browser-default.md`. Host-native browser/fetch surfaces (`WebFetch`, `claude-in-chrome` MCP, UA-spoofed `curl`/`wget` scraping) are not used for framework work, and attempts to use them are flagged by the runtime boundary with `browser-path-policy` guidance pointing at the connector.

## Violated Framework Intent

`.claude/docs/browser-default.md` defines framework browser work as "any agent-driven interaction with a web page that starts inside a skill, subroutine, blueprint phase, validation routine, or development-check flow" and mandates one canonical operation surface so bypasses "cannot quietly become a second standard." Orchestrator inline research inside a blueprint phase is squarely in scope, yet it bypassed the policy silently. The operator has now widened the intent explicitly: the mandate covers general inquiries outside subroutines as well.

## Why This Is Framework-Owned

The miss is not a one-off agent lapse; it is a gap in the framework's instruction and enforcement surfaces:

1. **Instruction gap.** The Tier 1 routing rule lives in `.claude/docs/browser-default.md` and skill subroutines (`_shared/subroutines/connectors/browser-automation.md`) — surfaces loaded by dispatched workers. The orchestrator runbooks (`.claude/workflow/orchestrator/orchestrator.md`, `invoke-contract.md`, `compact-boundary-resume.md`) contain no browser-routing directive (verified by grep: only two incidental "browser" mentions in the whole `.claude/workflow/` tree). An orchestrator doing inline research has nothing in its loaded context pointing at the connector.
2. **Enforcement gap.** `default-browser-policy` + PreToolUse are a bounded mechanism classifier: they block Playwright/Puppeteer launches, `--remote-debugging-port`, and browser-shaped `mcp add` commands. They do not cover (a) `claude-in-chrome` MCP tool calls used *for* framework work — the standing carve-out is conditioned on "outside framework browser work," a condition no hook currently evaluates, and (b) UA-spoofed `curl`/`wget` fetches, which fall outside the doc's browser-work definition while functionally serving as bypass scraping.

## Broken Systemic Contract

The single-canonical-surface contract of the default browser path: every framework-originated web access resolves to the same `browser-core.mjs` adapter, and any deviation is either a standing carve-out, a documented four-field exception, or a blocked call emitting `browser-path-policy`. In this incident a framework-originated access completed through three successive non-canonical surfaces with zero visibility.

## Scope Of The Framework Problem

In scope:

- Orchestrator-surface instruction: a browser-routing section in the orchestrator runbook(s) making `connectors/browser-automation` the default for ALL orchestrator-initiated web access — phase research, deliverable verification against live URLs, and operator ad-hoc inquiries.
- Policy doc update: `.claude/docs/browser-default.md` scope definition extended beyond "skill, subroutine, blueprint phase, validation routine, or development-check flow" to include orchestrator inline work and operator-requested general inquiries executed by the agent; re-condition or narrow the `claude-in-chrome` carve-out accordingly.
- Enforcement extension (best-effort, classifier remains bounded): PreToolUse Bash rule for UA-spoofing fetch patterns (`curl`/`wget`/`Invoke-WebRequest` carrying a browser `User-Agent` string); evaluate whether `WebFetch` and `claude-in-chrome` MCP calls can be warned on when a workspace session is active.

Out of scope: human operator browsing, local preview servers, non-driving HTML/CSS edits, browser-core maintenance commands, and the existing documented Hyperframes exception — all standing carve-outs stay as-is.

## Recommended Direction

1. Add a "Browser Access" section to `.claude/workflow/orchestrator/orchestrator.md` (and reference it from `invoke-contract.md`): the orchestrator uses `connectors/browser-automation` for any web-page access, same Tier 1/2/3 precedence as workers; plain `curl` remains acceptable only for non-rendered resources (APIs, sitemaps, raw files) fetched without identity spoofing — and when a target blocks plain HTTP, the escalation path is the connector, not header spoofing.
2. Amend `.claude/docs/browser-default.md`: widen "What Counts As Framework Browser Work" to cover orchestrator inline work and agent-executed general inquiries; tighten the `claude-in-chrome`/`chrome-cdp` carve-out to purely personal, operator-directed use of the operator's own tabs.
3. Extend `default-browser-policy` PreToolUse Bash scanning with a UA-spoof fetch pattern that emits `browser-path-policy` with the connector as the replacement. Document `WebFetch`/MCP-call classification limits explicitly if they cannot be enforced.
4. Update the verifier docs/tests (`browser-default-chain`, hook fixture cases under `.claude/hooks/tests/fixtures/browser-policy/`) to cover the new patterns.

## Acceptance Criteria

- Orchestrator runbook contains an explicit browser-routing directive; a fresh session's orchestrator context includes it without loading any skill subroutine.
- `.claude/docs/browser-default.md` scope covers orchestrator inline and general-inquiry access; the `claude-in-chrome` carve-out no longer permits framework-work usage by wording that a hook or reviewer can apply.
- PreToolUse blocks (or warns with `browser-path-policy`) a Bash `curl`/`wget` command carrying a browser User-Agent string; existing carve-outs and fixtures still pass.
- `bun run framework:verify` and `bun run hooks:verify` pass with the new rules; new fixture cases exist for the UA-spoof pattern (positive and negative).

## Constraints And Exclusions

- Do not remove or weaken the standing carve-outs enumerated in `.claude/docs/browser-default.md`.
- Do not attempt full semantic proof that arbitrary shell programs are browser-free; the classifier stays bounded and documented as such.
- Do not turn plain, honest `curl` of APIs/sitemaps/raw files into a blocked pattern — only identity-spoofing fetch shapes.
- Keep the Hyperframes documented exception untouched.

## Sanitized Evidence Summary

Session 2026-07-10, `website` workspace, information-architecture phase revision. Sequence: `WebFetch` on two target URLs → HTTP 403; `mcp__claude-in-chrome__tabs_context_mcp` → "Browser extension is not connected"; Bash `curl -A "Mozilla/5.0 ... Chrome/126.0 ..."` → HTTP 200, 86,899 bytes saved to scratchpad, plus a follow-up sitemap fetch (28,321 bytes) — all unflagged. Grep evidence: `browser` appears in `.claude/workflow/**/*.md` only in `domain-routing.md:48` (incidental) and `workspace-activation.md:53` (folder listing); no routing directive exists on the orchestrator surface.
