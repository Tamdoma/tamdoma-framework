# Implementation Brief

Source seed: `issues/open/unify-credential-env.md`. Inherits the decided planning brief at
`../planning/plan.md`.

## Inherited Intent Snapshot

**Requested change.** Implement one enforced, names-only root `.env.example` credential
index, a `framework:verify`-wired validator that keeps it in lockstep with declared
credentials, removal of the redundant `.claude/.env.example`, and a reconciled operator doc.

**Execution outcome sought.** `framework:verify` green; the validator fails on injected
drift; one committed example file; the operator doc agrees with the tree.

**Why this implementation matters now.** The credential-env convention has no enforced single
source today, and the live tree contradicts its own doc.

**Constraints and exclusions.** Names only, never values; secrets-only; preserve broadcast
routing/permissions; no parallel credential-index pattern.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue.
Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** `I-ready` after both implementation consultant positions plus
rebuttals and synthesis.

## Implementation Scope

Pending planning approval. Will be filled from the synthesized `planning/plan.md` decision,
covering the four workstreams: canonical index, validator + wiring + fixtures, redundant-file
removal, doc reconciliation.

## Non-Goals

Carried from planning: no parallel pattern, no committed secret value, no broadcast rewire,
no touching local gitignored `.env` files.

## Deliverables

Pending - mirror the planning deliverables once the grill resolves Forks A-H.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove
existing code when safe instead of layering parallel paths.

## Risks

- Validator surface coverage drift (a credential mechanism the scan does not enumerate).
- False-positive names (test fixtures, dynamic per-client names) breaking the build.
- Doc deletion breaking `docs:audit-drift` links.

## Ordered Execution Structure

Pending implementation-phase consult. Will be ordered after planning approval.

## Review Addendum

Pending.

## Regression Checklist

- `framework:verify` green end-to-end.
- `validators:verify-secret-env`, `test:index-urls-runner`, `test:ahrefs-env-runner` pass.
- Broadcast routing/permissions unchanged.

## Rollout Notes

Pending.

## Done Means

One enforced root `.env.example`, a green `framework:verify` with the new validator, the
redundant example removed, and a reconciled doc.

## Addendum Log

- Scaffolded with planning import. Implementation detail deferred until planning is approved.
