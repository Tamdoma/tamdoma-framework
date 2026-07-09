# Planning Brief

Parent seed: `issues/open/enforce-browser-core.md`
Series: `issues/open/enforce-browser-core/`
Phase: `02-enforce-policy`
Issue root: `issues/open/enforce-browser-core/02-enforce-policy/02s-enforce-policy/`

## User Intent Snapshot

Extend static scanning to the uncovered surfaces and add one runtime PreToolUse rule so framework browser work outside browser-core is deterministically blocked.

- **Requested change**: Make "every framework browser use goes through browser-core" an enforced invariant, not a documented convention — elegantly, without spamming the codebase.
- **Outcome sought**: Committed drift is caught by an extended static scanner; live violations are hard-blocked at PreToolUse with a typed halt naming the canonical replacement.
- **Why this matters now**: Enforcement today is static/test-time only with blind spots (blueprints, workspace scripts, `.claude/scripts/`, `pack.md` unscanned) and nothing stops a live agent from bash-launching Playwright, invoking a legacy browser skill, or registering a browser MCP.
- **Constraints and exclusions**: Extend the existing scanner and add one enforcement rule — no per-file annotations, no parallel mechanism, no legacy-name blocklist. Framework-work boundary only.
- **Decision trigger**: Operator locked static+runtime layering, the extended scan surfaces, the three runtime surfaces, the framework-only boundary, the fixture proof bar, and Playwright-only-where-needed.

## Observed Symptom

Blueprints, workspace scripts, `.claude/scripts/`, and `pack.md` are unscanned, and no PreToolUse rule blocks live browser-engine launches, legacy browser skill invocations, or browser MCP registrations.

Concrete evidence:

- `scanDefaultBrowserPolicy` (`.claude/hooks/infrastructure/default-browser-policy.ts`) collects candidates only from skill markdown (SKILL.md + `/subroutines/`), hook `.ts`, `.claude/workflow/` text files, skill `/scripts/`, and `pack.yaml`; `.claude/docs/` is allowlisted wholesale via `ALLOWLIST_PREFIXES`.
- `.claude/hooks/infrastructure/enforcement/rules/` contains fifteen rules (checkpoint-gate, spawn-gate, skill-invocation-non-canonical, …) — none browser-related.
- The scanner's MCP check reads committed `.claude/mcp-tools.json` only; a session-time registration is invisible to it.

## Expected Behavior

Scanner covers the added surfaces with the repo-tree zero-violations test green, and the runtime rule hard-blocks violations on Bash, Skill, and MCP surfaces while permitting carve-out consumers.

Observable end state: a red-team fixture with a Playwright import in a blueprint or workspace script trips the scanner; a simulated Bash `npx playwright ...` tool call, a legacy browser skill invocation, and a browser-shaped MCP registration are each denied with a typed halt naming `connectors/browser-automation` or `browser_packs:` as the replacement; `dev-build-astro`'s Playwright test-tooling surfaces and `.claude/browser-core/` internals pass untouched; `bun run hooks:verify` is green.

## Scope Of The Leaf

`default-browser-policy.ts` scan scope and patterns, one new rule under `.claude/hooks/infrastructure/enforcement/rules/`, red-team fixtures, and `hooks:verify` wiring.

Named surfaces:

- `.claude/hooks/infrastructure/default-browser-policy.ts` — candidate gathering (`collectCandidateFiles`) extended to blueprints (`.claude/workspaces/*/blueprints/`), `.claude/workspaces/**/scripts/`, `.claude/scripts/`, and `pack.md`; allowlists adjusted so `.claude/docs/` is covered except negation-context/teaching prose (existing `NEGATION_MARKERS` and fenced `historical`/`deprecated` mechanisms).
- `.claude/hooks/infrastructure/enforcement/rules/<new-rule>.ts` — one new rule registered through the existing enforcement engine (`engine.ts` / `index.ts` / `normalize.ts` lane).
- `.claude/hooks/tests/default-browser-policy.test.ts` — extended for new surfaces/patterns.
- New rule unit test plus red-team fixtures under `.claude/hooks/tests/` (following existing fixture conventions, e.g. `tests/fixtures/`).
- Carve-out registry encoding: `.claude/browser-core/` internals, `dev-build-astro` product E2E test tooling (`kit/pattern-playwright.config.template.ts`, `libraries/testing-setup.md`, generated site suites), manifest-declared integration needs.

## Non-Goals

- No file-write (Write/Edit payload) inspection — the static scanner owns committed files (operator-locked).
- No legacy-name blocklist — leaf 01 purges the names; enforcement stays engine- and mechanism-level (operator-locked).
- No enforcement of operator manual browsing, operator-visited preview servers, or user-level tools (chrome-cdp, claude-in-chrome) used for non-framework session work (`docs/browser-default.md` carve-outs).
- No changes to browser-core itself, the connector, packs, or schemas.
- No warning-only rollout phase; the rule ships blocking.

## Deliverables

