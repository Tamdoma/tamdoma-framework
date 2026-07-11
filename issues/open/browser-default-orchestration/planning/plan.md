# Planning Brief

Imported seed: `issues/open/browser-default-orchestration.md`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Make the canonical `browser-core` path (`connectors/browser-automation` → `browser-core.mjs` adapter) the routing default for ALL agent-driven web access — including orchestrator inline research between phases and operator ad-hoc "general inquiry" fetches — not just dispatched skill/subroutine work.
- Outcome sought: A framework-originated web access can no longer complete through host-native surfaces (`WebFetch`, `claude-in-chrome` MCP, UA-spoofed `curl`) with zero visibility; the instruction surface points the orchestrator at the connector, and the runtime boundary flags known bypass shapes.
- Why this matters now: On 2026-07-10 the orchestrator bypassed the policy three ways in one session (`WebFetch` 403 → MCP extension unavailable → UA-spoofed `curl` success) while doing blueprint-phase research, unflagged. Operator statement: "browser core has to be used even outside of subroutines, even for general inquiries."
- Constraints and exclusions: Standing carve-outs stay; the classifier stays bounded (no semantic proof of arbitrary shell programs); honest plain `curl` of APIs/sitemaps/raw files stays allowed; the Hyperframes exception stays untouched.
- Decision trigger: The four planning forks (block-vs-warn, `WebFetch`/MCP enforceability, enforcement conditioning, directive placement) were operator-settled in the 2026-07-11 grill round; the consultant debate (two independent positions, two rebuttal rounds) resolved all remaining forks and this synthesis records the merged contract.

## Observed Symptom

During the `website` workspace information-architecture revision (2026-07-10), the orchestrator studied a reference site (`longisland-officecleaning.com`) via three successive non-canonical surfaces: (1) host-native `WebFetch` (403 from target), (2) `claude-in-chrome` MCP tools (extension not connected), (3) Bash `curl -A "Mozilla/5.0 ... Chrome/126.0 ..."` (HTTP 200, 86,899 bytes + 28,321-byte sitemap follow-up). `connectors/browser-automation` was never considered. No hook warned or blocked any attempt.

## Expected Behavior

Any agent-driven rendered-web-page access initiated inside a blueprint phase, an orchestrator research step, or an operator ad-hoc inquiry resolves to `connectors/browser-automation` (Tier 1) or a matching `browser_packs:` entry (Tier 2) per `.claude/docs/browser-default.md`. Non-rendered resources (APIs, sitemaps, raw files) may use an honest HTTP client without browser identity spoofing. Host-native browser/fetch surfaces are not used for framework work; attempts are flagged by the runtime boundary with `browser-path-policy` guidance naming the connector as replacement.

## Violated Framework Intent

`.claude/docs/browser-default.md` § What Counts As Framework Browser Work defines scope as work starting "inside a skill, subroutine, blueprint phase, validation routine, or development-check flow" and mandates one canonical operation surface so bypasses "cannot quietly become a second standard." Orchestrator inline research inside a blueprint phase is in scope yet bypassed silently. The operator has widened the intent explicitly to cover general inquiries outside subroutines.

## Broken Systemic Contract

The single-canonical-surface contract: every framework-originated web access resolves to the same `browser-core.mjs` adapter, and any deviation is a standing carve-out, a documented four-field exception, or a blocked call emitting `browser-path-policy`. In the incident, a framework-originated access completed through three successive non-canonical surfaces with zero visibility.

## Scope

In scope:

- Orchestrator-surface instruction: an inline `## Browser Access` section in `.claude/workflow/orchestrator.md` making `connectors/browser-automation` the default for ALL orchestrator-initiated web access — phase research, deliverable verification against live URLs, operator ad-hoc inquiries.
- Policy doc update: `.claude/docs/browser-default.md` scope definition extended to orchestrator inline work and agent-executed general inquiries; rendered-page vs non-rendered-resource boundary defined in the policy; `claude-in-chrome`/`chrome-cdp` carve-out narrowed to explicit operator-directed personal-tab interaction.
- Host-hook blocking-protocol repair (prerequisite for every hard block): correct the shared `exitBlock` primitive to the documented Claude Code PreToolUse blocking signal, make warnings structurally visible, and re-prove all existing blocking behavior.
- Enforcement extension (classifier remains bounded): PreToolUse Bash hard block for UA-spoofing fetch patterns; exact-matcher `WebFetch` hard block landing in the same change as the consumer migration; warn-level coverage for `claude-in-chrome`/`chrome-cdp` MCP calls after runtime tool-identity proof.
- Live `WebFetch` consumer migration (plan-contract addition from the consultant round): reconcile the eight declaring skill manifests and prescriptive subroutine/library surfaces before the `WebFetch` block can land.
- Static regression: bounded literal-token `WebFetch` prescription scan inside the existing `default-browser-policy` scan architecture.
- Verifier/test updates: `browser-default-chain` docs and hook fixture cases under `.claude/hooks/tests/fixtures/browser-policy/` covering the new patterns and the corrected exit protocol.

## Non-Goals

- Human operator browsing, local preview servers, non-driving HTML/CSS edits, browser-core maintenance commands, the Hyperframes documented exception — all standing carve-outs stay as-is.
- No semantic proof that arbitrary shell programs are browser-free.
- No blocking of plain, honest `curl` of APIs/sitemaps/raw files.
- No URL-content heuristics to distinguish rendered from raw fetches — the total-block-after-migration design removes the need.
- No removal of `WebFetch` from `permissions.allow` — the requested contract is routing and enforcement, not host permission policy; revisit only if the operator expands scope.
- No semantic prose classification in the static scanner; no flagging of explicit prohibition/negative-guidance text that names `WebFetch`.
- No session-detection logic in hooks (enforcement is always-on per operator lock).

## Deliverables

- Inline `## Browser Access` section in `.claude/workflow/orchestrator.md` (always-loaded placement), referenced — not duplicated — from `orchestrator/invoke-contract.md`.
- Amended `.claude/docs/browser-default.md` (scope definition, rendered/raw boundary vocabulary, narrowed carve-out wording).
- Corrected shared blocking protocol in `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock` → documented blocking exit signal) with all existing callsites audited and process tests updated.
- Extended classifier in `.claude/hooks/infrastructure/browser-policy.ts`: `ua-spoof-fetch` violation kind + one warn-shaped member in `BrowserPolicyDecision`.
- Dedicated PreToolUse adapter (new, smallest-shape; not routed through `.claude/hooks/index.ts`) wired via exact matchers in `.claude/settings.json` for `WebFetch` and, after identity proof, the `claude-in-chrome`/`chrome-cdp` MCP tools; warn path emits structured visible output (`systemMessage` / `hookSpecificOutput.additionalContext`), not bare stdout.
- Migrated `WebFetch` consumers: eight skill manifests (`dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `dev-cf-workers-setup`, `dev-index-urls`, `test-audit-backlink-portfolio`, `test-audit-technical-seo`, `write-content`) plus prescriptive surfaces under `dev-index-urls`, `test-audit-technical-seo`, `write-content` — each occurrence classified as rendered-page (→ connector), raw-resource (→ honest HTTP lane), or unused declaration (→ removed).
- Bounded static regression in `default-browser-policy.ts`: literal `WebFetch` declaration/prescription detection on the execution surfaces it owns, honoring the existing negation-context convention.
- New fixture cases (positive and negative) under `.claude/hooks/tests/fixtures/browser-policy/`; updated classifier, rule, and hook-process tests.
- Documented classifier limits for whatever remains uncovered (variable-indirection UA spoofing; any MCP matcher that fails identity proof; proven-surfaces-only runtime-parity wording).

## Inputs Reviewed

- Seed report `issues/open/browser-default-orchestration.md` (imported 2026-07-11; lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (browser/hook/workflow rows).
- `.claude/docs/browser-default.md` (full read).
- `.claude/workflow/` tree listing + browser grep; `.claude/workflow/orchestrator.md`.
- `.claude/hooks/infrastructure/browser-policy.ts`, `enforcement/rules/browser-path-policy.ts`, `hook-logger.ts`, `default-browser-policy.ts`, `enforcement/normalize.ts`.
- `.claude/settings.json` (permissions + PreToolUse matcher inventory).
- `.claude/skills/**/SKILL.md` `WebFetch` declaration grep (bounded, tools frontmatter).
- `.claude/hooks/tests/test-browser-path-policy-hooks.ts` (exit-status assertions verified live at synthesis).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`), each with an independent position plus two rebuttal rounds (round 2 operator-requested).

