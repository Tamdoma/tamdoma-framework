# Planning Plan - Remove Legacy Handoff Constraints

## User Intent Snapshot

- Requested change: Delete the deprecated `constraints?: unknown` field from `handoff-v1` as if it had never existed - TypeScript types, resolver pass-through, allowed user-overlay keys, and the docs that mention it. No new validator error code, no new rejection branch, no new test scaffold around the absent field.
- Outcome sought: `operator_invariant_refs[]` is the only resolver-populated forward-binding contract surface on `handoff-v1`; `constraints` is gone from every legal surface and from every doc that ever mentioned it. The framework reads as though the field never existed.
- Why this matters now: The operator has confirmed that `constraints` was never adopted by any real consumer - no project ever authored a handoff against it. The deprecation was preserved out of caution, not out of need. Keeping the dead field in place advertises a phantom contract that no validator enforces and that no human ever used, which is exactly the kind of complexity worth deleting cleanly.
- Constraints and exclusions: Do not change `operator_invariant_refs[]` shape, the `INV-N` schema, the `artifact-presence` / `artifact-matrix` recipe set, or any other resolver behavior. Do not add a new validator error, a hard-rejection branch, or new regression coverage specifically for `constraints` - there is nothing to reject because the field is being deleted from every legal surface. Do not introduce a runtime feature flag.
- Decision trigger: Met. The operator confirmed that no consumer ever authored `constraints` and that the removal should proceed as a pure deletion now.

## Scope

- `.claude/hooks/types/contracts.ts` - delete the deprecated `constraints?: unknown` field on `HandoffObject` and on `UserOverlay`, plus the `@deprecated` JSDoc blocks that introduce them.
- `.claude/hooks/infrastructure/handoff-resolver.ts`:
  - Remove `'constraints'` from `OVERLAY_KEYS` so user-overlay top-level validation rejects it as unknown.
  - Remove the two resolver copy lines that propagate `constraints` from user overlay and from existing handoffs into the draft.
- `.claude/workflow/orchestrator/handoff-schema.md` - drop the deprecated-compatibility passthrough paragraph (currently at line 95).
- `.claude/workflow/orchestrator/handoff-drafting.md` - remove `constraints` from the Allowed top-level keys list under `## User Overlay`.
- `.claude/workflow/orchestrator/input-resolution.md` - remove `constraints` from the prose list of allowed `user_overlay` top-level keys.
- Regression coverage: No new tests are added for `constraints` itself - the field is being deleted, not gated. The existing operator-invariant test suite (`test-validate-handoff-schema-invariants.ts` and `test-handoff-resolver.ts` from the predecessor) continues to cover `operator_invariant_refs[]` resolver-ownership and propagation, and `bun run hooks:verify` must still pass after the removal.

## Non-Goals

- No change to `operator_invariant_refs[]` shape, propagation semantics, supersession rules, or workspace-scoping behavior.
- No change to `INV-N.md` declaration shape, recipe kinds (`artifact-presence`, `artifact-matrix`), or the operator-invariant schema (`.claude/schemas/operator-invariant.schema.yaml`).
- No change to verifier behavior for `verify/invariant-adherence`.
- No new validator error code, no new hard-rejection branch in `validate-handoff-schema.ts`, no new regression test specifically for the absent field. The deletion is silent - the field is gone, nothing replaces it.
- No narrowing of the `HandoffObject` open `[key: string]: unknown` index signature. That signature governs unrelated forward-compatibility for other top-level handoff keys and is out of scope for this issue.
- No new feature flag, env var, or runtime opt-in for the removal.
- No blueprint-side migration sweep beyond what the grep audit surfaces.

## Deliverables

- Decision plan documenting the pure-deletion approach and the doc-update sweep.
- Implementation plan that lists every file to touch with exact removal granularity.
- Doc updates that leave no stale reference to `constraints` (as a handoff field) anywhere under `.claude/workflow/orchestrator/` or `.claude/docs/`.
- Continued passing run of the existing `operator_invariant_refs[]` test suite without any new test files added for `constraints`.

## Inputs Reviewed

