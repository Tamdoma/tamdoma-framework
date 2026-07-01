# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/01p-polish-hooks-infrastructure/`

## User Intent Snapshot

Polish .claude/hooks/infrastructure (56 TS files, ~12.8k lines) to quality-standards Part I.

- Requested change: bring every file under `.claude/hooks/infrastructure/` up to `.claude/docs/quality-standards.md` Part I with observable behavior byte-for-byte preserved.
- Outcome sought: cleaner types, structure, naming, and measured hot-path performance in the framework's enforcement core.
- Why this matters now: this is the largest hook code area and sits on the PreToolUse hot path that fires on every spawn; it predates the quality standard.
- Constraints and exclusions: the seed's Operator-Locked Decisions bind in full; halt codes and matched strings frozen.
- Decision trigger: operator approved the series slicing and all global forks in the 2026-07-01 planning grill.

## Observed Symptom

Largest hook code area; enforcement, normalization, and resolver logic predate the quality standard.

Concretely: 56 TS files (~12.8k lines) under `.claude/hooks/infrastructure/` — 38 files (~10.6k) at the folder root, 3 (~481) in `enforcement/`, 15 rule modules (~1.75k) in `enforcement/rules/`. The five largest files set the shape of the work: `hook-state.ts` (1,535 lines), `handoff-resolver.ts` (784), `pack-manifest-shared.ts` (591), `pack-registry.ts` (530), `skill-registry.ts` (457). These files carry the framework's authority path and were grown incrementally without a quality baseline.

## Expected Behavior

Identical enforcement behavior with cleaner types, structure, and measured hot-path performance.

Observable end state: every PreToolUse decision (validate, block, inject, normalize) is byte-identical for identical inputs; `bun run hooks:typecheck`, `hooks:verify`, and `framework:verify` pass unchanged; the normalize.ts coordinated triple (code, prose canonical in `orchestrator.md`/`llm-context.md`, regression test `test-normalize-agent-canonicalization.ts`) is untouched as a contract.

## Scope Of The Leaf