## Findings

- `.claude/workflow/orchestrator.md` carries no browser-routing directive; `invoke-contract.md` is explicitly skipped when the orchestrator answers directly, so a sub-runbook-only directive would preserve the general-inquiry gap (grep- and read-confirmed).
- `browser-policy.ts:69` defines `USER_BROWSER_SKILLS = new Set(['chrome-cdp', 'claude-in-chrome'])` as an unconditioned carve-out; no `curl`/`wget`/`User-Agent` handling exists anywhere in the classifier. `BrowserPolicyDecision` today carries only `unrelated`/`allowed`/`blocked`.
- The PreToolUse rule `browser-path-policy.ts` applies to `['Bash', 'Skill', 'Task']` and calls only `pushBlock`; `.claude/settings.json` registers PreToolUse matchers for Write, Edit, Task, Agent, Skill, Read, Bash only — no `WebFetch` or MCP matcher exists. Coverage is new matcher + adapter work, not a classifier tweak.
- Eight skill manifests declare `WebFetch` and `WebFetch` sits in `permissions.allow`; several live instructions prescribe it (rendered pages and one sitemap case). Blocking before migration would break live workflows.
- `WebFetch` hook input carries only a URL and prompt — no structured rendered/raw discriminator exists, so a selective block is undecidable; a total block after migration is the coherent design (both consultants converged, round 2).
- Host-hook protocol gap (round-2 discovery, verified live at synthesis): `exitBlock` exits status 1 (`hook-logger.ts:127`) and every browser hook-process test asserts status 1, but Claude Code 2.1.202 documents exit 2 as the PreToolUse blocking signal and exit 1 as non-blocking. Existing tests prove termination and diagnostics, not host-level blocking. Likewise `pushWarn` emits ordinary stdout, which the protocol treats as debug-log-only; visible warnings require structured JSON output. `writeHookSpecificOutput` already exists (`hook-logger.ts:99`) as the structured-output primitive.
- The static scanner (`default-browser-policy.ts`) never detects `WebFetch` text today; it has an established negation-context convention (`NEGATION_MARKERS`) and skip lists that a bounded literal-token check can reuse.
- Mixed block/warn severity within one rule is established precedent (`checkpoint-gate.ts`, `pending-log-read.ts`); `pushWarn` is live at `hook-logger.ts:158`.

## Judge Synthesis

Both consultants agreed on the architectural center from their independent positions: inline always-loaded orchestrator directive, single canonical policy doc, UA-spoof violation inside the existing classifier, existing enforcement engine — no parallel subsystem. The debate resolved four real forks:

1. **`WebFetch` severity** — Claude opened with warn-for-WebFetch; Codex argued block-after-migration. Resolved to Codex's shape in round 2: `WebFetch` has no personal-use carve-out, and a *total* block landing in the same change as the consumer migration escapes the rendered/raw undecidability that sank a selective block. Adopted: exact-matcher hard block, same change as migration, never before it.
2. **MCP severity** — Claude held warn; Codex conceded warn is the defensible maximum where the tool name cannot prove personal vs framework intent. Adopted: warn, via one new warn-shaped `BrowserPolicyDecision` member + `pushWarn` + structured visible output; matcher registered only after the emitted tool identity is discovered from the live runtime and proven by a spawned hook-process test (`mcp__<server>__.*` grammar is documented-valid; the concrete names are not yet known).
3. **Migration as scope** — Codex's live-consumer inventory (eight manifests + prescriptive surfaces) was a genuine brief omission; Claude conceded it but required an operator gate for the contract addition. Adopted: migration is a named workstream and an acceptance precondition for the `WebFetch` block; operator approval of this synthesis acknowledges the addition.
4. **Hard-block reality (round-2 discovery, Codex)** — the shared `exitBlock` exits with a non-blocking status under the documented host protocol, so every planned hard block (and the two existing blocking families) requires the protocol repair first. Verified live at synthesis. Adopted as prerequisite Workstream C0: correct the shared primitive (root-cause repair, not browser-only exit logic), audit all `exitBlock` callsites for newly effective behavior, update process tests to the host blocking status, and run the full hook regression suite.

