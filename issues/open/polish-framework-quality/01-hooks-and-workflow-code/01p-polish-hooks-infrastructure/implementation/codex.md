# Position

Codex's implementation position: this leaf is not execution-ready from the current implementation brief alone. `implementation/plan.md` is still a scaffold, while `planning/plan.md` already contains the synthesized execution contract; implementation synthesis should therefore promote the planning decision into a concrete implementation plan before any code edit begins.

The code pass should be deliberately boring: freeze observable behavior first, land small compile-time and duplication fixes next, measure hot paths before and after, and attempt the `hook-state.ts` facade split only as the final checkpoint. The registered hook lanes are separate Bun commands across UserPromptSubmit, PreToolUse, and PostToolUse, so implementation risk is both runtime behavior and per-invocation module-load cost, not just the Task/Skill enforcement path (`.claude/settings.json`, `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts`).

The implementation must keep every external import path and export name stable unless all importers are inside `.claude/hooks/infrastructure/`. `index.ts`, pretool hooks, posttool hooks, and userprompt hooks import infrastructure modules directly, so an in-leaf rename can still break cross-leaf runtime entrypoints (`.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/posttool/posttool-task.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`).

The planning synthesis is correct to treat existing success-shaped behavior as frozen or deferred unless the change is provably runtime-erased. `pretool-task.ts` and `pretool-skill.ts` intentionally fail open before enforcement and fail closed during enforcement, while `engine.ts` logs rule load/execution errors and continues; this leaf should document those as deferred findings rather than "fix" them during polish (`.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`).

# Recommended Direction

Rewrite `implementation/plan.md` during synthesis into an execution-grade contract with these ordered workstreams.

1. Freeze and baseline.
   - Carry forward the frozen token/export map from `planning/plan.md`.
   - Generate the 56-file inventory from `.claude/hooks/infrastructure/**`.
   - Build a hot/cold matrix from every command registered in `.claude/settings.json`, then confirm imports with `index.ts`, pretool, posttool, and userprompt entrypoints (`.claude/settings.json`, `.claude/hooks/index.ts`).
   - Record green baselines for `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, and `framework:verify`; these scripts exist in `package.json`.

2. Land low-risk quality fixes before structural moves.
   - Remove the lone `as any` in `verification-gate-failure.ts` by tightening the handoff shape, not by adding guards (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/types/index.ts`).
   - Narrow `fromLegacyFormat` call types so the four `as unknown as Record<string, unknown>` casts in `hook-state.ts` disappear without changing gate behavior (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/gates.ts`).
   - Type the handoff fields rules actually read, because `NormalizedInvocation.handoff` already points at `ParsedHandoff | null` and most recurring casts are compensating for incomplete field typing (`.claude/hooks/types/index.ts`, `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`).

3. Deduplicate only where ownership is clean.
   - Prefer `paths.resolveInRepo` over the two private clones in `manifest-enforcement.ts` and `deliverable-verification.ts` after an input/output equivalence table (`.claude/hooks/infrastructure/paths.ts`, `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`, `.claude/hooks/infrastructure/deliverable-verification.ts`).
   - Move `TIMING_DEFAULTS` to one owner only if the before/after TTL behavior is recorded for every gate that consumes it (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/gates.ts`).
   - Treat `escapeRegex`/`escapeRegExp` as optional dedup: keep it local if a shared helper creates ownership noise; add a tiny in-leaf helper only with an escaping-equivalence note (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`).

4. Handle hot-path performance as measured work.
   - Baseline registered-entrypoint startup/runtime cost with throwaway one-event spawned-process harnesses, not committed files.
   - Precompute the `detectSkillNameFromText` candidate list only if the benchmark shows benefit, because it currently rebuilds and sorts registry candidates and compiles a RegExp per candidate per call (`.claude/hooks/infrastructure/enforcement/normalize.ts`).
   - Add rule-list caching only if trace evidence shows same-event double loading through `getApplicableRules()` plus `listRules()`; preserve the `TAMDOMA_DEV_MODE === 'true'` cache-clearing branch exactly (`.claude/hooks/infrastructure/enforcement/engine.ts`).

5. Leave `hook-state.ts` for last.
   - First write a side-effect and module-init-order map for state file reads/writes, lock handling, pending-log counters, checkpoint/state.md sync, git signal emission, and phase advancement.
   - Preserve `hook-state.ts` as the facade module path.
   - Convert inline `require('./git-signals')` and `require('./phase-actor')` only if the split proves the cycle is gone; otherwise leave them with narrow constraint comments (`.claude/hooks/infrastructure/hook-state.ts`).
   - Run `hooks:selftest` immediately before and after the split attempt; abort only that checkpoint if module-init order drifts.

# Risks

- The largest risk is false confidence from a green typecheck. The observable contract includes halt tokens, hook output JSON, warnings, side effects in `.spec`, and state.md synchronization, so every changed file needs a parity note and a gate-backed check.
- The current `implementation/plan.md` scaffold is too thin to guide implementation. Starting code edits before synthesis would lose the planning decisions about hot/cold classification, frozen exports, deferred findings, and the conditional `hook-state.ts` split.
- A facade split can preserve imports but still increase startup cost if hot entrypoints import the facade and the facade imports every split module. Any performance claim must be measured at registered-entrypoint level, not inferred from file size (`.claude/settings.json`, `.claude/hooks/infrastructure/hook-state.ts`).
- Fixing pre-existing catch/continue behavior would be tempting but out of scope. Those behaviors are visible runtime contracts in hook entrypoints and the enforcement engine, so this leaf should record them unless a one-line runtime-equivalent type cleanup removes only unsafety (`.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`).
- `normalize.ts` is tied to the Agent/Task canonicalization prose and regression test. Implementation should keep helper bodies byte-identical unless the implementation plan explicitly authorizes a coordinated triple update, which this leaf does not (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/hooks/infrastructure/enforcement/normalize.ts`).

