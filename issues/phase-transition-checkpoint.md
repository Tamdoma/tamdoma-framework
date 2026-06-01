# Seeded Framework Issue

## User Intent Snapshot

The issue-lifecycle skills move an issue through its phases but never checkpoint the work those phases produce. The operator wants every durable phase transition to also commit the work, so a long planning-through-implementation arc is durably captured step by step instead of sitting uncommitted in a worktree until merge time.

## Observed Symptom

Across the issue lifecycle, advancing an issue from one phase to the next (`P-draft` -> `P-synth` -> `I-draft` -> `I-synth` -> `I-ready` -> `C-ready`, plus the `C-ready` <-> `C-fix` review loop) writes only the `state.yaml` phase value through the lifecycle module writer. None of these transitions stage, commit, or push anything. The first and only git commit in the whole flow happens at `merge-issue`. The single git surface that exists before merge is `auto-commit-if-dirty.ts`, which `merge-issue` calls at finalize time and which commits but never pushes.

The result: all consultant positions, rebuttals, synthesized plans, and implementation edits accumulate as uncommitted changes in the active managed worktree for the entire duration of an issue. A multi-phase issue can run for a long time with zero durable checkpoint and zero off-machine backup until it reaches `D-merge`.

## Expected Behavior

Every durable lifecycle phase transition should also checkpoint the work it represents:

- The transition commits the issue-artifact and `state.yaml` changes in the correct checkout, with a human-meaningful commit message describing that transition.
- When the transition runs inside a managed `worktree-<slug>` branch, it additionally attempts a best-effort push so in-progress work is backed up off-machine.
- A transition for a standalone issue edited directly on `main` commits locally only and does not push the shared branch.

The lifecycle should leave a per-phase commit trail, not one giant pre-merge diff.

## Violated Framework Intent

The lifecycle frames `state.yaml` transitions as the durable steps of an issue. An operator reasonably reads "advance the durable phase" as "the lifecycle is keeping my work safe at each step." In practice only the phase metadata is made durable; the work the step represents is left uncommitted. The promise of durable, step-wise progress is not honored by the only surface that can honor it.

## Why This Is Framework-Owned

The missing checkpoint is entirely inside framework-owned surfaces: the lifecycle module writer (`writeIssuePhase` / `transitionSeriesLeaf` in `issues/.scripts/lifecycle.ts`) and the transition steps inside the framework's `consult-issue`, `implement-issue`, and `check-issue` skills. The framework can add the commit-and-push checkpoint without needing any consumer-app internals. No application code, application file path, or application behavior is involved in the fix.

## Broken Systemic Contract

The lifecycle's "advance the phase through the module writer" contract persists state metadata but not the work that earned the state change. Git add/commit/push lives only in `merge-issue` and `auto-commit-if-dirty.ts`, both at the terminal merge step. There is no checkpoint primitive bound to a phase transition, so the contract that should make each step durable stops at writing one YAML value.

## Scope Of The Framework Problem

This is a global user-skill issue. The fix surface is the two global skill trees, `~/.claude/skills/` and `~/.codex/skills/`, not any single consuming repository. Every change must land identically in both trees.

In scope, applied in both `~/.claude/skills/` and `~/.codex/skills/`:

- The pre-merge lifecycle transitions owned by the `consult-issue`, `implement-issue`, and `check-issue` skills.
- The lifecycle module writer surface in the `init-issues` payload (`init-issues/payload/issues/.scripts/lifecycle.ts`) that performs `state.yaml` transitions and gets stamped into consumers as `issues/.scripts/lifecycle.ts`.
- Parity of both the payload script change and the transition prose across the two trees, so Claude and Codex behave identically.

Out of scope:

- `merge-issue`'s existing commit-and-push behavior, which already works at `D-merge` and is not the gap.
- Any consumer-application remediation.

## Recommended Direction

Add a deterministic checkpoint to the transition path, with an agent-authored commit message:

1. **Deterministic transition command.** Extend the `init-issues` payload's `lifecycle.ts` (`init-issues/payload/issues/.scripts/lifecycle.ts`, stamped into consumers as `issues/.scripts/lifecycle.ts`) with a `transition` CLI command that (a) performs the existing guarded state write through the module writer (`writeIssuePhase` for standalone roots, `transitionSeriesLeaf` for series leaves), preserving the current illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions, and (b) stages and commits the resulting change. The commit message is supplied by the agent as an argument so each phase gets a meaningful prose message rather than a templated string. This is the single enforcement surface; write it byte-identically into the `~/.claude/skills/` and `~/.codex/skills/` payload copies so Claude and Codex behave the same regardless of which runner advances the issue.
2. **Commit always; push worktrees best-effort.** The local stage-and-commit is mandatory and fails loudly if it fails. Push is attempted only when the transition runs on a managed `worktree-<slug>` branch, and is best-effort: it reports `pushed`, `blocked`, or `no remote configured` and never fails the transition. A transition on the `main` checkout (standalone issue) commits locally and never auto-pushes the shared branch. This mirrors `merge-issue`'s existing push posture.
3. **Point the skills at the command.** Update the transition steps in `consult-issue`, `implement-issue`, and `check-issue` so each durable state advance goes through the new `transition` command (writing the commit message as prose) instead of writing `state.yaml` directly. Keep the existing "write in both the main checkout and the active worktree copy" rule intact. Apply the identical prose edit to each skill's copy in both the `~/.claude/skills/` and `~/.codex/skills/` trees.

## Acceptance Criteria

- Each pre-merge phase transition (`P-draft` through the `C-ready`/`C-fix` loop) produces exactly one commit capturing the issue-artifact plus `state.yaml` change, with an agent-authored prose message.
- The commit lands in the correct checkout: the active managed worktree when one exists, otherwise the `main` checkout for standalone issues.
- On a managed `worktree-<slug>` branch the transition attempts a best-effort push and reports `pushed` / `blocked` / `no remote configured` without failing the transition.
- A transition on the `main` checkout commits locally and does not push.
- The existing illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions in the module writers are unchanged.
- The `transition` command is byte-identical in the `~/.claude/skills/` and `~/.codex/skills/` `init-issues` payloads, and the transition-step prose edits are present in the `consult-issue`, `implement-issue`, and `check-issue` skills in both trees; `lifecycle.ts --self-test` still passes with the new behavior covered by the fixture lane (no push to a real remote in self-test).

## Constraints And Exclusions

- Do not change `merge-issue`'s commit-and-push behavior; this issue only fills the pre-merge gap.
- Never auto-push the shared `main` branch mid-issue.
- No broad try/catch or success-shaped error handling: a failed local commit must fail loudly with context, and best-effort push must still surface a precise status rather than swallowing the result.
- The self-test / fixture lane must not push to a remote (fixtures have no remote); new commit behavior is exercised through fixtures only.
- Propagation to already-initialized consumer repos rides the normal framework-update path (re-stamping `issues/.scripts/`); it is not an application-specific fix and is not in scope as per-app work.

## Sanitized Evidence Summary

During planning and implementation phases, the lifecycle module writer advanced `state.yaml` through every phase from `P-draft` to `C-fix` while leaving all issue-artifact and code work uncommitted in the active managed worktree; the first and only commit happened at `merge-issue`. Git add/commit/push existed only in `merge-issue` and `auto-commit-if-dirty.ts`, so a long planning-through-implementation arc had no durable per-phase checkpoint and no off-machine backup.
