# Planning Brief

Imported seed: `issues/open/browser-default-orchestration.md`

## User Intent Snapshot

- Requested change: Make the canonical `browser-core` path (`connectors/browser-automation` → `browser-core.mjs` adapter) the routing default for ALL agent-driven web access — including orchestrator inline research between phases and operator ad-hoc "general inquiry" fetches — not just dispatched skill/subroutine work.
- Outcome sought: A framework-originated web access can no longer complete through host-native surfaces (`WebFetch`, `claude-in-chrome` MCP, UA-spoofed `curl`) with zero visibility; the instruction surface points the orchestrator at the connector, and the runtime boundary flags known bypass shapes.
- Why this matters now: On 2026-07-10 the orchestrator bypassed the policy three ways in one session (`WebFetch` 403 → MCP extension unavailable → UA-spoofed `curl` success) while doing blueprint-phase research, unflagged. Operator statement: "browser core has to be used even outside of subroutines, even for general inquiries."
- Constraints and exclusions: Standing carve-outs stay; the classifier stays bounded (no semantic proof of arbitrary shell programs); honest plain `curl` of APIs/sitemaps/raw files stays allowed; the Hyperframes exception stays untouched.
- Decision trigger: The four planning forks (block-vs-warn, `WebFetch`/MCP enforceability, enforcement conditioning, directive placement) were operator-settled in the 2026-07-11 grill round; planning consultants review the settled direction rather than re-opening it.

## Observed Symptom

During the `website` workspace information-architecture revision (2026-07-10), the orchestrator studied a reference site (`longisland-officecleaning.com`) via three successive non-canonical surfaces: (1) host-native `WebFetch` (403 from target), (2) `claude-in-chrome` MCP tools (extension not connected), (3) Bash `curl -A "Mozilla/5.0 ... Chrome/126.0 ..."` (HTTP 200, 86,899 bytes + 28,321-byte sitemap follow-up). `connectors/browser-automation` was never considered. No hook warned or blocked any attempt.

## Expected Behavior

Any agent-driven web-page access initiated inside a blueprint phase, an orchestrator research step, or an operator ad-hoc inquiry resolves to `connectors/browser-automation` (Tier 1) or a matching `browser_packs:` entry (Tier 2) per `.claude/docs/browser-default.md`. Host-native browser/fetch surfaces are not used for framework work; attempts are flagged by the runtime boundary with `browser-path-policy` guidance naming the connector as replacement.

## Violated Framework Intent

`.claude/docs/browser-default.md` § What Counts As Framework Browser Work defines scope as work starting "inside a skill, subroutine, blueprint phase, validation routine, or development-check flow" and mandates one canonical operation surface so bypasses "cannot quietly become a second standard." Orchestrator inline research inside a blueprint phase is in scope yet bypassed silently. The operator has widened the intent explicitly to cover general inquiries outside subroutines.

## Broken Systemic Contract

The single-canonical-surface contract: every framework-originated web access resolves to the same `browser-core.mjs` adapter, and any deviation is a standing carve-out, a documented four-field exception, or a blocked call emitting `browser-path-policy`. In the incident, a framework-originated access completed through three successive non-canonical surfaces with zero visibility.

## Why This Is Framework-Owned

1. Instruction gap. Tier 1 routing lives in `.claude/docs/browser-default.md` and `_shared/subroutines/connectors/browser-automation.md` — surfaces loaded by dispatched workers. The orchestrator runbook (`.claude/workflow/orchestrator.md`) and its sub-runbooks (`invoke-contract.md`, `compact-boundary-resume.md`) carry no browser-routing directive; grep confirms `browser` appears in `.claude/workflow/**/*.md` only incidentally (`orchestrator/domain-routing.md`, `orchestrator/workspace-activation.md`).
2. Enforcement gap. `default-browser-policy` + PreToolUse classify bounded mechanisms (Playwright/Puppeteer launches, `--remote-debugging-port`, browser-shaped `mcp add`). They do not cover (a) `claude-in-chrome` MCP tool calls used *for* framework work — the carve-out in `browser-policy.ts` (`USER_BROWSER_SKILLS`) is unconditioned; no hook evaluates the doc's "outside framework browser work" condition — and (b) UA-spoofed `curl`/`wget` fetches, which fall outside the doc's browser-work definition while functionally serving as bypass scraping.

## Scope

In scope:

