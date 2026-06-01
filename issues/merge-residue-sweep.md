# Seeded Framework Issue

## User Intent Snapshot

- **Reported by:** operator, immediately after a clean `merge-issue` run that finished the final leaf of a multi-leaf series.
- **Ask:** make the merge-time residue sweep both **complete** and **sound** — retire a series container once its series is finished, and never let the residue classifier emit a false negative that hides genuinely-merged residue.
- **Pairs with:** the existing `check-verdict-ownership` and `stale-state-read` seeds — same global issue-lifecycle-skill family, same session.

## Observed Symptom

Two defects surfaced on one `merge-issue` run after the final leaf of a multi-leaf series merged and every leaf was `D-merge`:

1. **Orphaned series container.** Every leaf folder was removed, but the series container `issues/<series>/` survived holding only `SERIES.md` + `state.yaml`. The `SERIES.md` locator rows now point at leaf folders that no longer exist, and `state.yaml` records `D-merge` for leaves whose folders are gone.
2. **Residue-classifier false negatives.** The residue classifier marked three genuinely-merged leaves (`write-cutover-unify`, `migrate-and-retire`, `worktree-relocate-automate`) as `pending` with signal `deliverables-not-in-head`, even though each was `D-merge` with its code on `main` and its branch gone or an ancestor of `HEAD`.

## Expected Behavior

1. When a series' final leaf merges and every leaf is terminal (`D-merge`) with no live worktree ahead, `merge-issue` retires the whole series container (`SERIES.md` + `state.yaml`), under the same conservative stop-and-report-rather-than-guess guard it already applies to leaf residue.
2. The residue classifier enumerates the series container itself as a removable root, returning `merged` only when all leaves are terminal/merged and no leaf folders or live worktrees remain.
3. The classifier's deliverable detection is sound: a genuinely-merged root never classifies as `pending`/`unknown`. A path that the issue itself deliberately relocated, renamed, or removed must not count as evidence that the issue is unmerged.

## Violated Framework Intent

- **`SERIES.md` is a stateless locator table** (`Order | Mode | Leaf | File`), per the Issue Lifecycle Vocabulary. An orphaned `SERIES.md` whose `File` rows point at deleted folders is a broken locator — it locates nothing.
- **The residue classifier exists "so the merge residue sweep deletes only provably merged residue."** A false negative inverts that promise: provably-merged residue is classified not-merged and is therefore never swept. The sweep silently under-deletes.
- **Lifecycle phase is the authoritative value in `state.yaml`.** Leaving a `state.yaml` that records `D-merge` for folders that no longer exist keeps dead authoritative state on disk, so current state diverges from reality.

## Why This Is Framework-Owned

Every affected surface is framework-owned and fixable with no consumer-app internals: the `merge-issue` skill prose in both global trees and the repo-local Tamdoma-only helper that classifies merge residue. The defect reproduces from framework lifecycle mechanics alone — no consumer project participates.

## Broken Systemic Contract

The merge-time residue sweep must be **complete** and **sound**:

- **Complete:** it must treat the series container as a first-class removable root, not only leaf roots and seed files, so a finished series leaves no dead `SERIES.md`/`state.yaml` behind.
- **Sound:** its residue classifier must never produce a false negative — a root that is genuinely merged (branch gone or ancestor of `HEAD`, no live worktree ahead, work present in `HEAD`) must classify as `merged` regardless of whether the issue intentionally relocated, renamed, or removed paths it once declared as deliverables.

## Scope Of The Framework Problem

- **In scope:**
  - The `merge-issue` skill (both global trees) — the FINALIZE/SWEEP steps of `## Merge Workflow` plus `## Edge Cases And References`. Add a terminal series-container retirement step. Edit each tree in place; allow the existing agent-name divergence; assert target-diff parity on the edited blocks and never copy one tree over the other.
  - The repo-local residue classifier helper (single copy) — enumerate the series container as a removable root; make deliverable detection sound so genuinely-merged roots never false-negative; extend its `--self-test`.
  - The framework reference index — the classifier's row states its behavior; reconcile it if the contract surface changes (drift handled at merge time by the existing reference-index audit).
- **Out of scope:** any other lifecycle transition's approval semantics; the eight phases and their order; the executable transition law in `lifecycle.ts`; any consumer-app artifact. No `State` column is reintroduced into `SERIES.md`.

## Recommended Direction

Two coupled workstreams. The classifier (executable detection) lands with or before the skill step that depends on it.

### Workstream A — classifier soundness (residue classifier helper)

