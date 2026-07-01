# Position

Codex recommends a full behavior-preserving polish pass for `.claude/hooks/infrastructure/**`, but only after the implementation plan turns the brief's "hot path" question into an explicit execution map. The live hook settings launch fresh Bun processes for every relevant hook event: Write/Edit route through `.claude/hooks/index.ts`, Task/Agent route through `.claude/hooks/pretool/pretool-task.ts`, Skill routes through `.claude/hooks/pretool/pretool-skill.ts`, and the Task/Agent/Skill path dynamically loads the shared enforcement package (`.claude/settings.json`, `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts`). That means "hot" includes both request-time rule logic and module-load cost for infrastructure modules imported by those hook entrypoints, while CLI-only utilities and documentation-only helpers should be treated as cold unless a live import proves otherwise.

The scope is large enough to justify execution structure: the live folder contains 56 TypeScript files and 12,789 lines, with the largest modules being `hook-state.ts` (1,535 lines), `handoff-resolver.ts` (784), `pack-manifest-shared.ts` (591), `pack-registry.ts` (530), `skill-registry.ts` (457), `phase-contracts-coverage.ts` (433), `shared-promotion.ts` (431), and `phase-actor.ts` / `blueprint-resolution.ts` (410 each) (`.claude/hooks/infrastructure/`). The implementation plan should group work by runtime responsibility, not alphabetically: enforcement lane, state/gates, registry/resolution, paths/security/frontmatter, git helpers, pack/browser helpers, and cold CLIs.

The biggest planning correction is to make parity the first-class deliverable rather than a final audit. Many live surfaces intentionally violate the new quality standard because the behavior is already part of the framework contract: the enforcement engine loads rule modules through `mod.default || mod`, fails fast on blocks, collects `updatedInput`, and logs-and-continues on rule load or rule execution errors (`.claude/hooks/infrastructure/enforcement/engine.ts`). Those are observable behaviors, not cleanup invitations. Likewise, `library-injection.ts` owns `BEGIN INJECTED LIBRARIES`, `library-injection-missing`, `library-injected`, and the `updatedInput.prompt` mutation that the PreToolUse hook emits back to Claude Code (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `.claude/hooks/pretool/pretool-task.ts`). These tokens and object shapes should be frozen before any edits.

`normalize.ts` should receive the narrowest treatment. The framework docs state that Agent is normalized to the internal Task enforcement lane, and the live normalizer performs exactly that canonicalization before all enforcement rules consume `NormalizedInvocation` (`.claude/workflow/orchestrator.md`, `.claude/hooks/infrastructure/enforcement/normalize.ts`). The implementation plan should allow local type/import/comment cleanup in that file only when `test-normalize-agent-canonicalization.ts` and the canonical prose remain unchanged; any semantic change to Agent/Task detection is a separate cross-surface issue.

The right restructuring posture is selective. Splitting `hook-state.ts` is tempting because it mixes persistence, cache TTLs, pending-log reads, spawn gates, checkpoint gates, halt gates, parallel overrides, and phase advancement in one file (`.claude/hooks/infrastructure/hook-state.ts`). It is also the riskiest move because external tests and workflow scripts import many of its exports directly, and several functions rely on module-level cache state, lock files, state paths, and dynamic `require` timing (`.claude/hooks/tests/`, `.claude/workflow/scripts/`). If implementation splits it, keep `hook-state.ts` as the facade, preserve every exported name and the module path, move one responsibility group at a time, and run the scoped gates after each split. If that churn is high, refactor within the file and record the split as deferred.

# Recommended Direction

Use a four-stage implementation plan.

1. Inventory and freeze:
   - Record the exact 56-file list, line counts, exported symbols, and external importers before editing.
   - Build a hot/cold matrix from `.claude/settings.json`, `pretool-task.ts`, `pretool-skill.ts`, `index.ts`, and package scripts.
   - Freeze emitted codes, matched substrings, rule IDs, `hookSpecificOutput`, `updatedInput`, JSON fields, default-rule-loading behavior, and exported names imported outside `.claude/hooks/infrastructure/`.

2. Low-risk type and structure pass:
   - Remove in-scope `any` and broad casts where a local interface or existing contract type can represent the real state.
   - Replace duplicated helpers only when both copies are inside the leaf or when a new in-leaf helper keeps external imports stable.
   - Keep default exports for enforcement rules unless the implementation plan explicitly performs an atomic engine-plus-all-rules conversion and proves no loader or test regression.

3. Oversized-module work:
   - Treat `hook-state.ts`, `handoff-resolver.ts`, `pack-registry.ts`, `skill-registry.ts`, `phase-contracts-coverage.ts`, and `shared-promotion.ts` as separate checkpoints.
   - Prefer internal function extraction or in-folder helper files with facade exports over public API churn.
   - For every proposed split, name the old module path, new private file path, preserved exports, and the gate that proves import parity.