.claude/hooks/infrastructure/** only.

Named surfaces: all 56 TS files under `.claude/hooks/infrastructure/`, including `enforcement/` (normalize, spawn-gate, parallel-execution mandate), `handoff-resolver.ts`, library-injection rules, and any subfolder modules. No file outside this folder is edited.

## Non-Goals

- No behavior change of any enforcement decision, halt, or injection.
- No edits to `.claude/hooks/tests/` (leaf 03), `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}` (leaf 02), or hook-consumed schemas (leaf 15).
- No renames of exported symbols imported from outside this folder (tests import heavily from here — those export names are frozen).
- No new enforcement rules, no relaxations, no fixing of operator-rule violations in existing behavior (log them as deferred findings).

## Deliverables

- Polished TS across the folder, restructured within-leaf where oversized (splits via `git mv` derivatives, imports updated).
- Per-file behavior-parity notes in `implementation/plan.md`.
- Before/after benchmark numbers for touched hot paths (throwaway bench scripts, not committed).
- Deferred-findings list (operator-rule violations, cross-leaf rename wishes, real defects beyond one-line fixes).
- Updated reference-index rows only where a file's described purpose materially changed.

## Inputs Reviewed

Parent seed (Operator-Locked Decisions 1–20), `.claude/docs/quality-standards.md`, `.claude/docs/reference-index.md` Hooks section, `.claude/workflow/orchestrator.md` runtime model, `CLAUDE.md` development workflow (bun, always-edit-ts). Synthesis inputs: both consultant independent positions, both rebuttal addendums, and both operator-requested second-round rebuttals (`planning/claude.md`, `planning/codex.md`), each verified against the live surfaces cited below.

## Findings

Consensus findings, live-verified during the consultant passes and re-confirmed at synthesis:

- Hot-path definition (both consultants converged): `.claude/settings.json` registers per-event Bun processes across UserPromptSubmit, PreToolUse, and PostToolUse — `index.ts` on Write/Edit, `pretool-task.ts` on Task/Agent, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-astro-init.ts`, three posttool lanes, and `userprompt-controls.ts`. "Hot" means both request-time logic and module-load cost of everything statically imported by any registered entrypoint. The Write/Edit lane alone statically imports `hook-state`, `paths`, `hook-logger`, `verify-deliverables`, `ensure-spec-exists`, and `validation-profile` from this leaf (`.claude/hooks/index.ts`).
- `hook-state.ts` bundles at least ten concerns (file I/O with locking/caching, spawn/intent/checkpoint gates, state.md frontmatter sync, pending-halt, parallel/spawn overrides, trackers, verification-gate state, `advancePhase`) and hides two circular dependencies behind inline `require('./git-signals')` / `require('./phase-actor')` calls. It is also the most externally imported module in the leaf (hook tests, workflow scripts, admin-pbn skill scripts).
- Measured-not-assumed perf reality: enforcement runs per event in a fresh process; `loadRules()` does `readdirSync` plus up to 15 `require()` calls per invocation with a `TAMDOMA_DEV_MODE === 'true'` require-cache-clearing branch that is observable hot-reload behavior (`.claude/hooks/infrastructure/enforcement/engine.ts:68`); `detectSkillNameFromText` compiles a fresh RegExp per registered skill per call (`enforcement/normalize.ts`); `updateToolCallCount` does a full read-mutate-write cycle; `skill-registry`'s 5-second TTL cache is useless across processes.
- Type debt is small and concentrated: one `as any` (`enforcement/rules/verification-gate-failure.ts:31`); 15+ recurring `as Record<string, unknown>` casts traceable to `NormalizedInvocation.handoff` being typed too loosely; four double-casts feeding `gates.fromLegacyFormat` — one signature narrowing removes all four.
- Verbatim duplication with in-leaf homes: `escapeRegex`/`escapeRegExp` pair (`enforcement/normalize.ts:27`, `handoff-resolver.ts:192`); `TIMING_DEFAULTS` duplicated between `hook-state.ts:164` and `gates.ts:17` (live divergence hazard); two private reimplementations of `paths.resolveInRepo` (`enforcement/rules/manifest-enforcement.ts:31`, `deliverable-verification.ts:29`).
- The frozen-surface map is larger than this brief's summary: emitted tokens matched by tests (`checkpoint-gate`, `checkpoint-stopped`, `spawn-confirmation-required`, `library-injection-missing`, `BEGIN INJECTED LIBRARIES`, `pending-log`, the `[tamdoma][BLOCK][…]` prefix scheme, `EnforcementResult` JSON fields); rename-frozen exports imported from outside the folder (`resolveRepoPathField`, `resolveInRepo`, `getCheckpointGate`/`resolveCheckpointGate`, `sha256`/`stableJsonForHash`, `isPackSecretEnvReference`/`isPlainRecord`, `extractFrontmatter`/`isFrontmatterError`, `getSkillContract`/`getSkillRegistry`/`invalidateCache`, `loadGitConfig`, the git-signals queue API, `parseBlueprintPhases`/`computePhaseSlots`/`getSlotForPhaseIndex`); rules load via `mod.default || mod`, making default exports part of the loading contract (`enforcement/engine.ts:72`).
- Existing operator-rule violations to log, not fix (Decision 16): three empty catches in `blueprint-resolution.ts`, catch-return-null in `manifest-enforcement.ts`/`phase-actor.ts`, logged-and-continued rule-load errors plus the allowlist-without-warning skip hazard in the engine, the swallowed write failure in `writeHookState`, the `# Remove this block` self-coupled clearing regex, and the non-atomic `advancePhase` triple-replace.

## Recommended Direction

Review file by file against Part I; restructure within-leaf; benchmark registered-entrypoint paths. Parity is the first-class deliverable, not a final audit: freeze the contract surfaces before editing, prove equivalence per change, and let the largest structural move land last behind its own gate.

## Decision

Synthesis of both consultant positions, both rebuttals, and the second-round debate. Every fork raised during planning is resolved; nothing below requires an operator choice.

1. **Hot/cold classification** — build the matrix from ALL registered hook commands' transitive static imports and dynamic `require()` edges (`.claude/settings.json` → `index.ts`, both pretool-task registrations, pretool-skill, pretool-read, pretool-bash-astro-init, three posttool lanes, userprompt-controls), not from the Task/Skill lanes alone. Hot: `enforcement/` (engine, normalize, all 15 rules), `hook-state.ts`, `hook-logger.ts`, `paths.ts`, `skill-registry.ts`, `handoff.ts`/`handoff-resolver.ts`, `verify-deliverables.ts`, `ensure-spec-exists.ts`, `validation-profile.ts`. Cold until a live import proves otherwise: pack-manifest-shared/pack-registry, git-messages, blueprint-resolution's operator-invoked paths, `phase-contracts-coverage.ts`, `shared-promotion.ts`.
2. **`hook-state.ts` facade split** — the split *attempt* is plan-of-record under Decision 20's uniform depth; the *landing* is conditional. It runs as the final checkpointed workstream after everything else is green. Preconditions: `hook-state.ts` remains the stable facade preserving the module path and every export name; each moved responsibility group first gets an explicit side-effect and module-init-order map (state-file writes at init are timing-sensitive); the inline cycle-breaking requires convert to top-level imports only if the new boundaries actually break the cycle, else they stay with a constraint comment. Abort criteria: the side-effect map for a group cannot be made small and testable, or `hooks:selftest` exposes module-init/ordering drift after the split lands. An abort reverts only the split checkpoint and ships the completed hygiene/perf pass beneath it, recording the split as a deferred finding. The facade is sold as maintainability, not performance: a facade forces its importers to load all split modules, so any load-time win is a separate, measured step where hot entrypoints import focused modules directly while the facade stays intact for external importers.
3. **normalize.ts treatment** — runtime-erased edits only: type annotations, import reshuffles, and additive exports tied to normalization's purpose; every helper body byte-identical; gated by `test-normalize-agent-canonicalization.ts` plus `hooks:parity`. The coordinated triple (code, canonical prose, regression test) does not change in this leaf. The file is not a utility sink: additive exports are low-risk only when they stay within normalization's domain.
4. **Dedup with per-candidate parity tables** — three named candidates: `escapeRegex` (smallest ownership-clean option — additive export from `normalize.ts` or a tiny in-leaf helper — with an escaping-behavior equivalence note), `TIMING_DEFAULTS` (single source in `gates.ts`, the canonical gate model, with a TTL-fallback and gate-expiry equivalence note), and the two private `resolveInRepo` clones deleted in favor of `paths.ts` (input/output table). Every dedup carries a before/after equivalence note; assertion without a table does not land.
5. **Performance, governed by one sentence** — measure first, then keep only changes that reduce same-event work without adding semantic cache state. Benchmarks are spawned-process, single-event measurements at the registered-entrypoint level, medians over fixed N, recorded before any change. Strong candidates: pre-compiling `detectSkillNameFromText` candidates and eliminating redundant same-event state reads. Rule-list caching is pursued only if the baseline trace shows a same-event double-load (`getApplicableRules` and `listRules` each call `loadRules()`), and the `TAMDOMA_DEV_MODE` hot-reload semantics are frozen behavior regardless.
6. **Cold oversized modules** — within-file extraction and type cleanup are the default for `phase-contracts-coverage.ts`, `shared-promotion.ts`, and other cold modules; a new module boundary needs a concrete local responsibility boundary plus a small parity proof. Uniform depth (Decision 20) governs polish depth, not a blanket splitting rule.
7. **Execution order (blast radius, grouped by runtime responsibility)** — inventory and freeze → small internal modules (git-messages, gates, frontmatter-utils) → enforcement rules one-by-one (small, self-contained, test-covered) → handoff-resolver → hook-state facade split last, checkpointed, with `hooks:selftest` run before and after. Rules keep default exports unless an atomic engine-plus-all-15-rules conversion is executed under its own checkpoint (the engine loads `mod.default || mod`; a partial conversion silently loads nothing).
8. **Type tightening** — narrow `fromLegacyFormat`'s parameter (removes four double-casts), type `ParsedHandoff` to what rules actually read (removes the recurring cast family), delete the lone `as any`. Compile-time-only; `hooks:typecheck` plus full selftest is the parity proof.
9. **Deferred-findings ledger** — the operator-rule-violation inventory in Findings, plus the engine's allowlist-without-warning skip hazard and the non-atomic `advancePhase`. The `# Remove this block` coupling and any surviving inline-require cycles receive constraint comments (permitted by quality-standards §9).

## Detailed Checklist

Workstream A — inventory and freeze:
- [ ] Enumerate all 56 files with line counts; build the hot/cold matrix from every registered hook command's transitive static imports and dynamic require edges (`.claude/settings.json`, `index.ts`, `pretool-task.ts`, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-astro-init.ts`, posttool lanes, `userprompt-controls.ts`).
- [ ] Carry the frozen-token map and frozen-export map from Findings verbatim into `implementation/plan.md`; map remaining exports as internal-only (renameable).
- [ ] Record baseline: `bun run hooks:typecheck && bun run hooks:verify && bun run hooks:selftest && bun run hooks:parity && bun run framework:verify` green; capture spawned-process single-event baseline benchmarks for each hot entrypoint (medians over fixed N); trace whether `loadRules()` runs more than once per event.

Workstream B — polish passes (ordered: small internal modules → rules → handoff-resolver → hook-state last):
- [ ] Types: no `any`, no unneeded assertions/`!`, discriminated unions for alternative shapes, boundary-only validation (quality-standards §2, Operator rules 1/4/5/6); narrow `fromLegacyFormat`, type `ParsedHandoff`, remove the `verification-gate-failure.ts` `as any`.
- [ ] Functions: single-purpose, ≤3 params or options object, sync-or-async, pure where the contract allows (§3, Operator rules 7/8); the 9-parameter `handoff-resolver.ts` mutation-target function and 6-level `syncPendingCheckpointToStateMd` nesting are named targets.
- [ ] Control flow: early returns, exhaustive switches via `never`, `??`/`?.` discipline, no conditions the types prove constant (§5); single-expression gate lookups; `git-messages.ts` single-assignment `let`s.
- [ ] Errors: minimal try blocks, Error subclasses, contextual messages with frozen codes intact (§6, Operator rules 2/3); existing swallowed/fallback behavior logged as deferred, not fixed.
- [ ] Dedup: the three named candidates, each with its before/after equivalence note; dead code removed only with cited zero-reference evidence.
- [ ] Comments reduced to constraints code cannot show (§9, Operator rule 11); add the two mandated constraint comments (`# Remove this block` coupling; inline-require cycle reasons if cycles survive).
- [ ] normalize.ts: runtime-erased edits only; helper bodies byte-identical; `test-normalize-agent-canonicalization.ts` and `hooks:parity` green after.
- [ ] hook-state facade split (final checkpoint): per-group side-effect/init-order map written first; facade preserves module path and every export name; `hooks:selftest` before and after; abort reverts only this checkpoint and records a deferred finding.

Workstream C — performance:
- [ ] Governing rule: measure first; keep only changes that reduce same-event work without adding semantic cache state.
- [ ] Benchmark each touched hot-path module before/after with a throwaway spawned-process one-event harness; record medians in the implementation plan; no committed bench files; `test-hook-runtime-overhead.ts` green.
- [ ] Pre-compile `detectSkillNameFromText` candidates; eliminate redundant same-event state reads; rule-list caching only on evidence of same-event double-load, with `TAMDOMA_DEV_MODE` hot-reload semantics frozen.
- [ ] Apply §11 shape/allocation/async rules where measurable; never add complexity for speed.

Workstream D — verification and preservation:
- [ ] All gates green: `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`.
- [ ] Diff audit: every halt code, gate name, matched substring, and cross-leaf export byte-identical; frozen-token grep-diff empty; export-name diff empty.
- [ ] Parity note per changed file in `implementation/plan.md`; equivalence note per dedup.
- [ ] Deferred-findings ledger recorded (silent catches, allowlist skip hazard, non-atomic advancePhase, writeHookState swallow, plus anything the pass surfaces); reference-index rows updated only where purposes materially changed.

## Acceptance Criteria

All gates green, parity note per changed file, benchmarks recorded for touched hot paths.

Individually checkable: (1) the five gate commands exit 0; (2) `implementation/plan.md` carries one parity note per changed file and one equivalence note per dedup; (3) benchmark table present for every touched hot-path module, spawned-process single-event medians, before and after; (4) grep proves frozen tokens unchanged; (5) no export imported from outside the folder changed name and the `hook-state` module path resolves for every existing importer; (6) if the hook-state split aborted, the abort is recorded as a deferred finding and the leaf still ships the completed hygiene/perf pass.

## Constraints And Exclusions

Halt codes and matched strings frozen; exports imported outside the leaf keep names.

Binding operator-locked decisions (seed §Operator-Locked Decisions): 1 (parity bar), 2 (frozen surfaces), 4 (evidence-backed trim), 6 (hot-path perf with throwaway benchmarks), 7 (quality-standards governs), 8 (within-leaf restructuring, in-leaf-only renames), 9 (stdlib swaps; new deps only with deletion justification and plan approval), 10 (JS→TS only when restructuring — N/A, folder is TS), 11 (message prose around frozen tokens), 16 (one-line fixes flagged; larger deferred), 20 (uniform depth — governs the split attempt being plan-of-record, not a blanket splitting rule).

## Done Means

Every file in `.claude/hooks/infrastructure/` conforms to quality-standards Part I or carries a recorded justification, all gates are green, hot-path numbers are recorded, and observable enforcement behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `.claude/settings.json`
- `.claude/hooks/index.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/enforcement/normalize.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/infrastructure/gates.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the planning grounding pass beyond the seed-recorded tensions; the normalize.ts coordinated triple is recorded here as a preservation constraint, not a tension. Consultant-cited contracts re-confirmed at synthesis: the nine registered hook lanes in `.claude/settings.json`, the `index.ts` static infrastructure imports, and the `TAMDOMA_DEV_MODE` require-cache branch at `enforcement/engine.ts:68` all match the live surfaces.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator planning grill rounds 1–4 plus the Phase-01 grill round bound this brief's constraints (2026-07-01).
- Planning synthesis: merged both consultant positions, both rebuttals, and the operator-requested second-round debate into the Decision section; all planning forks resolved, no operator choice outstanding (2026-07-01).
