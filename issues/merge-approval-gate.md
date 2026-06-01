# Seeded Framework Issue

## User Intent Snapshot

- **Requested change:** Gate the check phase's advance into the terminal merge phase on explicit operator approval, instead of letting a single clean `check-issue` review advance the issue to `D-merge` on its own.
- **Outcome sought:** The check phase (`C-ready`/`C-fix`) stays open for as many review/fix rounds as needed, from either consultant; when findings are exhausted and `check-issue` confirms the contract is satisfied, the issue holds in the check phase awaiting the operator's merge approval; only that explicit approval advances it to `D-merge`, after which `merge-issue` performs the merge.
- **Why this matters now:** A live regression — leaf `init-issues-skill` of the `issue-state-refactor` series was advanced to `D-merge` by a single Codex `check-issue` run with no operator approval and no second-consultant review, and `D-merge` is terminal so there is no sanctioned way to reopen it for a further review.

## Observed Symptom

Running `check-issue` in one agent (Codex) against an implemented issue produced a clean contract review and immediately advanced the issue from the check phase to `D-merge` — the terminal merge-ready state — on that single review. The operator was never asked to approve the merge, the second consultant (Claude) had no opportunity to review, and because `D-merge` has no outgoing transitions there is no sanctioned path to reopen the issue for a further review.

## Expected Behavior

The check phase should behave like the planning and implementation phases, which hold at a synthesis state (`P-synth`, `I-synth`) and only advance on explicit operator approval. Concretely: the issue stays in the check phase (`C-ready`/`C-fix`) across any number of review and fix rounds from either consultant; a clean review records its verdict but must not advance the lifecycle on its own; advancing to `D-merge` requires an explicit operator merge approval; after approval the issue is at `D-merge` and the operator invokes `merge-issue` to perform the actual merge.

## Violated Framework Intent

The dual-consult lifecycle gates every consequential, hard-to-reverse phase advance on explicit operator approval — `P-synth → I-draft` and `I-synth → I-ready` are both approval-gated, and `state.yaml` is documented to carry "the next durable step," not whether synthesis prose already exists on disk. The advance into the terminal merge phase is the most consequential hand-off of all, yet `check-issue` performs it mechanically on a single clean review, bypassing the approval gate the rest of the lifecycle enforces.

## Why This Is Framework-Owned

The defect lives entirely in framework-owned surfaces: the executable transition law in `issues/.scripts/lifecycle.ts` (`allowedTransitions`) and the `check-issue` skill behavior in both global skill trees. It can be fixed without any consumer-app internals. Per the documented lifecycle-authority split, `lifecycle.ts` owns the executable parser/writer law while the global issue skills own the prompt-native phase semantics — both framework surfaces.

## Broken Systemic Contract

A phase advance that hands off to an irreversible next phase must be operator-approved. The check → merge boundary violates this in two ways:

1. `check-issue` treats its own clean verdict as authorization to advance to `D-merge`, with no operator approval gate — unlike `*-synth → next`, which holds for approval.
2. There is no requirement that both consultants have reviewed before merge, so an issue can reach the terminal state single-checked.

There is also a latent contradiction: the `check-issue` skill text already describes a terminal `C-fix → D-merge` transition, but `lifecycle.ts` `allowedTransitions['C-fix']` permits only `['C-ready']`, so the documented behavior is rejected by the executable law.

## Scope Of The Framework Problem

- `issues/.scripts/lifecycle.ts`: `allowedTransitions` (and the `--self-test` lane) — add `C-fix → D-merge` so the operator-approved merge can be granted directly from the fix phase, which also resolves the latent skill/law contradiction.
- `check-issue` skill, both trees: remove the mechanical clean-review → `D-merge` advance; a clean review records its verdict and holds in the check phase; advancing to `D-merge` requires explicit operator approval.
- Out of scope: no new lifecycle state; no change to other transitions' approval semantics; no auto-invocation of `merge-issue` from `check-issue`.

## Recommended Direction

