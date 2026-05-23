# Seed Report: Remove Legacy Handoff Constraints

## Intent

Remove the deprecated `constraints?: unknown` passthrough from `handoff-v1` after one release of `operator_invariant_refs[]` migration time.

## Scope

- Delete the legacy `constraints` type fields from `HandoffObject` and `UserOverlay`.
- Remove `constraints` from allowed user overlay keys.
- Remove resolver pass-through copying for `constraints`.
- Update handoff documentation to remove the compatibility note.
- Add regression coverage that `constraints` is rejected and `operator_invariant_refs[]` remains resolver-owned.

## Deliverables

- Planning consult folder for the removal issue.
- Implementation plan after planning synthesis.
- Hook and resolver regressions covering rejection of legacy `constraints`.
- Documentation updates for the post-migration handoff schema.

## Blocked Until

The `handoff-constraint-propagation` implementation has shipped and consumers have had one release to migrate.
