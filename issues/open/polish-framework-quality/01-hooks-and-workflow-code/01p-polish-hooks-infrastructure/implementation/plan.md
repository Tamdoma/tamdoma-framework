# Implementation Plan

Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/01p-polish-hooks-infrastructure/`
Status: implemented with QA pass; C-fix findings repaired (see `### C-fix repair pass` and `## Review Addendum`); awaiting re-check.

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

## Execution Evidence

Implementation runs in the managed worktree `issues/worktrees/polish-hooks-infrastructure` (branch `worktree-polish-hooks-infrastructure`); code checkpoints are pathspec-limited to `.claude/hooks/infrastructure/**` there, while this file stays authoritative in the primary checkout and is updated in the same pass as each checkpoint (the lifecycle tooling excludes issue folders from worktree commits, so the evidence ledger commits land at the control root).

### Stage 0 — inventory and hot/cold matrix

Nine registered lane entrypoints (`.claude/settings.json`): `userprompt/userprompt-controls.ts` (UserPromptSubmit); `index.ts` (PreToolUse Write, Edit); `pretool/pretool-task.ts` (PreToolUse Task, Agent); `pretool/pretool-skill.ts` (Skill); `pretool/pretool-read.ts` (Read); `pretool/pretool-bash-astro-init.ts` (Bash); `posttool/posttool-task.ts` (PostToolUse Task, Agent); `posttool/posttool-skill.ts` (Skill); `posttool/posttool-read.ts` (Read).

Matrix legend — lanes in order UP=userprompt, IX=index(Write/Edit), PT=pretool-task, PS=pretool-skill, PR=pretool-read, PB=pretool-bash, TT=posttool-task, TS=posttool-skill, TR=posttool-read. `S` static transitive import, `D` reached only through a dynamic require edge, blank = not loaded. All 15 `enforcement/rules/*` files are loaded per event by the engine's computed `require` over the rules directory (`enforcement/engine.ts:62-71`) on the PT and PS lanes, marked `D*`.

| file | lines | UP | IX | PT | PS | PR | PB | TT | TS | TR | class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| hook-state.ts | 1535 | D | S |  |  | S |  | S | S | S | hot |
| handoff-resolver.ts | 784 |  |  |  |  |  |  |  |  |  | cold (importers: own selftest only) |
| pack-manifest-shared.ts | 591 |  |  |  |  |  |  |  |  |  | cold |
| pack-registry.ts | 530 |  |  |  |  |  |  |  |  |  | cold |
| skill-registry.ts | 457 | D | D | D | S | D |  | D | S | D | hot |
| phase-contracts-coverage.ts | 433 |  |  |  |  |  |  |  |  |  | cold |
| shared-promotion.ts | 431 |  |  | D | D |  |  | S | S |  | hot |
| phase-actor.ts | 410 | D | S | D |  | S |  | S | S | S | hot |
| blueprint-resolution.ts | 410 | D | S | D |  | S |  | S | S | S | hot |
| paths.ts | 394 | S | S | S | S | S |  | S | S | S | hot |
| extension-registry.ts | 391 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/rules/library-injection.ts | 325 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/manifest-enforcement.ts | 304 |  |  | D* | D* |  |  |  |  |  | hot |
| verify-deliverables.ts | 297 |  | S |  |  |  |  |  |  |  | hot |
| checksum-utils.ts | 288 |  |  |  |  |  |  |  |  |  | cold |
| default-browser-policy.ts | 286 |  |  |  |  |  |  |  |  |  | cold |
| deliverable-verification.ts | 285 |  |  |  |  |  |  | S | S |  | hot |
| git-ops.ts | 273 |  |  |  |  |  |  | S | S |  | hot |
| gates.ts | 244 | D | S |  |  | S |  | S | S | S | hot |
| operator-invariants.ts | 237 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/normalize.ts | 228 |  |  | D | D |  |  |  |  |  | hot |
| enforcement/engine.ts | 221 |  |  | D | D |  |  |  |  |  | hot |
| git-messages.ts | 220 |  |  |  |  |  |  | S | S |  | hot |
| safe-require.ts | 197 |  |  |  |  |  |  |  |  |  | cold |
| validation-profile.ts | 196 |  | S |  |  |  |  |  |  |  | hot |
| git-signals.ts | 189 | D | D |  |  | D |  | D | D | D | hot |
| ensure-spec-exists.ts | 185 |  | S | S |  |  |  |  |  |  | hot |
| check-skill-deps-sync.ts | 175 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/rules/context-embed.ts | 173 |  |  | D* | D* |  |  |  |  |  | hot |
| recipe-validator.ts | 170 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/rules/phase-sequence.ts | 170 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/checkpoint-gate.ts | 166 |  |  | D* | D* |  |  |  |  |  | hot |
| hook-logger.ts | 155 | S | S | S | S | S | S | S | S | S | hot |
| enforcement/rules/spawn-gate.ts | 115 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/handoff-schema.ts | 99 |  |  | D* | D* |  |  |  |  |  | hot |
| override-validator.ts | 97 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/rules/parallel-execution.ts | 93 |  |  | D* | D* |  |  |  |  |  | hot |
| run-manifest-validator.ts | 91 |  |  |  |  |  |  |  |  |  | cold |
| hash-canonical.ts | 88 |  |  |  |  |  |  |  |  |  | cold |
| browser-default-chain.ts | 87 |  |  |  |  |  |  |  |  |  | cold |
| handoff.ts | 86 |  |  | D | D |  |  | S | S |  | hot |
| git-config.ts | 85 | D | D |  |  | D |  | S | S | D | hot |
| subroutine-registry.ts | 77 |  |  | D | D |  |  | S | S |  | hot |
| path-security.ts | 76 |  |  |  |  |  |  |  |  |  | cold |
| frontmatter-utils.ts | 59 | S | S | S | S | S |  | S | S | S | hot |
| enforcement/rules/user-phase-gate.ts | 55 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/pending-log-read.ts | 54 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/verification-gate-failure.ts | 51 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/haiku-model-guard.ts | 50 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/skill-invocation-non-canonical.ts | 37 |  |  | D* | D* |  |  |  |  |  | hot |
| enforcement/rules/pending-halt.ts | 36 |  |  | D* | D* |  |  |  |  |  | hot |
| phase-precondition.ts | 33 |  |  |  |  |  |  |  |  |  | cold |
| enforcement/index.ts | 32 |  |  | D | D |  |  |  |  |  | hot |
| enforcement/rules/mode-drift.ts | 24 |  |  | D* | D* |  |  |  |  |  | hot |
| interception-capability-registry.ts | 8 |  |  |  |  |  |  |  |  |  | cold |
| secret-field-registry.ts | 6 |  |  |  |  |  |  |  |  |  | cold |