- `issues/P-synth-remove-legacy-handoff-constraints.md` (imported seed; renamed in step with this phase's state prefix)
- `.claude/workflow/orchestrator/handoff-schema.md`, `## Operator Invariants` and the migration line at line 95
- `.claude/workflow/orchestrator/handoff-drafting.md`, `## User Overlay`
- `.claude/workflow/orchestrator/input-resolution.md` line 67
- `.claude/hooks/types/contracts.ts` lines 80-127 (`HandoffObject` including the open `[key: string]: unknown` index signature at line 126) and lines 174-187 (`UserOverlay`, no open index signature)
- `.claude/hooks/infrastructure/handoff-resolver.ts` lines 60-70 (`OVERLAY_KEYS`), 226-235 (overlay merge), 292-309 (`validateUserOverlayShape()`), 326-340 (existing-handoff merge)
- `.claude/hooks/validation/validate-handoff-schema.ts` (confirmed zero `constraints` references)
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` (pre-classified: the only `constraints` hits are humanizer "cumulative-signal constraints," not the handoff field)
- Predecessor merge commit `dac31b9f feat(handoff-constraint-propagation): finalize changes`
- Planning consultants `planning/claude.md` and `planning/codex.md` plus their owned rebuttal addendums

## Findings

- The passthrough today is purely a copy lane - the resolver copies `constraints` from overlay or existing-handoff into the draft, but no downstream validator reads it. Removing the lane is therefore behavior-preserving for any consumer that already moved to `operator_invariant_refs[]`. `validate-handoff-schema.ts` has zero `constraints` references, which confirms no consumer reads the field.
- The user-overlay validator (unknown-top-level-key check at `validateUserOverlayShape()`) will start rejecting `constraints` automatically once it is removed from `OVERLAY_KEYS`. No new bespoke error code is required; the existing unknown-overlay-key validator is the test surface.
- The doc surfaces that mention the handoff `constraints` field are confined to the three orchestrator docs listed in `## Scope`. `.claude/docs/` has no remaining hits for `constraints` referring to the handoff field.
- Two emergent asymmetries follow from the deletion and should not surprise the implementer:
  - `HandoffObject` carries an open `[key: string]: unknown` index signature, so a stray `constraints` value in an existing handoff JSON read from disk will pass through the type system silently. Once the resolver's two copy lanes are gone, that stray value lands only in the source JSON, never in a new draft. This is the intended "as-if-never-existed" behavior.
  - `UserOverlay` does NOT carry an open index signature, so the moment `'constraints'` is removed from `OVERLAY_KEYS`, `validateUserOverlayShape()` will throw `Unknown overlay top-level key: constraints` on any overlay still authoring the field. The brief intentionally does not add a separate test for this; the existing unknown-overlay-key validator is the test surface.
- Top-level handoff rejection of `constraints` is not enforced by `validate-handoff-schema`, and per the operator clarification it does not need to be: no real consumer ever authored the field, so a hard-rejection error and the accompanying test would be defensive scaffolding around a non-existent threat.
- Unrelated `constraints` hits exist across the repo and must not be touched. Cached classification (starting list for the implementer): `.claude/workflow/orchestrator/startup.md`, `domain-routing.md`, `craftsmanship.md`, `input-manifest.md`, `.claude/docs/input-manifests.md`, `browser-pack-authoring.md`, `creating-components.md` all use `constraints` in unrelated senses (input-manifest `one_of` constraints, scope constraints in browser packs, project constraints in operator interviews, writing-quality constraints, component-input constraints). The durable rule supersedes the list: delete only hits that make `constraints` a legal handoff or `user_overlay` surface; classify ordinary English uses, input-manifest `one_of` constraints, browser-pack scope constraints, writing-quality constraints, and issue-series `constraints_and_exclusions` fixture text as non-handoff references.

## Decision Framing

Resolved by the planning grill exchange, the operator override that followed it, and the consultant convergence captured in synthesis (see `## Addendum Log`):

1. **Rejection semantics for top-level `constraints`** - Resolved: pure deletion, no rejection. The operator confirmed that no consumer ever authored `constraints`, so building a validator error and a regression test around the absent field would add complexity without protecting any real workflow. The TypeScript field is deleted, the resolver copy lanes are deleted, and any straggler value passing through the open index signature is silently ignored - the intended "as if it never existed" behavior.
2. **Documentation sweep boundary** - Resolved: the three orchestrator docs (`handoff-schema.md`, `handoff-drafting.md`, `input-resolution.md`) plus the hook types and resolver are the full code-and-doc surface. Implementation runs one PowerShell-safe `rg --hidden` grep pair (excluding `issues/` and the imported seed) before merge to confirm no blueprint, skill manifest, or fixture still mentions the handoff `constraints` field. Apply the durable classification rule, not the file enumeration alone.
3. **Rollout artifact** - Resolved: clean cut, no broadcast. The removal lands as one routine deprecation-completion commit on the worktree branch with no `cast-broadcast-framework-update` payload and no separate changelog block in the orchestrator docs.

## Detailed Checklist

### Hook type and resolver deletions

- [ ] Delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `HandoffObject` (`.claude/hooks/types/contracts.ts:96-99`).
- [ ] Delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `UserOverlay` (`.claude/hooks/types/contracts.ts:178-181`).
- [ ] Do not narrow the `HandoffObject` open `[key: string]: unknown` index signature at `.claude/hooks/types/contracts.ts:126`. Out of scope.
- [ ] Remove the `'constraints'` element from `OVERLAY_KEYS` (`.claude/hooks/infrastructure/handoff-resolver.ts:60-70`). Leave ordering of remaining keys unchanged.
- [ ] Delete `if (overlay.constraints !== undefined) draft.constraints = overlay.constraints;` at `.claude/hooks/infrastructure/handoff-resolver.ts:229`.
- [ ] Delete `if (existing.constraints !== undefined) draftHandoff.constraints = existing.constraints;` at `.claude/hooks/infrastructure/handoff-resolver.ts:333`.
- [ ] Confirm `.claude/hooks/validation/validate-handoff-schema.ts` is unchanged after the diff. No new error code, no new branch.

### Doc deletions

- [ ] Delete the deprecated-compatibility paragraph at `.claude/workflow/orchestrator/handoff-schema.md:95` along with its surrounding blank line. Do not replace it with a "removed in vX.Y" sentence; the doc should read as though the field never existed.
- [ ] Delete the `` `constraints` `` bullet from `.claude/workflow/orchestrator/handoff-drafting.md` `## User Overlay` allowed-keys list (line 62).
- [ ] Rewrite the inline allowed-keys list at `.claude/workflow/orchestrator/input-resolution.md:67` to drop `constraints` while preserving the sentence shape. The inline list becomes `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta`.

### Fixture inspection

- [ ] Inspect `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt`; confirm its `constraints` hits are humanizer "cumulative-signal constraints," not the handoff field. Do not modify the fixture.

### Repo-wide grep sweep (PowerShell-safe)

- [ ] Run `rg --hidden -n "constraints" .claude .spec package.json --glob "!issues/**"`.
- [ ] Run `rg --hidden -n "constraints" . --glob "tsconfig*.json" --glob "!issues/**"`. The two-grep form avoids the Windows-PowerShell `os error 123` that a bare `tsconfig*.json` operand triggers in rg.
- [ ] Apply the durable classification rule to each remaining hit: delete only hits that make `constraints` a legal handoff or `user_overlay` surface; leave ordinary English uses, input-manifest `one_of` constraints, browser-pack scope constraints, writing-quality constraints, and issue-series `constraints_and_exclusions` fixture text untouched.
- [ ] Do not edit `.claude/workflow/orchestrator/startup.md`, `domain-routing.md`, `craftsmanship.md`, `input-manifest.md`, `.claude/docs/input-manifests.md`, `browser-pack-authoring.md`, or `creating-components.md`; their `constraints` hits are unrelated to the handoff field (cached classification - verify against the durable rule).

### Verification

- [ ] Run `bun run hooks:typecheck`; confirm zero new errors and zero changes to other files' diagnostics.
- [ ] Run `bun run hooks:verify`; confirm the existing operator-invariant test suite (`test-validate-handoff-schema-invariants.ts`, `test-handoff-resolver.ts`) passes unchanged.
- [ ] Inspect those two test files only for compile fallout from the type-field deletions; do not add a new absent-field test.
- [ ] Confirm `.claude/docs/reference-index.md` requires no update (purpose strings for the touched files do not change).

### Rollout

- [ ] Commit as one routine deprecation-completion commit on the worktree branch. No broadcast, no separate changelog block in the orchestrator docs.

## Acceptance Criteria

- `constraints` is removed from `HandoffObject` and `UserOverlay` TypeScript declarations, including the `@deprecated` JSDoc blocks.
- `constraints` is removed from `OVERLAY_KEYS` and from both resolver copy lanes.
- `validate-handoff-schema.ts` is unchanged - no new error code, no new rejection branch.
- The `HandoffObject` open `[key: string]: unknown` index signature is unchanged.
- `handoff-schema.md`, `handoff-drafting.md`, and `input-resolution.md` carry no remaining mention of the handoff `constraints` field.
- No new test file or test case is added for `constraints`. The existing `operator_invariant_refs[]` regression coverage continues to pass unchanged.
- The two PowerShell-safe `rg --hidden` greps return no remaining reference to the deleted handoff `constraints` field after the durable classification rule is applied.
- `bun run hooks:typecheck` and `bun run hooks:verify` both pass on the change.
- The removal lands as one routine commit on the worktree branch with no broadcast and no separate changelog block.

## Done Means

- One commit on a worktree branch with the typed-field deletions, the resolver copy-lane deletions, the `OVERLAY_KEYS` entry deletion, and the three orchestrator doc updates.
- No new test file or test case for `constraints`. The existing operator-invariant test suite (`test-validate-handoff-schema-invariants.ts`, `test-handoff-resolver.ts`) is the verification surface and passes unchanged.
- No remaining `constraints` reference under `.claude/hooks/`, `.claude/workflow/`, or `.claude/docs/` that names the handoff field.
- `bun run hooks:typecheck` and `bun run hooks:verify` both green on the change.
- Issue advances to `I-ready-remove-legacy-handoff-constraints` after planning synthesis is approved and implementation synthesis lands.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` - the consumer of `operator_invariant_refs[]` that must continue to pass after the removal.

### Documentation

- `.claude/docs/reference-index.md` - consulted to scope the doc and hook surfaces touched by `constraints`.
- `.claude/docs/llm-context.md` - vocabulary anchor for `operator_invariant_refs[]` and forward-binding contracts.
- `.claude/docs/framework-overview.md` - vocabulary anchor for the resolver and validator lanes.
- `.claude/docs/concepts.md` - vocabulary anchor for forward-binding invariants and resolver ownership.

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` - declares the `handoff-v1` field set, the compatibility line targeted for removal, and the `operator_invariant_refs[]` resolver-ownership contract.
- `.claude/workflow/orchestrator/handoff-drafting.md` - declares the allowed `user_overlay` top-level keys including the `constraints` entry to be removed.
- `.claude/workflow/orchestrator/input-resolution.md` - prose mirror of the allowed-overlay-keys list.

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- None consulted during the planning grounding pass.

## Doc/Code Tensions

None observed during the planning grounding pass. The three orchestrator docs and the three hook surfaces agree that `constraints` is a deprecated passthrough scheduled for removal after one release.

## Addendum Log

- 2026-05-23 - Imported from `issues/P-draft-remove-legacy-handoff-constraints.md` and seeded into the canonical planning brief structure under the Tamdoma consult-issue variant.
- 2026-05-23 - Planning grill pass: operator resolved three forks - hard reject top-level `constraints`, migration window confirmed elapsed, clean-cut rollout with no broadcast.
- 2026-05-23 - Operator override after the explain pass: no consumer ever authored `constraints`, so the hard-rejection branch and its regression test are dropped. The removal becomes a pure deletion with no validator changes and no new tests around the absent field.
- 2026-05-23 - Planning synthesis: both consultants converged on pure deletion. Synthesis repaired the `## Done Means` "new regression cases" wording, replaced `framework:verify` with `bun run hooks:typecheck` and `bun run hooks:verify`, adopted the PowerShell-safe two-grep `rg --hidden` form, merged Claude's unrelated-hits enumeration with Codex's durable classification rule, dropped Claude's `I-ready -> C-ready` checklist item (implementation-phase guidance), and added the open `[key: string]: unknown` index signature preservation to `## Non-Goals` and `## Acceptance Criteria`. Issue advanced from `P-draft` to `P-synth` in both checkouts.