- **Root-cause of the false negative.** The classifier downgrades a root to `pending` whenever its declared deliverables are not all present in `HEAD`; deliverable detection extracts backtick-quoted path tokens from the plan's `## Deliverables` section and requires every one to exist at `HEAD`. Leaves that relocate/migrate/retire deliberately move or delete declared paths, so the "all present at HEAD" test fails for a fully-merged leaf.
- **Make merge-evidence primary, deliverable-presence corroborating only.** A root whose branch is gone or an ancestor of `HEAD` with no live worktree ahead is merged; a declared path absent from `HEAD` *because the issue removed or renamed it* is not counter-evidence. Deliverable-presence may positively corroborate `merged` but must never, on its own, downgrade an otherwise-merged verdict to `pending`. Keep `pending` for the genuine case: a live worktree ahead of `main`.
- **Enumerate the series container.** A series-container directory (holds `state.yaml` + `SERIES.md`) must be a removable root, classified `merged` only when all its leaves are terminal/merged and no leaf subfolders or live worktrees remain — independent of whether a name-matched parent seed `.md` exists. Today such directories are dropped (the discovery loop acts only on root-seed `.md` entries), and the only series-removal path requires a parent seed whose filename matches the series directory and uses a structural "any subdirectory exists" check rather than a phase check.
- **Extend `--self-test`:** a merged leaf whose declared deliverable was intentionally removed classifies `merged` (false-negative regression); a finished series container (all leaves terminal, leaf folders gone) classifies `merged`; an in-flight series container (a leaf folder present, or a live worktree ahead) classifies `pending`.

### Workstream B — `merge-issue` series-container retirement (both trees, in place)

- In FINALIZE/SWEEP, once the final leaf of a series is merged and the classifier reports the series container `merged`, retire the container (`SERIES.md` + `state.yaml`) in one attributed `chore(<series>): retire merged series container` commit, under the existing stop-and-report-rather-than-guess guard. Keep and log the container untouched if any leaf is non-terminal or any live worktree is ahead.
- Both-trees parity: edit each tree in place; preserve the existing agent-name divergence; close with a per-tree target-diff on the edited blocks.

### Ordering

Workstream A lands with or before Workstream B. The retirement step's safety guard depends on the classifier no longer false-negativing: a stale classifier would refuse to retire a complete series (exactly the live case where three relocate/retire leaves read `pending`).

## Acceptance Criteria

- A completed multi-leaf series leaves no `issues/<series>/` residue: `SERIES.md` and `state.yaml` are retired once all leaves are `D-merge` and no live worktree is ahead.
- The classifier never returns `pending`/`unknown` for a genuinely-merged root: branch gone/ancestor + no live worktree ahead ⇒ `merged`, even when declared deliverable paths were intentionally relocated/renamed/removed; `--self-test` covers the regression.
- The classifier classifies the series container directly (`merged` only when all leaves terminal/merged and no leaf folders/worktrees remain); `--self-test` covers both the finished and in-flight cases.
- `merge-issue` retires the series container in its own attributed commit, under the conservative guard; both trees are behavior-equivalent on the edited blocks (agent-name divergence preserved).
- No change to any other transition's semantics, the eight phases/order, or the executable transition law.

## Constraints And Exclusions

- No new lifecycle state; no `State` column reintroduced into `SERIES.md` (it stays a stateless locator).
- The false-negative fix must not become a false positive: do not weaken the `pending` verdict for the genuine case (a live worktree ahead of `main`).
- Both-trees skill edits in place; never copy one tree over the other (it would clobber the agent-name lines).
- Framework-owned only; no consumer-app remediation in scope.

## Sanitized Evidence Summary

During a normal `merge-issue` run that finished the last leaf of a multi-leaf series, the merge-time residue sweep removed every leaf folder but left the series' stateless locator and authoritative state file behind as dead residue, and its residue classifier reported three already-merged leaves as not-merged because those leaves had intentionally relocated the paths they once declared as deliverables. The sweep is therefore both **incomplete** (blind to the series container) and **unsound** (false-negative on relocate/retire issues), against its stated contract of deleting only — and all — provably merged residue.

## Framework Context Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` (+ `~/.codex/skills/merge-issue/SKILL.md`) — the FINALIZE/SWEEP steps that own merge-time residue cleanup; the surface that must gain a series-container retirement step (both trees, agent-name divergence preserved).

### Documentation

- `.claude/docs/reference-index.md` — the residue-classifier row ("deletes only provably merged residue") that the false negative violates; the lifecycle-authority split (skills own prompt-native phase semantics; the lifecycle module owns executable law).
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary: `SERIES.md` as a stateless locator table; lifecycle phase authoritative in `state.yaml`.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — the residue classifier carrying both defects: series-candidate directories are discovered but dropped; an otherwise-merged root is downgraded to `pending` when declared deliverables are absent from `HEAD`; the series-parent check is structural ("any subdirectory exists") rather than phase-based and requires a name-matched parent seed.
- `issues/<series>/state.yaml` + `SERIES.md` — the live corroboration: a finished series whose container outlived its leaves, and whose relocate/retire leaves produced the `deliverables-not-in-head` false negatives.

## Doc/Code Tensions

- **Reference index vs. classifier.** `.claude/docs/reference-index.md` states the classifier exists "so the merge residue sweep deletes only provably merged residue." The live classifier under-delivers on *only … provably merged*: it false-negatives on relocate/retire roots (provably merged → classified not-merged) and is blind to series containers (a provably-merged container is never offered for deletion). The doc claims a soundness/completeness the live surface does not honor.
- **Lifecycle vocabulary vs. merge flow.** `.claude/docs/llm-context.md` defines `SERIES.md` as a stateless locator table; the live `merge-issue` flow leaves it behind pointing at deleted leaves, so the on-disk locator contradicts the doc's locator contract.
