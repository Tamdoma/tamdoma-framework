# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/02p-polish-hooks-pipeline/`

## User Intent Snapshot

Polish hooks validation, pretool, posttool, userprompt, scripts, and types folders (~10.5k lines).

- Requested change: bring `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}` up to `.claude/docs/quality-standards.md` Part I with behavior byte-for-byte preserved.
- Outcome sought: identical hook decisions and emissions with tighter types and faster per-event execution.
- Why this matters now: these folders are the event pipeline — pretool/posttool/userprompt hooks fire on every matching tool event in every session.
- Constraints and exclusions: seed Operator-Locked Decisions bind in full; message tokens and halt codes frozen.
- Decision trigger: operator grill rounds locked all series forks (2026-07-01).

## Observed Symptom

Event-pipeline hook code with mixed idioms and unmeasured per-event overhead.

Concretely: the six folders total 37 source files / ~10.5k lines — `validation/` (20 files, ~6.1k), `scripts/` (5 script files, ~1.9k, plus the fixtures tree at `.claude/hooks/scripts/fixtures/`), `posttool/` (5 files, incl. `posttool-skill.ts` which runs verification gates), `pretool/` (5 files), `types/` (2 files), `userprompt/` (1 file). Idioms vary file to file and there is a dedicated runtime-overhead test (`test-hook-runtime-overhead.ts`) but no recorded per-module baseline.

## Expected Behavior

Identical hook decisions and emissions with tighter types and faster per-event execution.

Observable end state: for identical events, every allow/block/warn decision, every emitted message's frozen tokens, and every scan verdict is unchanged; `test-hook-runtime-overhead.ts` still passes; measured per-event overhead is equal or lower.

## Scope Of The Leaf

