# 03 Runtime Validation

## Inherited Intent Snapshot

**Requested change:** Make skill/subroutine targeting enforceable in blueprints, handoffs, and hooks without breaking Direct Mode whole-skill invocation.

**Execution outcome sought:** When an external controller names subroutines, the framework verifies each one exists, matches the selected skill, and (in Blueprint Mode) matches the active phase's declared array verbatim in length, order, and content. When no subroutines are named, valid whole-skill invocation still works.

**Why this implementation matters now:** The skill-shape migration depends on external control. A blueprint or handoff that says `skill + subroutines: [...]` must be checked before spawn, or hidden routing mistakes remain possible.

**Constraints and exclusions:** Do not require subroutines everywhere. Do not migrate skill content here. Do not invent new orchestration policy beyond the agreed contract.

**Complexity posture:** Add narrow validation around explicit fields that already exist or are being formalized. Centralize the existing canonical reader before expanding type. Keep manifest precedence and existing parallel enforcement unchanged.

**Execution trigger:** Execute after `01-skill-shape-contract` and `02-meta-skill-enforcement` (both at `D-merge`).

## Implementation Scope

Migrate the runtime hook stack from the legacy singular `handoff.subroutine` (plus `inputs.subroutine` mirror) to the canonical plural `handoff.subroutines: string[]` settled by issue 01 decision 8. Per-entry validation, four-branch blueprint-to-handoff continuity, and consumer migration ship together so plural targets become enforceable end-to-end. The deprecation bridge stays open until every live singular reader is migrated, then a grep gate proves the tree is clean before singular removal.

## Non-Goals

- Do not add conditional context loading.
- Do not require all phases to name subroutines.
- Do not let subroutines chain other major phases.
- Do not change Task-vs-Skill spawn contract.
- Do not invent a multi-entry pairwise input-manifest rule (defer to a future contract decision if needed).
- Do not introduce a new cross-entry partition-uniformity policy in `validate-parallel-execution.ts` (preserve existing batch/unit/prep enforcement; do not block mixed partitions).

## Three-Layer Mental Model

The work organizes into three layers (Codex's framing) executed via ten ordered steps (Claude's execution detail). Steps 8ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ10 (tests, docs, removal) sit horizontally across all three layers.