4. Verification and performance:
   - Establish baseline gates before edits: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run hooks:selftest`, `bun run hooks:parity`, and `bun run framework:verify` (`package.json`).
   - Benchmark per-event hot paths with throwaway harnesses that model one hook invocation, not only tight loops.
   - Record one parity note per changed file and one benchmark row per touched hot-path module in `implementation/plan.md`.

# Risks

- Behavior-change-by-cleanup is the main risk. The quality standard bans broad fallback patterns, but the live infrastructure currently contains recover/reset behaviors, logged-and-continued enforcement failures, `return null` lookup semantics, and default-export rule loading; changing those would alter hook decisions rather than polish code (`.claude/docs/quality-standards.md`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/hook-state.ts`).
- Export churn can break code outside the leaf. Workflow scripts, hook tests, hook validation modules, and skills import `paths`, `hook-state`, `skill-registry`, `phase-actor`, `git-*`, `frontmatter-utils`, and pack helpers directly (`.claude/hooks/tests/`, `.claude/workflow/scripts/`, `.claude/skills/`).
- Benchmark design can mislead. Because settings execute hook commands as fresh Bun processes, cross-event module caches are not useful; meaningful measurements need module-load and one-event execution cost (`.claude/settings.json`).
- Test edits are out of scope for this leaf. If an improvement requires changing `.claude/hooks/tests/**`, the change should be deferred to the sibling hooks-tests leaf rather than smuggled into implementation.
- Documentation updates should be sparse. The reference index should change only if a file's purpose materially changes; most internal polish does not justify doc churn (`.claude/docs/reference-index.md`).

# Simpler Alternative

A smaller acceptable path is an "API-preserving hygiene pass": remove local `any`, tighten casts around `NormalizedInvocation` and handoff shapes, hoist safe constants, trim stale comments, and leave all large-file splits for deferred findings. This path is lower risk and likely enough to improve the worst Part I violations, but it does not fully satisfy the brief's uniform-depth intent for the largest modules and would leave `hook-state.ts` and `handoff-resolver.ts` structurally heavy.

Codex prefers the full pass with staged checkpoints, while allowing the simpler variant as the stop point if export-freeze or benchmark evidence shows a split would create more churn than clarity.

# Checklist