- Extended `default-browser-policy.ts` with wider candidate collection and any new patterns the added surfaces require.
- One new enforcement rule file covering the three runtime surfaces (Bash commands, Skill invocations, MCP registrations).
- Red-team fixtures + unit tests proving both catch and carve-out behavior, wired into `hooks:verify`.
- Updated `checksums.json` entries per the existing hook-integrity convention.

## Inputs Reviewed

- Parent seed `issues/open/enforce-browser-core.md` with all eight operator-locked decisions.
- `.claude/hooks/infrastructure/default-browser-policy.ts` (full read), `.claude/hooks/infrastructure/browser-default-chain.ts` (chain verifier), `.claude/hooks/infrastructure/enforcement/rules/` listing, `.claude/hooks/tests/default-browser-policy.test.ts` usage.
- `.claude/docs/browser-default.md` tier policy and carve-outs; `.claude/docs/llm-context.md` enforcement-lane vocabulary (PreToolUse normalization via `enforcement/normalize.ts`).
- Playwright consumer inventory: `.claude/browser-core/` (internal render path), `dev-build-astro` (`SKILL.md:157` testing-setup library, `kit/pattern-playwright.config.template.ts`) — product test tooling, not agent browsing; `integrations/` are config-only CLIs with no engine need today.

## Findings

- The enforcement engine already provides the PreToolUse lane (`.claude/hooks/infrastructure/enforcement/` with `engine.ts`, `normalize.ts`, and fifteen existing rules) — the new rule slots into an existing registration pattern; no new hook plumbing is needed.
- The scanner already has the right shape for elegant extension: pattern list + candidate gatherers + allowlist + negation/fence escapes. Adding surfaces means new gatherer functions and allowlist adjustments, not a new tool.
- The existing repo-tree zero-violations test (`default-browser-policy.test.ts`) is the acceptance mechanism that ties this leaf to leaf 01: extended scan scope only stays green if the purge landed (declared dependency barrier).
- `dev-build-astro`'s Playwright surfaces currently evade the scanner by placement (`kit/`, `libraries/` are not gathered), not by declared exception — the carve-out registry should make this exception explicit rather than accidental.
- `browser-default-chain.ts` verifies representative flows reach the canonical entrypoint; it complements but does not overlap this leaf's work.

## Recommended Direction

Reuse the existing scanner architecture and enforcement engine; encode a small explicit carve-out registry (browser-core internals, dev-build-astro product E2E tooling, manifest-declared integration needs) instead of per-file annotations.

Reasoning the seed and grounding support: both extension points exist and follow established registration conventions, so the whole enforcement lands as roughly one modified file, one new rule file, and tests — satisfying the operator's "elegant, no codebase spam" constraint while making the currently-accidental dev-build-astro exception explicit and auditable.

## Decision Framing

- **Fork 1 — Carve-out registry shape.** A shared constant module both the scanner and the runtime rule import, vs. per-layer lists. A single shared registry is DRY-preferred; consultants should confirm placement (likely alongside `default-browser-policy.ts` in `infrastructure/`).
- **Fork 2 — Bash-pattern precision.** What command shapes count as browser-engine launches (`npx playwright`, `node .*puppeteer`, direct `chrome --remote-debugging-port` outside browser-core scripts) without false-positiving on `bun run browser-core:*` and carve-out test runs. Consultants must ground patterns in real command shapes from the repo's scripts.
- **Fork 3 — MCP runtime surface mechanics.** Which PreToolUse-visible action corresponds to "registering a browser MCP" in this harness (e.g. writes to `.claude/mcp-tools.json` or `claude mcp add` Bash commands) — needs grounding in how MCP registration actually happens here.
- Inherited settled decisions (not re-opened): static+runtime layering; the three runtime surfaces (no file writes); hard block with carve-outs; framework-only boundary; fixture proof bar; Playwright only where needed; no legacy blocklist.

## Detailed Checklist

- [ ] Settle Forks 1–3 in consultant positions and synthesis.
- [ ] Extend `collectCandidateFiles` in `default-browser-policy.ts`: blueprints, `.claude/workspaces/**/scripts/`, `.claude/scripts/`, `pack.md`; adjust `ALLOWLIST_PREFIXES` so `.claude/docs/` is scanned with negation/fence escapes carrying the teaching-prose load.
- [ ] Encode the carve-out registry (Fork 1 shape) covering browser-core internals, dev-build-astro E2E tooling surfaces, and manifest-declared integration needs.
- [ ] Author the enforcement rule under `enforcement/rules/` for Bash, Skill, and MCP surfaces; register it per the existing engine convention; typed halt message names `connectors/browser-automation` / `browser_packs:`.
- [ ] Red-team fixtures: blueprint with Playwright import, workspace script with puppeteer require, doc example without negation context, Bash engine-launch command, legacy browser skill invocation, browser MCP registration — each must be caught; carve-out fixtures (dev-build-astro tooling, browser-core internals, `bun run browser-core:*`) must pass.
- [ ] Extend `default-browser-policy.test.ts` and add the rule unit test; wire into `hooks:verify`.
- [ ] Update `checksums.json` per hook-integrity convention.
- [ ] Verification: `bun run hooks:typecheck`; `bun run hooks:verify` end to end; repo-tree zero-violations test green (requires leaf 01 landed — dependency barrier).
- [ ] Preservation: existing fifteen enforcement rules' behavior unchanged; `browser-default-chain.ts` untouched; existing scanner patterns still catch their original cases; `dev-build-astro` skill flows unbroken.

