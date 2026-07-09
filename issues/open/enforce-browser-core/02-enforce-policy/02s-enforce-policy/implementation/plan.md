# Implementation Brief

Parent seed: `issues/open/enforce-browser-core.md`
Issue root: `issues/open/enforce-browser-core/02-enforce-policy/02s-enforce-policy/`

## Inherited Intent Snapshot

- **Requested change**: Extend static scanning to the uncovered surfaces and add one runtime PreToolUse rule so framework browser work outside browser-core is deterministically blocked.
- **Execution outcome sought**: Committed drift caught by the extended scanner; live violations on the Bash and Skill surfaces hard-blocked with a typed halt naming `connectors/browser-automation` / `browser_packs:` as the replacement; legitimate Playwright consumers untouched; `bun run hooks:verify` green end to end.
- **Why this implementation matters now**: Enforcement today is static/test-time only with blind spots, and nothing stops a live agent from bash-launching Playwright, invoking a browser-shaped skill, or registering a browser MCP.
- **Constraints and exclusions**: One shared pure module, the extended scanner, one rule (`browser-path-policy`, priority 18), and the minimal adapter wiring that makes the rule reachable. No per-file annotations, no legacy-name blocklist, no warn-first cycle, no changes to the fifteen existing rules. All eight operator-locked planning decisions bind.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Operator approval of this implementation synthesis (I-synth -> I-ready).

## Implementation Scope

The five-stage merged execution order below, over exactly the surfaces named in the planning brief's `## Scope Of The Leaf`: `browser-policy.ts` (new), `default-browser-policy.ts`, `enforcement/rules/browser-path-policy.ts` (new), `engine.ts` (`RULE_PRIORITIES` registration only), `types/index.ts` + `normalize.ts` (Bash case), `pretool-bash-astro-init.ts`, `pretool-skill.ts`, `.claude/settings.json` (Bash timeout 3 -> 8), tests under `.claude/hooks/tests/`, `browser-default.md`, `reference-index.md`, `package.json` (`hooks:selftest` chain), `checksums.json`.

One scope addition established during the implementation rebuttal round: the wired adapters must emit the engine's formatted block output on the block path, because today both engine-backed adapters block silently and the typed-halt acceptance criterion is otherwise unsatisfiable (see `## Doc/Code Tensions`). This lands as `exitBlock(formatResult(result))` in the new Bash wiring and in `pretool-skill.ts`'s existing `!result.allowed` branch.

## Non-Goals

- Everything in the planning brief's `## Non-Goals` (no file-write inspection, no legacy-name blocklist, no user-tool enforcement, no browser-core/connector/pack changes, no warn-first rollout, no provenance attestation, no engine exception-policy change, no speculative carve-outs).
- No change to the fifteen existing rules — including their early returns and priority order. The 10–14 lifecycle gates outrank priority 18 by design (user-authority precedence); this leaf does not scope, reorder, or special-case them.
- No repair of `pretool-task.ts`'s silent block exit. The Task lane is defense-in-depth, not an acceptance surface; its bare `exitBlock()` stays as-is and is recorded as a known residual.
- No adapter-level classifier pre-check fallback ahead of the engine call. Measure the landed path; escalate only on proven unacceptable overhead.
- No elapsed-time micro-benchmark in the test suite.

## Deliverables

- `.claude/hooks/infrastructure/browser-policy.ts` — pure shared policy core: typed carve-out data, discriminated decision result (unrelated / allowed / blocked with stable code, violation kind, canonical replacement), classifiers for Bash commands, skill names, and MCP records. Anchored whole-command allow matching; full-command block scanning. No filesystem access.
- Extended `default-browser-policy.ts`: five added gatherers, `.claude/docs/` un-allowlisted with tuned non-executable-context markers, both MCP registries parsed through separate schema-specific boundary functions normalized into one record.
- `enforcement/rules/browser-path-policy.ts` registered at priority 18, plus `NormalizedInvocation.command` and the Bash normalization case.
- Rewired `pretool-bash-astro-init.ts` (engine before scaffolding, three-lane error split, formatted block output) and reordered `pretool-skill.ts` (classification-complete prefilter, formatted block output); Bash timeout 8 in `.claude/settings.json`.
- Full proof set: classifier tests with compound-command matrix, synthetic-root scanner discovery tests, branch-complete rule unit tests, spawned Bash/Skill hook-process tests, Astro scaffolding regression, termination-bound timing regression — all wired into `hooks:selftest`.
- Updated `browser-default.md` + `reference-index.md`; `checksums.json` regenerated once, last.