.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/** only.

Named surfaces: the six folders above and nothing else, including the fixtures tree under `scripts/fixtures/`. `infrastructure/` is leaf 01; `tests/` is leaf 03. `.claude/hooks/index.ts` is outside the leaf: it is a benchmark entry point and deferred-finding source only, never an edit target.

## Non-Goals

- No decision-logic changes, no new validations, no relaxations.
- No edits outside the six folders; no renames of exports imported by tests or infrastructure (frozen).
- No fixing of existing operator-rule violations in behavior (deferred findings only).
- No cross-invocation caching proposals: each hook event spawns a fresh Bun process, so no state survives between events.
- No moving helper code out of the leaf into `infrastructure/` (importing existing infrastructure helpers into leaf files is allowed, parity-gated).

## Deliverables

- Polished TS across the six folders; within-leaf restructuring where warranted.
- Per-file parity notes; before/after process-spawn benchmarks for every registered entry point; deferred-findings ledger; index-row updates only where purposes changed.
- Pre-edit `--json` captures from both scanners as parity artifacts.

## Inputs Reviewed

Parent seed, `.claude/docs/quality-standards.md`, reference-index Hooks section, `package.json` (hooks:selftest chain, skills:scan, sections:scan), `CLAUDE.md`, `.claude/settings.json` hook registrations, both consultant files with independent positions, rebuttal addendums, and the operator-requested deeper debate round.

## Findings

- Live hook registration proves the hot set: Write/Edit run `bun .claude/hooks/index.ts` (PreToolUse), which fans into the `validation/` chain (up to 10 validators per event); Task/Agent, Skill, Read, and Bash have dedicated `pretool/` commands; PostToolUse routes through `posttool/`; UserPromptSubmit runs `userprompt-controls.ts`. So `pretool/`, `posttool/`, `userprompt/`, and `validation/` are hot; `scripts/` is operator-invoked cold tooling; `types/` is compile-time only (`.claude/settings.json`).
- Process-per-event model: per-event cost is process start + module-graph load + module-init side effects + logic. There is real module-level sync I/O (`loadKnownAgents()` reads `orchestrator.md` at import time, `.claude/hooks/validation/validate-spec-path.ts:106`) and within-event redundant I/O (`state.md` read three times in one parallel-execution event, `.claude/hooks/validation/validate-parallel-execution.ts:99`; re-read per Task PostToolUse in `readStateContext`, `.claude/hooks/posttool/posttool-task.ts:112`).
- `bun run skills:scan` and `sections:scan` are user-facing entry points into `hooks/scripts/` — CLI contracts, exit codes, JSON keys, human markers, and elapsed-time warning behavior are frozen surfaces; both scanners accept `--json` for baseline capture (`scan-skill-shape.ts:707`, `scan-section-shape-alignment.ts:527`).
- `posttool-skill.ts` executes verification-gates registries from skills — gate names and registry parsing are frozen contracts shared with skill leaves.
- The hooks:selftest chain, infrastructure, enforcement rules, and tests import these folders' exports by name; export names are effectively frozen except pure-internal helpers. `types/index.ts` and `types/contracts.ts` have the widest fan-in and are rename-frozen in practice.
- Verified duplication: a hand-rolled flat-key YAML fallback parser in four copies (`validate-state-transition.ts:16`, `validate-phase-sequence.ts:18`, `validate-yaml-frontmatter.ts:23`, `validate-skill-deps.ts:17`); `drainAndExitAllow` byte-identical in `posttool-skill.ts:334` and `posttool-task.ts:239`; two in-leaf `escapeRegex` copies (`validate-spec-path.ts:35`, `validate-orchestrator-work.ts:60`); `(toolInput as any).file_path || (toolInput as any).path` at four sites.
- Existing behavior that conflicts with the operator quality layer is observable hook policy: fail-open exits, silent catch boundaries, fallback extraction paths, the YAML fallback's misparse of arrays/nested objects, and the enforcement engine's `require(rulePath).default` coupling that freezes default exports from this leaf's side (`.claude/hooks/infrastructure/enforcement/engine.ts:71`).
- `readStateContext` already applies `normalizeNewlines` and uses a frontmatter boundary regex byte-identical to `extractFrontmatter`'s; but its field extraction is per-field regex while `frontmatter-utils` parses with `js-yaml`, so a parser swap changes malformed-input and quoted-scalar semantics unless fixtures prove otherwise (`.claude/hooks/posttool/posttool-task.ts:118`, `.claude/hooks/infrastructure/frontmatter-utils.ts:38`).

## Judge Synthesis

Both independent positions, both rebuttal addendums, and the operator-requested deeper debate round were weighed as if neither belonged to the synthesizer.

Settled by convergence (both consultants, with live evidence): `validation/` is hot; benchmarks must measure process-spawn cost per registered entry point; cross-invocation caching is rejected; `.claude/settings.json` and `package.json` are frozen external callers; the scripts fixtures tree is in scope as frozen parity artifacts; scanner `--json` output is captured pre-edit; verification is interleaved per folder step rather than deferred to the end; and existing fail-open/fallback/silent-catch behavior is preserved and logged, never fixed (Claude's "log, never fix" and Codex's fail-open preservation rule merged into one preservation clause).

Fork 1 — implementation order — resolved by convergence toward a hybrid that is blast-radius-ordered with validation kept in the first-class hot benchmark set: inventory and benchmark harness first, then `types/`, then `scripts/`, then `pretool/`+`userprompt/`, then `posttool/`, then `validation/` last. Codex withdrew pure frequency-first in the deeper round; the residual difference (scripts early vs late) is decided for early because `scripts/` is cold (lowest regression exposure), it rehearses the full parity workflow (parity note, frozen-token grep, fixture freeze) end-to-end before any hot file is touched, and its `--json` baselines must exist before any scanner edit anyway.

Fork 2 — dedup/performance phrasing — resolved by adopting Codex's final wording on Claude's named list: the four dedups and three performance levers are named work items that **must be attempted with parity proof, otherwise deferred with evidence**. This keeps Claude's grounded inventory binding (no re-litigating done planning) while keeping Codex's safety bar (no unconditional edits to behavior-bearing duplication). Each item's merge gate is its importer map, frozen-token map, and parity note.

The `frontmatter-utils` adoption in `readStateContext` is classified separately: fixture-gated candidate, not a work item — the parser swap has proven semantic differences; the single-read performance lever stands regardless of parser.

No unresolved fork remains.

## Recommended Direction

Review against Part I; prioritize per-tool-event hot paths; benchmark before/after.

Expansion: treat `pretool/`, `posttool/`, `userprompt/`, and `validation/` as hot (per-event), `scripts/` as operator-invoked cold paths, `types/` as compile-time only. Apply §§2–9 uniformly, §11 deliberately on all hot files, and record process-spawn measurements per registered entry point.

## Decision

1. Execution order: Workstream A (inventory, contract freeze, baselines) → `types/` (zero-rename annotation and import-type hygiene) → `scripts/` (frozen CLI/JSON/fixture surfaces) → `pretool/` + `userprompt/` → `posttool/` → `validation/` file-by-file last → final measurement and full gate sweep.
2. Named dedup work items (attempt with parity proof, else defer with evidence): one in-leaf YAML fallback helper preserving misparse semantics byte-for-byte; one shared `drainAndExitAllow`; one home for the two in-leaf `escapeRegex` copies; one typed `readToolInputPath` replacing the four `(toolInput as any)` accessor sites.
3. Named performance levers (same gate): single `state.md` read threaded through the parallel-execution path; module-const regex hoisting in `posttool-core.ts`; lazy-init evaluation for `loadKnownAgents` (drop if any test depends on import-time failure surfacing).
4. Fixture-gated candidate (not a work item): adopting `infrastructure/frontmatter-utils.extractFrontmatter` in `readStateContext` — requires a parity note proving identical observable results for malformed, missing, and ordinary state frontmatter.
5. Preservation clause: fail-open exits, silent catches, fallback extraction paths, the YAML misparse, default-export coupling, and all frozen tokens/halt codes/gate names/CLI outputs stay byte-identical; violations of the operator layer embedded in behavior go to the deferred-findings ledger.
6. Benchmark protocol: spawn real Bun processes per registered entry point (`index.ts` Write/Edit, the four `pretool/` commands, the three `posttool/` commands, `userprompt-controls.ts`) with representative stdin payloads; fixed N, report medians; before and after; equal-or-better required.
7. Verification protocol: `hooks:typecheck` plus targeted tests interleaved per folder step; full sweep at the end with `hooks:typecheck` first and `framework:verify` last among the seven gates.

## Detailed Checklist

Workstream A — inventory and freeze:
- [ ] Enumerate the 37 files plus the `scripts/fixtures/` tree; classify hot (`pretool/`, `posttool/`, `userprompt/`, `validation/`), cold (`scripts/`), compile-time (`types/`); fixtures marked frozen.
- [ ] Build the importer/export map with scoped `rg -n "export |require\("`; mark externally imported names as rename-frozen.
- [ ] Record the frozen-token inventory: `[tamdoma][BLOCK][…]` family, `HALT: MISSING_INPUT:`, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, user control tokens (`PROCEED`, `A/APPROVE`, `B/REVIEW`, `C/CHANGES`, `D/STOP`, `RESUME`, `CHECKPOINT OVERRIDE: SKIP`, `SPAWN OVERRIDE: NO PROCEED`, `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`), verification gate IDs, scanner error kinds, CLI usage strings, JSON report keys, exit codes.
- [ ] Baseline: seven gates green; capture `skills:scan --json` and `sections:scan --json` output; record per-entry-point process-spawn benchmarks (median of fixed N, representative stdin).

Workstream B — polish, in decision order (per file: Part I §2 types with boundary-only guards per Operator rule 4, §3 functions, §5 control flow, §6 errors, §9 comments; parity note per changed file; interleaved typecheck plus targeted tests per folder step):
- [ ] B1 `types/`: annotation and `import type` hygiene only; zero renames.
- [ ] B2 `scripts/`: CLI usage strings, exit codes, JSON field names, human report markers, elapsed-time warning behavior byte-identical; fixtures untouched unless the owning scanner changes proven-equivalent.
- [ ] B3 `pretool/` + `userprompt/`: replace `any` with existing hook protocol types; frozen control-token regexes untouched.
- [ ] B4 `posttool/`: shared `drainAndExitAllow`; typed `readToolInputPath` (four sites); struct-param `emitBlueprintGitSignals`; regex hoisting in `posttool-core.ts`; `frontmatter-utils` adoption in `readStateContext` only with fixture-proven parity.
- [ ] B5 `validation/`: in-leaf YAML fallback helper (misparse semantics preserved byte-for-byte); merge the two in-leaf `escapeRegex` copies; `validate-handoff-schema.ts` internal reorganization with the split/no-split call made on import-churn evidence, defaulting to no file split.
- [ ] Message prose polish only around frozen halt codes/tokens (Locked Decision 11).

Workstream C — performance:
- [ ] Single `state.md` read threaded through the parallel-execution path (same event, same file — behavior-identical).
- [ ] Module-const regex hoisting (`inventedPatterns`/`missingPatterns` in `analyzeToolOutput`).
- [ ] Lazy-init evaluation for `loadKnownAgents`; drop if runtime-overhead test or selftest timing depends on import-time surfacing.
- [ ] Each lever attempted with parity proof or deferred with evidence; before/after medians recorded; `test-hook-runtime-overhead.ts` green before and after.

Workstream D — verification and preservation:
- [ ] `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`, `skills:scan`, `sections:scan` all green (typecheck first, framework:verify last).
- [ ] Diff audit: halt codes, gate names, CLI output tokens, JSON keys, cross-leaf export names byte-identical; frozen-token grep-diff empty; scanner `--json` output matches pre-edit captures.
- [ ] Parity note per changed file; benchmark table covers every registered entry point.
- [ ] Deferred-findings ledger recorded: `index.ts` sites (`results: any[]` at :48, silent Edit-reconstruction catch at :245), state-machine load failure returning unlogged `null`, tool-registry silent empty fallback, YAML misparse correction, default-export coupling, skill-prefix multi-site list, cross-leaf `escapeRegex` triple.

## Acceptance Criteria

All gates green, parity note per changed file, hot-path benchmarks recorded.

Checkable: seven gate commands exit 0; parity notes complete; benchmark table covers every registered entry point before and after with medians equal or better; frozen-token grep clean; scanner `--json` captures match; every named work item either merged with parity proof or deferred with recorded evidence.

## Constraints And Exclusions

Hook block/warn message tokens and halt codes frozen; cross-leaf exports keep names.

Binding operator-locked decisions: 1, 2, 4, 6, 7, 8, 9, 10 (N/A — TS), 11, 16, 20 (see seed). Fixtures under `scripts/fixtures/` are frozen assertions unless the owning script changes proven-equivalent. `.claude/hooks/index.ts` is not an edit target.

## Done Means

The six folders conform to quality-standards Part I or carry recorded justifications, all gates are green, per-event overhead is measured equal-or-better per registered entry point, and hook behavior is unchanged byte-for-byte.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/docs/llm-context.md`
- `.claude/settings.json`
- `.claude/hooks/posttool/posttool-task.ts`
- `.claude/hooks/infrastructure/frontmatter-utils.ts`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Brief's Recommended Direction labels `validation/` warm, but live registration runs it per Write/Edit event: `bun .claude/hooks/index.ts` is a registered PreToolUse command (`.claude/settings.json:69`) that fans into the validation chain. Resolved term: `validation/` is hot. Flagged by both consultant passes; confirmed against `.claude/settings.json` during the rebuttal pass (2026-07-01).
- Brief's Observed Symptom counts `scripts/` as 5 files, omitting the fixtures tree at `.claude/hooks/scripts/fixtures/` which is inside the scoped glob; fixtures are frozen assertions unless the owning script changes proven-equivalent. Confirmed on disk during the rebuttal pass (2026-07-01).
- Consultant claim that adopting `frontmatter-utils` in `readStateContext` is a drop-in: diverged on check — the boundary regex and newline normalization match byte-for-byte, but field extraction is per-field regex vs `js-yaml`, so malformed and quoted frontmatter behave differently. Resolved as a fixture-gated candidate (`.claude/hooks/posttool/posttool-task.ts:118`, `.claude/hooks/infrastructure/frontmatter-utils.ts:38`; 2026-07-01).

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator grill rounds 1–4 plus the Phase-01 round bound this brief (2026-07-01).
- Planning synthesis: both independent positions, both rebuttal addendums, and the operator-requested deeper debate round merged; both forks (implementation order, dedup phrasing) resolved without a user call; brief rewritten as the single decision contract (2026-07-01).