- **Layer A ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Schema, types, reader (preparatory).** Centralize the canonical reader in `subroutine-registry.ts`, expand `HandoffObject`/`ParsedHandoff` to carry plural `subroutines?: string[]`, tighten the per-entry kebab-case regex, and flip `blueprint.schema.yaml` description text from "selectable set, not ordered" to "ordered allowlist; array order is execution order". No live behavior changes yet ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â the bridge accepts singular and plural symmetrically.
- **Layer B ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Handoff per-entry validation and consumer migration.** `validate-handoff-schema.ts` performs per-entry shape, file-existence, same-skill, and duplicate checks. The five live consumers and the resolver migrate to the centralized reader: `library-injection.ts` (plural union), `context-embed.ts` (units/* trigger-anywhere), `shared-promotion.ts` (per-entry ownership with cross-entry conflict block), `validate-parallel-execution.ts` (centralized reader; preserve existing partition checks), and `handoff-resolver.ts` (`--subroutines` flag, drop `inputs.subroutine` mirror write).
- **Layer C ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Blueprint-to-handoff continuity.** A new validation arm in `validate-handoff-schema.ts` (not `phase-sequence.ts`) compares `phase.subroutines` to `handoff.subroutines` via the four-branch rule when `mode === 'blueprint'`. Cached `parseBlueprintPhases` reads via the existing 2-second `phaseSkillCache` in `phase-actor.ts:220`.

## Target Surfaces

Live runtime consumers of the legacy singular field, all migrated under the bridge:

- `.claude/hooks/validation/validate-handoff-schema.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â per-entry validation + four-branch continuity
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â plural union + `legacy_full + plural` block
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `entries.some(e => e.startsWith('units/'))` trigger
- `.claude/hooks/infrastructure/shared-promotion.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â per-entry ownership; cross-entry conflict surfaces validator error
- `.claude/hooks/validation/validate-parallel-execution.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â migrate to centralized reader; preserve existing batch/unit/prep enforcement
- `.claude/hooks/infrastructure/handoff-resolver.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `--subroutines` repeatable flag; drop `inputs.subroutine` mirror write

Audit surface (centralization sweep, may already be plural-clean):

- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`

Centralized reader, types, schema, parser:

- `.claude/hooks/infrastructure/subroutine-registry.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â new exported `getCanonicalSubroutines(handoff)`
- `.claude/hooks/types/contracts.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `HandoffObject.subroutines?: string[]`
- `.claude/hooks/types/index.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `ParsedHandoff.subroutines?: string[]`
- `.claude/schemas/blueprint.schema.yaml` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â description flip + per-item `pattern`
- `.claude/hooks/infrastructure/phase-actor.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â read-only; `parseBlueprintPhases` and `phaseSkillCache` already plural

Docs:

- `.claude/workflow/orchestrator/handoff-schema.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Compatibility section update; four-branch continuity narrative
- `.claude/workflow/orchestrator/invoke-contract.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â plural examples and prose
- `.claude/workflow/orchestrator/handoff-drafting.md` and `input-resolution.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â resolver CLI updates

Tests:

- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â rewritten with plural fixtures + `legacy/` describe block
- New tests for the items in `## Verification`

## Required Behavior

- If a handoff carries non-empty `subroutines`, validate each entry's format (`<partition>/<name>`, lowercase kebab-case via `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`), with index in error.
- If a handoff carries non-empty `subroutines`, validate each entry's file exists at `.claude/skills/<skill>/subroutines/<partition>/<name>.md`, same-skill only.
- Reject duplicate entries within a single `subroutines` array.
- Manifest/input validation uses the first selected entry only (preserve current `loadSubroutineInputs` precedence). Later entries feed the consumers that need per-entry metadata (library union, context-embed trigger, shared-promotion ownership).
- Blueprint-to-handoff continuity (when `mode === 'blueprint'` and `(phase.name, phase.scope)` resolves):
  - both empty/omitted ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ pass (delegated)
  - phase non-empty, handoff non-empty ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ arrays must be deep-equal in length, order, and content; mismatch blocks with index-specific error
  - phase non-empty, handoff empty/omitted ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ block (`phase-subroutines-not-carried`)
  - phase empty/omitted, handoff non-empty ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ block (`handoff-subroutines-without-phase-controller`)
- If the blueprint resolves but the handoff phase does not, block with `phase-not-in-blueprint` (do not fall open).
- Direct Mode and follow-up orchestrator dispatches: handoff may omit/empty `subroutines`; SKILL.md will local-plan or run whole-skill. When non-empty, validate each entry as above (no continuity check).
- Per-entry block messages follow Codex's actionable format:
  ```text
  Subroutine file not found for <skill>: <entry>
  Expected: .claude/skills/<skill>/subroutines/<entry>.md
  ```
  Extend this index-and-path shape to all per-entry validation errors.

## Ordered Execution Plan

The bridge accepts singular and plural symmetrically through step 9. Step 10 closes the bridge.

1. **Layer A ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Centralize the reader (preparatory, no behavior change).** Move `getCanonicalSubroutineId` from `validate-handoff-schema.ts:75ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ97` to `.claude/hooks/infrastructure/subroutine-registry.ts` and export it. Inline its callers in `context-embed.ts:73ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ91`, `shared-promotion.ts:134`, `validate-parallel-execution.ts:138ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ143`, `library-injection.ts:71`. Audit `manifest-enforcement.ts` for any private `inputs.subroutine` or `handoff.subroutine` reads and route them through the same helper. Semantics identical (top-level canonical, `inputs.subroutine` warns + mirrors). `bun run hooks:verify` must pass with zero new errors.

2. **Layer A ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Expand `HandoffObject` and `ParsedHandoff` types.** Add `subroutines?: string[]` to `HandoffObject` in `.claude/hooks/types/contracts.ts` and to `ParsedHandoff` in `.claude/hooks/types/index.ts` next to existing `subroutine?: string`. Promote the centralized reader to `getCanonicalSubroutines(handoff): { entries: string[], source: 'plural' | 'singular' | 'mirror' | 'none', warnings: string[], errors: string[] }`. Rules: plural takes precedence; singular maps to a 1-entry array; mismatch between plural and singular is an error; `inputs.subroutine` mirror is the lowest-priority fallback with a warning.

3. **Layer A ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Tighten the per-entry format regex.** Replace `/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/` at `validate-handoff-schema.ts:749` with `/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/`. Apply the same pattern as a per-item `pattern` on `.claude/schemas/blueprint.schema.yaml` `subroutines`. Run `bun run framework:verify` to confirm no live skill catalog or in-tree handoff fixture is rejected by the tighter pattern.

4. **Layer B ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Per-entry handoff validation in `validate-handoff-schema.ts`.** Replace the singular-only block at `validate-handoff-schema.ts:745ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ756` with a plural-aware block that calls `getCanonicalSubroutines`, then iterates entries:
   - per-entry format check (tightened regex) with index in error;
   - per-entry `subroutineFileExists(h.skill, entry)` via `resolveSubroutinePath` indirection;
   - cross-entry duplicate check;
   - per-entry actionable error format (skill, entry, expected path).
   Manifest resolution: `loadSubroutineInputs` continues to use the first selected entry. No pairwise/fallback rule (deferred per Fork 1).

5. **Layer C ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Blueprint-to-handoff continuity inside `validate-handoff-schema.ts`.** Add a validation arm activated only when `h.mode === 'blueprint'` and `h.blueprint` and `h.phase` are present. Use `parseBlueprintPhases(h.blueprint)` from `phase-actor.ts:104` (cached via the existing 2s `phaseSkillCache`). Resolve phase by `(name, scope)`. Apply the four-branch rule listed in Required Behavior. Continuity stays in this validator ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â not duplicated into `phase-sequence.ts`, which keeps doing only sequence enforcement.

6. **Layer B ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Migrate the live consumers under the bridge.**
   - **`library-injection.ts`** (lines 66ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ95, `selectedLoadSet`): empty entries ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ `contract.full` (unchanged). Single entry ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ `contract.subroutines[entry]` (unchanged). Multiple entries ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ union `contract.subroutines[entry]` plus `contract.always`, deduplicated. `legacy_full + plural array` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ block `library-mode-mismatch-plural`. Extend `library-target-uncovered` (line 177) to list every uncovered entry.
   - **`context-embed.ts`** (line 114): replace `subroutineValue.startsWith('units/')` with `entries.some(e => e.startsWith('units/'))`. Other unit-spec embed validation unchanged.
   - **`shared-promotion.ts`** (lines 134ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ141, `resolveEffectiveOwnership`): empty entries ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ skill-level fallthrough (unchanged). Single entry ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ existing match (unchanged). Multiple entries ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ load `outputs_written` per entry; agreeing ownerships pass; disagreement returns a sentinel that surfaces `cross-entry-ownership-conflict` at the validator. `prepareHandoffOwnershipForExecution` (line 163) must not write partial state on conflict ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â block before writeback.
   - **`validate-parallel-execution.ts`**: lines 138ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ143 collapse to one call to `getCanonicalSubroutines`. Lines 320 and 395 (`[partition] = subroutine.split('/')`) iterate over entries that the existing partition rule applies to; preserve existing batch/unit/prep enforcement on each applicable entry. **No new cross-entry partition-uniformity rule.** `inferPhaseDefaultSubroutine` (lines 149ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ184) update: length === 0 returns null (unchanged); length === 1 infers that entry (unchanged); length > 1 infers the entire array.

7. **Layer B ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Resolver expansion (`handoff-resolver.ts`).** At lines 320ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ323, replace the singular write with `draftHandoff.subroutines = input.subroutines || (input.subroutine ? [input.subroutine] : undefined)`. Drop the `inputs.subroutine` mirror write ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â the mirror is read-only deprecated. CLI (lines 492ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ544): keep `--subroutine` as a backward-compat single-entry option mapped to a one-element array; add `--subroutines` as a repeatable flag preserving order; reject combining both with a CLI error. `loadSubroutineInputs` (line 526) uses the first-entry rule from step 4.

8. **Tests.** Replace `test-handoff-schema-subroutine-contracts.ts` with plural-form fixtures while keeping a small singular-form test set under a `legacy/` describe block. Add tests for:
   - 4-branch continuity matrix (4 cases: phase=ÃƒÆ’Ã‚Â¢Ãƒâ€¹Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦/non-ÃƒÆ’Ã‚Â¢Ãƒâ€¹Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â handoff=ÃƒÆ’Ã‚Â¢Ãƒâ€¹Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦/non-ÃƒÆ’Ã‚Â¢Ãƒâ€¹Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦);
   - phase resolution by `(name, scope)` and `phase-not-in-blueprint` block;
   - per-entry format failure with index in the error message;
   - cross-entry duplicate detection;
   - tightened regex rejects underscore and uppercase entries;
   - plural library union; `legacy_full + plural` block; uncovered entries listed;
   - units/* trigger-anywhere with mixed-partition arrays;
   - cross-entry ownership conflict (synthetic subroutines with conflicting `outputs_written.ownership` for the same path; assert validator blocks and shared-promotion never moves files);
   - `validate-parallel-execution.ts` plural reads do not bypass existing batch/unit/prep enforcement on applicable entries (no new partition-uniformity assertion);
   - resolver CLI: combined `--subroutine` and `--subroutines` rejected;
   - resolver writes `subroutines: string[]`; no `inputs.subroutine` mirror write;
   - deprecation bridge: singular-only handoff validates with deprecation warning; plural+singular mismatch blocks; plural+singular agreement passes with warning;
   - `parseBlueprintPhases` snapshot for an ordered plural array fixture.

9. **Layer A ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Docs alignment.**
   - `.claude/workflow/orchestrator/handoff-schema.md`: update Compatibility section (lines 116ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ130) to confirm plural is canonical and singular is bridge-only; add the four-branch continuity narrative under "Blueprint mode" (~line 84). The Compatibility subsection itself stays in place until step 10's cleanup.
   - `.claude/workflow/orchestrator/invoke-contract.md`: any `subroutine: <name>` examples or "SUBROUTINE: prep/[name]" prose updated to plural; verify `validate-parallel-execution.ts:318` cross-link to `#unit-execution-skill-spawning` still resolves.
   - `.claude/workflow/orchestrator/handoff-drafting.md` and `input-resolution.md`: resolver CLI examples updated to `--subroutines`.
   - `.claude/schemas/blueprint.schema.yaml:58ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ62`: description flips from "callable micro-capabilities (selectable set, not ordered)" to "ordered allowlist of callable subroutines for this phase. Format: [partition]/[name]. Array order is execution order; the spawned handoff must carry the same ordered array verbatim."

10. **Singular removal, gated.** Run `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` as cleanup prerequisites. Confirm zero non-deprecation hits (the centralized reader, the `legacy/` test describe block, and bridge-warning paths are the only acceptable references). When the live tree is clean: remove the singular field from `HandoffObject`, `ParsedHandoff`, the validator's deprecation-bridge fallback, the `legacy/` test describe block, and the `handoff-schema.md` Compatibility subsection. Then add the no-live-singular grep check to `bun run framework:verify` (or `contracts:verify`) as a permanent regression guard. Bounded static catalog audit lands in this same step: `framework:verify` parses each `SKILL.md` `## Subroutines` table (parseable rows only) and confirms each entry resolves to a real file under `subroutines/`; unstructured prose is audit-deferred.

## Decisions on Forks

The synthesis resolved three live forks. Convergence on every other point.

- **Fork 1 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Multi-entry input-manifest rule (Codex wins).** `loadSubroutineInputs` continues to use the first selected entry to pick the manifest. Claude's pairwise-identical-or-fallback rule is rejected as a new contract beyond issue 03 scope; it would also let divergent target requirements hide behind a parent-skill fallback. If multi-entry combined-input semantics later become necessary, it is a separate contract decision.
- **Fork 2 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Partition-uniformity policy in `validate-parallel-execution.ts` (Codex wins).** No new cross-entry partition-uniformity rule. The migration switches the file to the centralized reader and preserves existing batch/unit/prep enforcement on applicable entries. Claude's R5 carve-outs were a sign the rule was not stable enough for this issue. Cross-entry partition policy can be a follow-up if real workflows need it.
- **Fork 3 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Grep-gate framing (Codex wins).** During the bridge the grep necessarily hits the centralized helper and deprecation tests, so a permanent failing CI rule is phrased backward. Use the grep first as a cleanup prerequisite during step 10. Once the tree is clean and singular is removed, wire the no-live-singular check into `framework:verify` (or `contracts:verify`) as a permanent regression guard.

## Regression Checklist

- [x] Existing handoffs with omitted/empty `subroutines` still pass when valid.
- [x] Existing Direct Mode workflows are not forced into populating `subroutines`.
- [x] Blueprint phases with only `skill` (no `subroutines:`) still work.
- [x] Invalid per-entry subroutine format blocks with index-specific message.
- [x] Any missing subroutine file in the array blocks with the actionable error format.
- [x] Blueprint phase/handoff array mismatch (cardinality, order, content) blocks with index-specific message.
- [x] Blueprint phase resolution by `(name, scope)` succeeds for repeated skill names; lookup failure with available blueprint blocks via `phase-not-in-blueprint`.
- [x] Existing Structure A-partial / Structure B manifest fall-through tests continue to pass under first-entry rule.
- [x] Existing parallel/batch/unit/prep enforcement in `validate-parallel-execution.ts` continues to apply per applicable entry.
- [x] `library-injection.ts` `legacy_full + plural` blocks; uncovered entries listed.
- [x] `context-embed.ts` `units/*` trigger fires when any entry starts with `units/`.
- [x] `shared-promotion.ts` cross-entry ownership conflict surfaces validator error and never writes partial state.
- [x] Resolver rejects removed singular selected-target flag and accepts repeatable `--subroutines`.
- [x] Resolver no longer writes `inputs.subroutine`.
- [x] Singular bridge removed after migration; plural-only fixtures cover selected-target behavior.
- [x] Tightened regex rejects underscore and uppercase entries.
- [x] After step 10: `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` return zero hits.

## Verification

- [x] Final `bun run hooks:verify` passed in the main implementation run; this includes `hooks:typecheck`.
- [x] Final `bun run contracts:verify` passed in the main implementation run.
- [x] Final `bun run framework:verify` passed in the main implementation run.
- [x] Permanent no-live-singular grep-gate rule was added to `contracts:verify` and verified after step 10.
- [x] Tracker `issues/skill-shape-migration/README.md` row 03 advances on durable state changes (`I-synth -> I-ready -> C-ready -> D-merge`).

## Done Means

Explicit subroutine targets are externally controlled and hook-verified end-to-end: per-entry shape and existence, blueprint-to-handoff array equality with `(name, scope)` phase resolution, plural-aware library union, units/* trigger-anywhere, per-entry ownership with cross-entry conflict block, and resolver canonical plural output with no `inputs.subroutine` mirror. Direct Mode whole-skill execution remains valid. Singular `handoff.subroutine` and `inputs.subroutine` mirror are removed from the live tree and protected by a permanent grep-gate verify rule.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Review Addendum

- Last review date: 2026-04-26
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-03-runtime-validation
- Summary: Recheck confirms F0 raw-value repair landed at `subroutine-registry.ts:42`, the three Direct/Blueprint whitespace regression tests are present, the F2 dead singular parallel-validation scaffolding (`handoffSubroutine` parameter + `resolveSubroutine` helper) is gone, the no-live-singular grep returns zero hits, and all four verification gates pass. Issue stays at D-merge. One non-blocking residue noted for optional follow-up: `inferPhaseDefaultSubroutine` (singular wrapper) at `validate-parallel-execution.ts:178` is dead — same shape as the removed `resolveSubroutine` helper but missed in the F2 cleanup; not a contract failure.

### Findings

- None blocking. Substantive contract is delivered and verified.
- Residual cosmetic: `validate-parallel-execution.ts:178` defines `inferPhaseDefaultSubroutine` (singular wrapper around `inferPhaseDefaultSubroutines(skillName)[0]`) with zero call sites. Three-line deletion. Optional cleanup; does not block merge.

### Fix Checklist

- [x] Preserve exact selected-target values through validation (F0).
  - [x] Update `.claude/hooks/infrastructure/subroutine-registry.ts` so `getCanonicalSubroutines` keeps the empty/non-string guard but pushes the raw `value` into `entries`.
  - [x] Confirm the per-entry regex rejects whitespace-padded entries.
  - [x] Confirm Blueprint Mode compares raw handoff values verbatim against blueprint phase values.
  - [x] Add regression coverage in `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
    - [x] Direct Mode leading whitespace blocks with the per-entry-format error.
    - [x] Direct Mode trailing whitespace blocks with the per-entry-format error.
    - [x] Blueprint Mode whitespace-padded target blocks.
- [x] Remove dead singular parallel-validation scaffolding (F2).
  - [x] Remove `handoffSubroutine` from `ValidateParallelParams` and validation flow.
  - [x] Remove the unused singular `resolveSubroutine` helper.
  - [x] Convert `test-batch-prep-enforcement.ts` calls to plural `handoffSubroutines`.
- [x] Re-run `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` after the fix.
- [x] After repair, advance the worktree folder `C-fix-03-runtime-validation -> D-merge-03-runtime-validation` and update tracker row 03 to `D-merge` with the merge-ready done-evidence.
- [x] Recheck D-merge state after repair.
  - [x] Confirm active worktree, active index, and main checkout have exactly one `D-merge-03-runtime-validation` issue root.
  - [x] Confirm `getCanonicalSubroutines` preserves raw selected-target strings.
  - [x] Confirm whitespace-padded Direct and Blueprint Mode targets have regression coverage.
  - [x] Confirm exact `handoff.subroutine` and `inputs.subroutine` live selected-target grep returns zero hits.
  - [x] Re-run focused tests plus `hooks:verify`, `contracts:verify`, `framework:verify`, and `git --no-pager diff --check`.
- [ ] Optional follow-up (non-blocking): delete dead `inferPhaseDefaultSubroutine` singular wrapper at `validate-parallel-execution.ts:178-180`.

## Addendum Log

- Created as the runtime enforcement issue for skill/subroutine targeting.
- 2026-04-26: Codex QA review addendum authored by Codex using GPT-5 Codex. Review found implementation-blocking gaps in remaining singular consumers, per-entry parallel validation, shared-promotion conflict blocking, and plural regression coverage; issue remains `I-ready` for implementer repair before `C-ready`.
- 2026-04-26: Codex repair pass completed. Remaining singular readers were migrated or removed, the singular bridge was closed, plural regression coverage was expanded, `contracts:verify` now enforces the no-live-singular grep gate, and `bun run framework:verify` passed.
- 2026-04-26: Codex check-issue review authored by Codex using GPT-5 Codex. Review found that `getCanonicalSubroutines` trims selected-target entries before strict validation and blueprint continuity, allowing whitespace-padded targets to pass instead of being rejected as non-verbatim. Issue moved to `C-fix-03-runtime-validation`.
- 2026-04-25: Issue 01 contract reversal ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Validator must check each entry (shape, file existence, same-skill), enforce array order as execution order, and verify blueprint-to-handoff continuity (non-empty phase array carried verbatim). Schema work is an additive expansion of the existing optional field.
- 2026-04-26: Independent positions written by both consultants. Claude's position grounded in live code (`validate-parallel-execution.ts` identified as fifth consumer; `parseBlueprintPhases` already plural; canonical reader already private in `validate-handoff-schema.ts`). Codex rewrote its position to plural-first per issue 01 reversal. Both rebuttal addendums substantive; Codex also authored a rebuttal-of-rebuttal at user request.
- 2026-04-26: Implementation synthesis written. Convergence on plural-first migration, three-layer organizing model, ten ordered execution steps, centralized reader as step 1, four-branch continuity in `validate-handoff-schema.ts`, expanded consumer list, three-layer mental model, actionable per-entry error format, lowercase kebab-case regex, static catalog audit in `framework:verify`. Three forks resolved in Codex's favor: (1) first-entry manifest rule preserved over Claude's pairwise rule, (2) no new partition-uniformity policy in `validate-parallel-execution.ts`, (3) grep gate as cleanup prerequisite first then permanent verify rule after singular removal.
- 2026-04-26: User approved synthesis. Issue prefix advanced `I-synth ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ I-ready` in the worktree. Ready for execution via `implement-issue`.
- 2026-04-26: Claude independent check (Opus 4.7) re-ran all four verification gates clean and audited the live tree against the ten ordered steps. The migration shape is correct and the grep gate is permanent. The prior C-fix trim finding is still live in `subroutine-registry.ts:42` and uncovered by tests; one low-severity dead-parameter residue is noted in `validate-parallel-execution.ts`. Issue stays in `C-fix-03-runtime-validation` with an explicit repair checklist; advancement to `D-merge` is gated on the trim fix plus three whitespace-padded regression cases.
- 2026-04-26: Codex C-fix repair authored by Codex using GPT-5 Codex. Fixed the exact-value trim bug, added Direct and Blueprint Mode whitespace-padded regression tests, removed dead singular parallel-validation scaffolding, and verified with focused tests, `hooks:verify`, `contracts:verify`, exact singular grep, and `framework:verify`. Issue advanced to `D-merge-03-runtime-validation`.
- 2026-04-26: Codex check-issue recheck authored by Codex using GPT-5 Codex. Rechecked Claude's prior findings and the Codex F0 repair, confirmed no remaining findings, verified one live D-merge issue root in both checkouts, and reran focused tests, `hooks:verify`, `contracts:verify`, no-live-singular grep, `framework:verify`, and `git --no-pager diff --check`.
- 2026-04-26: Claude check-issue recheck (Opus 4.7) confirmed F0 trim repair at `subroutine-registry.ts:42` (raw `value` push), three whitespace regression tests at `test-handoff-schema-subroutine-contracts.ts:549-647` (Direct leading/trailing + Blueprint padded), F2 cleanup of `handoffSubroutine` parameter and `resolveSubroutine` singular helper, zero hits on `handoff.subroutine` and `inputs.subroutine` live greps, and clean `hooks:typecheck`, `hooks:verify`, `contracts:verify`, `framework:verify`. One non-blocking residue: dead `inferPhaseDefaultSubroutine` singular wrapper at `validate-parallel-execution.ts:178` (no callers); 3-line optional cleanup, does not block merge. Issue remains at D-merge.