## Complexity Posture

Lowest-net-complexity resolution held by both consultants: all orchestration stays in the existing scanner, engine, and adapters; the single new module owns only the pure decision vocabulary and classifiers. Duplicating the regexes in scanner and rule was rejected by both sides as two drift-prone policy sources. No new hook entries, no policy registry file, no manifest exception schema, no shell parser.

## Risks

1. **Critical — allow-by-substring bypass.** If an approved family matches as a prefix, `npm run test:e2e && npx playwright codegen` escapes. Control: anchored whole-command allow matching, then full-command block scanning, plus the explicit `&&`/`;`/pipe suffix test matrix — a Stage 1 contract, proven before any adapter is wired.
2. **High — rule present but unreachable.** `engine.ts` silently drops rules absent from `RULE_PRIORITIES`; Bash today never calls `runEnforcement`; unregistered Skill names exit before normalization. Control: spawned hook-process tests on both adapters; rule-unit tests alone do not satisfy acceptance.
3. **High — silent block defeats the typed-halt criterion.** Both live engine adapters call bare `exitBlock()`; `formatResult` is never invoked. Control: the explicit message-emission checklist item plus spawned-test assertions on stderr halt text.
4. **High — Skill prefilter regresses user tools.** If carve-out names (`chrome-cdp`, `claude-in-chrome`) or non-browser unregistered names enter the engine, the 10–14 lifecycle gates run on invocations they never saw before; a pending framework checkpoint could block a user's session tool. Control: classification-complete prefilter (only classifier-*blocked* names enter the engine) plus a spawned carve-outs-never-enter-engine fixture.
5. **Medium — docs un-allowlisting false positives/negatives.** `browser-default.md` names engine code in prohibition prose; `NEGATION_MARKERS` lacks `forbidden`. Control: live-tree marker-tuning sweep before locking markers, plus a negative fixture proving a docs violation *without* prohibition context is still caught.
6. **Medium — halt-message preemption in dirty state.** In a session with an active lifecycle gate, priorities 10–14 legitimately preempt the browser halt on the Skill lane. This is correct behavior, not a defect: run the browser-halt-text fixture in neutral hook state, and add a separate regression proving an active lifecycle gate still wins. Never resolve a fixture failure by scoping the existing gates.
7. **Medium — checksum/parity drift mid-implementation.** `checksums.json` pins engine, rules, and normalize. Control: intermediate checkpoints use `hooks:typecheck` + focused tests only; `checksums.json` is regenerated exactly once after the final hook/test edit, then `hooks:parity` and `hooks:verify` run.
8. **Low — per-invocation engine cost on the hottest hook.** `loadRules` re-enumerates the rules directory per call, but module re-execution happens only under `TAMDOMA_DEV_MODE === 'true'`; normal `require` hits the module cache (verified live, `engine.ts` `loadRules`). The lazy `require('../infrastructure/enforcement')` inside the try (matching `pretool-skill.ts`) avoids load cost for parse failures; the timeout raise to 8 is margin. No speculative fallback is pre-authorized.

## Ordered Execution Structure

**Stage 1 — pure policy core (Workstream A).** Create `browser-policy.ts`: carve-out data, discriminated decision result, classifiers with anchored whole-command allows (canonical `node .../browser-core/scripts/browser-core.mjs <op>` adapter shape, `bun run browser-core:*`, documented `npx playwright install [--with-deps]` shapes, `npm run test:e2e*`) followed by full-command block scanning (Playwright/Puppeteer CLI and inline engine loads, Chrome-family `--remote-debugging-port` outside browser-core paths, browser-shaped `claude mcp add`/`codex mcp add`). Refactor `default-browser-policy.ts` to import the shared classifiers behavior-identically. Write the classifier tests now, including the compound-command negative matrix (`&&`, `;`, pipe suffixes after every approved family). Checkpoint: existing scanner tests + new classifier tests + `hooks:typecheck` green.

