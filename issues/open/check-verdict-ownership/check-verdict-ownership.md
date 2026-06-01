# Seeded Framework Issue

## User Intent Snapshot

- **Reported by:** operator, after watching two reviewers (Claude and Codex) collide on one issue during a `check-issue` run.
- **Ask:** keep a single canonical `plan.md`, but give each reviewer its own verdict section so they stop erasing each other; add the small companion rules that make one shared file safe for two writers.
- **Pairs with:** `issues/stale-state-read.md` (the fresh-read mandate) — same session, related root cause, separate fix surface.

## Observed Symptom

Two AI reviewers were allowed to check the same series leaf. Codex wrote a verdict ("no findings, merge-ready, `C-ready`") into the single shared `## Review Addendum` section of `implementation/plan.md`. A second reviewer (Claude) then wrote its own verdict ("findings, `C-fix`") into the **same** section — overwriting Codex's verdict, which survived only because it was hand-copied into the append-only `## Addendum Log`. During the write, the file had also changed underneath, surfacing a "file modified since read" conflict that forced a re-read. The single `state.yaml` phase was then flipped last-writer-wins, with no rule for the fact that the two reviewers disagreed.

## Expected Behavior

When more than one agent reviews the same issue, each reviewer writes its verdict to its **own** surface that no peer overwrites; the shared phase in `state.yaml` is derived by a deterministic composition rule rather than by whoever wrote last; and every writer re-reads the artifact fresh immediately before writing so concurrent edits reconcile instead of clobbering. Both reviewers' verdicts remain visible side by side, and the recorded phase reflects the combined result, not a race.

## Violated Framework Intent

Two framework contracts are violated at once:

1. **Owned-surface discipline (from the consult phase).** `consult-issue` deliberately gives each agent an owned file (`planning/claude.md`, `planning/codex.md`) and lets only the synthesis pass rewrite the shared `plan.md`, precisely so two agents never clobber one artifact. The check phase abandons that discipline: `check-issue` mandates "maintain exactly one active `## Review Addendum` section" that whichever agent checks overwrites. Same `plan.md`, opposite multi-agent write rule.
2. **Single authoritative phase (`state.yaml`).** The framework defines the lifecycle phase as "the authoritative value in `issues/<slug>/state.yaml` or `issues/<series>/state.yaml`." Two reviewers flipping that single value last-writer-wins, with no composition rule for disagreement, corrupts that authority — the recorded phase can reflect a stale or losing verdict.

## Why This Is Framework-Owned

The defect lives in the `check-issue` skill's own contract: a single shared `## Review Addendum` plus a direct, unguarded review-result write to `state.yaml`, with no rule for how two reviewers' verdicts compose. The cure is a wording change in the skill (own-per-agent verdict sections, a deterministic composition rule, fresh-read-before-write) and applies equally to the Claude and Codex copies. No consumer-app internals are needed.

## Broken Systemic Contract

