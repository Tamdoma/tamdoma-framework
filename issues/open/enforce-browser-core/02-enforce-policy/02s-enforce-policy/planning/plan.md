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
- **Decision trigger**: Operator locked static+runtime layering, the extended scan surfaces, the three runtime surfaces, the framework-only boundary, the fixture proof bar, and Playwright-only-where-needed. Planning synthesis complete; awaiting operator approval to begin implementation planning.

## Observed Symptom

Blueprints, workspace scripts, `.claude/scripts/`, and `pack.md` are unscanned, and no PreToolUse rule blocks live browser-engine launches, legacy browser skill invocations, or browser MCP registrations.

Concrete evidence:

- `scanDefaultBrowserPolicy` (`.claude/hooks/infrastructure/default-browser-policy.ts`) collects candidates only from skill markdown (SKILL.md + `/subroutines/`), hook `.ts`, `.claude/workflow/` text files, skill `/scripts/`, and `pack.yaml`; `.claude/docs/` is allowlisted wholesale via `ALLOWLIST_PREFIXES`.
- `.claude/hooks/infrastructure/enforcement/rules/` contains fifteen rules (checkpoint-gate, spawn-gate, skill-invocation-non-canonical, …) — none browser-related.
- The scanner's MCP check reads committed `.claude/mcp-tools.json` only; root `.mcp.json` (the live `mcpServers` registration surface) is scanned by nothing, and a session-time registration is invisible to both.
- The Bash tool is not wired to the enforcement engine at all: its matcher routes to the standalone `pretool-bash-astro-init.ts` scaffolding blocker, and `normalizeInvocation` has no Bash case.
- The Skill lane reaches the engine only for framework-registry skills: `pretool-skill.ts` exits allow for unregistered names before normalization runs.

## Expected Behavior

Scanner covers the added surfaces with the repo-tree zero-violations test green, and the runtime rule hard-blocks violations on the Bash and Skill surfaces (MCP additions classified inside Bash) while permitting carve-out consumers.

Observable end state: a red-team fixture with a Playwright import in a blueprint or workspace script trips the scanner; a simulated Bash `npx playwright ...` launch, a browser-capability skill invocation, and a browser-shaped `claude mcp add`/`codex mcp add` are each denied with a typed halt naming `connectors/browser-automation` or `browser_packs:` as the replacement; `dev-build-astro`'s documented Playwright install commands and `npm run test:e2e*` entrypoints, `.claude/browser-core/` internals, `bun run browser-core:*` scripts, and the canonical browser-core adapter command all pass untouched; `bun run hooks:verify` is green.

## Scope Of The Leaf

`default-browser-policy.ts` scan scope and patterns, one new shared policy module, one new rule under `.claude/hooks/infrastructure/enforcement/rules/`, the Bash/Skill adapter wiring that makes the rule reachable, red-team fixtures, and `hooks:verify` wiring.

Named surfaces:

- `.claude/hooks/infrastructure/browser-policy.ts` (new) — pure shared policy module: carve-out data, browser-shape classifiers for Bash commands, skill names, and MCP records. No filesystem access.
- `.claude/hooks/infrastructure/default-browser-policy.ts` — candidate gathering (`collectCandidateFiles`) extended to blueprints (`.claude/workspaces/*/blueprints/`), `.claude/workspaces/**/scripts/`, `.claude/scripts/`, `pack.md`, and `.claude/docs/` text files; `scanMcpTools` extended to parse root `.mcp.json` alongside `.claude/mcp-tools.json` as distinct boundary schemas with path-specific errors; imports the shared classifiers.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` (new) — one rule at priority 18, `appliesTo.tools: ['Bash', 'Skill', 'Task']`, registered in `RULE_PRIORITIES` in `engine.ts`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` and `.claude/hooks/types/index.ts` — `NormalizedInvocation.command` field plus a Bash normalization case.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — runs the engine for every Bash invocation before the existing scaffolding decision; mirrors the Task/Skill adapter error split.
- `.claude/hooks/pretool/pretool-skill.ts` — browser-capability prefilter (shared classifier) runs before the unregistered-skill `exitAllow()` exit; unrelated non-framework skills stay allowed.
- `.claude/settings.json` — Bash hook timeout raised from 3 to 8 to match the engine-backed adapters.
- `.claude/hooks/tests/default-browser-policy.test.ts` plus new rule unit test, synthetic-root scanner fixtures, spawned hook-process tests, and red-team/preservation fixtures under `.claude/hooks/tests/`.
- `.claude/docs/browser-default.md` and `.claude/docs/reference-index.md` — updated so verifier scope, MCP files, runtime limits, and the enforcement-engine reach claim match landed behavior.
- `.claude/hooks/checksums.json` — regenerated via `.claude/hooks/scripts/generate-checksums.ts`.

