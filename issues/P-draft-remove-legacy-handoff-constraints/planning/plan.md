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
- No new feature flag, env var, or runtime opt-in for the removal.
- No blueprint-side migration sweep beyond what the grep audit surfaces.

## Deliverables

- Decision plan documenting the pure-deletion approach and the doc-update sweep.
- Implementation plan that lists every file to touch with exact removal granularity.
- Doc updates that leave no stale reference to `constraints` (as a handoff field) anywhere under `.claude/workflow/orchestrator/` or `.claude/docs/`.
- Continued passing run of the existing `operator_invariant_refs[]` test suite without any new test files added for `constraints`.

## Inputs Reviewed

- `issues/P-draft-remove-legacy-handoff-constraints.md` (imported seed)
- `.claude/workflow/orchestrator/handoff-schema.md`, `## Operator Invariants` and the migration line at line 95
- `.claude/workflow/orchestrator/handoff-drafting.md`, `## User Overlay`
- `.claude/workflow/orchestrator/input-resolution.md` line 67
- `.claude/hooks/types/contracts.ts` lines 80-127 (`HandoffObject`) and 174-187 (`UserOverlay`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` lines 60-70 (`OVERLAY_KEYS`), 226-235 (overlay merge), 326-340 (existing-handoff merge)
- `.claude/hooks/validation/validate-handoff-schema.ts` (target site for the rejection error)
- Predecessor merge commit `dac31b9f feat(handoff-constraint-propagation): finalize changes`

## Findings

- The passthrough today is purely a copy lane - the resolver copies `constraints` from overlay or existing-handoff into the draft, but no downstream validator reads it. Removing the lane is therefore behavior-preserving for any consumer that already moved to `operator_invariant_refs[]`.
- The user-overlay validator (unknown-top-level-key check) will start rejecting `constraints` automatically once it is removed from `OVERLAY_KEYS`. No new bespoke error code is strictly required, but a targeted, named regression case is needed so the rejection cannot silently regress.
- The doc surfaces that mention `constraints` are confined to the three orchestrator docs listed above. `.claude/docs/` has no remaining hits for `constraints` referring to the handoff field.
- Top-level handoff rejection of `constraints` is not enforced by `validate-handoff-schema`, and per the operator clarification it does not need to be: no real consumer ever authored the field, so a hard-rejection error and the accompanying test would be defensive scaffolding around a non-existent threat. The `HandoffObject` open-ended index signature already lets unknown top-level keys pass through silently, which is the intended deletion-as-if-it-never-existed behavior.
- `OVERLAY_KEYS` controls a stricter check: removing `'constraints'` from that list will cause the existing unknown-overlay-key validator to refuse any overlay that still carries it. That refusal is a free emergent property of the deletion, not a new code path - no separate regression test is added for it.

## Decision Framing

Resolved by the planning grill exchange and the operator override that followed it (see `## Addendum Log`); recorded here for the consultants' inputs:

1. **Rejection semantics for top-level `constraints`** - Resolved: pure deletion, no rejection. The operator confirmed that no consumer ever authored `constraints`, so building a validator error and a regression test around the absent field would add complexity without protecting any real workflow. The TypeScript field is deleted, the resolver copy lanes are deleted, and any straggler value passing through the open index signature is silently ignored - the intended "as if it never existed" behavior.
2. **Documentation sweep boundary** - Confirmed during the planning grounding pass. The three orchestrator docs (`handoff-schema.md`, `handoff-drafting.md`, `input-resolution.md`) plus the hook types and resolver are the full code-and-doc surface. Implementation must still run one repo-wide grep (excluding `issues/` and the imported seed) before merge to confirm no blueprint, skill manifest, or fixture still mentions handoff `constraints`. The known fixture `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` must be inspected and any stale `constraints` line removed if it pertains to the deleted handoff field.
3. **Rollout artifact** - Resolved: clean cut, no broadcast. The removal lands as one routine deprecation-completion commit on the worktree branch with no `cast-broadcast-framework-update` payload and no separate changelog block in the orchestrator docs.

## Detailed Checklist

- [ ] Remove `constraints?: unknown` field plus `@deprecated` JSDoc block from `HandoffObject` (`.claude/hooks/types/contracts.ts`).
- [ ] Remove `constraints?: unknown` field plus `@deprecated` JSDoc block from `UserOverlay` (same file).
- [ ] Remove `'constraints'` from `OVERLAY_KEYS` in `.claude/hooks/infrastructure/handoff-resolver.ts`.
- [ ] Remove the `if (overlay.constraints !== undefined) draft.constraints = overlay.constraints;` line in the overlay merge path.
- [ ] Remove the `if (existing.constraints !== undefined) draftHandoff.constraints = existing.constraints;` line in the existing-handoff merge path.
- [ ] Update `.claude/workflow/orchestrator/handoff-schema.md` to drop the compatibility paragraph at line 95. Do not document any new validator error; leave nothing that references the deleted field.
- [ ] Update `.claude/workflow/orchestrator/handoff-drafting.md` to drop `constraints` from the User Overlay allowed-keys list.
- [ ] Update `.claude/workflow/orchestrator/input-resolution.md` to drop `constraints` from the allowed-overlay-keys prose.
- [ ] Inspect `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt`; remove any line referencing the deleted handoff `constraints` field if present. Re-run the snapshot consumer to confirm the fixture stays in sync.
- [ ] Grep the repo (excluding `issues/` and the imported seed) for any remaining `constraints` reference that pertains to the handoff field and resolve it.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` and confirm the existing operator-invariant test suite still passes unchanged.
- [ ] Update `.claude/docs/reference-index.md` only if any referenced file's purpose changes materially; no change is expected.

## Acceptance Criteria

- `constraints` is removed from `HandoffObject` and `UserOverlay` TypeScript declarations, including the `@deprecated` JSDoc blocks.
- `constraints` is removed from `OVERLAY_KEYS` and from both resolver copy lanes.
- `validate-handoff-schema.ts` is unchanged - no new error code, no new rejection branch.
- `handoff-schema.md`, `handoff-drafting.md`, and `input-resolution.md` carry no remaining mention of the `constraints` field.
- No new test file or test case is added for `constraints`. The existing `operator_invariant_refs[]` regression coverage continues to pass unchanged.
- A repo-wide grep (excluding `issues/` and the imported seed) returns no remaining reference to the deleted handoff `constraints` field.
- `bun run hooks:typecheck` and `bun run hooks:verify` both pass on the change.
- The removal lands as one routine commit on the worktree branch with no broadcast and no separate changelog block.

## Done Means

- One PR-shaped commit on a worktree branch with the deletions, the doc updates, and the new regression cases.
- No remaining `constraints` reference under `.claude/hooks/`, `.claude/workflow/`, or `.claude/docs/` that refers to the handoff field.
- `framework:verify` (and the linked typecheck) green.
- Issue advances to `I-ready-remove-legacy-handoff-constraints` after planning synthesis is approved and implementation synthesis lands.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` - the consumer of `operator_invariant_refs[]` that must continue to pass after the removal.

### Documentation

- `.claude/docs/reference-index.md` - consulted to scope the doc and hook surfaces touched by `constraints`.
- `.claude/docs/llm-context.md` - vocabulary anchor for `operator_invariant_refs[]` and forward-binding contracts.
- `.claude/docs/framework-overview.md` - vocabulary anchor for the resolver and validator lanes.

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