When more than one agent reviews the same issue, check verdicts must be written to per-agent owned surfaces — never a shared single section — the shared phase must be derived by a deterministic composition rule (any open required fix from any reviewer ⇒ `C-fix`; merge-ready only when every reviewer's verdict is clean), and every writer must re-read the artifact fresh immediately before writing so concurrent edits reconcile rather than clobber.

## Scope Of The Framework Problem

- In scope: `check-issue` (both Claude and Codex trees) — the `## Review Addendum` / `## Review Addendum Format` model, and the `## Review Standard` step that maps the review result onto the `state.yaml` write.
- The same edit applies identically to both trees (allowing only the existing reviewer-identity divergence) and re-bundles through the `init-issues` payload like other shared lifecycle changes.
- Related but out of scope here: keeping the brief's `Status`/barrier/anchor prose in sync with `state.yaml` on each transition ("brief-resync"). It shares a root cause (multiple agents mutating one brief) but is a distinct fix on the transition step, tracked separately so this seed stays independently reviewable. The fresh-read-before-write rule overlaps `stale-state-read`; the two should land in lockstep.

## Recommended Direction

Adopt the single-file, owned-section shape (operator-confirmed) — keep one canonical `plan.md`, with three repairs:

1. **Owned verdict sections.** Replace the single `## Review Addendum` with one section per reviewer, e.g. `## Review Addendum — Claude` and `## Review Addendum — Codex`. Each agent creates or refreshes only its own section and never edits the peer's. The `## Addendum Log` stays shared and append-only.
2. **Deterministic phase composition.** The review-result write derives the phase from all present verdict sections: any reviewer with open required fixes ⇒ `C-fix`; advance to merge-ready (hold `C-ready`/`C-fix`, awaiting operator approval) only when every reviewer's section is clean. The actual write still routes through the module writer (`transitionSeriesLeaf` / `writeIssuePhase`) in both roots.
3. **Fresh-read-before-write.** Immediately before writing its section or the phase, a reviewer re-reads the live `plan.md` and `state.yaml`; if a peer wrote since the reviewer started, it reconciles against that instead of overwriting. (Shared with `stale-state-read`.)

Keep wording identical across both `check-issue` trees (reviewer-identity lines may differ) and re-bundle through the `init-issues` payload. Recommend importing this as a standalone issue, paired with `stale-state-read`.

## Acceptance Criteria

- `check-issue` writes each reviewer's verdict to a per-agent owned section; no review pass overwrites a peer's verdict.
- The skill states a deterministic phase-composition rule (any open required fix ⇒ `C-fix`; merge-ready only when every reviewer's section is clean) and routes the resulting write through the module writer in both roots.
- The skill requires a fresh read of `plan.md` and `state.yaml` immediately before any verdict or phase write, with reconcile-not-clobber on concurrent change.
- The change is consistent across both `check-issue` trees and re-bundled through the `init-issues` payload.
- A walkthrough shows two reviewers reaching different verdicts on one leaf, both verdicts surviving in their own sections, and the phase landing on `C-fix` by the composition rule rather than by write order.

## Constraints And Exclusions

- No new lifecycle state and no change to the eight phases or their transitions; the composition rule only decides between existing outcomes (`C-fix` vs. merge-ready).
- No heavy file-locking machinery — fresh-read-before-write is the lightweight concurrency guard.
- Does not reduce review to a single agent; preserving the dual-review signal is the point.
- Brief-resync (Status/barrier/anchor prose kept in sync with `state.yaml`) is a related but separate fix, not absorbed here.
- App-local / consumer-project remediation is out of scope.

## Sanitized Evidence Summary

During a `check-issue` run, two reviewers reviewed one issue; the second reviewer's verdict overwrote the first's in the single shared review section, a concurrent edit forced a re-read, and the single phase value was flipped by write order with no rule for the reviewers' disagreement. The portable failure is the pattern — two agents sharing one verdict section and one phase value with no ownership, composition, or fresh-read rule — not any specific issue.

## Framework Context Anchors

### Skills

- `check-issue` (both Claude and Codex trees) — `## Review Standard` step that maintains "exactly one active `## Review Addendum`" and applies the review-result `state.yaml` write in both roots; the single-shared-surface + unguarded multi-writer phase write this seed targets.
- `consult-issue` — Canonical File Model and Standard Review Sequence: per-consultant owned `claude.md`/`codex.md`, with only the synthesis pass rewriting the shared `plan.md`; the precedent the check phase should mirror.
- `implement-issue` — the executor that advances `state.yaml`; named only for the related, out-of-scope brief-resync concern.

### Documentation

- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary: the lifecycle phase is "the authoritative value in `state.yaml`"; grounds why a last-writer-wins multi-writer flip corrupts that authority.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/<series>/state.yaml` — the single authoritative phase the composition rule must derive deterministically.
- `issues/.scripts/lifecycle.ts` — the module writer the phase write already routes through; the composition rule decides the target phase before that write.

## Doc/Code Tensions

- `consult-issue` establishes owned-file discipline so two agents never clobber a shared artifact, but `check-issue` mandates a single shared `## Review Addendum` that whichever agent checks overwrites — the planning and check phases disagree on multi-agent write discipline for the same `plan.md`. This seed reconciles the check phase to the consult phase's posture.