## Non-Goals

- No file-write (Write/Edit payload) inspection — the static scanner owns committed files (operator-locked).
- No legacy-name blocklist — leaf 01 purges the names; enforcement stays engine- and mechanism-level (operator-locked).
- No enforcement of operator manual browsing, operator-visited preview servers, or user-level tools (chrome-cdp, claude-in-chrome) used for non-framework session work (`docs/browser-default.md` carve-outs).
- No changes to browser-core itself, the connector, packs, or schemas.
- No warning-only rollout phase; the rule ships blocking.
- No connector-provenance attestation: a direct call of the canonical browser-core adapter command has the same Bash shape as a connector expansion, so the runtime contract blocks browser engines outside browser-core rather than claiming to prove which prose path generated an identical adapter call.
- No change to the engine's global rule-exception policy (individual rule exceptions remain engine-level warnings).
- No speculative carve-outs: no manifest-declared integration exception field (the integration config schema has no such primitive and no live config needs one), and no predeclared Hyperframes scanner marker or runtime allow entry.

## Deliverables

- New pure shared policy module `.claude/hooks/infrastructure/browser-policy.ts` consumed by both the scanner and the rule.
- Extended `default-browser-policy.ts`: five added candidate surfaces, docs unallowlisted with non-executable-context handling, both MCP JSON registries parsed.
- New enforcement rule `browser-path-policy` (priority 18) plus the Bash lane extension (normalizer case, Bash adapter engine call, timeout alignment) and the Skill adapter prefilter reorder that make it reachable.
- Red-team fixtures, carve-out preservation fixtures, synthetic-root scanner fixtures, rule unit tests, and spawned hook-process reachability tests, all wired into `hooks:verify`.
- Updated `browser-default.md`, `reference-index.md`, and regenerated `checksums.json`.

## Inputs Reviewed

- Parent seed `issues/open/enforce-browser-core.md` with all eight operator-locked decisions.
- Both consultant independent positions, both round-1 rebuttals, and both operator-requested round-2 rebuttals (`planning/claude.md`, `planning/codex.md`).
- `.claude/hooks/infrastructure/default-browser-policy.ts` (full read), `browser-default-chain.ts`, `enforcement/engine.ts`, `enforcement/normalize.ts`, `pretool-bash-astro-init.ts`, `pretool-skill.ts`, `pretool-task.ts`, `.claude/settings.json`, `.claude/hooks/tests/default-browser-policy.test.ts`, `test-hook-runtime-overhead.ts`.
- `.claude/docs/browser-default.md` tier policy and carve-outs; `.claude/docs/llm-context.md` enforcement-lane vocabulary; `.claude/docs/reference-index.md` hook rows.
- Playwright consumer inventory: `.claude/browser-core/` (internal render path), `dev-build-astro` (`libraries/testing-setup.md`, `kit/pattern-playwright.config.template.ts`) — product test tooling routed through `npx playwright install` and `npm run test:e2e*`; `integrations/` are config-only CLIs with no engine need today; Hyperframes is the documented internal-driver exception whose CLI matches no blocked command family.
- MCP registries: `.claude/mcp-tools.json` (framework skill-tool catalogue) and root `.mcp.json` (live `mcpServers` registration surface).