- Orchestrator-surface instruction: a browser-routing section on the orchestrator runbook surface making `connectors/browser-automation` the default for ALL orchestrator-initiated web access — phase research, deliverable verification against live URLs, operator ad-hoc inquiries.
- Policy doc update: `.claude/docs/browser-default.md` scope definition extended to orchestrator inline work and agent-executed general inquiries; re-condition or narrow the `claude-in-chrome`/`chrome-cdp` carve-out accordingly.
- Enforcement extension (best-effort, classifier remains bounded): PreToolUse Bash rule for UA-spoofing fetch patterns (`curl`/`wget`/`Invoke-WebRequest` carrying a browser `User-Agent` string); evaluate `WebFetch` and `claude-in-chrome` MCP call warn/block feasibility.
- Verifier/test updates: `browser-default-chain` docs and hook fixture cases under `.claude/hooks/tests/fixtures/browser-policy/` covering the new patterns.

## Non-Goals

- Human operator browsing, local preview servers, non-driving HTML/CSS edits, browser-core maintenance commands, the Hyperframes documented exception — all standing carve-outs stay as-is.
- No semantic proof that arbitrary shell programs are browser-free.
- No blocking of plain, honest `curl` of APIs/sitemaps/raw files.

## Deliverables

- Browser-routing directive on the orchestrator runbook surface (`.claude/workflow/orchestrator.md`, referenced from `orchestrator/invoke-contract.md`).
- Amended `.claude/docs/browser-default.md` (scope definition + carve-out wording).
- Extended PreToolUse Bash classification in `.claude/hooks/infrastructure/browser-policy.ts` / `enforcement/rules/browser-path-policy.ts` for UA-spoof fetch shapes emitting `browser-path-policy`.
- New fixture cases (positive and negative) under `.claude/hooks/tests/fixtures/browser-policy/`; updated classifier tests.
- Documented classification limits for whatever cannot be enforced (`WebFetch`, MCP calls) if runtime coverage proves infeasible.

## Inputs Reviewed

