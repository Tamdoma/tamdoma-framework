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

Concretely: 56 TS files (~12.8k lines) under `.claude/hooks/infrastructure/`, including the enforcement lane (`enforcement/normalize.ts` — the canonical spawn-tool normalization anchor), `handoff-resolver.ts`, and the library-injection machinery that enriches spawn prompts via `updatedInput`. These files carry the framework's authority path and were grown incrementally without a quality baseline.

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

Parent seed (Operator-Locked Decisions 1–20), `.claude/docs/quality-standards.md`, `.claude/docs/reference-index.md` Hooks section, `.claude/workflow/orchestrator.md` runtime model, `CLAUDE.md` development workflow (bun, always-edit-ts).

## Findings

- The PreToolUse enforcement lane is the framework's per-tool-event hot path; the orchestrator contract names `enforcement/normalize.ts` as one leg of a coordinated triple whose three parts must only change together — this leaf must not change any leg.
- `hooks:typecheck` and `hooks:verify` exist as named package scripts; `hooks:selftest` chains 60+ test files that import infrastructure modules by name, freezing those export names.
- Tests (leaf 03) assert on emitted message substrings; hook message wording is polishable only around frozen codes and matched substrings (Locked Decision 11).

## Recommended Direction

Review file by file against Part I; restructure within-leaf; benchmark PreToolUse-relevant paths.

Expansion: process files in dependency order (types-light leaves first), apply quality-standards §§1–12 with the Operator Layer dominant, split oversized modules within the folder, adopt provably-identical stdlib/Bun equivalents where they delete code, and measure any path on the per-tool-event route before and after.

## Decision Framing

- Which infrastructure modules count as hot-path (benchmark-required) versus cold (free-wins only)? Planning consultants should classify from actual hook registration in settings/hook config before implementation.
- Whether any oversized module split is worth the import churn — decide per module with the churn named in the plan.
- Inherited operator-locked decisions are settled and not re-opened.

## Detailed Checklist

Workstream A — inventory and classification:
- [ ] Enumerate all 56 files with line counts; classify hot-path vs cold from hook registration and call graphs.
- [ ] Map which exports are imported from outside `.claude/hooks/infrastructure/` (frozen names) vs internal-only (renameable).
- [ ] Record baseline: `bun run hooks:typecheck && bun run hooks:verify && bun run framework:verify` green; capture hot-path baseline benchmarks.

Workstream B — polish passes (per file):
- [ ] Types: no `any`, no unneeded assertions/`!`, discriminated unions for alternative shapes, boundary-only validation (quality-standards §2, Operator rules 1/4/5/6).
- [ ] Functions: single-purpose, ≤3 params or options object, sync-or-async, pure where the contract allows (§3, Operator rules 7/8).
- [ ] Control flow: early returns, exhaustive switches via `never`, `??`/`?.` discipline, no conditions the types prove constant (§5).
- [ ] Errors: minimal try blocks, Error subclasses, contextual messages with frozen codes intact (§6, Operator rules 2/3).
- [ ] Dead code and duplication removed only with cited evidence (zero references / verbatim duplication).
- [ ] Comments reduced to constraints code cannot show (§9, Operator rule 11).

Workstream C — performance:
- [ ] Benchmark each touched hot-path module before/after with a throwaway harness; record numbers in the implementation plan; no committed bench files.
- [ ] Apply §11 shape/allocation/async rules where measurable; never add complexity for speed.

Workstream D — verification and preservation:
- [ ] All gates green: `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`.
- [ ] Diff audit: every halt code, gate name, matched substring, and cross-leaf export byte-identical.
- [ ] Parity note per changed file in `implementation/plan.md`.
- [ ] Deferred findings recorded; reference-index rows updated only where purposes materially changed.

## Acceptance Criteria

All gates green, parity note per changed file, benchmarks recorded for touched hot paths.

Individually checkable: (1) the five gate commands above exit 0; (2) `implementation/plan.md` carries one parity note per changed file; (3) benchmark table present for every touched hot-path module; (4) grep proves frozen tokens unchanged; (5) no export imported from outside the folder changed name.

## Constraints And Exclusions

Halt codes and matched strings frozen; exports imported outside the leaf keep names.

Binding operator-locked decisions (seed §Operator-Locked Decisions): 1 (parity bar), 2 (frozen surfaces), 4 (evidence-backed trim), 6 (hot-path perf with throwaway benchmarks), 7 (quality-standards governs), 8 (within-leaf restructuring, in-leaf-only renames), 9 (stdlib swaps; new deps only with deletion justification and plan approval), 10 (JS→TS only when restructuring — N/A, folder is TS), 11 (message prose around frozen tokens), 16 (one-line fixes flagged; larger deferred), 20 (uniform depth).

## Done Means

Every file in `.claude/hooks/infrastructure/` conforms to quality-standards Part I or carries a recorded justification, all gates are green, hot-path numbers are recorded, and observable enforcement behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass beyond the seed-recorded tensions; the normalize.ts coordinated triple is recorded here as a preservation constraint, not a tension.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator planning grill rounds 1–4 plus the Phase-01 grill round bound this brief's constraints (2026-07-01).