## Acceptance Criteria

Red-team fixture violations are caught on all three runtime surfaces and by the extended scanner, carve-out consumers pass, and `bun run hooks:verify` passes end to end.

Expanded:

- Every red-team fixture violation is caught: scanner (blueprint, workspace script, docs-without-negation, pack.md) and runtime rule (Bash launch, skill invocation, MCP registration).
- Every carve-out fixture passes: dev-build-astro tooling surfaces, browser-core internals, browser-core's own npm/bun script invocations.
- The repo-tree zero-violations test passes over the extended scope.
- No regression in the existing enforcement rule suite or scanner tests.
- Halt messages are typed and name the canonical replacement.

## Constraints And Exclusions

Framework-work boundary only per browser-default.md; no file-write inspection; no legacy-name blocklist maintenance; Playwright allowed only for the carve-out consumers.

Inherited operator-locked decisions binding this leaf: hard block (no warn-first cycle); three runtime surfaces exactly; red-team fixture proof bar inside `hooks:verify`; enforcement lands as scanner extension + one rule, never per-file annotations; dependency barrier — this leaf's zero-violations sweep assumes leaf 01's purge has landed.

## Done Means

Framework browser work outside browser-core is impossible to commit unnoticed and impossible to execute live: the scanner catches drift at test time, the rule blocks it at tool time, and the legitimate Playwright consumers keep working.

## Grounding Anchors

- `.claude/hooks/infrastructure/default-browser-policy.ts` — the live scanner architecture this leaf extends (patterns, gatherers, allowlists, negation/fence escapes).
- `.claude/hooks/infrastructure/browser-default-chain.ts` — the complementary chain verifier whose scope this leaf must not duplicate.
- `.claude/hooks/infrastructure/enforcement/rules/` — the fifteen-rule registration convention the new rule follows.
- `.claude/hooks/tests/default-browser-policy.test.ts` — the zero-violations acceptance mechanism.
- `.claude/docs/browser-default.md` — tier policy, carve-outs, and enforcement boundary.
- `.claude/docs/llm-context.md` — vocabulary for the PreToolUse enforcement lane (`enforcement/normalize.ts`).
- `.claude/docs/reference-index.md` — lookup surface for browser and hook rows.
- `.claude/skills/dev-build-astro/SKILL.md` — evidence for the Playwright product-test-tooling carve-out.
- `.claude/browser-core/README.md` — evidence for browser-core's internal engine use and its `bun run browser-core:*` script surface.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `docs/browser-default.md` declares raw engine code outside `browser-core/` forbidden (Tier 3), but `dev-build-astro` legitimately authors Playwright into deliverables and currently evades the scanner only by directory placement (`kit/`, `libraries/` are ungathered) — an accidental, undeclared exception this leaf converts into an explicit carve-out.
- The scanner's MCP check reads committed `.claude/mcp-tools.json`, while the runtime registration surface (Fork 3) is unverified in this pass — the mechanics of session-time MCP registration must be grounded before the rule is designed.
- The brief's Findings state the new rule "slots into an existing registration pattern; no new hook plumbing is needed", but the live lane disagrees on two points: `engine.ts` loads only rules allowlisted in `RULE_PRIORITIES` (`ALLOWED_RULE_IDS`), so every new rule requires an engine edit; and the `Bash` matcher in `.claude/settings.json` routes to `pretool-bash-astro-init.ts`, which never calls `runEnforcement`, while `normalizeInvocation` has no Bash case — the Bash runtime surface needs a small lane extension (Claude planning grounding pass, 2026-07-09).
- Fork 3 resolved against live surfaces: no PreToolUse-visible MCP-registration tool exists; session-time registration surfaces as a Bash command (`claude mcp add ...`), and a root `.mcp.json` exists in the repo but is read by neither `scanMcpTools` nor any other hook (Claude planning grounding pass, 2026-07-09).
- The Skill runtime surface is narrower than the brief implies: `pretool-skill.ts` returns `exitAllow()` for any skill name absent from the framework registry *before* normalization, and `detectSkillNameFromText` in `normalize.ts` detects registry names only — so non-registry browser-shaped skill invocations never reach the enforcement engine without an adapter change. The same file's error posture is split: pre-enforcement errors fail open, enforcement errors fail closed (`exitBlock()` in the enforcement catch) (Claude rebuttal grounding pass, 2026-07-09).

## Addendum Log

- 2026-07-09: Materialized from parent seed `issues/open/enforce-browser-core.md` after the planning grill pass locked eight operator decisions in session "clean-up-browser".
