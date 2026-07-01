# Implementation Plan

Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/01p-polish-hooks-infrastructure/`
Status: synthesized execution brief awaiting operator approval to execute (I-synth gate).

## Inherited Intent Snapshot

Requested change: Polish `.claude/hooks/infrastructure/` (56 TS files, 12,789 lines) to quality-standards Part I.
Execution outcome sought: every file conforms to `.claude/docs/quality-standards.md` Part I or carries a recorded justification, with observable enforcement behavior byte-for-byte preserved and hot-path numbers recorded.
Why this implementation matters now: this folder is the framework's enforcement core and sits on every registered hook lane; it predates the quality standard.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2, 4, 6, 7, 8, 9, 10, 11, 16, and 20 bind in full; halt codes, matched strings, and externally imported export names are frozen.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

Code edits touch `.claude/hooks/infrastructure/**` only. This file (`implementation/plan.md`) is the evidence ledger and is updated in the same checkpoints as the code it documents: inventory tables, side-effect map rows, parity notes, equivalence notes, and benchmark tables land here. No file outside the folder and this leaf's artifacts is edited.

## Non-Goals

- No behavior change of any enforcement decision, halt, injection, warning, or `.spec`/state.md side effect. Existing fail-open-before-enforcement / fail-closed-during-enforcement behavior in the hook entrypoints and the engine's log-and-continue rule loading are cross-leaf-observable runtime contracts of registered entrypoints; they are recorded as deferred findings, not repaired (`.claude/hooks/infrastructure/enforcement/engine.ts`).
- No edits to `.claude/hooks/tests/` (leaf 03), `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}` (leaf 02), or hook-consumed schemas (leaf 15).
- No renames of exports imported from outside the folder; the `hook-state` module path is frozen for every existing importer.
- No conversion of enforcement rules to named exports. The engine loads `mod.default || mod`, the conversion would touch 16 files for zero runtime or type gain, and its partial-failure mode is silent rule non-loading (`.claude/hooks/infrastructure/enforcement/engine.ts:72`). Recorded as a deferred stylistic finding instead.
- No coordinated-triple update: `normalize.ts` semantics, canonical prose, and `test-normalize-agent-canonicalization.ts` change only together, and this leaf does not authorize that change.
- No new dependencies; no fixing of pre-existing operator-rule violations beyond one-line runtime-equivalent cleanups (Decision 16).

## Deliverables

- Polished TS across the folder per planning Decision 1–9, restructured within-leaf where authorized.
- In this file: the hot/cold matrix, frozen-surface maps, hook-state side-effect map (schema below, rows from live evidence), one parity note per changed file, one equivalence note per dedup, and before/after benchmark tables for touched hot paths.
- Deferred-findings ledger (operator-rule violations from planning Findings, allowlist-without-warning skip hazard, non-atomic `advancePhase`, `writeHookState` swallow, rule default-export pattern, plus anything the pass surfaces).
- Updated `.claude/docs/reference-index.md` rows only where a file's described purpose materially changed.

## Frozen Surfaces (carried verbatim from planning Findings)

Emitted tokens matched by tests: `checkpoint-gate`, `checkpoint-stopped`, `spawn-confirmation-required`, `library-injection-missing`, `BEGIN INJECTED LIBRARIES`, `pending-log`, the `[tamdoma][BLOCK][…]` prefix scheme, and the `EnforcementResult` JSON fields `allowed/blocks/warnings/notices/updatedInput`.

Rename-frozen exports imported from outside the folder: `resolveRepoPathField`, `resolveInRepo`, `getCheckpointGate`/`resolveCheckpointGate`, `sha256`/`stableJsonForHash`, `isPackSecretEnvReference`/`isPlainRecord`, `extractFrontmatter`/`isFrontmatterError`, `getSkillContract`/`getSkillRegistry`/`invalidateCache`, `loadGitConfig`, the git-signals queue API, `parseBlueprintPhases`/`computePhaseSlots`/`getSlotForPhaseIndex`.

Frozen behaviors: rules load via `mod.default || mod`; the `TAMDOMA_DEV_MODE === 'true'` require-cache-clearing branch (`.claude/hooks/infrastructure/enforcement/engine.ts:68`); `paths.ts` partial-reset cache semantics (`resetWorkspaceCache` resets only the workspace cache); the `# Remove this block` clearing-regex coupling in `hook-state.ts` (receives a constraint comment, never a wording change); `hook-state.ts` re-exports all 59 current top-level names on the same module path.

## Risks

- **False confidence from a green typecheck.** The observable contract is halt tokens, hook output JSON, warnings, `.spec` side effects, and state.md synchronization — not types. Every changed file gets a parity note tied to a gate or named selftest; typecheck alone proves nothing about behavior.
- **Parallel-session contamination.** Sibling leaves are active in the same checkout. All staging is pathspec-limited to `.claude/hooks/infrastructure/**` and this leaf's `implementation/plan.md`; a dirty tree elsewhere is never swept into a checkpoint (`issues/.scripts/lifecycle.ts` models this scoping).
- **Stage-6 revert cleanliness.** The split checkpoint contains file moves, import updates, and the facade only; perf or hygiene edits leaking into it would make an abort revert take unrelated wins with it.
- **Benchmark noise.** Cold Bun spawns on Windows have high variance: N=30 per lane with warm-up discard, medians plus p90, and any claimed win smaller than run-to-run spread is reported as "no measurable change."
- **`hook-state.ts` early-touch scoping.** Stage 3's `fromLegacyFormat` narrowing edits the four cast sites inside `hook-state.ts` (lines 823, 1356, 1468, 1520) before the Stage-6 split. This is an explicitly authorized, call-site-only early edit — it exists so Stage 6 moves already-typed code — and no other `hook-state.ts` body edit lands before Stage 6.
- **Facade cost caveat.** A facade importing every split module means facade importers load everything; the split is a maintainability move, and any load-time claim requires hot entrypoints importing focused modules directly, measured separately (planning Decision 2).

## Ordered Execution Structure

Execution-control properties (binding; exact commit mechanics belong to the implementation runner and lifecycle tooling):

- Work lands as independently revertible checkpoints, default granularity one module group per checkpoint; abort of any structural move reverts exactly one checkpoint.
- Staging is pathspec-limited to `.claude/hooks/infrastructure/**` plus this file.
- Parity and equivalence notes land in the same checkpoint as the change they prove, never batched at the end.
- Gate cadence, two tiers without duplicate-suite inflation (`hooks:verify` already chains typecheck, full selftest, parity, library scan, mojibake scan, and image-prop wiring; `framework:verify` re-runs `hooks:verify` — `package.json:55,73`): per checkpoint `hooks:typecheck` + `hooks:parity` + the selftest files named in that checkpoint's parity notes; per stage boundary one `hooks:verify` run; `framework:verify` at Stage 0 (baseline), immediately before the Stage-6 split, and at Stage 7 (close).

Stages:

- **Stage 0 — baseline, no code edits.** Write into this file: the 56-file inventory with line counts; the hot/cold matrix from all nine registered hook lanes' transitive static imports and dynamic require edges (`.claude/settings.json`, `.claude/hooks/index.ts`); the side-effect map skeleton (schema below — rows are filled from live evidence during Stage 6 preparation, never invented at planning time). Record `framework:verify` green. Capture spawned-process single-event baselines per registered lane: throwaway harness in the scratchpad (never committed) piping a representative stdin JSON fixture into `bun <entrypoint>`, N=30 cold spawns after warm-up discard, median and p90 recorded here. Trace whether `loadRules()` executes more than once per event to settle rule-list caching with evidence (`.claude/hooks/infrastructure/enforcement/engine.ts:97`).
- **Stage 1 — small internal modules.** `git-messages.ts`, `gates.ts`, `frontmatter-utils`, `safe-require.ts`, `checksum-utils.ts`, and peers under ~250 lines. Includes the `TIMING_DEFAULTS` dedup: single source in `gates.ts` with a TTL-fallback and gate-expiry equivalence note (`.claude/hooks/infrastructure/gates.ts:17`).
- **Stage 2 — enforcement rules.** Batched 3–5 per checkpoint in priority order. Includes the two `resolveInRepo` clone deletions in favor of `paths.ts` with an input/output equivalence table (`.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts:31`, `deliverable-verification.ts:29`) and the `verification-gate-failure.ts` `as any` removal. `normalize.ts` gets its runtime-erased pass here: type tightening, import reshuffles, the additive `escapeRegex` export with `handoff-resolver.ts` adopting it under an escaping-equivalence note (this dedup lands — planning Decision 4 settled it), every helper body byte-identical, `test-normalize-agent-canonicalization.ts` plus `hooks:parity` green in the same checkpoint (`.claude/hooks/infrastructure/enforcement/normalize.ts:27`, `.claude/hooks/infrastructure/handoff-resolver.ts:192`).
- **Stage 3 — mid-size hot modules.** `paths.ts` (partial-reset semantics frozen), `skill-registry.ts`, `hook-logger.ts`, `validation-profile.ts`, `verify-deliverables.ts`, `ensure-spec-exists.ts`, `handoff.ts`. Narrow `fromLegacyFormat`'s parameter (`.claude/hooks/infrastructure/gates.ts:185`) and type `ParsedHandoff` to what rules actually read, removing the four double-casts at their `hook-state.ts` call sites and the recurring `as Record<string, unknown>` family — the authorized call-site-only early touch of `hook-state.ts` described in Risks.
- **Stage 4 — handoff-resolver and cold large modules.** The 9-parameter mutation-target function gets an options object (internal-only symbol) (`.claude/hooks/infrastructure/handoff-resolver.ts:304`). Cold oversized files (`phase-contracts-coverage.ts`, `shared-promotion.ts`, pack modules) get within-file extraction and type cleanup only (planning Decision 6).
- **Stage 5 — measured perf pass.** Pre-compile `detectSkillNameFromText` candidates; eliminate redundant same-event state reads; rule-list caching only if Stage 0's trace showed a same-event double-load, with `TAMDOMA_DEV_MODE` hot-reload semantics untouched. Each change re-benchmarked against the Stage-0 baseline under the noise rule; anything without a measured same-event win is reverted within the stage. Governing sentence: measure first, then keep only changes that reduce same-event work without adding semantic cache state.
- **Stage 6 — hook-state facade split, final and gated.** Complete the side-effect map rows from live evidence; run `framework:verify` before starting. Move only groups whose rows are complete into focused private modules; a group whose side effects cannot be pinned down stays in the facade. `hook-state.ts` remains the facade re-exporting all 59 names on the same module path. Inline `require('./git-signals')` (line 1251) and `require('./phase-actor')` (line 1411) convert to top-level imports only where the new boundaries provably break the cycle; otherwise they stay with constraint comments. `hooks:selftest` runs immediately before and after; on module-init or ordering drift, revert this checkpoint alone and record the deferred finding.
- **Stage 7 — closing verification.** `framework:verify` green (chains all five required gates); frozen-token grep-diff empty; export-name diff empty; deferred-findings ledger and reference-index rows finalized.

Side-effect map schema (rows filled during execution): responsibility group | module-level state owned (caches, lock paths, timers) | import-time side effects | external importers of its exports | selftest files that exercise it | disposition (move / stay in facade).

## Review Addendum

None yet.

## Regression Checklist

- [ ] Stage 0: inventory + hot/cold matrix + side-effect schema in this file; `framework:verify` green; N=30 median/p90 baselines per registered lane; `loadRules()` per-event trace recorded.
- [ ] Stage 1: small modules polished; `TIMING_DEFAULTS` single-sourced in `gates.ts` with equivalence note; checkpoint + scoped gates; `hooks:verify` at boundary.
- [ ] Stage 2: 15 rules polished in batches; `resolveInRepo` clones deleted with I/O table; `as any` removed; `normalize.ts` runtime-erased pass with `escapeRegex` dedup landed and canonicalization test green; checkpoints + scoped gates; `hooks:verify` at boundary.
- [ ] Stage 3: mid-size hot modules polished; `fromLegacyFormat` narrowed and `ParsedHandoff` typed with all cast sites cleaned (call-site-only `hook-state.ts` touch); `paths.ts` partial-reset semantics untouched; checkpoint + scoped gates; `hooks:verify` at boundary.
- [ ] Stage 4: handoff-resolver options-object refactor; cold large modules within-file only; checkpoint + scoped gates; `hooks:verify` at boundary.
- [ ] Stage 5: perf changes with before/after medians against Stage-0 baseline under the noise rule; unmeasurable changes reverted; `test-hook-runtime-overhead.ts` green; `hooks:verify` at boundary.
- [ ] Stage 6: side-effect rows complete for every moved group; `framework:verify` before; facade split lands (or aborts by reverting only this checkpoint with a deferred finding); 59 export names and module path preserved; `hooks:selftest` before/after.
- [ ] Stage 7: `framework:verify` green; frozen-token grep-diff empty; export-name diff empty; parity note per changed file and equivalence note per dedup present in this file; deferred ledger + reference-index rows finalized.

Preservation constraints: every item under Frozen Surfaces above; enforcement decisions byte-identical for identical inputs; no committed benchmark files.

## Rollout Notes

No deployment surface; the change ships as lifecycle-scoped commits. If implementation runs in a managed issue worktree, code edits happen there while this file and lifecycle state stay authoritative in the primary checkout. Abort landing zone: Stages 0–5 shipped with the split deferred is a complete, acceptable leaf outcome (planning acceptance criterion 6).

## Done Means

Every file in `.claude/hooks/infrastructure/` conforms to quality-standards Part I or carries a recorded justification, all gates are green, hot-path baselines and deltas are recorded in this file, and observable enforcement behavior is unchanged.

## Grounding Anchors

- `package.json`
- `.claude/settings.json`
- `.claude/hooks/index.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/enforcement/normalize.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/infrastructure/gates.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/hooks/infrastructure/handoff-resolver.ts`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

None diverged during the implementation grounding pass. Two consultant-cited contracts were re-confirmed live at synthesis: the gate chains (`hooks:verify` chains six suites including `test:image-prop-wiring`, and `framework:verify` re-runs `hooks:verify` — `package.json:55,73`), which decided the two-tier gate cadence wording; and the four `fromLegacyFormat` double-cast sites all residing in `hook-state.ts` (lines 823, 1356, 1468, 1520 against `gates.ts:185`), which forced the explicit call-site-only early-touch authorization.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both consultant positions and both rebuttals into this execution brief; execution-control properties adopted with commit mechanics left to the runner, gate cadence de-duplicated per live `package.json` chains, `escapeRegex` dedup confirmed as landing per planning Decision 4, `hook-state.ts` early-touch collision resolved with explicit call-site-only authorization, side-effect map defined as schema-now/rows-from-live-evidence (2026-07-02).