- [ ] Derive the hot/cold classification from `.claude/settings.json`, `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts`, and `package.json`.
- [ ] Generate and store the 56-file inventory, line counts, export list, and external importer list in `implementation/plan.md`.
- [ ] Freeze the enforcement contract: `RULE_PRIORITIES`, rule IDs, default-rule loading, block/warn/notice output format, `updatedInput`, library-injection markers, and Task/Agent normalization.
- [ ] Treat `normalize.ts` as a coordinated-contract file; preserve Agent-to-Task semantics unless docs and tests move in the same approved issue.
- [ ] Remove type unsafety only where a specific live type or narrow boundary parser replaces it; do not add generic guards that duplicate established invariants.
- [ ] Log existing success-shaped error handling and fallback behavior as deferred findings unless the change is proven one-line and behavior-preserving.
- [ ] Decide oversized-module splits one module at a time, with facade export preservation and gates after each split.
- [ ] Benchmark touched hot-path modules with one-event harnesses before and after; discard unmeasured speed claims.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run hooks:selftest`, `bun run hooks:parity`, and `bun run framework:verify` before marking implementation ready.
- [ ] Keep all edits inside `.claude/hooks/infrastructure/**` except reference-index rows whose file-purpose descriptions materially change.

## Rebuttal Addendum

Claude's position usefully sharpens the implementation plan and should be incorporated, especially the concrete freeze map, the per-event benchmark framing, and the warning that a `hook-state.ts` split is the main decision fork rather than a routine cleanup. I agree that `hook-state.ts` is not just "large"; it mixes persistence, locks, cache invalidation, gate state, checkpoint sync, phase advancement, and git signal emission, and those responsibilities are visible in the live file (`.claude/hooks/infrastructure/hook-state.ts`). I also agree that keeping `hook-state.ts` as the stable facade is the only acceptable split shape because workflow scripts, hook tests, and skills import its module path and named exports directly (`.claude/workflow/scripts/git-executor.ts`, `.claude/hooks/tests/`, `.claude/skills/admin-pbn-approve/scripts/resolve-gate.ts`).

The place I would tighten Claude's recommendation is the split gate. The addendum should not make the facade split mandatory just because it is architecturally cleaner. The live file has timing-sensitive state writes, module-level caches, workspace-scoped path resolution, a `# Remove this block` checkpoint-clearing regex, and intentionally non-fatal side effects around state.md sync and git-signal emission (`.claude/hooks/infrastructure/hook-state.ts`). Those are exactly the kind of behaviors that a mechanical split can disturb without a type error. The synthesized plan should therefore make the split a final checkpointed workstream with an explicit abort condition: if facade preservation plus `hooks:selftest` exposes module-init or ordering drift, implementation stops at the API-preserving hygiene/perf pass and records the split as deferred.

Claude's concrete dedup and type-tightening candidates are strong, but they need parity tables, not just assertions. The duplicate regex escaping helpers are real (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`), the `TIMING_DEFAULTS` duplication is real (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/gates.ts`), and the `fromLegacyFormat` double-casts concentrate a type problem in one API boundary (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/gates.ts`). The implementation plan should accept those as named candidates while requiring a before/after equivalence note for each one, because even local helper dedup can change escaping, TTL fallback, or gate-expiry behavior.

On performance, Claude's correction is right: settings launch fresh Bun commands for PreToolUse, so spawned-process timing matters more than long-lived cache theory (`.claude/settings.json`). I would phrase the plan as "measure first, then keep only changes that reduce same-event work without adding semantic cache state." Pre-compiling skill-detection candidates is a good candidate because `detectSkillNameFromText` rebuilds and compiles per candidate in one invocation (`.claude/hooks/infrastructure/enforcement/normalize.ts`). Rule-list caching is weaker because `loadRules()` already reloads per process and also has a development-mode cache-clearing branch that is observable under `TAMDOMA_DEV_MODE` (`.claude/hooks/infrastructure/enforcement/engine.ts`).

For synthesis, I would merge Claude's specificity into Codex's staged posture: keep parity-first as the governing rule; adopt Claude's frozen-token/export inventory and concrete small fixes; define hot-path benchmarks as spawned-process, single-event measurements; and make `hook-state.ts` facade splitting the last gated step rather than the default center of gravity. That gives the implementation team a sharper plan without turning a polish leaf into a risky architectural rewrite.

### Rebuttal Of Rebuttal Addendum

Claude's second-round correction on hot-path scope is right and should replace the narrower Task/Skill-only frame. The live settings register infrastructure-consuming commands across UserPromptSubmit, PreToolUse, and PostToolUse, and Write/Edit load `index.ts`, which statically imports `hook-state`, `paths`, `hook-logger`, `verify-deliverables`, `ensure-spec-exists`, and `validation-profile` from this leaf (`.claude/settings.json`, `.claude/hooks/index.ts`). The implementation plan should therefore classify hotness from every registered hook command's static imports and dynamic `require()` edges, not only from `pretool-task.ts` and `pretool-skill.ts` (`.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts`).

I also accept Claude's facade-performance distinction. A compatibility facade for `hook-state.ts` preserves the external module path and exported names, but it does not by itself reduce startup cost: a CommonJS facade must still load the split modules needed to provide those exports, and registered hook entrypoints that keep importing the facade will pay that aggregate load (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/index.ts`). If implementation wants load-time benefit, that is a separate, measured internal-import optimization: hot entrypoints may import focused private modules directly only after the facade remains intact for external importers and parity proves the same observable state behavior. The split should be sold as maintainability first, performance only if benchmarks show a real entrypoint-level win.

Where I still push back is Claude's claim that external zero-churn makes the facade split the plan of record. External API churn is not the only risk. The live `hook-state.ts` couples atomic-ish writes, lock cleanup, swallowed persistence failures, pending-log counters, checkpoint state.md sync, dynamic git-signal loading, and phase advancement in one module; moving those groups can still alter module initialization order, shared state identity, side-effect timing, or cycle behavior while preserving every export name (`.claude/hooks/infrastructure/hook-state.ts`). The abort criterion should not be "only if selftest fails after the split lands." It should be: attempt the final checkpointed split only for responsibility groups whose side effects and module-order constraints are explicitly mapped; if that map cannot be made small and testable, the valid landing zone is the API-preserving hygiene/perf pass plus a deferred split note.

On `normalize.ts`, I agree with Claude's runtime-erased guard, but I would avoid turning the canonicalization anchor into a generic utility sink. The docs make `normalize.ts` part of a coordinated Agent-to-Task triple with prose and a regression test, so additive exports are low-risk only when they stay tied to normalization's purpose (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/hooks/infrastructure/enforcement/normalize.ts`). For the duplicate regex escaping helper, synthesis should choose the smallest ownership-clean option: either keep the helper local if the dedup creates cross-domain ownership noise, or introduce a tiny in-leaf shared helper with an equivalence note. The important constraint is still Claude's: helper body behavior stays byte-equivalent and `hooks:parity` plus the canonicalization test prove no runtime drift.

Claude's cold-module refinement should also be merged. Size alone should not force file splits for `phase-contracts-coverage.ts`, `shared-promotion.ts`, or other cold infrastructure modules; for those, within-file extraction and type cleanup should be the default unless the implementation plan identifies a concrete local responsibility boundary and a small parity proof (`.claude/hooks/infrastructure/`, `.claude/settings.json`). That keeps Decision 20's uniform-depth goal from becoming a blanket module-splitting rule.

The synthesis-ready position is now narrower and sharper: build the hot/cold inventory from all registered hook commands; treat facade splitting as a final maintainability checkpoint, not an assumed performance win; keep the `hook-state.ts` split attempt conditional on mapped side effects and module order; accept Claude's frozen-token/export map and concrete type/dedup candidates; and make every claimed perf improvement prove itself at the registered-entrypoint level.

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex independent planning position written from `planning/plan.md` and live codebase grounding only (2026-07-01).
- Codex planning rebuttal addendum written against Claude's independent planning position only (2026-07-01).
- Codex second-round planning rebuttal written against Claude's rebuttal addendum after the operator explicitly requested deeper debate (2026-07-01).