Totals: 56 files, 12,789 lines; 37 hot (22 via static lane closure + 15 rules via the engine's per-event dynamic load), 19 cold. Cold files are reached only by tests, workflow scripts, or nothing inside `.claude/hooks/`.

### Stage 0 — `loadRules()` per-event trace

One load per event, no same-event double-load: `pretool-task.ts:51` and `pretool-skill.ts:39` each call `runEnforcement` exactly once per process; `runEnforcement` calls `getApplicableRules` once (`engine.ts:126`), which calls `loadRules()` once (`engine.ts:97`). No other caller of `loadRules`/`getApplicableRules`/`listRules` exists on any registered lane (repo grep). Consequence for Stage 5: rule-list caching adds semantic cache state for zero same-event wins and is rejected.

### Stage 0 — spawned-process baselines

Protocol: throwaway scratchpad harness pipes a representative stdin JSON fixture per lane into `bun <entrypoint>` (cwd = worktree root), 3 warm-up spawns discarded, N=30 timed cold spawns, wall-clock per spawn. Machine: Windows 11, Bun. All lanes exited 0 for the fixtures used.

| lane | median ms | p90 ms | min | max |
|---|---|---|---|---|
| userprompt-controls | 78.4 | 89.4 | 73.2 | 99.0 |
| index (Write) | 89.6 | 103.2 | 82.2 | 110.1 |
| pretool-task | 218.5 | 230.0 | 200.0 | 241.4 |
| pretool-skill | 119.1 | 131.5 | 114.6 | 147.8 |
| pretool-read | 75.4 | 87.2 | 69.8 | 88.6 |
| pretool-bash-astro-init | 60.1 | 66.4 | 56.5 | 87.3 |
| posttool-task | 87.2 | 96.5 | 75.7 | 113.1 |
| posttool-skill | 131.9 | 152.9 | 122.5 | 168.4 |
| posttool-read | 78.5 | 90.2 | 72.8 | 96.7 |

Noise rule: run-to-run spread within a lane is roughly 15–40ms (max−min); a claimed Stage-5 win smaller than that lane's spread is reported as "no measurable change."

### Stage 0 — gate baseline

`framework:verify` at the baseline commit (a2895e85, no edits from this leaf) fails on one pre-existing failure: `test-library-injection.ts` → "dev-build-astro legacy injection remains byte-equivalent". Because the verify scripts are `&&` chains, that failure also aborts the chain, so a plain `framework:verify` run leaves later suites unexecuted; gate runs in this leaf therefore use a full-coverage runner (scratchpad, never committed) that expands the chains and executes every member individually, requiring all members green except exactly this one known-red suite. Root cause verified live: `.claude/skills/dev-build-astro` library content now emits `https://www.googletagmanager.com` inside the CSP `style-src` directive while the snapshot fixture `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` predates that content change (first divergence at char 46,889 of 144,739; actual output is 33 chars longer). The failure reproduces identically in the primary checkout on `main`, so it predates this leaf. The fixture lives under `.claude/hooks/tests/` (leaf 03, excluded surface) and fixture expectations are frozen parity instruments (Part III rule 2), so it is recorded in the deferred ledger, not repaired here. Green-ness for every later gate run in this leaf means: all suites green except this exact single failure; any second failure or a change in this failure's shape is a regression caused by this leaf.

### Side-effect map (rows filled during Stage 6 preparation)

| responsibility group | module-level state owned | import-time side effects | external importers | selftest coverage | disposition |
|---|---|---|---|---|---|
| state I/O core (paths, lock, cache, read/write/withState, tool-call counter, reset/invalidate, notices) | `cachedState`/`lastCacheRead`/`cachedStatePath`, lock/backup/temp path derivation, `LOCK_*` + `ENFORCEMENT_DEFAULTS` consts | none (pure const init; imports fs/path/frontmatter-utils/gates/paths/phase-actor/hook-logger, none of which do import-time I/O) | `git-executor.ts` (read/write), `index.ts` + `pretool-read` + `rules/pending-log-read` (updateToolCallCount), `posttool-task` (withState), `pretool-read` + all posttool lanes (shouldEmitNotice) | every parity fixture; test-resume-state-contract; test-hook-runtime-overhead | move → `hook-state-core.ts` |
| gate state (spawn gate, intent gates, pending halt, parallel/spawn overrides, TTL consts) | none (all state persisted via core) | TTL consts computed at import from the gates.ts timing map (pure lookups) | `posttool-skill` (setSpawnGate, setPendingHalt), `userprompt-controls` (confirmIntentGate, setParallelOverride, setSpawnOverride), `rules/spawn-gate` (intent + spawn-override API), `rules/pending-halt`, `rules/parallel-execution`, `validation/validate-parallel-execution` | test-spawn-gate-rule; test-resume-state-contract; test-parallel-execution-mandate; parity pretool fixtures | move → `hook-state-gates.ts` |
| progress tracking (pending-log reads, parallel/cohort trackers, verification gate, last task artifact) | none | none | `posttool-read` (pending-log API), `posttool-skill` (setPendingLogRead, verification-gate API), `posttool-core` (trackers), `pretool-read` (getLastTaskArtifact), `rules/pending-log-read`, `rules/verification-gate-failure` | parity posttool fixtures; test-parallel-with-phase-flow; test-verification-gates | move → `hook-state-tracking.ts` |
| checkpoint + phase progression (checkpoint gate incl. state.md sync, advancePhase) | none | none | `userprompt-controls` (checkpoint API), `posttool-core` (setCheckpointGate, advancePhase), `posttool-task` (setCheckpointGate), `rules/checkpoint-gate`, `admin-pbn-approve/reject` scripts, `test-satellite-network-blueprint.ts` | test-satellite-network-blueprint; test-pbn-* suites; test-phase-advancement; parity checkpoint fixtures | move → `hook-state-checkpoint.ts` |
| facade | none | re-export only | every existing `hook-state` importer (path frozen) | all of the above | `hook-state.ts` remains, re-exporting all 59 names |

Cycle evidence for the two inline requires: `git-signals.ts` imports only `readHookState`/`writeHookState` (its line 11), so retargeting it to `hook-state-core` makes `hook-state-checkpoint → git-signals → hook-state-core` acyclic and the line-1251 inline require converts to a top-level import; `phase-actor.ts` imports nothing from hook-state (and `hook-state.ts` line 43 ALREADY imports `parseBlueprintPhases` from it top-level, so the line-1411 inline require hides no cycle and no added load) — it converts to a top-level import. hook-state's private `TIMING_DEFAULTS`/`getTiming` are deleted in the same checkpoint in favor of the gates.ts export (Stage-1 equivalence note: all four keys present with identical values; the `|| 0` fallback was dead before and after).

### Stage 1 — small internal modules (checkpoint cc53468b)

Files changed: `gates.ts`, `git-messages.ts`, `git-config.ts`, `git-signals.ts`, `git-ops.ts`, `frontmatter-utils.ts`, `safe-require.ts`, `checksum-utils.ts`, `path-security.ts`, `phase-precondition.ts`, `override-validator.ts`, `run-manifest-validator.ts`, `recipe-validator.ts`, `check-skill-deps-sync.ts`, `operator-invariants.ts`. Reviewed, conforming without change: `hash-canonical.ts`, `subroutine-registry.ts`, `interception-capability-registry.ts`, `secret-field-registry.ts`, `browser-default-chain.ts`.

TIMING_DEFAULTS equivalence note: `gates.ts` now exports `TIMING_DEFAULTS` as the single source, extended with `intent_gate_ttl_ms: 300000` (the one key only `hook-state.ts` reads). Gate expiry is unchanged because `getTiming` is only called with the three `GATE_TYPES` ttlKeys, whose values are byte-identical; adding a key to a lookup map cannot change existing lookups. `hook-state.ts` still holds its private copy — its adoption edit is deferred to Stage 6 because the plan authorizes no `hook-state.ts` body edit before the split except the Stage-3 cast sites; full single-sourcing completes there.

Parity notes (why observable behavior cannot differ):
- `gates.ts`: added export keyword and one map key never read by this module's callers; all executable statements byte-identical.
- `git-messages.ts`: dead import removal (zero references; `./paths` still loads via the `./git-ops` chain, so module evaluation order is unchanged), literal-union return types, narration-comment deletion — all runtime-erased.
- `git-config.ts`: honest boundary type (`RawGitConfigFile`) replaces a lying cast; `Readonly<>` annotation; bare `catch` — casts, annotations, and unused catch bindings have no runtime representation.
- `git-signals.ts`: five redundant casts removed; `HookStateData` already declares `git_queue`/`git_state` at those exact types, so narrowing is identical without assertions; comments corrected (stale caller list).
- `git-ops.ts`: `catch (e: any)` → `catch (e)` with one documented cast performing the same property accesses on the same thrown value; comment cleanup; one returned-variable inlining — no git invocation, string, or return value differs (test-git-ops 21/21).
- `frontmatter-utils.ts`: `require('js-yaml')` → `import * as yaml`; under CommonJS both resolve to the identical `module.exports` object at load time, so `yaml.load` is the same function reference.
- `safe-require.ts`: exported `ErrorTypes` annotation tightened to a self-mapped readonly type on an unchanged literal.
- `checksum-utils.ts`: literal-union tightening of result fields to the only values ever assigned; `loadRegistry` return-type honesty cast — type-level only.
- `path-security.ts`: six trivially inferable local annotations removed (inferred types identical); golden test 8/8.
- `phase-precondition.ts`: `readonly` array parameters — erased, widens nothing at runtime.
- `override-validator.ts` / `run-manifest-validator.ts`: `ReadonlySet<string>` annotations on never-mutated sets.
- `recipe-validator.ts`: guard expressions replaced with the pre-existing `isPlainRecord` helper under a proven boolean-equivalence for every JS value class (falsy non-null values all have `typeof !== 'object'`; `null` is caught by the helper's null check).
- `check-skill-deps-sync.ts`: dead import, dead non-null assertion inside its own narrowing `if`, narration comment — CLI output verified byte-identical before/after.
- `operator-invariants.ts`: inline assertion type hoisted to a module-private discriminated union fed to `Ajv2020.compile<…>` as a type predicate; the schema's `allOf/if/then` already enforces at runtime exactly what the union states, and generics are erased.

Stage-1 boundary gate: full-coverage runner over `hooks:verify` — 73 commands, 0 unexpected failures, known-red seen exactly once; `hooks:typecheck` green via package script; `hooks:test-git` 66/66 across four suites.

### Stage 2 — `resolveInRepo` clone dedup: input/output equivalence table

The two local `resolveRepoRelativePath` helpers are not interchangeable clones. Live bodies: `deliverable-verification.ts:29` is one line — `resolveInRepo(inputPath.replace(/^[/\\]+/, ''))`; `manifest-enforcement.ts:31` branches — `/`-prefixed → `path.join(repoRoot(), input.slice(1))`, relative → `path.join(repoRoot(), input)`, otherwise (Windows-absolute per `path.isAbsolute`) → input returned unchanged.

| input class | example | manifest-enforcement helper | deliverable-verification helper | paths.ts `resolveRepoPathField` |
|---|---|---|---|---|
| repo-relative | `.spec/x.md` | root-joined | root-joined | root-joined (identical) |
| slash-prefixed, marker root | `/.spec/x.md` | root-joined | root-joined | root-joined (identical) |
| slash-prefixed, non-marker root | `/deliverables/x` | root-joined | root-joined | `path.resolve` against drive — DIFFERENT |
| multi-slash | `//x` | root-joined (after single-char strip, `path.join` normalizes) | root-joined | n/a |
| backslash-prefixed | `\x` | returned unchanged (isAbsolute true on win32) | stripped, root-joined — DIFFERENT | n/a |
| drive-absolute | `C:/x` | returned unchanged | root-joined garbage — DIFFERENT | `path.resolve` (≈ unchanged) |

Conclusion recorded as executed: no single shared implementation reproduces both helpers byte-for-byte across all input classes, and `resolveRepoPathField` flips the decision for slash-prefixed non-marker paths. The deliverable-verification helper already delegates to paths.ts `resolveInRepo` (the plan's premise that it reimplements resolution is falsified by the live body), so it stays as the thin local wrapper; the manifest-enforcement helper keeps its distinct absolute-passthrough semantics under a constraint comment (unifying it would flip enforcement decisions for absolute manifest paths). Cross-file unification is deferred to a behavior-change issue (ledger item 8).

### Stage 2 — enforcement engine and rules (checkpoints 0e5e54ff, d21697f0)

`normalize.ts` parity: additive `escapeRegex` export keyword, provably dead `path` import removed (only `path.` occurrence is `registrySkill.path`), argument-spacing fixes — every helper body byte-identical; canonicalization suite 4/4 and parity 32/32 in the same checkpoint. escapeRegex equivalence note: `handoff-resolver.ts`'s deleted `escapeRegExp` body was character-identical (`value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`); the adoption swaps a module-private duplicate for the same function via import, with the `.map(escapeRegExp)` call site rewritten to a unary arrow so no extra map arguments reach the helper (they never did semantically — the helper takes one parameter).

Rule parity notes (all verified by typecheck + parity 32/32 + per-rule suites; emitted strings, codes, and decisions byte-identical):
- Common pattern across 14 of the 15 rules (`spawn-gate.ts` needed no safe change and has a zero diff): module-private literal annotated `const rule: Rule` (annotation not assertion), `as const` dropped where contextual typing covers it, unused `run` params underscore-prefixed, `import type` hygiene — all erased at emit.
- `verification-gate-failure.ts`: `(invocation.handoff as any)?.phase as string | undefined` → `const invocationPhase: unknown = invocation.handoff?.phase` — `ParsedHandoff`'s index signature already types it; truthiness+`===` operate on the identical raw value, so malformed non-string phases still block exactly as before (a `typeof` narrowing was rejected because it would flip block→allow for truthy non-strings).
- `phase-sequence.ts`: stale-comment `require` → typed import of the same module path (same instance under Bun/commonjs), `HandoffObject | null` binding removes six casts, mojibake comment fixed.
- `library-injection.ts`: factually wrong header priority 23→22 corrected; typed bindings; injected-prompt bytes untouched — test output byte-identical pre/post including the one pre-existing known-red failure (diff-clean).
- `manifest-enforcement.ts`: handoff bound once as `HandoffObject | null` (six repeated casts deduped), provably-unused `_ctx` removed from a private function, narration comments dropped; path helper untouched under its new constraint comment.
- `context-embed.ts` / `parallel-execution.ts`: typed handoff bindings, stale/mojibake comments corrected, unused catch binding dropped.
- `engine.ts`: `RULE_PRIORITIES` typed `Readonly<Record<string, number>>`, three narration comments removed; loading contract, dev-mode branch, sort, and result shape byte-frozen. `enforcement/index.ts`, `spawn-gate.ts`, `pending-halt.ts` (beyond common pattern): reviewed, conforming or no safe change.

### Stage 3 — hot mid-size modules (checkpoints 0e5e54ff, b5cdb200)

`fromLegacyFormat` narrowing note: parameter retyped from `Record<string, unknown> | null` to new exported `LegacyGateFields | null` (optional `status/createdAt/timestamp/set_at/consumed/proceedConfirmedAt`); all four state interfaces at the call sites are structurally assignable, so `hook-state.ts:823/1356/1468/1520` drop their `as unknown as Record<string, unknown>` double-casts with zero runtime change (casts erased; body expressions lost only their own now-redundant casts). This was the authorized call-site-only early `hook-state.ts` touch. Gate suites green (spawn-gate, resume-state, parallel-with-phase-flow, phase-advancement).

Per-file parity notes:
- `paths.ts`: private cache-variable renames, `ReadonlySet` annotation, comment work only; partial-reset semantics and all exports untouched.
- `skill-registry.ts`: two redundant casts removed (`extractFrontmatter` already returns the exact type); `catch (e: any)` → `catch (e)` with identical property access.
- `hook-logger.ts`: `JSON.parse` any-flow closed with a module-private `RawHookStdin` boundary type; frozen format strings, fallback chains, and routing byte-identical.
- `validation-profile.ts`: redundant `as Severity` dropped (Record index already yields it; `|| 'OFF'` guard kept), private TTL renamed with `_MS` unit.
- `ensure-spec-exists.ts`: `scope` intermediate collapsed to the provably identical `parsed.scope === 'global'` branch (no other read of `scope` existed).
- `handoff.ts`: two-step `let` mutation → single return chaining the same two `.replace` calls in order.
- `verify-deliverables.ts`: redundant cast + two `[] as string[]` assertions → declaration-site annotations.
- `phase-actor.ts`: dead imports (`path`, `repoRoot`) removed; `validActors: readonly string[]` eliminates an includes-cast; typed guarded require; private TTL renamed; narration comments dropped.
- `blueprint-resolution.ts`: provably dead private `normalizeRelativePath` deleted (repo-wide grep: definition only); inline 9-line return type → `Omit<ResolvedBlueprint, 'name' | 'path'> | null`; alias cast dropped.
- `deliverable-verification.ts`: reviewed, conforming without change (path helper frozen per Stage-2 table).

### Stage 4 — handoff-resolver and cold large modules (checkpoints 0e5e54ff, 8c1255f6)

- `handoff-resolver.ts`: 9-parameter `applyPageAssemblyFidelityDerivation` → single `PageAssemblyFidelityDerivationTarget` options object (module-private symbol, one call site, same field order); resolver suite 34/34 and fidelity-carrier 4/4.
- `pack-manifest-shared.ts`: five type predicates wrap the existing safe-upcast `includes` pattern (10 downcasts removed); per-iteration `fieldBase` local replaces 22 repeated template prefixes — byte-identical concatenation.
- `pack-registry.ts`: `isPlainRecord` adopted for three hand-rolled guards (boolean-equivalent for every JS value class) plus a private `isPackStatus` predicate; CLI smoke output identical.
- `extension-registry.ts`: one-line `defaultRoot()` indirection inlined (default-parameter expressions evaluate per call either way).
- `phase-contracts-coverage.ts`: verbatim 19-line parse prelude shared by two exported parsers extracted to a private helper computing the same pure expressions in the same order.
- `shared-promotion.ts`: ternary collapse, redundant template unwrap, and a merge of two byte-identical early-return blocks preserving `fs.existsSync` call order and short-circuits.
- `default-browser-policy.ts`: duplicated walk-then-map pipeline extracted; duplicated `filesScanned` expression hoisted to one local feeding both consumers (pure read).

Stage-2/3/4 boundary gate: full-coverage runner over `hooks:verify` — 73 commands, 0 unexpected failures (known-red seen exactly once, byte-identical shape); `hooks:typecheck` green via package script; parity 32/32.

Mid-stage environmental incident (recorded): concurrent test activity in the shared worktree wrote `mode: direct` + `workspace: website` into untracked runtime state, leaking fixture state into a workspace-scoped `.hook-state.json` and turning parity red on spawning lanes; root-caused by A/B stash comparison, runtime state restored, stale untracked residue file removed, parity back to 32/32. No committed file was involved.

### Stage 5 — measured perf pass (no changes kept, by measurement)

Governing sentence applied: measure first, keep only changes that reduce same-event work without adding semantic cache state. All three named candidates were rejected on evidence, and no perf edit ships:

1. Pre-compile `detectSkillNameFromText` candidates — measured warm per-call cost 0.122ms, worst-case full-scan no-match 0.134ms (in-process micro-harness, registry pre-warmed). Every hook event is a cold `bun` spawn, so module-level pre-compilation moves the same work earlier in the same process; at ~0.13ms the candidate is three orders of magnitude under the 15–40ms lane noise floor. No measurable same-event win is possible.
2. Eliminate redundant same-event state reads — every cache-bypassing `readHookState(true)` site is an atomic read-modify-write (intent gates, `withState`, git-signals queue); eliminating any of them trades cross-process correctness, i.e. changes semantics. Non-bypass reads are already served by the 1s in-process cache (`CACHE_TTL_MS=1000` versus <250ms event duration), so at most one disk read per event already occurs. Nothing redundant exists to remove.
3. Rule-list caching — closed at Stage 0: exactly one `loadRules()` per event; caching adds semantic state for zero same-event wins.

Post-stage re-benchmark (same protocol as Stage 0: N=30, 3 warm-up discards, cwd worktree):

| lane | Stage-0 median / p90 | post-stage median / p90 | verdict |
|---|---|---|---|
| userprompt-controls | 78.4 / 89.4 | 74.6 / 79.4 | no regression |
| index (Write) | 89.6 / 103.2 | 79.9 / 86.8 | no regression |
| pretool-task | 218.5 / 230.0 | 200.6 / 213.7 | no regression |
| pretool-skill | 119.1 / 131.5 | 108.8 / 120.2 | no regression |
| pretool-read | 75.4 / 87.2 | 64.7 / 67.9 | no regression |
| pretool-bash-astro-init | 60.1 / 66.4 | 56.3 / 63.3 | no regression |
| posttool-task | 87.2 / 96.5 | 67.5 / 72.2 | no regression |
| posttool-skill | 131.9 / 152.9 | 115.3 / 123.5 | no regression |
| posttool-read | 78.5 / 90.2 | 65.1 / 68.8 | no regression |

Apparent improvements are reported as "no measurable change" per the noise rule — the deltas track overall machine state across runs, not any attributable code change; the claim this table supports is only that stages 1–4 introduced no hot-path regression. `test-hook-runtime-overhead.ts` green.

### Stage 6 — hook-state facade split (checkpoint f6cab0bd)

Pre-split gate: full-coverage `framework:verify` runner — 107 commands, all green except the known-red (typecheck confirmed green via package script; the runner's raw-`tsc` PATH quirk was then fixed by routing through `bunx`).

Executed exactly per the side-effect map: `hook-state.ts` is now a 96-line facade re-exporting all 58 runtime names plus `export type { HookStateData }` on the frozen module path; bodies moved verbatim by line-range slicing with landmark assertions into `hook-state-core.ts` (458 lines), `hook-state-gates.ts` (513), `hook-state-tracking.ts` (285), `hook-state-checkpoint.ts` (289). The frozen `# Remove this block` clearing regex and template moved verbatim inside `syncPendingCheckpointToStateMd`. Ten state interfaces plus `getStateMdPath` gained `export` for cross-module use inside the folder; the facade's exported-type surface is unchanged (only `HookStateData`). `git-signals.ts` line 11 retargeted to `hook-state-core` (the only external-file edit), breaking the sole true cycle; the line-1251 inline require became a top-level git-signals import in hook-state-checkpoint and the line-1411 require merged into the existing top-level phase-actor import — both conversions proven acyclic in the map above. hook-state's duplicated `TIMING_DEFAULTS` map deleted in favor of the gates.ts export (a one-line private `getTiming` accessor over the shared map is re-declared in `hook-state-gates.ts`), completing the Stage-1 equivalence note; TTL runtime values verified identical through the facade (300000/1800000/300000/300000).

Parity instrument results: export-name list byte-identical (58 before/after); `hooks:parity` 32/32 before and after; `hooks:typecheck` clean; 13 gated suites green after the split (resume-state 26/0, spawn-gate 4/0, parallel-with-phase-flow, phase-advancement, user-phase-gate 13/0, verification-gates 29/0, parallel-execution-mandate 11/0, task-lane-scope-tripwires, pbn trust-boundary and force-reset, satellite orchestrator wrapper, hook-runtime-overhead 7/0, hook-syntax) plus `test:satellite-network-blueprint`; full-coverage `hooks:verify` runner 73 commands, 0 unexpected failures. Reference-index rows added for the facade and the four new modules in the same checkpoint.

Recorded semantics note: tests that reset hook-state via `delete require.cache[require.resolve('.../hook-state')]` now re-evaluate only the facade — the read-cache variables live in `hook-state-core`, which stays cached. All gated suites pass regardless (they also reset at the fs level); a future test wanting a truly fresh module should clear `hook-state-core` or call `invalidateCache()` (ledger item 11). The require-to-import conversions move git-signals/phase-actor load failures from inside `resolveCheckpointGate`'s try/catch to module load time; both modules load unconditionally on every lane that loads hook-state, so no runtime input can observe the difference.

### Stage 7 — closing verification

- Full-coverage `framework:verify` runner: 107 commands, 0 unexpected failures, known-red seen exactly once (the same `dev-build-astro` byte-equivalence failure with the same shape as baseline).
- Frozen-token grep-diff empty: occurrence counts identical between baseline `a2895e85` and HEAD for `checkpoint-gate`, `checkpoint-stopped`, `spawn-confirmation-required`, `library-injection-missing`, `BEGIN INJECTED LIBRARIES`, `pending-log`, and the `[tamdoma][BLOCK]` prefix across the folder.
- Export-name diff: zero removals folder-wide; additions are exactly the intended additive exports (`escapeRegex`, `TIMING_DEFAULTS`, `LegacyGateFields`, `getStateMdPath`, and the ten state interfaces exported from `hook-state-core` for cross-module use — the facade's exported surface is unchanged at 58 runtime names + `HookStateData`).
- Checkpoints on branch `worktree-polish-hooks-infrastructure`: cc53468b (stage 1), 0e5e54ff (stage 2/3/4 core), d21697f0 (stage 2), b5cdb200 (stage 3), 8c1255f6 (stage 4), f6cab0bd (stage 6). Stage 5 shipped no code by measurement; Stage 0 shipped no code by design.
- Deferred-findings ledger and reference-index rows finalized below/above.

### C-fix repair pass (2026-07-02)

Repairs for the Codex review findings (see `### Review - Codex`), executed under explicit operator authorization ("fix those"):

1. **`dev-build-astro.txt` snapshot fixture regenerated** (`.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`, worktree). This is a leaf-03 surface excluded by Non-Goals; the edit is an operator-authorized scope exception recorded here. The fixture was regenerated from the live `library-injection` rule output using the exact invocation shape of the byte-equivalence test (scratchpad script, never committed); the diff is one line — the CSP `style-src` gains `https://www.googletagmanager.com`, matching the `improve-integrations` library change that stranded the fixture. Convergence proof: leaf 03 independently landed the same fix on `main` during this session (merge `d2a405dc`); the worktree-regenerated fixture is byte-identical to `main`'s committed fixture and to the prompt the rule generates against `main`'s live library content (normalized compare, 144,772 chars each), so the merge is conflict-free and the fixture cannot re-stale on merge.
2. **Gate chains re-run natively in the worktree** — with the fixture fixed there is no known-red left, so the full-coverage runner workaround is retired for this leaf: `test-library-injection.ts` 17/0; `bun run hooks:verify` green end-to-end (chains `hooks:typecheck && hooks:selftest && hooks:parity && hooks:verify-libraries && hooks:verify-mojibake && test:image-prop-wiring`); `bun run framework:verify` exit 0.
3. **Forked plan copies reconciled.** Codex wrote its review into the worktree's stale creation-time snapshot of this file (the lifecycle tooling excludes issue folders from worktree commits, so that copy froze at materialization). Codex's `### Review - Codex` subsection, divergence note, and log entry are merged verbatim into this authoritative control-root ledger, and the worktree copy is overwritten with this file's full content so both copies agree. Codex's ledger-completeness findings (missing inventory, matrices, side-effect rows, parity notes, benchmarks, Stage-6 proof) were artifacts of reading that stale snapshot — every named artifact already exists in this file's Execution Evidence sections.

### Deferred-findings ledger

1. ~~Stale snapshot fixture `dev-build-astro.txt` (leaf 03 surface): regenerate after the `improve-integrations` CSP change; `test-library-injection.ts` byte-equivalence test red on `main` since that merge.~~ Repaired in the C-fix pass (operator-authorized; see `### C-fix repair pass`); leaf 03 landed the identical fix on `main` independently.
2. Fail-open-before-enforcement / fail-closed-during-enforcement entrypoint shape and the engine's log-and-continue rule loading (`enforcement/engine.ts:77-80,161-168`): cross-leaf-observable runtime contracts, recorded not repaired (carried from Non-Goals).
3. Enforcement rules keep default exports; engine loads `mod.default || mod` (`enforcement/engine.ts:72`): deferred stylistic finding (carried from Non-Goals).
4. Stage-1 operator-layer violations left frozen (behavior contracts): `git-config.ts` whole-function try/catch returning defaults on unreadable YAML plus per-field success-shaped coercion; `git-messages.ts` `||` fallbacks that drop empty summaries/zero counts and the catch-all `'feature/'`/`'feat'` prefix fallback; `git-ops.ts` never-throw `GitResult` contract with non-discriminated `ok/value?/error?` shape (external consumer `.claude/workflow/scripts/git-executor.ts` relies on it, incl. `value!`); `git-signals.ts` queue functions mutating the state object in place; `frontmatter-utils.ts` `{ _error }` in-band error sentinel; `safe-require.ts` broad catches, flag parameters (`silent`, `clearCache`), and `result.errorType!` forced by non-discriminated `SafeRequireResult` in read-only `types/`; `checksum-utils.ts` empty-registry fallback and parameter mutation in `saveRegistry`; `subroutine-registry.ts` warn-and-null broad catch and unvalidated `as InputManifest` boundary cast; `operator-invariants.ts` module-load-time schema read+compile side effect; `browser-default-chain.ts` caller-duplicating `?.` guard and parameter `push` mutation; `recipe-validator.ts` unvalidated element-level casts with silent-null coercion path.
5. `check-skill-deps-sync.ts` `findSkills`/`findAgents` are verbatim duplicates except the marker filename: dedup deferred (helper consolidation beyond the inert-change allowlist).
6. `git-config.ts` exported `GitConfigFile` interface has zero remaining references repo-wide: removal candidate, left because exported names are rename/removal-frozen this leaf.
7. `.claude/hooks/checksums.json` holds pre-polish hashes for polished files; only manual scripts read it (no gate) — regenerate when the owning surface next runs `generate-checksums`.
8. Cross-file unification of the two `resolveRepoRelativePath` helpers requires choosing one absolute-path semantics (behavior change for drive-absolute/backslash-prefixed inputs) — needs its own issue; evidence in the Stage-2 I/O table.
9. `test-handoff-schema-delta.ts` fails 20 of 49 on clean `main` (leaf-03 surface, exercises `validation/validate-handoff-schema.ts` — leaf-02 surface); not part of any package-script gate chain, so it does not gate this leaf. Pre-existing, untouched by this work.
10. Stage-2/3/4 operator-layer violations left frozen: engine `?? 50` priority fallback and implicitly-`any` dynamic rule module; `spawn-gate.ts` `invocation.skillName!` unsound for malformed handoffs plus `|| 1` zero-length coalesce; `phase-sequence.ts` `skillName!` and silent `-1` index fallback; typed-import conversion of `validate-handoff-schema`/`validate-parallel-execution` blocked by nullable-vs-optional signature mismatches (fixing needs a runtime value change or a type lie); `checkpoint-gate.ts` `blueprint as string` type lie that is load-bearing for the warn-on-throw path; pervasive broad-catch fail-open/fail-closed shapes in registries, validators, and resolvers (contract behavior); `pack-manifest-shared.ts` provably dead `??` arms in redaction helpers; `shared-promotion.ts` in-place `handoff.outputs.ownership` mutation (the mutation is the observable side effect); `default-browser-policy.ts` private `normalizeNewlines` duplicating `frontmatter-utils`' export (cross-file dedup out of within-file scope); `extension-registry.ts` `isRecord` near-duplicate of `isPlainRecord`.
11. Tests resetting hook-state via `delete require.cache[require.resolve('.../hook-state')]` re-evaluate only the facade post-split; the read cache lives in `hook-state-core`. All gated suites pass (they also reset at the fs level), but leaf 03 should retarget those cache deletions or use `invalidateCache()`.
12. `writeHookState` swallow and non-atomic `advancePhase` (carried from planning): unchanged, still deferred; both now live in `hook-state-core.ts`/`hook-state-checkpoint.ts` respectively.
13. Lifecycle-tooling defect (blocks every future series transition; owner: issue-lifecycle series): `createdRepresentativePath` in `issues/.scripts/lifecycle.ts` picks the lexicographically first tracked file under a leaf folder as the created-timestamp representative. Sibling leaf `02p-polish-hooks-pipeline` committed `implementation/artifacts/baseline-tests.txt` (added 2026-07-02T01:46), which now sorts first, so `createdFor` derives 2026-07-02 while `state.yaml` holds the true 2026-07-01T23:31 — `assertSeriesMatchesPhysical` throws on any subsequent `transition series` call, after the verb has already written the target phase to `state.yaml` but before its checkpoint commit. This leaf's C-ready transition therefore consists of the verb's own validated state write plus a manually replicated pathspec-scoped checkpoint commit; the fix belongs to the lifecycle tooling (derive created as the earliest addition across tracked files, or assert against the leaf directory's own first-add).

## Review Addendum

QA reviewer pass (2026-07-02), verdict: **pass** (merge-ready from this reviewer's perspective; two documentation nits below, no code defects).

Verified independently in the worktree (`worktree-polish-hooks-infrastructure`, a2895e85..f6cab0bd):

- **Facade split (main risk):** `hook-state.ts` is a 96-line pure re-export facade; live `require('./hook-state')` yields exactly 58 runtime export names plus `export type { HookStateData }` — matches the baseline file (52 `export function` + 6 exported consts + 1 interface = 59 total names). Byte-compared all 52 moved function bodies (committed blobs, LF-normalized) against baseline `hook-state.ts`: 46/52 byte-identical; the 6 divergences are exactly the authorized changes — the four `fromLegacyFormat` cast-site removals (`getSpawnGate`, `getPendingHalt`, `getParallelOverride`, `getSpawnOverride`; runtime-erased) and the two inline-require-to-import conversions (`resolveCheckpointGate` → git-signals, `advancePhase` → phase-actor). `git-signals.ts:11` imports `hook-state-core` (cycle broken); both former inline requires are top-level imports in `hook-state-checkpoint.ts`; `# Remove this block` present verbatim in the moved regex and template; TTL values through the facade 300000/1800000/300000/300000, identical to baseline.
- **Spot parity audit (9+ files across stages 1–4, 6):** `gates.ts`, `frontmatter-utils.ts`, `git-signals.ts`, `enforcement/normalize.ts`, `rules/verification-gate-failure.ts`, `rules/pending-halt.ts`, `enforcement/engine.ts`, `paths.ts`, `ensure-spec-exists.ts`, `handoff-resolver.ts` — every diff matches its parity note; all changes runtime-erased (type annotations, casts, dead imports, comments, renames) or provably equivalent (branch collapse in `ensure-spec-exists`, unary-arrow `escapeRegex` adoption, options-object with one call site). No emitted string changed.
- **Frozen surfaces:** frozen-token grep counts identical baseline vs HEAD for all seven tokens; `TAMDOMA_DEV_MODE` branch, `mod.default || mod` loading, and `paths.ts` partial-reset semantics untouched in their diffs.
- **Gates re-run from worktree root:** `hooks:typecheck` green; `hooks:parity` 32/32; test suites green: resume-state-contract 26/0, spawn-gate-rule 4/0, phase-advancement 6/0, normalize-agent-canonicalization 4/0, handoff-resolver 34/0, engine-v2-smoke 5/0, rule-pipeline-order 1/0, hook-runtime-overhead 7/0.
- **File accounting:** 52 files changed under the folder (48 originals + 4 new modules) + `reference-index.md` only — no overscope. The 8 unchanged originals are all named in this plan as reviewed-conforming: `hash-canonical`, `subroutine-registry`, `interception-capability-registry`, `secret-field-registry`, `browser-default-chain` (Stage 1), `deliverable-verification` (Stage 3), `enforcement/index`, `rules/spawn-gate` (Stage 2). Every changed file has a parity note.
- **Conventions:** `hook-state-{core,gates,tracking,checkpoint}.ts` match the folder's kebab-case flat layout; reference-index rows added for all five.

Documentation nits (no action required; for the check-issue reviewer's awareness):

1. Stage-2 note says the common pattern landed "across all 15 rules," but `rules/spawn-gate.ts` has a zero diff (it retains `phase: 'pre' as const` and no `const rule: Rule` annotation). The same section separately lists spawn-gate as "reviewed, conforming or no safe change," which is the accurate statement — 14 of 15 rules received the pattern.
2. Stage-6 note says hook-state's "private `TIMING_DEFAULTS`/`getTiming` deleted in favor of the gates.ts export." The duplicated `TIMING_DEFAULTS` map is deleted, but `hook-state-gates.ts:19` re-declares a private one-line `getTiming` accessor over the shared map (as does `gates.ts:26` privately). Runtime-equivalent, trivial residual duplication of a one-line accessor only.

Checklist wording note: the Stage-2 item "`resolveInRepo` clones deleted" is checked on the strength of the plan's own recorded resolution — the Stage-2 I/O equivalence table falsified the clone premise and the Doc/Code Tensions section records the deferral (ledger item 8); byte-identical enforcement outranked the dedup line item. Not re-verified by this reviewer: the full-coverage `framework:verify` runner results (107 commands) at Stage 0/pre-split/Stage 7 and the N=30 benchmark tables are accepted from the plan's recorded evidence; the scoped gates re-run above covers the changed surface directly.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of the C-fix repairs found no required fixes; all three Codex findings verified repaired independently in the worktree (HEAD af3aee70). `test-library-injection.ts` 17/0; `framework:verify` exit 0 run natively (chains `hooks:verify`, which chains `hooks:selftest` — no known-red exception needed); the regenerated fixture is byte-identical to `main`'s committed copy (conflict-free merge confirmed); the control-root and worktree copies of this file are byte-identical; Codex's fix checklist is fully checked with evidence annotations and its subsection is untouched by this pass.

#### Fix Checklist

No required-fix items. Residual risk, accepted with recorded evidence: the N=30 benchmark tables and the historical full-coverage runner totals remain accepted from this ledger (the native `framework:verify` re-run at re-check supersedes the runner workaround); the lifecycle `transition series` tooling defect (ledger item 13) remains out of this leaf's scope — its blocking symptom is currently masked because a sibling session realigned the pipeline leaf's `created` timestamp in `state.yaml`, but the `createdRepresentativePath` defect is still live in `issues/.scripts/lifecycle.ts`. Gate runs regenerate `.claude/hooks/tests/context-loading-coverage.md` (generated output, equally stale on `main`); reverted after each run, disposition belongs to merge time. First-check reconciliation note retained for history: the worktree's copy of this file was a stale creation-time snapshot; it now mirrors this authoritative control-root ledger.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The implementation is not contract-complete. `hooks:typecheck` and `hooks:parity` pass, but `hooks:selftest` fails and this plan was not updated with the evidence ledger required by the execution brief.

#### Fix Checklist
- [x] Restore required verification to green.
  - [x] Make `bun .claude/hooks/tests/test-library-injection.ts` pass; current failure is `dev-build-astro legacy injection remains byte-equivalent`, with the generated prompt diverging from `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`. (Repaired: fixture regenerated from live rule output, 17/0 in the worktree; see `### C-fix repair pass` item 1.)
  - [x] Re-run `bun run hooks:selftest` after the repair. (Green inside the `hooks:verify` chain re-run.)
  - [x] Re-run `bun run hooks:verify` and `bun run framework:verify`, or record a valid blocked reason in this plan if a pre-existing out-of-scope failure prevents the contracted gate. (Both green natively in the worktree, no exception needed; `framework:verify` exit 0.)
- [x] Bring `implementation/plan.md` up to the execution contract before marking the leaf complete. (The review read the worktree's stale creation-time snapshot; this control-root copy has carried the full evidence ledger since Stage 0. Copies reconciled — see `### C-fix repair pass` item 3.)
  - [x] Replace the stale pre-execution status with implementation results. (Status line updated; it was stale in both copies.)
  - [x] Add the Stage 0 inventory, hot/cold matrix, side-effect map rows, baseline benchmark table, and `loadRules()` trace. (Present: `### Stage 0 — inventory and hot/cold matrix`, `### Side-effect map`, `### Stage 0 — spawned-process baselines`, `### Stage 0 — loadRules() per-event trace`.)
  - [x] Add parity notes for changed files, equivalence notes for dedups, before/after benchmark tables for kept performance changes, the deferred-findings ledger, and final frozen-token/export-name diff results. (Present in the Stage 1–7 sections; no perf change was kept, by measurement.)
  - [x] Check the regression checklist items only after their evidence is present. (Checked with QA annotations tied to evidence.)
- [x] Prove or adjust the Stage 6 `hook-state` split. (Proven in `### Side-effect map` and `### Stage 6 — hook-state facade split`.)
  - [x] Add the side-effect map rows for every moved group. (Five rows, all complete.)
  - [x] Document why the `git-signals` and `phase-actor` imports in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` are safe as top-level imports, or restore the inline require shape with constraint comments. (Cycle evidence recorded: `git-signals` retargeted to `hook-state-core` breaks the sole true cycle; `phase-actor` imports nothing from hook-state and was already top-level-imported by the facade; both modules load unconditionally on every hook-state lane, so the moved failure point is unobservable.)
  - [x] Reconfirm the facade export set against the pre-split `hook-state.ts` API in the plan. (58 runtime names + `export type { HookStateData }` = the baseline's 59 top-level names; verified live and by QA byte-compare of all 52 moved bodies.)

## Regression Checklist

- [x] Stage 0: inventory + hot/cold matrix + side-effect schema in this file; `framework:verify` green; N=30 median/p90 baselines per registered lane; `loadRules()` per-event trace recorded. (QA: "green" means all suites green except the documented pre-existing known-red `dev-build-astro` snapshot failure, reproduced on `main`; baselines and trace present in this file.)
- [x] Stage 1: small modules polished; `TIMING_DEFAULTS` single-sourced in `gates.ts` with equivalence note; checkpoint + scoped gates; `hooks:verify` at boundary.
- [x] Stage 2: 15 rules polished in batches; `resolveInRepo` clones deleted with I/O table; `as any` removed; `normalize.ts` runtime-erased pass with `escapeRegex` dedup landed and canonicalization test green; checkpoints + scoped gates; `hooks:verify` at boundary. (QA: clone deletion resolved as a recorded falsified-premise deferral with the I/O table as evidence — see Review Addendum; `as any` removal and `escapeRegex` dedup verified in diffs.)
- [x] Stage 3: mid-size hot modules polished; `fromLegacyFormat` narrowed and `ParsedHandoff` typed with all cast sites cleaned (call-site-only `hook-state.ts` touch); `paths.ts` partial-reset semantics untouched; checkpoint + scoped gates; `hooks:verify` at boundary.
- [x] Stage 4: handoff-resolver options-object refactor; cold large modules within-file only; checkpoint + scoped gates; `hooks:verify` at boundary.
- [x] Stage 5: perf changes with before/after medians against Stage-0 baseline under the noise rule; unmeasurable changes reverted; `test-hook-runtime-overhead.ts` green; `hooks:verify` at boundary. (QA: no perf change shipped, by measurement; overhead suite re-run green.)
- [x] Stage 6: side-effect rows complete for every moved group; `framework:verify` before; facade split lands (or aborts by reverting only this checkpoint with a deferred finding); 59 export names and module path preserved; `hooks:selftest` before/after. (QA: 58 runtime names + `HookStateData` = 59, verified live; 46/52 moved bodies byte-identical, 6 divergences all authorized.)
- [x] Stage 7: `framework:verify` green; frozen-token grep-diff empty; export-name diff empty; parity note per changed file and equivalence note per dedup present in this file; deferred ledger + reference-index rows finalized. (QA: frozen-token and export-name diffs independently re-verified empty; `framework:verify` full-coverage result accepted from recorded evidence, scoped gates re-run green.)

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

- Plan called the two local `resolveRepoRelativePath` helpers "`resolveInRepo` clones" whose deletion lands in Stage 2. Live evidence (Stage-2 I/O table above) shows the manifest-enforcement version carries an absolute-path passthrough branch no paths.ts export reproduces, and the deliverable-verification version is already a one-line `resolveInRepo` delegation. Resolved term: the dedup is recorded as a falsified-premise deferral with the equivalence table as evidence; byte-identical enforcement (the plan's own preservation constraint) outranks the dedup line item.
- Plan directs "type `ParsedHandoff` to what rules actually read"; `ParsedHandoff` already exists as a precise interface in `.claude/hooks/types/index.ts:218` — a leaf-02 read-only surface. Resolved term: the directive is satisfied by adopting the existing type at cast sites rather than editing the type.
- Plan's Stage-1 dedup wording ("single source in gates.ts") collides with its own Risk constraint ("no other `hook-state.ts` body edit lands before Stage 6"). Resolved: gates.ts exports the single source at Stage 1; hook-state.ts adopts it inside the Stage-6 split checkpoint.
- Plan records `loadRules()` caching as an open Stage-5 candidate; Stage-0 trace shows exactly one `loadRules()` per event, so the candidate is closed as rejected.

Review divergence recorded by Codex on 2026-07-02: the implementation surface does not currently satisfy the plan's Stage 7 verification contract because `bun run hooks:selftest` fails in the active worktree at `.claude/hooks/tests/test-library-injection.ts` (`dev-build-astro legacy injection remains byte-equivalent`). The first observed generated-prompt/fixture mismatch is in the injected CSP text around `style-src` / `img-src`. `bun run hooks:typecheck` and `bun run hooks:parity` were green in the same review pass. — Resolved in the C-fix repair pass: the fixture was stranded by the `improve-integrations` CSP change (pre-existing at this leaf's baseline, recorded as ledger item 1); regenerated under operator authorization, byte-identical to the fix leaf 03 landed on `main`; all gates now green natively in the worktree.

None else diverged during the implementation grounding pass. Two consultant-cited contracts were re-confirmed live at synthesis: the gate chains (`hooks:verify` chains six suites including `test:image-prop-wiring`, and `framework:verify` re-runs `hooks:verify` — `package.json:55,73`), which decided the two-tier gate cadence wording; and the four `fromLegacyFormat` double-cast sites all residing in `hook-state.ts` (lines 823, 1356, 1468, 1520 against `gates.ts:185`), which forced the explicit call-site-only early-touch authorization.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both consultant positions and both rebuttals into this execution brief; execution-control properties adopted with commit mechanics left to the runner, gate cadence de-duplicated per live `package.json` chains, `escapeRegex` dedup confirmed as landing per planning Decision 4, `hook-state.ts` early-touch collision resolved with explicit call-site-only authorization, side-effect map defined as schema-now/rows-from-live-evidence (2026-07-02).
- check-issue contract review by Claude (Checker LLM: Claude Fable 5, claude-fable-5): no required fixes; scope, frozen tokens, export surface, typecheck, parity, and three gated behavior suites independently re-verified in the worktree; verdict merge-ready, awaiting operator approval; phase held at C-ready with no transition call (2026-07-02).
- Review - Codex / GPT-5 Codex: contract review found the implementation not merge-ready; `hooks:selftest` fails and the required implementation evidence ledger is stale/missing; phase advanced to C-fix; review written into the worktree copy of this file (2026-07-02).
- C-fix repair pass by Claude (implementer, Claude Fable 5): `dev-build-astro.txt` fixture regenerated under operator authorization (converged byte-identical with leaf 03's independent fix on `main`); `hooks:verify` and `framework:verify` green natively in the worktree; forked plan copies reconciled — Codex subsection merged verbatim into this control-root ledger with verified fix items checked, worktree copy synced to full ledger content; ledger item 1 closed (2026-07-02).
- Re-check by Claude (Checker LLM: Claude Fable 5, claude-fable-5): all three Codex findings independently verified repaired in the worktree — `test-library-injection.ts` 17/0, `framework:verify` exit 0 natively, fixture byte-identical to `main`, plan copies byte-identical; no required fixes; verdict merge-ready, awaiting operator approval; phase held at C-ready with no transition call (2026-07-02).