## Findings

- The enforcement engine provides the PreToolUse lane, but reaching it from the requested surfaces requires adapter work the original brief missed: `engine.ts` loads only rules allowlisted in `RULE_PRIORITIES` (every new rule is rule file + engine registration); the Bash matcher routes to a standalone scaffolding hook that never calls `runEnforcement`; and `pretool-skill.ts` exits allow for unregistered skill names before normalization. Both consultants confirmed all three gaps against live code.
- There is no PreToolUse-visible MCP-registration tool in this harness. Committed registration lives in two JSON registries with distinct shapes (`.claude/mcp-tools.json`, root `.mcp.json`); session-time registration is a Bash command (`claude mcp add ...` / `codex mcp add ...`). The MCP runtime surface therefore collapses onto the Bash surface, and the static scanner must cover both registries.
- The adapter error posture is a consistent split across `pretool-task.ts` and `pretool-skill.ts`: pre-enforcement errors (stdin parse, registry, module load) fail open; a rejected `runEnforcement` call fails closed; an exception inside an individual rule is caught by the engine and downgraded to a warning. The Bash adapter must reproduce exactly this boundary.
- Task-lane free-text skill detection (`detectSkillNameFromText`) builds candidates only from the live registry, so post-purge legacy names in arbitrary Task prose resolve to nothing. Task coverage is defense-in-depth (parsed handoffs, registry names), not a provable acceptance surface.
- The scanner has the right shape for extension (pattern list + gatherers + allowlist + negation/fence escapes), but `NEGATION_MARKERS` lacks prohibition language (`forbidden`), so unallowlisting `.claude/docs/` without extending non-executable-context handling would make `browser-default.md` fail on its own Tier 3 examples.
- Before implementation, `dev-build-astro`'s Playwright surfaces evaded the scanner by placement (`kit/`, `libraries/` were ungathered), not by declared exception. The scanner now carries explicit carve-outs for those two authored tooling files. Generated site E2E suites live in product output outside the scanned tree and need no framework carve-out.
- The sanctioned connector dispatch in workspace scripts spawns the adapter through a variable path (`spawnSync(process.execPath, [input.browserCore, ...])`), so it never surfaces as a literal Bash command and needs no carve-out.
- `test-hook-runtime-overhead.ts` neither invokes the Bash pretool hook nor asserts timing, so the timeout change needs its own focused spawned-hook timing/termination regression.
- The existing repo-tree zero-violations test is the acceptance mechanism tying this leaf to leaf 01 (purge landed — dependency barrier satisfied; leaf 01 is at `D-merge`).
- `browser-default-chain.ts` verifies representative flows reach the canonical entrypoint; it complements but does not overlap this leaf.

## Judge Synthesis

Both consultants independently corrected the brief's central assumption ("no new hook plumbing is needed") against the same live surfaces and converged on the same architecture. The debate then narrowed four real deltas, all resolved on evidence:

- **Module name and shape** — Codex's `browser-policy.ts` chosen over Claude's `browser-policy-registry.ts`: the module carries classifiers, not just enumerated data, and the extraction boundary (pure classification and carve-out logic only; gathering and JSON parsing stay in the scanner) was common ground.
- **Task surface** — merged: `Task` stays in `appliesTo.tools` as defense-in-depth (handoff-carried and registry browser skills are visible there), but acceptance criteria and red-team fixtures claim only Bash and Skill, because registry-only text detection cannot prove coverage of post-purge free-text names.
- **Playwright allow breadth** — Codex's narrower boundary chosen: exact documented `npx playwright install` shapes (including `--with-deps`) and `npm run test:e2e*` package-script entrypoints; no blanket direct `npx playwright test` lane.
- **Error posture** — Codex's precise wording chosen after Claude verified it against all three adapters: mirror the existing pre-enforcement-open / enforcement-rejection-closed split; do not claim rule exceptions fail closed.
- **Hyperframes** — Codex's no-speculative-exception posture chosen: no runtime allow entry (mechanism-specific blocks never match `npx hyperframes render|preview`) and no predeclared scanner marker; the enabled docs sweep is the evidence, with a regression case proving the documented exception stays clean.
- **Claude's retained contributions** adopted by both sides: the Bash hook timeout raise (3 → 8), the root `.mcp.json` static-scan gap, and the `pretool-skill.ts` prefilter-gap verification.

