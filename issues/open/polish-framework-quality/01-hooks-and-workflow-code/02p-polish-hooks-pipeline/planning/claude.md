# Position

Independent planning position for `polish-hooks-pipeline`, written from `planning/plan.md` plus a live scan of the six in-scope folders. The peer consultant file was not read.

The brief's scope slicing is verifiably clean: the six folders total 37 files / ~10.5k lines — `validation/` 20 files (~6.1k), `scripts/` 5 files (~1.9k), `posttool/` 5 files (~1.3k), `types/` 2 files (~477), `pretool/` 5 files (~458), `userprompt/` 1 file (232) (`.claude/hooks/validation/`). The brief's hot/warm classification question (Decision Framing) can be answered now from live hook registration rather than deferred: `PreToolUse` on Write/Edit routes through `index.ts` into the `validation/` chain — up to 10 validators run per Write/Edit event — Task/Agent/Skill/Read/Bash/Grep each have dedicated `pretool/` entries, `PostToolUse` routes through `posttool/`, and `UserPromptSubmit` runs `userprompt-controls.ts`, while `scripts/` is operator-invoked offline tooling (`.claude/settings.json`). So the corrected classification: `validation/` is hot, not warm; `pretool/`, `posttool/`, `userprompt/` are hot; `scripts/` is cold; `types/` is compile-time only.

One structural fact should anchor all performance planning: each hook event spawns a fresh Bun process from the settings.json command registration, so there is no cross-event cache — per-event cost is process start + module-graph load + module-init side effects + logic (`.claude/settings.json`). Three consequences: (a) module-level work is hot-path cost, and there is real module-level sync I/O — `loadKnownAgents()` reads `orchestrator.md` at import time (`.claude/hooks/validation/validate-spec-path.ts:106`); (b) within-event redundancy is the winnable inefficiency — one parallel-execution event reads `state.md` three times serially (`.claude/hooks/validation/validate-parallel-execution.ts:99`), and `readStateContext` re-reads it on every Task PostToolUse while hand-rolling frontmatter extraction that `infrastructure/frontmatter-utils` already provides (`.claude/hooks/posttool/posttool-task.ts:119`); (c) cross-invocation caching proposals are structurally impossible and should be rejected in synthesis if proposed.

The scan confirms every violation class the brief hypothesizes, with concrete sites:

- Typed-but-untyped: `results: any[]` and `(r: any)` where `ValidationResult` already exists (`.claude/hooks/index.ts:48`); `hookData/invocation/result` as `any` in both Task and Skill pretool entries despite concrete types in `types/index.ts` (`.claude/hooks/pretool/pretool-task.ts:15`, `.claude/hooks/pretool/pretool-skill.ts:16`); `(toolInput as any).file_path || (toolInput as any).path` repeated at four sites (`.claude/hooks/posttool/posttool-read.ts:28`).
- Verbatim duplication: a hand-rolled flat-key YAML fallback parser exists in four copies (`.claude/hooks/validation/validate-state-transition.ts:16`, `validate-phase-sequence.ts:18`, `validate-yaml-frontmatter.ts:23`, `validate-skill-deps.ts:17`); `drainAndExitAllow` is byte-identical in two files (`.claude/hooks/posttool/posttool-skill.ts:334`, `.claude/hooks/posttool/posttool-task.ts:239`); `escapeRegex` has two in-leaf copies plus a third in leaf 01's territory (`.claude/hooks/validation/validate-spec-path.ts:35`, `validate-orchestrator-work.ts:60`, `.claude/hooks/infrastructure/enforcement/normalize.ts:27`) — only the two in-leaf copies merge here; the cross-leaf triple goes to deferred findings.
- Hot-path allocation: `inventedPatterns`/`missingPatterns` regexes re-compiled inside `analyzeToolOutput` on every call (`.claude/hooks/posttool/posttool-core.ts:228`) — hoisting to module consts is safe (no `g` flag statefulness) and free.
- Function shape: `emitBlueprintGitSignals` takes 6 positional params (`.claude/hooks/posttool/posttool-core.ts:96`); `runVerificationGates` nests 5 deep (`.claude/hooks/posttool/posttool-skill.ts:108`).
- Operator-rule violations in existing behavior (log-only per Locked Decision 16): silent catch on Edit content reconstruction (`.claude/hooks/index.ts:245`), state-machine load failure returning `null` unlogged (`.claude/hooks/validation/validate-state-transition.ts:57`), tool-registry errors silently yielding an empty registry (`.claude/hooks/validation/validate-tool-budget.ts:50`).
- Maintenance hazard: the skill-prefix pattern `(?:admin|arch|cast|design|dev|improve|meta|test|write)-…` hardcoded at four-plus sites, only some in-leaf (`.claude/hooks/validation/validate-skill-invocation.ts:31`, `.claude/hooks/posttool/posttool-task.ts:47`).