- Seed report `issues/open/browser-default-orchestration.md` (imported 2026-07-11; lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (browser/hook/workflow rows).
- `.claude/docs/browser-default.md` (full read).
- `.claude/workflow/` tree listing + browser grep.
- `.claude/hooks/infrastructure/browser-policy.ts` (carve-out constant spot-check).

## Findings

- `.claude/workflow/orchestrator.md` exists at the workflow root; the orchestrator/ folder holds 21 sub-runbooks, none browser-related. No routing directive exists on any orchestrator surface (grep-confirmed).
- `browser-policy.ts:69` defines `const USER_BROWSER_SKILLS = new Set(['chrome-cdp', 'claude-in-chrome'])` as an unconditioned carve-out; no `curl`, `wget`, or `User-Agent` handling exists anywhere in the classifier.
- `.claude/docs/browser-default.md` § Standing Carve-Outs line: "User-level `chrome-cdp` and `claude-in-chrome` skills used outside framework browser work" — the condition is prose-only; no hook evaluates it (confirms seed claim).
- The verifier surface for the static scan is `default-browser-policy.ts` with tests in `.claude/hooks/tests/` and fixtures in `.claude/hooks/tests/fixtures/browser-policy/` (per reference index rows; consistent with seed's acceptance criteria).

## Decision Framing

All four forks are operator-locked (grill round, 2026-07-11) and are not re-opened by planning consultants:

1. UA-spoof fetch enforcement: hard block. The blocked call emits `browser-path-policy` naming `connectors/browser-automation` as the replacement; escalation for a blocked target is the connector, never header spoofing.
2. `WebFetch` / `claude-in-chrome` MCP runtime coverage: attempt PreToolUse enforcement; anything that proves infeasible is explicitly documented as a classifier limit rather than silently skipped.
3. Enforcement conditioning: always-on in this repo — not conditioned on an active workspace session; no session-detection logic in hooks.
4. Directive placement: inline `Browser Access` section in `.claude/workflow/orchestrator.md`, referenced from `orchestrator/invoke-contract.md`, so a fresh session's orchestrator context carries it without lazy-loading a sub-runbook.

## Detailed Checklist

### Workstream A — Orchestrator instruction surface

- [ ] Add a browser-routing section to the orchestrator runbook surface stating: the orchestrator uses `connectors/browser-automation` for any web-page access, same Tier 1/2/3 precedence as workers.
- [ ] State the plain-`curl` boundary: acceptable only for non-rendered resources (APIs, sitemaps, raw files) without identity spoofing; when a target blocks plain HTTP, escalation is the connector, not header spoofing.
- [ ] Reference the directive from `orchestrator/invoke-contract.md`.
- [ ] Verify a fresh session's orchestrator context includes the directive without loading any skill subroutine.

### Workstream B — Policy doc

- [ ] Widen `.claude/docs/browser-default.md` § What Counts As Framework Browser Work to cover orchestrator inline work and agent-executed general inquiries.
- [ ] Tighten the `claude-in-chrome`/`chrome-cdp` carve-out to purely personal, operator-directed use of the operator's own tabs, worded so a hook or reviewer can apply it.
- [ ] Keep all other standing carve-outs and the Hyperframes exception verbatim.

### Workstream C — Runtime enforcement

- [ ] Add a UA-spoof fetch pattern (`curl`/`wget`/`Invoke-WebRequest` carrying a browser `User-Agent` string) to the browser-policy classifier, emitting `browser-path-policy` with the connector as replacement.
- [ ] Preserve compound-command bypass resistance consistent with existing classifier tests.
- [ ] Attempt PreToolUse coverage for `WebFetch` and `claude-in-chrome` MCP calls (always-on, no workspace-session condition); document classification limits explicitly for anything that proves infeasible.
- [ ] Do not regress existing carve-outs (plain curl, `npx playwright install`, `test:e2e*`, browser-core adapter command).

### Workstream D — Verification and regression

- [ ] Add positive and negative fixture cases for the UA-spoof pattern under `.claude/hooks/tests/fixtures/browser-policy/`.
- [ ] Update `test-browser-policy-classifier.ts` / `test-browser-path-policy.ts` coverage as needed.
- [ ] Update `browser-default-chain` verifier docs if scope wording changes what it proves.
- [ ] `bun run framework:verify` and `bun run hooks:verify` pass with the new rules; existing fixtures still pass.

## Acceptance Criteria

- Orchestrator runbook contains an explicit browser-routing directive; a fresh session's orchestrator context includes it without loading any skill subroutine.
- `.claude/docs/browser-default.md` scope covers orchestrator inline and general-inquiry access; the `claude-in-chrome` carve-out no longer permits framework-work usage by wording a hook or reviewer can apply.
- PreToolUse hard-blocks a Bash `curl`/`wget` command carrying a browser User-Agent string, emitting `browser-path-policy`; existing carve-outs and fixtures still pass.
- `bun run framework:verify` and `bun run hooks:verify` pass; new fixture cases exist for the UA-spoof pattern (positive and negative).

## Constraints And Exclusions

- Do not remove or weaken the standing carve-outs enumerated in `.claude/docs/browser-default.md`.
- Do not attempt full semantic proof that arbitrary shell programs are browser-free; the classifier stays bounded and documented as such.
- Do not turn plain, honest `curl` of APIs/sitemaps/raw files into a blocked pattern — only identity-spoofing fetch shapes.
- Keep the Hyperframes documented exception untouched.

## Done Means

An orchestrator or general-inquiry web access attempt through a non-canonical surface is either instructed away (runbook directive), blocked/warned at runtime (UA-spoof Bash shapes), or explicitly documented as an accepted classifier limit — never silently successful, with all verifiers green.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for browser policy, hook, and workflow rows.
- `.claude/docs/browser-default.md` - canonical policy vocabulary: tiers, carve-outs, `browser-path-policy`, verifier scope.
- `.claude/workflow/orchestrator.md` - the actual orchestrator runbook surface the directive must land on.
- `.claude/hooks/infrastructure/browser-policy.ts` - live classifier; `USER_BROWSER_SKILLS` carve-out and absence of UA-spoof handling.
- `issues/.scripts/lifecycle.ts` - `createIssueState` signature used for state creation.

## Doc/Code Tensions

- Seed cites the orchestrator runbook as `.claude/workflow/orchestrator/orchestrator.md`; the live path is `.claude/workflow/orchestrator.md` (workflow root), with sub-runbooks under `.claude/workflow/orchestrator/`. Resolved to the live path throughout this brief.
- `.claude/docs/browser-default.md` § Standing Carve-Outs conditions the `chrome-cdp`/`claude-in-chrome` carve-out on "outside framework browser work," but `browser-policy.ts:69` (`USER_BROWSER_SKILLS`) applies it unconditionally — doc claims a condition the live surface does not evaluate. This tension is the issue's enforcement-gap target, not a defect in the seed.

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/browser-default-orchestration.md`; single-issue path elected (acceptance-coupled work).
- 2026-07-11: Planning grill round 1 — operator locked hard-block, attempt-then-document WebFetch/MCP coverage, always-on enforcement, and inline orchestrator.md placement.