**Stage 2 — scanner extension (Workstream B).** Extend `collectCandidateFiles` with the five surfaces (blueprints, `.claude/workspaces/**/scripts/`, `.claude/scripts/`, `pack.md`, `.claude/docs/` text files) using the existing gatherer pattern. Run the extended scanner over the live tree *before* locking the non-executable-context markers; tune prohibition-language markers (`forbidden`, `treat ... as forbidden`) against real docs prose, keep `historical`/`deprecated` fence escapes, then remove `.claude/docs/` from `ALLOWLIST_PREFIXES`. Extend `scanMcpTools` with separate boundary parsers for `.claude/mcp-tools.json` (`tools`) and root `.mcp.json` (`mcpServers`), path-specific failures, one normalized record into the shared classifier — `loadToolRegistry` in `validate-tool-budget.ts` is unsuitable (single file, silent empty-registry fallback; verified live). Add exact static carve-outs (`.claude/browser-core/**`, dev-build-astro's two tooling files), synthetic-root gathering fixtures (not `forceScanPaths`-only), and static positive/negative fixtures with all payloads under `.claude/hooks/tests/fixtures/` — never inline in `.ts` test files, because `gatherHookTypescript` sweeps all hook TypeScript. Checkpoint: repo-tree zero-violations test green over the extended scope.

**Stage 3 — rule without adapters (Workstream C, part 1).** Add `command: string | null` to `NormalizedInvocation` plus the Bash case in `normalizeInvocation` (default arm already preserves `raw`; the case is additive). Author `browser-path-policy.ts` (`appliesTo.tools: ['Bash', 'Skill', 'Task']`, pure and total over normalized fields, standard `RuleResult` blocks via `pushBlock` with stable code and canonical replacement text). Register `'browser-path-policy': 18` in `RULE_PRIORITIES`. Write branch-complete rule unit tests driving the rule directly. Update `test-rule-pipeline-order.ts` so 18 precedes 19 with the fifteen existing rules' order unchanged. Checkpoint: rule unit tests green; nothing can block live yet.

**Stage 4 — adapter wiring + spawned proofs (Workstream C part 2 + Workstream D).** Restructure `pretool-bash-astro-init.ts`: lazy-require the enforcement module inside the try; run the engine for every Bash invocation before the scaffolding decision; three-lane error split (pre-enforcement fail open, rejected `runEnforcement` fail closed, rule exceptions remain engine warnings); on `!result.allowed`, exit with `exitBlock(formatResult(result))`; scaffolding outcomes unchanged. Reorder `pretool-skill.ts` with the classification-complete prefilter — only names the shared classifier marks blocked enter the engine; carve-outs (`chrome-cdp`, `claude-in-chrome`) and non-browser unregistered names keep today's early `exitAllow()` — and add `formatResult(result)` to its existing block branch. Raise the Bash timeout to 8 in `.claude/settings.json`. Land the spawned hook-process tests in the same stage, run in neutral hook state: red-team blocks asserting exit status plus the stable block code and replacement text on stderr; preservation allows (every `bun run browser-core:*` script, the canonical adapter command, install shapes, `npm run test:e2e*`, user-tool skill names, a non-browser skill, a non-browser `mcp add`); the carve-outs-never-enter-engine proof; a lifecycle-gate-precedence regression (an active gate still wins over the browser rule); the Astro scaffolding regression; and the termination regression bounded by the configured timeout, asserting normal exit + functional rule evidence + a config assertion that the Bash matcher timeout is 8. Checkpoint: all spawned tests green.

**Stage 5 — docs, integrity, end-to-end (Workstream E).** Update `browser-default.md` (verifier scope now includes docs, both MCP files, runtime limits, carve-outs) and `reference-index.md` (correct the engine row — rules load only via `RULE_PRIORITIES` — and the "across all tool types" reach claim). Append all new tests to the `hooks:selftest` chain in `package.json`. Regenerate `checksums.json` once via `bun .claude/hooks/scripts/generate-checksums.ts` after the final hook/test edit. Run `bun run hooks:typecheck`, `bun run hooks:parity`, and `bun run hooks:verify` end to end.

## Review Addendum

Pending; populated by check-issue.

## Regression Checklist

- [ ] Fifteen existing enforcement rules byte-identical: `test-rule-pipeline-order.ts` (order unchanged, 18 inserted before 19) and `hooks:parity` green.
- [ ] Lifecycle gates 10–14 untouched — no scoping of their early returns, no priority changes; gate-precedence regression proves an active gate still wins.
- [ ] `pretool-bash-astro-init.ts` scaffolding block still fires on its original inputs (spawned regression).
- [ ] Unregistered non-browser skills and the `chrome-cdp`/`claude-in-chrome` carve-outs still exit allow without entering the engine (spawned proof).
- [ ] Existing scanner patterns still catch their original cases; `default-browser-policy.test.ts` green before and after extension.
- [ ] `browser-default-chain.ts` untouched; `dev-build-astro` skill flows unbroken (install shapes and `npm run test:e2e*` allowed).
- [ ] Docs sweep: Hyperframes section of `browser-default.md` clean without a dedicated marker; a docs violation without prohibition context still caught (negative fixture).
- [ ] No new hook entries in `.claude/settings.json`; only the Bash matcher timeout value changes.
- [ ] Repo-tree zero-violations test green over the extended scope (leaf 01 landed; dependency barrier satisfied).

## Rollout Notes

Rule ships blocking (no warn-first cycle) per operator-locked decision. Stages 1–3 cannot block live tool calls; the first live-blocking change is Stage 4, which lands only after the static families are proven against the real committed tree (Stage 2) and the rule is branch-complete under unit test (Stage 3). If Stage 2's docs sweep surfaces marker-tuning ambiguity that cannot be resolved against evidence, that is the one anticipated escalation point.

## Done Means

Framework browser work outside browser-core is impossible to commit unnoticed and impossible to execute live through the enumerated command and skill families: the scanner catches drift at test time, the rule blocks it at tool time with a typed halt naming the canonical replacement, and the legitimate Playwright consumers keep working.

## Grounding Anchors

- `.claude/docs/reference-index.md` - implementation lookup surface for the browser-policy scanner and enforcement engine.
- `.claude/hooks/infrastructure/enforcement/engine.ts` - `RULE_PRIORITIES` allowlist, `loadRules` dev-mode-only cache busting, `getApplicableRules`, `formatResult`.
- `.claude/hooks/infrastructure/default-browser-policy.ts` - gatherers, `ALLOWLIST_PREFIXES`, `NEGATION_MARKERS`, `scanMcpTools`, `forceScanPaths` convention.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` and `.claude/hooks/types/index.ts` - no Bash case / no `command` field today.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts`, `pretool-skill.ts`, `pretool-task.ts` - adapter error-split convention; bare `exitBlock()` block paths.
- `.claude/hooks/infrastructure/hook-logger.ts` - `exitBlock(message?)` prints only when a message is passed.
- `.claude/hooks/validation/validate-tool-budget.ts` - `loadToolRegistry` unsuitability evidence.
- `.claude/settings.json` - Bash matcher timeout 3 vs engine-backed hooks at 8.
- `.claude/hooks/tests/default-browser-policy.test.ts`, `test-hook-runtime-overhead.ts`, `test-rule-pipeline-order.ts` - proof-surface conventions and gaps.
- `package.json` - `hooks:selftest` chain and `hooks:verify` composition.
- `.claude/docs/browser-default.md`, `.claude/skills/dev-build-astro/libraries/testing-setup.md`, `kit/pattern-playwright.config.template.ts` - carve-out command shapes.
- `.claude/mcp-tools.json` and `.mcp.json` - the two distinct registry schemas.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` says `enforcement/engine.ts` loads every rule from `rules/`, but the live loader accepts only IDs present in `RULE_PRIORITIES`; implementation must register `browser-path-policy` there and update the index wording so an unregistered rule cannot be mistaken for active enforcement (Codex implementation grounding pass, 2026-07-09).
- The planning brief's acceptance criteria require blocked invocations to emit "a typed halt naming the canonical replacement", but both live engine-backed adapters block silently: `pretool-task.ts` and `pretool-skill.ts` call bare `exitBlock()` on `!result.allowed`, `exitBlock(message?)` in `hook-logger.ts` prints only when a message is passed, and the engine's `formatResult` is exported but invoked by no adapter. Satisfying the acceptance wording requires the wired adapters (Bash, Skill) to emit the engine's formatted block output on the block path (Claude implementation rebuttal grounding pass, 2026-07-09). Resolved into Stage 4; `pretool-task.ts` stays as-is per the Task-lane defense-in-depth scope and is a known residual.
- Claude's independent position described `loadRules`' per-invocation `require` sweep as re-executing rule modules; live code busts the require cache only under `TAMDOMA_DEV_MODE === 'true'`, so normal invocations hit the module cache and the lazy enforcement import is a parse-failure/exit-path optimization, not the per-command performance fix (Codex implementation rebuttal, confirmed against `engine.ts` `loadRules` at synthesis, 2026-07-09).

## Addendum Log

- 2026-07-09: Scaffold created at series materialization; awaiting planning synthesis.
- 2026-07-09: Doc/Code tension recorded during Claude's implementation rebuttal pass (silent-block adapter exit vs typed-halt acceptance wording).
- 2026-07-09: Implementation synthesis — merged both independent positions and both rebuttal addendums into this execution brief; all forks resolved on evidence; leaf advanced to I-synth; awaiting operator approval to make the issue execution-ready.