Two subtleties a naive polish would get wrong:

1. The quadruplicated YAML fallback parser silently misparses arrays and nested objects; deduplicating it into one in-leaf helper is sanctioned, but the helper must preserve the misparse semantics byte-for-byte — correcting the parse is a behavior change and belongs in deferred findings (`.claude/hooks/validation/validate-yaml-frontmatter.ts:23`).
2. All 15 enforcement rule files use `export default` because the engine loads them via `require(rulePath).default` — the engine is leaf 01's file, so despite quality-standards §8, default exports are frozen from this leaf's side (`.claude/hooks/infrastructure/enforcement/engine.ts:71`).

Frozen-token inventory to carry verbatim into the implementation plan: the `[tamdoma][BLOCK][…]` family (resume-dispatch, orchestrator-write, phase-sequence, scaffolding, log-size), the `HALT: MISSING_INPUT:` matcher, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, and the user control-token regexes (`PROCEED`, `A/APPROVE`, `B/REVIEW`, `C/CHANGES`, `D/STOP`, `RESUME`, `CHECKPOINT OVERRIDE: SKIP`, `SPAWN OVERRIDE: NO PROCEED`, `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`) (`.claude/hooks/userprompt/userprompt-controls.ts:89`). Externally imported exports that freeze names: `evaluateVerificationDisposition`/`processProgression`/`analyzeToolOutput` (tests), `validateHandoffSchema`/`createHandoffValidationContext` (enforcement rules), `validateParallelExecution`, `validatePhaseSequence`, `validateModeSource`, `validateOrchestratorWork`/`validateResumeDispatch`, `scanRepo`/`toExitCode`, and effectively all of `types/` — imported by infrastructure, rules, and tests, making `types/index.ts` and `types/contracts.ts` rename-frozen in practice (`.claude/hooks/types/index.ts`).

# Recommended Direction

Adopt the brief's workstreams with these sharpenings:

1. Reclassify `validation/` as hot in Workstream A. Benchmark end-to-end per-event cost by spawning real Bun processes with representative stdin per entry point (index.ts Write/Edit, pretool-task, posttool-task, posttool-skill, userprompt-controls) — module-load time dominates in a process-per-event model, so that is what gets measured (`.claude/settings.json`).
2. Sequence by blast radius, smallest first: `types/` (annotation and `import type` hygiene only, zero renames) → `scripts/` (cold, frozen CLI tokens) → `pretool/` + `userprompt/` (small, mostly `any`-removal around frozen control tokens) → `posttool/` (dedup `drainAndExitAllow`, hoist regexes, struct-param `emitBlueprintGitSignals`, adopt `infrastructure/frontmatter-utils` in `readStateContext` — an equivalent-adoption since infrastructure imports are already this folder's norm) → `validation/` last, file-by-file.
3. Dedup, all evidence-cited: one in-leaf helper for the YAML fallback (misparse semantics preserved); one home for the two validation-side `escapeRegex` copies; one shared `drainAndExitAllow`; one typed `readToolInputPath` replacing the four `(toolInput as any)` accessor sites.
4. Performance, in order: (a) single `state.md` read threaded through the parallel-execution path (same event, same file — behavior-identical); (b) module-const regex hoisting; (c) lazy-init for `loadKnownAgents` only if the runtime-overhead test and selftest stay green, else defer. Before/after medians over fixed N runs; `test-hook-runtime-overhead.ts` green both sides (`.claude/hooks/tests/test-hook-runtime-overhead.ts`).
5. Log, never fix: the three silent-catch/fallback sites, the YAML misparse, the default-export coupling, and the multi-site skill-prefix list (single-source fix spans leaf 01's `skill-naming.ts` — cross-leaf, deferred).

# Risks

- Behavior-change-by-cleanup is the top risk: correcting the YAML fallback misparse, tightening a silent catch, or "simplifying" the Edit-content reconstruction would alter real decisions; every dedup parity note must state byte-equivalence for identical inputs (`.claude/hooks/index.ts:245`).
- The `pending_log_reads` key contract couples `posttool-task.ts` writes to `posttool-read.ts` lookups through `infrastructure/paths.normalizePath`; restructuring must keep both sides' normalization identical or log-read enforcement silently breaks (`.claude/hooks/posttool/posttool-task.ts:380`).
- Deferred `require(...)` calls inside functions are load-order-sensitive because `hook-state` has init side effects; hoisting them for style changes init timing — leave them, with a constraint comment (`.claude/hooks/validation/validate-parallel-execution.ts:130`).
- `types/` has the widest import fan-in; restrict edits to formatting, comments, and type-only-import hygiene unless `hooks:typecheck` plus full selftest proves otherwise (`.claude/hooks/types/index.ts`).
- Windows process-spawn benchmarks are noisy; fix iteration counts and report medians or the "equal or faster" claim is unfalsifiable (Locked Decision 6).
- Lazy-initializing `loadKnownAgents` moves the moment a missing/corrupt `orchestrator.md` surfaces from import time to first use; if any test depends on that timing, drop the change (`.claude/hooks/validation/validate-spec-path.ts:106`).

# Simpler Alternative

A minimal-churn variant: `any`-removal + the four verbatim dedups + regex hoisting + comment cleanup, leaving `validate-handoff-schema.ts` (1,162 lines) and all function-shape work untouched. It satisfies "all gates green" at a third of the effort but fails Locked Decision 20 (uniform depth) and leaves the largest, hottest file — with its `as any` bridge into infrastructure types — unreviewed (`.claude/hooks/validation/validate-handoff-schema.ts:958`). Recommend the full pass with the simpler variant's items front-loaded so an early stop still lands value; the split/no-split call on `validate-handoff-schema.ts` is made in the implementation plan with import-churn evidence, defaulting to internal reorganization without a file split.

# Checklist

- [ ] Workstream A: per-folder inventory (drafted above) into the implementation plan; hot/cold confirmed from `.claude/settings.json`; frozen-token and external-importer maps carried verbatim; baseline seven gates plus per-entry-point process benchmarks (median of fixed N).
- [ ] Workstream B order: types → scripts → pretool/userprompt → posttool → validation; per file §2 types, §3 functions, §5 control flow, §6 errors, §9 comments; the four named dedups with evidence lines; message prose polish only around frozen tokens.
- [ ] Workstream C: state.md read consolidation, regex hoisting, lazy-init evaluation; before/after medians recorded; `test-hook-runtime-overhead.ts` green.
- [ ] Workstream D: `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`, `skills:scan`, `sections:scan` green; frozen-token grep-diff empty; parity note per changed file; deferred findings ledger (silent catches, YAML misparse, default-export coupling, skill-prefix multi-site list).

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of the six folders (2026-07-01); rebuttal pending Codex's independent position.