Cross-lens check: QA — the plan converts unproven blocks into host-proven blocks (C0) and adds positive/negative fixtures per family. Systems — every change extends an existing surface (classifier vocabulary, engine rule, scan architecture, shared logger primitive); the only new file is the dedicated PreToolUse adapter, justified because `hooks/index.ts` is the Write/Edit validation orchestrator. Security — the incident's three bypass surfaces each gain a control (directive + block + warn); accepted residual: variable-indirection UA spoofing, documented as a bounded-classifier limit. Scale — always-on warn is one line per MCP call; block friction lands only on surfaces with a canonical replacement. Intent — the operator's "even for general inquiries" lock is honored by always-loaded placement and always-on enforcement. DRY — one policy doc, one classifier, one engine, one scanner; the migration removes the second rendered-page path instead of grandfathering it.

## Decision

Adopt the merged plan: Workstreams A (orchestrator directive) and B (policy doc) as the primary fix; C0 (blocking-protocol repair) as the enforcement prerequisite; C1 (Bash UA-spoof hard block), C2 (`WebFetch` exact-matcher hard block gated on E landing in the same change), C3 (MCP warn after identity proof); E (eight-consumer migration); F (bounded static `WebFetch` regression scan); D (fixtures and full verification). All consultant forks are closed; no `User choice required` items remain. Operator approval of this synthesis acknowledges the two plan-contract additions surfaced by the debate: the `WebFetch` consumer-migration workstream (E) and the host-hook protocol repair (C0).

## Dependencies

- C0 precedes C1/C2/C3 (no hard block or visible warn can be claimed until the exit/output protocol is host-correct).
- E lands in the same change as C2's `WebFetch` matcher — the block never precedes the migration.
- C3's matcher registration depends on runtime tool-identity discovery succeeding; failure routes to the documented-limit lane per the operator's attempt-then-document lock.
- F depends on E (the scan is bounded and decidable only once no legitimate `WebFetch` prescription remains).

## Detailed Checklist

### Workstream A — Orchestrator instruction surface

- [ ] Add `## Browser Access` to `.claude/workflow/orchestrator.md` in always-loaded placement (alongside Core Responsibilities / Runbook Trigger Map, not behind a lazily-triggered runbook row): Tier 1/2/3 precedence per `.claude/docs/browser-default.md`; applies to phase research, live-URL deliverable verification, and operator ad-hoc inquiries.
- [ ] State the plain-fetch boundary in rendered/raw vocabulary: honest HTTP clients allowed only for non-rendered resources (APIs, sitemaps, raw files) without browser identity headers; a blocked or challenged plain request escalates to the connector, never to a spoofed User-Agent.
- [ ] State the personal-tab boundary: operator-directed interaction with the operator's already-open tabs stays outside framework work only when the operator explicitly requests it.
- [ ] Reference (do not duplicate) the section from `orchestrator/invoke-contract.md`.
- [ ] Verify a fresh session's orchestrator context includes the directive without loading any skill subroutine (the direct-answer path skips `invoke-contract.md`).

### Workstream B — Policy doc

- [ ] Widen `.claude/docs/browser-default.md` § What Counts As Framework Browser Work to cover orchestrator inline work and agent-executed general inquiries.
- [ ] Define the rendered-page vs non-rendered-resource boundary in the policy itself.
- [ ] Narrow the `claude-in-chrome`/`chrome-cdp` carve-out to explicit operator-directed personal-tab interaction; state that agent-initiated use for research, verification, or fetching is framework browser work — worded so a hook or reviewer can apply it.
- [ ] Distinguish instruction coverage from runtime coverage: claim runtime blocking only for surfaces a live matcher and fixture prove; keep the bounded-classifier honesty section current.
- [ ] Keep all other standing carve-outs and the Hyperframes exception verbatim.

