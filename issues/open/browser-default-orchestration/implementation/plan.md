# Implementation Brief

Status: Synthesized — awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

- Requested change: Route all agent-driven web access — orchestrator inline research and operator ad-hoc inquiries included — through `connectors/browser-automation`, with instruction, policy-doc, and bounded runtime-enforcement changes.
- Execution outcome sought: A framework-originated web access can no longer complete silently through `WebFetch`, personal-browser MCP tools, or UA-spoofed shell fetches; the instruction surface routes the orchestrator to the connector and the runtime boundary blocks or visibly warns on known bypass shapes, with the host blocking protocol actually proven.
- Why this implementation matters now: The 2026-07-10 incident completed three bypasses unflagged, and planning discovered the existing "blocks" exit with a non-blocking status — today no hook block is host-effective.
- Constraints and exclusions: Standing carve-outs preserved; bounded classifier; plain honest `curl` stays allowed; Hyperframes exception untouched; `WebFetch` stays in `permissions.allow`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approval of this synthesis (`I-synth` → `I-ready`).

## Implementation Scope

Six ordered landing steps covering the eight planning workstreams: instruction surfaces (A+B), host-hook blocking-protocol repair (C0), Bash UA-spoof hard block (C1), the `WebFetch` consumer migration plus exact-matcher hard block plus static regression as one change (E+C2+F), MCP warn after runtime identity proof (C3), and verification closure (D). Each step leaves `bun run hooks:verify` green before the next begins.

## Non-Goals

- No parallel enforcement subsystem, second policy document, second scanner, or second verification entrypoint — every change extends the existing classifier, rule, normalizer, scanner, logger, and test surfaces.
- No `normalizeInvocation` widening without a demonstrated consumer: the normalizer's default case already preserves the exact tool name and raw input, which suffices for an unconditional `WebFetch` block and exact MCP identity classification (`.claude/hooks/infrastructure/enforcement/normalize.ts`).
- No blanket `exitBlock(message)` retrofit: the protocol invariant is per-branch (every exit-2 path yields one actionable stderr diagnostic), not per-callsite argument presence.
- No speculative MCP matcher: unproven identities route to the documented-limit lane.
- No semantic prose classification in the static scan; no flagging of prohibition/migration guidance text.
- All planning-phase non-goals inherited unchanged (`planning/plan.md` § Non-Goals).

## Deliverables

- `## Browser Access` section in `.claude/workflow/orchestrator.md` (always-loaded placement) + one-line reference from `orchestrator/invoke-contract.md`; amended `.claude/docs/browser-default.md` per Workstream B.
- `exitBlock` corrected to the documented blocking exit signal (`process.exit(2)`) in `.claude/hooks/infrastructure/hook-logger.ts`; `writeHookSpecificOutput` extended with an optional top-level `systemMessage` parameter; per-branch stderr-adequacy audit of every exit-2 path; updated process tests plus a new warn-shape proof.
- Extended classifier: `ua-spoof-fetch` and `host-web-fetch` members of `BrowserPolicyViolationKind`, one warn-shaped `BrowserPolicyDecision` member, segment-aware `hasUaSpoofFetch` predicate.
- One new adapter `.claude/hooks/pretool/pretool-web-surface.ts` serving the exact `WebFetch` matcher and any proven MCP matchers (timeout 8), registered in `.claude/settings.json`.
- Migrated `WebFetch` consumers: five declaration-only manifests cleaned; `dev-index-urls`, `write-content`, `test-audit-technical-seo` migrated occurrence-by-occurrence to connector or honest-HTTP lanes.
- Static regression: literal `WebFetch` declaration/prescription detection in a scanner-owned instruction-surface lane (hook-TypeScript lane unchanged), honoring `NEGATION_MARKERS`.
- MCP outcome: proven identities classified exactly and warn-tested, or the limitation documented in `browser-default.md` and the test file.
- Full fixture matrix, settings-contract check, `browser-default-chain` doc update, green `hooks:verify` and `framework:verify`.

## Risks