# Simpler Alternative

If synthesis wants a lower-risk execution path, skip the `hook-state.ts` facade split entirely for this leaf. Ship the type tightening, ownership-clean deduplication, runtime-erased normalize cleanup, benchmarked hot-path reductions, parity notes, and deferred-findings ledger. This still satisfies the quality pass while avoiding the one structural move most likely to disturb module initialization.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into a concrete execution plan before code edits.
- [ ] Preserve the planning decision's frozen-token and frozen-export maps in the implementation plan.
- [ ] Build the full registered-entrypoint hot/cold matrix from `.claude/settings.json` and live imports.
- [ ] Baseline all required gates listed in `package.json`.
- [ ] Inventory all `.claude/hooks/infrastructure/**` files and identify cross-leaf importers before renaming or moving anything.
- [ ] Make type-only fixes first: remove `as any`, narrow legacy gate typing, and reduce handoff casts.
- [ ] Deduplicate only the three named candidates, each with an equivalence table.
- [ ] Keep `normalize.ts` runtime-erased and run the normalization regression plus parity gate after touching it.
- [ ] Measure hot-path candidates before and after; keep only measured wins.
- [ ] Attempt the `hook-state.ts` split last, behind a side-effect map and before/after `hooks:selftest`.
- [ ] Record one parity note per changed file, one equivalence note per dedup, and a deferred finding for every larger behavior repair left out of scope.

## Rebuttal Addendum

Claude's staged execution shape is largely compatible with Codex's position and should influence synthesis. I agree with three implementation-level calls: keep enforcement rule default exports because `engine.ts` deliberately loads `mod.default || mod`; make the `hook-state.ts` side-effect map a written artifact before any split; and baseline hot paths before claiming performance wins (`.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/settings.json`).

The main correction I would make is to separate reversible work boundaries from mandatory commit topology. Claude's "checkpoint commits at module-group granularity" is good implementation discipline, but the execution plan should not make a specific commit cadence part of the functional contract. The plan should require scoped, independently reversible stages, pathspec-limited staging, same-checkpoint parity notes, and clean abort rules; the exact commit mechanics belong to the implementation runner and lifecycle tooling, especially because issue artifacts remain authoritative in the primary checkout while implementation may run in a managed worktree (`.claude/docs/framework-overview.md`, `issues/.scripts/lifecycle.ts`).

I also agree with the two-tier gate cadence, but synthesis should word it without redundant full-suite inflation. `package.json` shows `hooks:verify` already chains `hooks:typecheck`, `hooks:selftest`, `hooks:parity`, library verification, mojibake scanning, and image-prop wiring, while `framework:verify` chains `hooks:verify` again. Per-stage boundaries should therefore name the required high-level gates once, and per-checkpoint gates should be scoped to `hooks:typecheck`, `hooks:parity`, and directly relevant selftests when a direct selftest is knowable (`package.json`).

Claude's Stage 0 table proposal is stronger than my original wording and should land, with one constraint: synthesis should define the table schema, while implementation fills the rows from live evidence as it works. The side-effect table must not become invented planning prose. If a `hook-state.ts` responsibility group cannot be mapped to module state, import-time effects, external importers, and exercising tests, that group stays in the facade or the split aborts for that checkpoint (`.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/index.ts`).

The implementation synthesis should therefore merge the two positions this way: keep Codex's behavior-freeze and "hook-state last" guardrails; adopt Claude's staged evidence model, default-export non-conversion, and written side-effect table; soften commit-specific language into reversible stage boundaries; and simplify verification wording so the plan is strict without encouraging slow duplicate gate runs.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding only; peer consultant file not read (2026-07-01).
- Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum not read (2026-07-02).