Naming-level deltas (priority 15 vs 18, rule ID, module filename) had no behavioral consequence; Codex's picks (`browser-path-policy`, priority 18 — ahead of priority-19 skill canonicality, after the 10–14 lifecycle gates) are adopted for definiteness.

## Decision

Ship the enforcement as: one pure shared policy module (`browser-policy.ts`), the extended scanner over five added text surfaces and both MCP JSON registries, and one registered rule (`browser-path-policy`, priority 18, `appliesTo: Bash/Skill/Task`) made reachable by the smallest adapter changes — a Bash normalization case plus engine call in the existing Bash hook (timeout aligned to 8), and a browser-capability prefilter before the Skill hook's unregistered-name exit. Runtime blocks are mechanism-level command/name families with concrete evidenced carve-outs; acceptance is proven by red-team fixtures, synthetic-root scanner fixtures, and spawned hook-process reachability tests inside `hooks:verify`.

Runtime block families (Bash): Playwright/Puppeteer CLI launches and inline `node`/`bun` engine loads; Chrome-family executable launches carrying `--remote-debugging-port` outside `.claude/browser-core/` paths; browser-shaped `claude mcp add` / `codex mcp add`.
Runtime block families (Skill/Task): browser-capability skill names except `browser-core`, with `chrome-cdp` and `claude-in-chrome` as user-tool carve-outs.
Runtime allow families: documented `npx playwright install` shapes; `npm run test:e2e*` package scripts; `bun run browser-core:*`; the canonical `node .../browser-core/scripts/browser-core.mjs <op>` adapter shape.
Static carve-outs: `.claude/browser-core/**`; `dev-build-astro`'s `kit/pattern-playwright.config.template.ts` and `libraries/testing-setup.md`.

## Detailed Checklist

Workstream A — shared policy module:

- [ ] Create `.claude/hooks/infrastructure/browser-policy.ts`: typed path carve-outs, approved command families (browser-core maintenance scripts, adapter shape, Playwright install shapes, `npm run test:e2e*`), user-level Skill carve-outs (`chrome-cdp`, `claude-in-chrome`), and pure classifiers for Bash commands, skill names, and browser-shaped MCP records (lifted from `scanMcpTools`). No filesystem access.
- [ ] Refactor `default-browser-policy.ts` to import the shared classifiers; behavior-identical before extension (existing tests stay green).

Workstream B — scanner extension:

- [ ] Extend `collectCandidateFiles`: blueprints (`.claude/workspaces/*/blueprints/`), `.claude/workspaces/**/scripts/`, `.claude/scripts/`, browser-pack `pack.md`, and `.claude/docs/` text files.
- [ ] Remove `.claude/docs/` from `ALLOWLIST_PREFIXES`; extend negation handling into non-executable-context handling that recognizes prohibition language (`forbidden`, `treat ... as forbidden`) while keeping `historical`/`deprecated` fence escapes; validate the marker set against a full docs sweep before finalizing.
- [ ] Extend `scanMcpTools` to parse root `.mcp.json` alongside `.claude/mcp-tools.json` as distinct boundary schemas, reporting the source path in parse failures and violations.
- [ ] Add exact static carve-outs: `.claude/browser-core/**`, `dev-build-astro`'s `kit/pattern-playwright.config.template.ts` and `libraries/testing-setup.md`.

Workstream C — rule and adapter wiring:

- [ ] Add `NormalizedInvocation.command` to `.claude/hooks/types/index.ts` and a Bash case to `normalizeInvocation` populating it.
- [ ] Author `enforcement/rules/browser-path-policy.ts` (`appliesTo.tools: ['Bash', 'Skill', 'Task']`), pure and total over normalized fields; typed halt code naming `connectors/browser-automation` / `browser_packs:` as the replacement; register `browser-path-policy: 18` in `RULE_PRIORITIES` in `engine.ts`.
- [ ] Wire `pretool-bash-astro-init.ts`: run the engine for every Bash invocation before the existing scaffolding decision; preserve scaffolding outcomes unchanged; mirror the adapter error split (pre-enforcement fail open, rejected `runEnforcement` fail closed); leave the engine's rule-exception warning policy untouched.
- [ ] Reorder `pretool-skill.ts`: browser-capability prefilter (shared classifier) runs before the unregistered-skill `exitAllow()`; unrelated non-framework skills stay allowed.
- [ ] Raise the Bash hook timeout from 3 to 8 in `.claude/settings.json` (no new hook entries).

Workstream D — proof and regression:

- [ ] Synthetic-root scanner fixtures proving candidate discovery on every newly gathered directory (not `forceScanPaths`-only, which bypasses gathering).
- [ ] Static positive/negative fixtures: blueprint Playwright import, workspace-script puppeteer require, unfenced docs example, `pack.md` bypass, browser-shaped records in both MCP JSON shapes; negative: docs prohibition prose, both dev-build-astro carve-out files, browser-core internals, the Hyperframes doc section staying clean.
- [ ] Rule unit tests, branch-complete over every Bash and Skill/Task block/allow family, asserting the typed halt code and canonical replacement text.
- [ ] Spawned hook-process tests proving the Bash and Skill adapters actually reach the rule, including a regression case for the existing Astro scaffolding block and a focused Bash-hook timing/termination regression for the timeout change.
- [ ] Red-team runtime fixtures (blocked): `npx playwright codegen`-style launch, Puppeteer inline load, direct Chrome debugging launch, browser-capability Skill invocation, browser-shaped `claude mcp add` and `codex mcp add`.
- [ ] Preservation runtime fixtures (allowed): every `bun run browser-core:*` script, the canonical adapter command, documented Playwright install shapes, `npm run test:e2e*`, `chrome-cdp`/`claude-in-chrome` skill names, a non-browser skill, a non-browser `mcp add`.
- [ ] Wire all new tests into `hooks:selftest`/`hooks:verify` in `package.json`.

Workstream E — docs and integrity:

- [ ] Update `.claude/docs/browser-default.md`: verifier scope (docs now scanned), both MCP files, runtime enforcement limits, and carve-outs match landed behavior.
- [ ] Update `.claude/docs/reference-index.md` if the Bash wiring changes the enforcement-engine reach claim or adds contract-bearing modules/rules/tests.
- [ ] Regenerate `checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after all hook and test edits.

Verification and preservation:

- [ ] `bun run hooks:typecheck`; focused scanner/rule/adapter tests; `bun run hooks:verify` end to end; repo-tree zero-violations test green over the extended scope (leaf 01 landed — dependency barrier satisfied).
- [ ] Preservation: fifteen existing enforcement rules unchanged in `test-rule-pipeline-order.ts` and `hooks:parity`; `browser-default-chain.ts` untouched; `pretool-bash-astro-init.ts` scaffolding block still fires; existing scanner patterns still catch their original cases; `dev-build-astro` skill flows unbroken.

## Acceptance Criteria

Red-team fixture violations are caught by the extended scanner and hard-blocked on the Bash and Skill runtime surfaces (browser MCP additions blocked as Bash commands), carve-out consumers pass, and `bun run hooks:verify` passes end to end.

Expanded:

- Every scanner red-team fixture is caught: blueprint, workspace script, `.claude/scripts/`, docs-without-non-executable-context, `pack.md`, and browser-shaped records in both `.claude/mcp-tools.json` and `.mcp.json` shapes.
- Every runtime red-team fixture is blocked on Bash and Skill: engine launch commands, browser-capability skill invocation, browser-shaped `claude mcp add`/`codex mcp add` — each with a typed halt naming the canonical replacement. Task-lane blocking of handoff-carried/registry browser skills is verified as defense-in-depth but is not an acceptance claim for free-text or retired names.
- Spawned hook-process tests prove adapter-to-rule reachability on Bash and Skill; rule-unit tests alone do not satisfy this criterion.
- Every carve-out fixture passes: dev-build-astro tooling files, browser-core internals, `bun run browser-core:*`, the canonical adapter command, Playwright install shapes, `npm run test:e2e*`, user-tool skill names, non-browser skills and MCP adds.
- The repo-tree zero-violations test passes over the extended scope, including the newly scanned `.claude/docs/` (Hyperframes section clean without a dedicated marker).
- No regression in the existing enforcement rule suite, scanner tests, or the Astro scaffolding block.

## Constraints And Exclusions

Framework-work boundary only per browser-default.md; no file-write inspection; no legacy-name blocklist maintenance; Playwright allowed only for the carve-out consumers via the documented install and package-script shapes.

Inherited operator-locked decisions binding this leaf: hard block (no warn-first cycle); the three operator-named runtime surfaces realized as Bash + Skill with MCP registration classified inside Bash (no distinct MCP tool surface exists in this harness); red-team fixture proof bar inside `hooks:verify`; enforcement lands as scanner extension + one rule (plus the minimal adapter wiring that makes that rule reachable), never per-file annotations; dependency barrier — leaf 01's purge has landed (`D-merge`).

Bounded-classifier honesty: `Done Means` is read against the enumerated red-team contract. A PreToolUse classifier deterministically catches the specified command families; it does not prove every arbitrary or obfuscated shell program browser-free, and broader shell mediation is outside this leaf.

## Done Means

Framework browser work outside browser-core is impossible to commit unnoticed and impossible to execute live through the enumerated command and skill families: the scanner catches drift at test time, the rule blocks it at tool time, and the legitimate Playwright consumers keep working.

## Grounding Anchors

- `.claude/hooks/infrastructure/default-browser-policy.ts` — the live scanner architecture this leaf extends (patterns, gatherers, allowlists, negation/fence escapes, `scanMcpTools`).
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `RULE_PRIORITIES` allowlist and rule-exception warning policy.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — normalization lane with Bash command capture in `NormalizedInvocation.command`; Task free-text detection remains registry-only.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — the Bash adapter runs engine enforcement before its existing scaffolding decision and emits formatted browser-policy blocks.
- `.claude/hooks/pretool/pretool-skill.ts` — the Skill adapter classifies browser-capability names before the unregistered-name allow path and emits formatted engine blocks; its adapter error split remains intact.
- `.claude/hooks/pretool/pretool-task.ts` — the Task adapter confirming the shared error-split convention.
- `.claude/settings.json` — PreToolUse matcher wiring with the engine-backed Bash hook timeout set to 8 seconds.
- `.claude/hooks/infrastructure/browser-default-chain.ts` — the complementary chain verifier whose scope this leaf must not duplicate.
- `.claude/hooks/tests/default-browser-policy.test.ts` — the zero-violations acceptance mechanism.
- `.claude/hooks/tests/test-hook-runtime-overhead.ts` — inspected and found not to cover the Bash hook; motivates the focused timing regression.
- `.claude/docs/browser-default.md` — tier policy, carve-outs, Hyperframes exception, enforcement boundary.
- `.claude/docs/llm-context.md` — vocabulary for the PreToolUse enforcement lane.
- `.claude/docs/reference-index.md` — lookup surface for browser and hook rows; carries the enforcement-reach claim to correct.
- `.claude/skills/dev-build-astro/libraries/testing-setup.md` and `kit/pattern-playwright.config.template.ts` — evidence for the Playwright product-test-tooling carve-outs and command shapes.
- `.claude/browser-core/README.md` and `package.json` — browser-core's internal engine use and `bun run browser-core:*` script surface.
- `.claude/mcp-tools.json` and `.mcp.json` — the two committed MCP registries with distinct shapes.
- `integrations/_internal/types.ts` and `integrations/_internal/config.ts` — evidence that no manifest-declared browser-policy carve-out primitive exists.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `docs/browser-default.md` declares raw engine code outside `browser-core/` forbidden (Tier 3), but before implementation `dev-build-astro` legitimately authored Playwright into deliverables while evading the scanner only by directory placement (`kit/`, `libraries/` were ungathered), an accidental and undeclared exception. Resolved/current: `default-browser-policy.ts` explicitly allowlists the two evidenced `dev-build-astro` tooling files while scanning the newly covered framework surfaces.
- The original brief's Findings stated the new rule "slots into an existing registration pattern; no new hook plumbing is needed", but the pre-implementation live lane disagreed on two points: `engine.ts` loaded only rules allowlisted in `RULE_PRIORITIES` (`ALLOWED_RULE_IDS`), so every new rule required an engine edit; and the `Bash` matcher in `.claude/settings.json` routed to `pretool-bash-astro-init.ts`, which did not call `runEnforcement`, while `normalizeInvocation` had no Bash case (Claude planning grounding pass, 2026-07-09). Resolved/current: `browser-path-policy` is registered at priority 18, Bash normalization captures the command, and the Bash adapter runs the engine before scaffolding.
- Fork 3 resolved against the pre-implementation live surfaces: no PreToolUse-visible MCP-registration tool exists; session-time registration surfaces as a Bash command (`claude mcp add ...`), and root `.mcp.json` was read by neither `scanMcpTools` nor any other hook (Claude planning grounding pass, 2026-07-09). Resolved/current: `default-browser-policy.ts` parses root `.mcp.json` separately from `.claude/mcp-tools.json` and classifies both through the shared MCP policy.
- The Skill runtime surface was narrower than the original brief implied: `pretool-skill.ts` returned `exitAllow()` for any skill name absent from the framework registry *before* normalization, and `detectSkillNameFromText` in `normalize.ts` detects registry names only, so non-registry browser-shaped skill invocations could not reach the enforcement engine without an adapter change. The same file's error posture is split: pre-enforcement errors fail open and enforcement errors fail closed (Claude rebuttal grounding pass, 2026-07-09). Resolved/current: the shared browser classifier now runs before the non-framework allow path, while carve-outs and unrelated names still bypass the engine.
- The consultant positions treated `test-hook-runtime-overhead.ts` as a guard for the proposed Bash timeout change, but the live test neither invoked the Bash pretool hook nor asserted elapsed time or timeout behavior (Codex round-2 grounding pass, 2026-07-09). Resolved/current: `test-browser-path-policy-hooks.ts` spawns the Bash hook, asserts the configured 8-second timeout, and proves normal termination with functional rule evidence.
- `.claude/docs/reference-index.md` stated the enforcement engine ran rules "across all tool types", but pre-implementation wiring reached Task/Agent, Skill, and Write/Edit only (Codex planning grounding pass, 2026-07-09). Resolved/current: the index names the actual adapter reach, including Bash entering the engine for browser-path policy before scaffolding.
- The brief's original "manifest-declared integration needs" carve-out named a primitive that does not exist: the integration config schema (`integrations/_internal/types.ts`) admits no browser-policy field and no live config declares one. The synthesized brief drops it (Codex planning grounding pass, 2026-07-09).

## Addendum Log

- 2026-07-09: Materialized from parent seed `issues/open/enforce-browser-core.md` after the planning grill pass locked eight operator decisions in session "clean-up-browser".
- 2026-07-09: Planning synthesis — merged both independent positions, both round-1 rebuttals, and both operator-requested round-2 rebuttals into this brief; all forks resolved on evidence; awaiting operator approval to begin implementation planning.