1. **Protocol blast radius (C0).** Exit-2 makes every pre-existing `exitBlock` family (Write/Edit, Task, Skill, Read, Bash, lifecycle gates, scaffolding) host-effective at once; a latent false positive becomes a real workflow stall. Mitigation: C0 lands alone for bisectability; per-family fixture suites plus a manual smoke of common allowed paths before merge.
2. **Invalid warning output.** Any stdout line before the structured JSON makes the warn response unparsable; the live `pushWarn` emits exactly such a line. Mitigation: the warn lane accumulates its diagnostic without stdout emission and the adapter writes exactly one JSON object, proven by a process test.
3. **Migration drift.** Prescriptive surfaces need semantic per-occurrence edits (rendered vs raw lanes); a missed ninth consumer phrased without the literal token is accepted residual — the C2 block fails loudly with routing guidance and F keeps the literal-token regression closed.
4. **False-positive UA blocks / Windows quoting variance.** Same-segment executable + browser-signature-value requirements plus per-quoting-shape fixtures bound the predicate; unmatchable shapes stay documented classifier limits, not fragile regexes.
5. **Speculative MCP coverage.** Emitted server identities are unproven; registration and any vocabulary sharing with `USER_BROWSER_SKILLS` wait on the C3 discovery gate.

## Ordered Execution Structure

Each step ends with `bun run hooks:typecheck` and `bun run hooks:verify` green.

### Step 1 — Workstreams A + B (instruction surfaces, zero code risk)

- [ ] Add `## Browser Access` to `.claude/workflow/orchestrator.md` between `## Core Responsibilities` and `## Runbook Trigger Map` (always-loaded top-level placement): Tier 1/2/3 precedence; applies to phase research, live-URL deliverable verification, operator ad-hoc inquiries; rendered/raw boundary; escalate blocked plain requests to the connector, never to a spoofed UA; personal-tab boundary.
- [ ] Amend `.claude/docs/browser-default.md` per the four Workstream B checklist items (`planning/plan.md` § Workstream B), preserving all other carve-outs and the Hyperframes exception verbatim.
- [ ] One-line reference (no duplication) from `orchestrator/invoke-contract.md`.
- [ ] Verify a fresh session's orchestrator context includes the directive without loading any skill subroutine.

### Step 2 — Workstream C0 (protocol repair; lands alone)

- [ ] `exitBlock` → `process.exit(2)` at `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock`); no browser-only exit logic.
- [ ] Extend `writeHookSpecificOutput` with an optional top-level `systemMessage` parameter (it currently nests its whole payload under `hookSpecificOutput`); extend the corresponding output type in `.claude/hooks/types/index.ts`.
- [ ] Audit every exit-2 branch across `pretool-bash-astro-init.ts`, `pretool-skill.ts`, `pretool-task.ts`, `pretool-read.ts`, `pretool-grep.ts`, `hooks/index.ts`, and enforcement adapters against the per-branch invariant: one actionable stderr diagnostic per block. Repair only inadequate branches; do not duplicate diagnostics where `emit('BLOCK', ...)`/`console.error` already precedes a bare `exitBlock()` (e.g. the enforcement-error branch at `pretool-bash-astro-init.ts:144-149` already emits — its audit item is message adequacy under the 260-char truncation, not argument presence).
- [ ] Flip every deliberate-block status assertion to exit 2 in `test-browser-path-policy-hooks.ts`, `test-mode-drift-pretool.ts`, `test-resume-state-contract.ts`, and any sibling process test; allow/warn paths keep status 0.
- [ ] Add one warn-shape process proof: exit 0, exactly one parseable stdout JSON object carrying `systemMessage` + `hookSpecificOutput.additionalContext`, no preceding stdout.
- [ ] Full hook regression suite plus a manual smoke of common allowed paths per newly effective block family.

### Step 3 — Workstream C1 (Bash UA-spoof hard block)

- [ ] Add `'ua-spoof-fetch'` to `BrowserPolicyViolationKind` in `.claude/hooks/infrastructure/browser-policy.ts`.
- [ ] Add segment-aware `hasUaSpoofFetch` mirroring `hasBlockedChromeLaunch`'s split on `&&|\|\||[;|]`: same segment must contain a fetch executable (`curl`, `wget`, `Invoke-WebRequest`, `iwr`) and a UA flag (`-A`, `--user-agent`, `-H "User-Agent: ..."`, `-UserAgent`) whose value matches `Mozilla/|Chrome/|Safari/|Gecko/|Edg/`. Value signature required — flag presence alone never blocks.
- [ ] Wire into `classifyBrowserCommand` after the `APPROVED_COMMANDS` loop so existing allowances keep precedence; emit `browser-path-policy` naming `connectors/browser-automation`.
- [ ] Classifier tests + fixture pairs: spoofed curl blocked; plain curl unrelated; custom-UA curl unrelated; compound-command spoof blocked; `Invoke-WebRequest -UserAgent` (PowerShell quoting shapes) blocked; carve-outs still allowed.