### Workstream C0 — Host-hook blocking protocol repair (prerequisite)

- [ ] Correct the shared `exitBlock` in `.claude/hooks/infrastructure/hook-logger.ts` to the documented Claude Code PreToolUse blocking exit signal (repair the shared primitive; no browser-only exit logic).
- [ ] Audit every existing `exitBlock` callsite (`pretool-bash-astro-init.ts`, `pretool-skill.ts`, `pretool-task.ts`, `pretool-read.ts`, enforcement adapters) for newly effective blocking behavior.
- [ ] Update `test-browser-path-policy-hooks.ts` and any other process tests asserting status 1 for blocks to assert the host blocking status.
- [ ] Design the visible-warn output path: warn exits successfully and emits structured JSON (`systemMessage` and/or `hookSpecificOutput.additionalContext` via `writeHookSpecificOutput`), proven by a process-level test; `pushWarn` stdout alone is not visibility.
- [ ] Run the complete hook regression suite before any new enforcement lands on top.

### Workstream C1 — Bash UA-spoof hard block

- [ ] Add violation kind `ua-spoof-fetch` to `BrowserPolicyViolationKind` and a pattern in `classifyBrowserCommand` matching a fetch command (`curl`, `wget`, `Invoke-WebRequest`/`iwr`) in any shell segment carrying a browser-signature User-Agent *value* (`Mozilla/`, `Chrome/`, `Safari/`, `Gecko/`, `Edg/`) via `-A`, `--user-agent`, `-H "User-Agent: ..."`, or `-UserAgent`.
- [ ] Match on the UA value signature, not the mere presence of a UA flag, so honest custom-client UAs stay unrelated.
- [ ] Preserve segment-aware compound-command resistance (allowed prefix cannot hide a blocked suffix) consistent with existing classifier tests; `APPROVED_COMMANDS` allowances (e.g. `test:e2e*`) continue to be evaluated first.
- [ ] Emit `browser-path-policy` with `connectors/browser-automation` as the replacement.

### Workstream C2 — `WebFetch` hard block (gated on Workstream E)

- [ ] Create the smallest dedicated PreToolUse adapter (stdin → `normalizeInvocation` → shared engine → formatted typed halt); do not route through `.claude/hooks/index.ts`.
- [ ] Register an exact `WebFetch` matcher in `.claude/settings.json` pointing at the tested adapter.
- [ ] Land the matcher in the same change as Workstream E's migration — never before it.
- [ ] Block emits `browser-path-policy` naming the connector and the honest-HTTP lane, so any consumer the inventory missed fails loudly with correct routing guidance.
- [ ] Leave `WebFetch` in `permissions.allow` (permission policy is out of scope).

### Workstream C3 — MCP warn (after identity proof)

- [ ] Discover the concrete emitted tool identities for `claude-in-chrome`/`chrome-cdp` from the live runtime; register the narrowest matcher that covers them (documented grammar `mcp__<server>__.*` is valid; concrete names must be proven).
- [ ] Prove the matcher fires with a spawned hook-process test before claiming coverage.
- [ ] Add one warn-shaped member to `BrowserPolicyDecision`; the adapter emits the warn via the C0 visible-output path with `browser-path-policy` guidance naming the connector.
- [ ] If discovery or matching fails, keep the tightened instruction rule and record the exact runtime limitation in the policy and tests (operator attempt-then-document lock).

### Workstream E — `WebFetch` consumer migration (plan-contract addition)

