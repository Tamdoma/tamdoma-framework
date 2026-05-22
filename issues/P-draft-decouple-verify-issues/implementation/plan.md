# Implementation Plan — Decouple Verify From Issues

## Inherited Intent Snapshot

- **Requested change.** _Inherits from `planning/plan.md` once planning synthesis is complete._
- **Execution outcome sought.** Verification scripts read fixtures only from documented framework-owned zones; deleting any `issues/` folder leaves `framework:verify` green.
- **Why this implementation matters now.** `issues/satellite-network/` is currently absent on disk, so `framework:verify` is broken on `main`. The relocation must land in one commit with the `issues/satellite-network/` deletion to terminate the resurrection cycle and restore the verification lane.
- **Constraints and exclusions.** No changes to the registry table content. No changes to `consult-issue`, `implement-issue`, `check-issue`, or `merge-issue`. No new registry-loader abstraction. No reordering of `framework:verify` steps. Inherits remaining constraints from `planning/plan.md`.
- **Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger.** Planning synthesis is complete and approved (root advanced to `I-ready-...`); both implementation consultants have written substantive independent positions plus rebuttal addendums; implementation synthesis has produced this brief and the operator has triggered execution.

## Implementation Scope

_Inherits from `planning/plan.md` once approved. Anticipated:_

- Place the recovered registry markdown at the chosen home.
- Rewrite `parseRegistryRows()` to read from that path.
- Extend `validateNoParallelArtifacts()` with the chosen guard shape.
- Update `.claude/docs/architecture.md` § Verification (and `framework-overview.md` Verification surface if applicable) with the data-provenance rule.
- Update `.claude/docs/reference-index.md` for the new fixture path.
- Delete `issues/satellite-network/` in the same commit.

- Phase Contracts refresh: `.claude/workspaces/seo/blueprints/satellite-network.md` is the affected blueprint surface; the row is blocking once this issue relocates the fixture source and clears the framework-wide `test:satellite-network-blueprint` ENOENT.

## Non-Goals

_Inherits from `planning/plan.md`._

## Deliverables

_Inherits from `planning/plan.md`._

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Recovery risk.** The most recent canonical 9-row registry markdown lives in git history, not on the current filesystem. Recovery from the wrong commit could produce drift in row content. Mitigation: verify byte-equivalence against the prior canonical commit chosen during recovery, and run the full `validateCoordinationRegistry()` switch to confirm every row's probe still resolves.
- **Sequencing risk.** Landing the relocation without the deletion leaves the resurrection vulnerability open; landing the deletion without the relocation breaks `framework:verify`. Mitigation: both changes ship in one commit.
- **Guard scope risk.** A too-narrow guard misses future recurrences under a different issue slug; a too-broad guard could trip on unrelated future issues with `satellite-network` in their slug. Mitigation: guard on registry-header-row content or on the specific `06-integration/*-satellite-network-blueprint-orc/planning/plan.md` shape, not on slug presence.

## Ordered Execution Structure

_To be expanded after planning synthesis. Anticipated order:_

1. Recover the canonical registry markdown from history.
2. Write it to the chosen new home; commit-stage the new file.
3. Patch `parseRegistryRows()` to read the new path.
4. Patch `validateNoParallelArtifacts()` with the extended guard.
5. Update `.claude/docs/architecture.md` § Verification.
6. Update `.claude/docs/framework-overview.md` Verification surface (if applicable).
7. Update `.claude/docs/reference-index.md`.
8. Delete `issues/satellite-network/` (no-op if already absent).
9. Run `bun run framework:verify` end-to-end.
10. Run `bun run hooks:typecheck`.
11. Run targeted regression: write the JSON twin and the markdown-in-`issues/` form to confirm both guards fire.

## Review Addendum

_Empty until check-issue produces fixes._

## Regression Checklist

- [ ] `bun run framework:verify` — green with `issues/satellite-network/` absent.
- [ ] `bun run test:satellite-network-blueprint` — green standalone.
- [ ] `bun run hooks:typecheck` — green.
- [ ] JSON-twin guard still fires when `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` is temporarily written.
- [ ] Extended guard fires when a registry-header-bearing markdown is temporarily written under `issues/satellite-network/`.
- [ ] `grep -r 'issues/' .claude/workflow/scripts/test-satellite-network-blueprint.ts` returns no matches.
- [ ] `git ls-files` shows the new fixture path tracked.
- [ ] `.claude/docs/reference-index.md` lists the new fixture path.

- [ ] Phase Contracts refresh literals remain present in this implementation brief: `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, meta-skill upkeep gate meta-update-skill-subroutines.

## Rollout Notes

- Land relocation, guard extension, doc updates, and `issues/satellite-network/` deletion in one commit.
- If the worktree workflow is used, sync the merged state back to `main` per the issue-state sync rule before declaring done.

## Done Means

_Inherits from `planning/plan.md`._

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/seo/blueprints/satellite-network.md`, `framework:verify` satellite-network blueprint fixture lane, `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Addendum Log

- 2026-05-20 — Implementation brief scaffolded during issue creation from portable seed import. Awaits planning synthesis to populate `Inherited Intent Snapshot`, `Implementation Scope`, `Non-Goals`, `Deliverables`, and `Done Means` from approved planning content.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

## Framework Anchors

### Skills

_None directly consulted; defect is verification-script-localized._

### Documentation

- `.claude/docs/architecture.md` — Verification section (target of the new data-provenance rule).
- `.claude/docs/reference-index.md` — target of the new fixture path entry.

### Workflow

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — primary edit target.

### Principles

_None directly consulted._

### Root Artifacts

- `package.json` — confirmed no script-wiring change required beyond what the relocation implies.

## Doc/Code Tensions

_Inherits from `planning/plan.md`; will be re-evaluated against live code at implementation grounding time._