Mirror the existing `I-synth → I-ready` approval gate one phase later, with no new lifecycle state:

1. **`lifecycle.ts`** — add `'C-fix': ['C-ready', 'D-merge']` to `allowedTransitions`; extend `--self-test` to assert `isAllowedTransition('C-fix', 'D-merge')` is true and that an illegal merge transition still throws. `C-ready → D-merge` stays legal.
2. **`check-issue` (both trees)** — a clean review never advances to `D-merge`; it records the verdict in the active `## Review Addendum` and reports the issue as merge-ready-pending-approval, leaving it in the check phase. Only an explicit operator approval advances it to `D-merge` (via `transitionSeriesLeaf` / `writeIssuePhase`, applied to the main checkout and the active worktree copy). The check phase supports unbounded review/fix rounds from either consultant.
3. After approval the issue is at `D-merge`; the operator runs `merge-issue` to perform the merge. `check-issue` does not auto-run the merge.

Intended placement: leaf 07 (`07-merge-approval-gate`) of the `issue-state-refactor` series — it is a single, independently reviewable lifecycle-law + skill change, not a multi-leaf breakdown, so no `### Issue Series Breakdown` block is authored here. Sequence it after leaf 06 settles, since leaf 06 bundles `lifecycle.ts` as a payload and edits `check-issue`'s activation block; building on the settled `lifecycle.ts` lets leaf 06's own maintainer command re-bundle the payload cleanly.

## Acceptance Criteria

- `check-issue` never advances an issue to `D-merge` without an explicit operator merge approval.
- The check phase supports an unbounded number of review/fix rounds from either consultant before approval.
- `isAllowedTransition('C-fix', 'D-merge')` is true; `--self-test` covers it; illegal transitions still throw with a specific error.
- The `check-issue` skill text and `lifecycle.ts` no longer contradict each other on the `C-fix → D-merge` transition.
- After approval the issue state is `D-merge` and `merge-issue` performs the actual merge (not auto-invoked by `check-issue`).
- Both skill trees are behavior-equivalent.

## Constraints And Exclusions

- No new lifecycle state (the `C-synth` / dedicated approval-phase option was considered and rejected as overcomplication).
- `check-issue` does not auto-run `merge-issue`; merge stays a separate operator-invoked step.
- No change to the approval semantics of other transitions beyond making the `→ D-merge` advance operator-approved.
- Consumer-app remediation is out of scope; this is a framework lifecycle/skill fix only.

## Sanitized Evidence Summary

During an issue check, a single agent's clean contract review advanced the issue straight to the terminal merge-ready state with no operator approval and no second-consultant review, and the terminal state offered no sanctioned path back for a further review.

## Framework Context Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` (and `~/.codex/skills/check-issue`) — the skill whose "advance from `C-ready` or `C-fix` to `D-merge` when merge-ready" behavior is the defect.
- `~/.claude/skills/consult-issue/SKILL.md` (and Codex) — the `## Issue Root State` semantics: `state.yaml` carries the next durable step and `*-synth → next` advances are approval-gated; the precedent this fix mirrors.
- `~/.claude/skills/merge-issue/SKILL.md` — the operator-invoked merge step that should follow approval.

### Documentation

- `.claude/docs/reference-index.md` — the lifecycle-authority split (global issue skills own prompt-native phase semantics; `issues/.scripts/lifecycle.ts` owns the executable transition law) that scopes where this fix lands.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — `ISSUE_PHASES`, `allowedTransitions` (`'C-fix': ['C-ready']`, `'D-merge': []`), `isAllowedTransition`, and the `--self-test` lane: the executable transition law the fix amends.

## Doc/Code Tensions

- The `check-issue` skill text describes a terminal `C-fix → D-merge` transition ("advance the issue state from `C-ready` or `C-fix` to `D-merge`"), but `lifecycle.ts` `allowedTransitions['C-fix']` is `['C-ready']` only — so the skill documents a transition the executable law rejects. The recommended `C-fix → D-merge` addition resolves this tension.