- [ ] Inventory every `WebFetch` declaration and prescription in the bounded `.claude/skills/` surfaces (grep over `tools:` frontmatter plus the known prescriptive files under `dev-index-urls`, `test-audit-technical-seo`, `write-content`).
- [ ] Classify each occurrence: rendered-page research → `connectors/browser-automation`; raw API/sitemap/file retrieval → the explicitly permitted honest HTTP lane, named as such; unused declaration → removed from `tools`/`allowed-tools`.
- [ ] Reconcile all eight declaring manifests: `dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `dev-cf-workers-setup`, `dev-index-urls`, `test-audit-backlink-portfolio`, `test-audit-technical-seo`, `write-content`.
- [ ] Migration lands in the same change as the C2 matcher.

### Workstream F — Static regression scan

- [ ] Add bounded literal-token `WebFetch` declaration/prescription detection to `default-browser-policy.ts` on the execution surfaces it already owns, reusing the existing scan architecture, skip lists, and `NEGATION_MARKERS` convention.
- [ ] Do not flag explicit prohibition or migration-guidance text that names the forbidden tool; no semantic prose classification.

### Workstream D — Verification and regression

- [ ] Fixture pairs under `.claude/hooks/tests/fixtures/browser-policy/`: spoofed curl blocked; plain curl unrelated; custom-UA curl unrelated; compound-command spoof blocked; `Invoke-WebRequest -UserAgent` blocked; existing install/E2E carve-outs still allowed.
- [ ] Rule-level cases for the new invocation identities (typed violation kind, replacement, no false positive on unrelated invocations).
- [ ] Process-level hook tests: Bash, `WebFetch`, and each proven MCP matcher terminate with the formatted `browser-path-policy` result at the host-correct exit status; warn path proves structured visible output.
- [ ] Settings contract: every newly claimed live surface has an exact PreToolUse registration pointing at the tested adapter.
- [ ] Static verifier: no stale prescriptive rendered-page `WebFetch` instruction survives migration.
- [ ] Update `browser-default-chain` verifier docs where scope wording changes what it proves.
- [ ] `bun run hooks:verify` and `bun run framework:verify` pass; all existing fixtures and allowances preserved.

## Acceptance Criteria

- Orchestrator runbook contains the explicit browser-routing directive; a fresh session's orchestrator context includes it without loading any skill subroutine.
- `.claude/docs/browser-default.md` scope covers orchestrator inline and general-inquiry access with rendered/raw boundary vocabulary; the `claude-in-chrome` carve-out no longer permits framework-work usage by wording a hook or reviewer can apply.
- The shared blocking protocol is host-correct: process tests prove Claude Code refuses blocked tool calls (not merely that the hook script terminates), and all pre-existing `exitBlock` families still behave correctly under the corrected signal.
- PreToolUse hard-blocks a Bash `curl`/`wget`/`Invoke-WebRequest` command carrying a browser-signature User-Agent value, emitting `browser-path-policy`; plain and custom-UA fetches stay unrelated; existing carve-outs and fixtures still pass.
- The exact `WebFetch` matcher hard-blocks, landing in the same change as the completed eight-consumer migration; no framework instruction prescribes `WebFetch` afterward, and the static scan proves it stays that way.
- Proven `claude-in-chrome`/`chrome-cdp` MCP matchers emit a structured visible warning naming the connector; unproven matchers are recorded as documented limits, not claimed coverage.
- Runtime-parity wording documents proven surfaces only (repo-local Claude Code PreToolUse), without asserting universal Codex-side absence.
- `bun run framework:verify` and `bun run hooks:verify` pass; new fixture cases exist for every new pattern (positive and negative).

## Constraints And Exclusions

- Do not remove or weaken the standing carve-outs enumerated in `.claude/docs/browser-default.md`.
- Do not attempt full semantic proof that arbitrary shell programs are browser-free; the classifier stays bounded and documented as such (variable-indirection UA spoofing is an accepted, documented gap).
- Do not turn plain, honest `curl` of APIs/sitemaps/raw files into a blocked pattern — only identity-spoofing fetch shapes.
- Do not invent URL heuristics to classify `WebFetch` targets.
- Keep the Hyperframes documented exception untouched.
- Prefer correcting shared primitives (e.g. `exitBlock`) over introducing browser-only parallel logic.

## Done Means

An orchestrator or general-inquiry web access attempt through a non-canonical surface is either instructed away (runbook directive), refused by the host at runtime (UA-spoof Bash shapes, `WebFetch` post-migration), visibly warned (personal-browser MCP surfaces), or explicitly documented as an accepted classifier limit — never silently successful — with the blocking protocol host-proven and all verifiers green.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for browser policy, hook, and workflow rows.
- `.claude/docs/browser-default.md` - canonical policy vocabulary: tiers, carve-outs, `browser-path-policy`, verifier scope.
- `.claude/workflow/orchestrator.md` - the orchestrator runbook surface the directive must land on; `orchestrator/invoke-contract.md` is skipped on direct answers.
- `.claude/hooks/infrastructure/browser-policy.ts` - live classifier; `USER_BROWSER_SKILLS` carve-out, closed decision vocabulary, absence of UA-spoof handling.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` - priority-18 rule; `appliesTo` tool set; block-only emission today.
- `.claude/hooks/infrastructure/hook-logger.ts` - `exitBlock` (status 1), `pushWarn` (stdout), `writeHookSpecificOutput` (structured-output primitive) — the protocol-repair surface.
- `.claude/hooks/infrastructure/default-browser-policy.ts` - static scan architecture, skip lists, negation-context convention for Workstream F.
- `.claude/hooks/tests/test-browser-path-policy-hooks.ts` - process-level browser hook assertions, including the currently expected exit status 1.
- `.claude/settings.json` - `permissions.allow` (`WebFetch`) and the exact-name PreToolUse matcher inventory.
- `.claude/skills/**/SKILL.md` - the eight `WebFetch`-declaring manifests bounding Workstream E.
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition authority.