### Step 4 — Workstreams E + C2 + F (one change)

- [ ] **E — migrate every occurrence.** Rendered-page prescriptions → connector: `write-content/subroutines/research/page-section-intelligence.md:42,99`, the "WebFetch page" steps in `test-audit-technical-seo/libraries/` (crawling-indexation, international-seo, on-page-elements, schema-structured-data, security-technical guides), `test-audit-technical-seo/kit/quickref.md:34`. Raw-resource prescriptions → honest HTTP lane, named as such: `dev-index-urls/subroutines/phases/index-from-sitemap.md:14`, `crawling-indexation-guide.md` robots.txt/sitemap rows. Declaration-only manifests (`dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `dev-cf-workers-setup`, `test-audit-backlink-portfolio`) → confirm no prose prescription, drop `WebFetch` from tool declarations. Reconcile all eight manifests including `write-content/SKILL.md:326`'s degradation note.
- [ ] **C2 — activate the block in the same change.** Add `host-web-fetch` to `BrowserPolicyViolationKind`; add `WebFetch` to the priority-18 rule's `appliesTo.tools` with an unconditional block naming the connector and the honest-HTTP lane; create `.claude/hooks/pretool/pretool-web-surface.ts` (stdin → `normalizeInvocation` → `runEnforcement` → `formatResult` → `exitBlock`, mirroring the Bash adapter's engine call shape minus scaffolding logic); register the exact `WebFetch` matcher in `.claude/settings.json` (timeout 8) **inside this change** — the settings entry is the activation switch and never lands before E. No normalizer changes: the rule reads the URL from `invocation.raw` for diagnostics if needed.
- [ ] **F — close the regression in the same change.** Add literal `WebFetch` declaration/prescription detection in a new instruction-surface lane owned by `default-browser-policy.ts` (skill markdown, workflow files, pack manifests, blueprints, docs); the hook-TypeScript gather lane keeps only the existing mechanism checks — no mode flag on `classifyStaticBrowserText`, no second verifier. Honor `NEGATION_MARKERS` so prohibition/migration wording never flags. Positive fixtures (frontmatter declaration, prose prescription) + negative fixtures (prohibition text, fenced historical example).
- [ ] Block process test: spawned adapter exits 2 with the formatted `browser-path-policy` result for a `WebFetch` invocation.

### Step 5 — Workstream C3 (MCP warn, attempt-then-document)

- [ ] Discover the concrete emitted tool identities for `claude-in-chrome`/`chrome-cdp` from the live runtime (observed via a logging matcher or host debug output).
- [ ] If proven: add the warn-shaped `BrowserPolicyDecision` member (`{ status: 'warned'; code; violationKind; replacement }`); classify the observed identities exactly — factor shared vocabulary with `USER_BROWSER_SKILLS` only if the observed server identifiers match the skill identifiers, otherwise a dedicated exact constant; add the warn branch to the rule accumulating its diagnostic **without stdout emission**; register the narrowest proven matcher(s) onto `pretool-web-surface.ts`; prove exit 0 + single-JSON structured warn with a spawned process test.
- [ ] If discovery fails: record the exact limitation in `browser-default.md`'s bounded-classifier section and as a documented gap in the test file; register nothing.

### Step 6 — Workstream D (closure)

- [ ] Full fixture matrix per `planning/plan.md` § Workstream D.
- [ ] Settings-contract check: every claimed live surface has an exact PreToolUse registration pointing at a tested adapter.
- [ ] Update `browser-default-chain` verifier docs where scope wording changes what it proves.
- [ ] Verify in increasing blast-radius order: focused browser tests (classifier, rule, spawned adapters, static scan, chain) → `bun run hooks:verify` → `bun run framework:verify`.

## Review Addendum

Pending.

## Regression Checklist

- [ ] All pre-existing block families behave correctly under exit 2: Write/Edit validation, Task/Skill lifecycle gates, Read guard, Bash scaffolding block, browser path policy — fixture suites plus allowed-path smoke per family.
- [ ] Existing classifier fixtures and `APPROVED_COMMANDS` allowances (install, `test:e2e*`, browser-core operations) unchanged.
- [ ] Plain honest `curl`/`wget` of APIs, sitemaps, and raw files stays `unrelated`; custom non-browser UA values stay `unrelated`.
- [ ] Standing carve-outs and the Hyperframes exception textually preserved in `browser-default.md`.
- [ ] Migrated skills keep working end-to-end: `dev-index-urls` sitemap flow via honest HTTP; `write-content` competitive research via connector; `test-audit-technical-seo` rendered checks via connector, raw checks via honest HTTP.
- [ ] Static scan does not flag hook TypeScript, fixtures, or negation-context prose; `hooks:verify` green on the repo's own enforcement code.
- [ ] `permissions.allow` untouched.

## Rollout Notes

- C0 is the highest-risk landing and must land alone (not bundled with new patterns) so any newly effective refusal bisects to the protocol change.
- The `WebFetch` settings matcher is the activation switch for C2 and is structurally confined to the same change as the E migration; adapter code may exist inert earlier.
- If a post-C0 workflow stall appears in a pre-existing block family, the fix is repairing that family's false positive — not reverting the exit signal.

## Done Means

Every framework-originated web access is instructed to the connector, host-refused (UA-spoof Bash, post-migration `WebFetch`), visibly warned (proven MCP surfaces), or documented as an accepted classifier limit — never silently successful — with the blocking protocol host-proven and both verifiers green.

## Grounding Anchors

- `.claude/hooks/infrastructure/hook-logger.ts` - `exitBlock` (exit 1 today), `pushWarn` → `emit` → stdout, `writeHookSpecificOutput` payload nesting — the C0 repair surface.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` - engine-call adapter shape; enforcement-error branch emits `BLOCK` before bare `exitBlock()`.
- `.claude/hooks/infrastructure/browser-policy.ts` - decision vocabulary, `USER_BROWSER_SKILLS`, `hasBlockedChromeLaunch` segment split, `APPROVED_COMMANDS` precedence, `classifyStaticBrowserText`.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` - priority-18 rule, `appliesTo` tool set, block-only emission today.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - default case preserves tool name + raw input; no widening needed.
- `.claude/hooks/infrastructure/default-browser-policy.ts` - gather lanes incl. `gatherHookTypescript`, allowlists, `NEGATION_MARKERS`, per-line classification — the F boundary surface.
- `.claude/settings.json` - PreToolUse matcher inventory (no `WebFetch`/MCP entry today), timeout precedent.
- `.claude/hooks/tests/test-browser-path-policy-hooks.ts` - status-1 block assertions to flip.
- `.claude/workflow/orchestrator.md` - heading inventory for the always-loaded directive placement.
- `.claude/skills/**/SKILL.md` and prescriptive subroutine/library surfaces - the bounded Workstream E inventory.
- `package.json` - `hooks:typecheck`, `hooks:verify`, `framework:verify`, `hooks:selftest` entrypoints.

## Doc/Code Tensions

- Inherited from planning (all still live): `exitBlock` exits 1 vs documented exit-2 blocking signal; `pushWarn` stdout vs debug-log-only protocol; unconditional `USER_BROWSER_SKILLS` carve-out vs doc's conditioned carve-out; eight manifests still declaring `WebFetch` vs connector-default docs (`planning/plan.md` § Doc/Code Tensions).
- Implementation-pass addition: `writeHookSpecificOutput` nests everything under `hookSpecificOutput`, but `systemMessage` is a top-level hook-output field in the documented protocol — resolved by the optional-parameter extension in Step 2.
- Implementation-pass addition: the planning prose suggested `pushWarn` plus structured output for the MCP warn; the live `pushWarn` writes a stdout log line, which would corrupt the single-JSON warn response — resolved by the no-stdout-emission warn lane in Steps 2/5.

## Addendum Log

- 2026-07-11: Scaffold created at issue import; content pending planning approval.
- 2026-07-11: Implementation synthesis — merged both consultant positions and rebuttal round 1 into this execution brief. Adopted from Claude: docs-first six-step order, surface-bounded static scan, top-level `systemMessage` extension, same-change matcher activation, `pretool-web-surface.ts` naming, broader C0 risk framing. Adopted from Codex: no-stdout single-JSON warn lane, per-branch exit-2 stderr invariant (no blanket `exitBlock(message)` retrofit), no normalizer widening, exact observed MCP identities over `USER_BROWSER_SKILLS` reuse, mode-drift/resume-state test audit scope, blast-radius verification order.
