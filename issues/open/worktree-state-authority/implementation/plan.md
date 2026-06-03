# Implementation Plan

Status: Pending planning approval. This execution brief is a forward scaffold seeded during issue import. It is not authoritative until `planning/plan.md` is synthesized and approved (`P-synth -> I-draft`).

## Inherited Intent Snapshot

Requested change: Make the primary checkout the single lifecycle control root and managed worktrees implementation-only roots, so copied worktree `issues/open/**` artifacts can never become a second lifecycle authority.

Execution outcome sought: Mechanically enforce the control-root vs implementation-root boundary in the in-repo, propagating lifecycle scripts, with verification-safe self-test coverage, while leaving parallel managed worktrees intact.

Why this implementation matters now: A real review incident showed a stale worktree-local `state.yaml` being inspected and committed during repair; the split-brain surface is systemic, not a one-off.

Constraints and exclusions: Do not remove managed worktrees, serialize issue work, move implementation into the primary checkout, make the worktree authoritative, or silently sync lifecycle state into every worktree as the primary fix. Do not broaden into a merge-workflow redesign.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code (for example the existing `git worktree list --porcelain` parsing and the existing `--self-test` fixture harness) when safe instead of layering parallel paths.

Execution trigger: Planning synthesis is approved and the issue advances to `I-draft`, then `I-ready`.

## Implementation Scope

To be finalized after planning synthesis. Provisional target surfaces inherited from the recommended direction:

- `issues/.scripts/auto-commit-if-dirty.ts` (stop `git add .` carrying `issues/open/**`).
- `issues/.scripts/merge-branch.ts` (pre-merge guard against branch deltas under `issues/open/**`).
- `issues/.scripts/lifecycle.ts` (control-root resolution for lifecycle reads/writes; collapse the existing dual-write; extend `--self-test`).
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` (re-run to propagate payload; byte-identity + self-test gated).
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` (control-root vs implementation-root vocabulary).

## Non-Goals

Carried from `planning/plan.md` `## Non-Goals` once synthesized.

## Deliverables

To be enumerated after planning synthesis with concrete, path-named deliverables.

## Risks

To be enumerated after planning synthesis.

## Ordered Execution Structure

To be authored after planning synthesis.

## Review Addendum

Pending. Populated during the checking phase.

## Regression Checklist

To be authored after planning synthesis. Must include: parallel worktrees for distinct slugs remain valid; existing merge/auto-commit recipes still pass; `bun issues/.scripts/lifecycle.ts --self-test` and `bun run hooks:verify` stay green.

## Rollout Notes

To be authored after planning synthesis. Must cover propagation via `refresh-init-issues-payload.ts` and handling of any in-flight worktrees whose copied `issues/open/**` is already dirty.

## Done Means

To be authored after planning synthesis, traceable to the planning `## Acceptance Criteria`.

## Addendum Log

- 2026-06-03: Implementation scaffold seeded during portable seed import. Awaiting planning synthesis and approval.
