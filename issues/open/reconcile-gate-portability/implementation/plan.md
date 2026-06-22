# Implementation Brief — reconcile-gate-portability

## Inherited Intent Snapshot

- **Requested change:** Route the repo-root handoff path fields `run-reconcile.ts` consumes (`workspaces_root`, `log_path`) through `resolveRepoPathField` before any filesystem access, so the reconciliation gate runs portably (including Windows).
- **Execution outcome sought:** The core enumerates the real workspace `state.md` set and writes the log at the resolved path on any supported checkout.
- **Why this implementation matters now:** Pending planning approval; do not execute until planning synthesis is approved (`I-ready`).
- **Constraints and exclusions:** Portability fix only. No change to the reconciliation algorithm, liveness tiers, rename-pairing, or body-only field allowlist. Import normalization and regression guard are governed by the planning forks.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Issue reaches `I-ready` after planning is approved and implementation positions + synthesis are complete.

## Implementation Scope

Pending — populated after planning approval. Anchor surface: `run-reconcile.ts` `import.meta.main` CLI wrapper (lines 392-423) and its `import` header.

## Non-Goals

- No edits to `resolveRepoPathField` or `paths.ts`.
- No edits to the pure reconciliation helpers' logic.

## Deliverables

Pending planning approval.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending — to be drawn from the consultant implementation positions.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending.

## Regression Checklist

Pending — will include `bun run hooks:typecheck` and byte-identical deterministic output for already-correct POSIX inputs.

## Rollout Notes

Pending.

## Done Means

Pending planning approval.

## Grounding Anchors

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/hooks/infrastructure/paths.ts`

## Doc/Code Tensions

None observed during the planning grounding pass beyond those recorded in `planning/plan.md`; this section will be re-resolved during the implementation grounding pass.

## Addendum Log

- Scaffolded during seed import. Implementation planning not yet started; awaits planning approval.