## Doc/Code Tensions

- Seed cites the orchestrator runbook as `.claude/workflow/orchestrator/orchestrator.md`; the live path is `.claude/workflow/orchestrator.md` (workflow root), with sub-runbooks under `.claude/workflow/orchestrator/`. Resolved to the live path throughout this brief.
- `.claude/docs/browser-default.md` § Standing Carve-Outs conditions the `chrome-cdp`/`claude-in-chrome` carve-out on "outside framework browser work," but `browser-policy.ts:69` (`USER_BROWSER_SKILLS`) applies it unconditionally — doc claims a condition the live surface does not evaluate. This tension is the issue's enforcement-gap target, not a defect in the seed.
- Current Claude Code hook protocol documents exit code 2 as the PreToolUse blocking signal and exit code 1 as a non-blocking error, but `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock`) exits 1 and `.claude/hooks/tests/test-browser-path-policy-hooks.ts` asserts status 1 for browser blocks (both re-confirmed live at synthesis). The installed Claude Code is 2.1.202. Existing tests therefore prove process termination and formatted diagnostics, not host-level blocking; implementation must correct the shared exit protocol and lock host-visible behavior before claiming any new hard block (Workstream C0). The same protocol documents ordinary PreToolUse stdout as debug-log-only, while `pushWarn` writes to stdout, so the MCP warning adapter must emit structured visible output (`systemMessage` and/or `hookSpecificOutput.additionalContext`) rather than relying on `pushWarn` output alone. Official protocol reference: https://code.claude.com/docs/en/hooks
- `.claude/docs/framework-overview.md` presents the connector as the default browser lane while eight live skill manifests still declare (and several prescribe) `WebFetch` — instruction drift the migration workstream (E) and static scan (F) exist to close.

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/browser-default-orchestration.md`; single-issue path elected (acceptance-coupled work).
- 2026-07-11: Planning grill round 1 — operator locked hard-block, attempt-then-document WebFetch/MCP coverage, always-on enforcement, and inline orchestrator.md placement.
- 2026-07-11: Operator-requested planning rebuttal round 2 found a host-hook protocol prerequisite: existing browser adapters exit with non-blocking status 1 and warnings are not structured for visible PreToolUse delivery under Claude Code 2.1.202.
- 2026-07-11: Planning synthesis — merged both consultant positions and both rebuttal rounds into one decision brief; all forks closed (WebFetch hard-block gated on same-change migration, MCP warn after identity proof, protocol repair as prerequisite C0, migration workstream E as acknowledged contract addition); awaiting operator approval.
