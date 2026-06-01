# Seeded Framework Issue

## User Intent Snapshot

- **Reported by:** operator, immediately after a `check-issue` run misread the lifecycle phase.
- **Ask:** every issue-lifecycle skill should resolve the lifecycle phase from a fresh read of the live `state.yaml` at the start of each invocation, so a stale in-context copy can never drive a phase-gated decision again.
- **Open question raised:** whether this belongs as a new leaf (`08`) of the in-flight `issue-state-refactor` series or as its own issue — recommendation in `## Recommended Direction` (standalone).

## Observed Symptom

A global issue-lifecycle skill (`check-issue`) was invoked in a continued/compacted session. The harness replayed an earlier `state.yaml` read into the skill's starting context. The skill resolved the lifecycle phase from that replayed snapshot (an earlier phase) instead of reading the live file, and halted with "finish implementation first" — even though the live `state.yaml` had already advanced (the leaf was implemented and in review). The wrong-phase conclusion was corrected only after the operator pushed back and a fresh read was performed.

## Expected Behavior

Each issue-lifecycle skill that gates behavior on the lifecycle phase resolves that phase from a fresh read of the authoritative `state.yaml` (through `issues/.scripts/lifecycle.ts`) at the start of the invocation, before any phase-gated branch. A phase value already present in the agent's context — from a prior turn, a compaction summary, or a replayed tool result — is treated as untrusted until re-read. The gate decision matches the live file, not the snapshot.

## Violated Framework Intent

The framework's Issue Lifecycle Vocabulary makes `state.yaml` the single authoritative source of the lifecycle phase: "Issue lifecycle phase means the authoritative value in `issues/<slug>/state.yaml` or `issues/<series>/state.yaml`." "Authoritative" implies the value is read from the file at decision time. Acting on a stale, previously-cached copy treats context as authoritative over the file, inverting the contract.

## Why This Is Framework-Owned

The trigger — a harness replaying a pre-compaction `state.yaml` snapshot — is outside the framework's control, but the defense is not. The issue skills' state-resolution instructions can require a fresh read and explicitly distrust any phase value already in context. Today the skills say "resolve the current lifecycle phase from `state.yaml` through `lifecycle.ts`" but do not require that read to be fresh-at-decision-time, so a compliant agent can satisfy the wording using a stale snapshot. Closing that gap is a wording/contract change in the global issue skills, fixable without any consumer-app internals.

## Broken Systemic Contract

Issue-lifecycle skills must resolve the lifecycle phase from a fresh read of the live `state.yaml` before any phase-gated decision; a phase value already present in context (prior turn, compaction summary, replayed tool result) is not authoritative and must be re-read.

## Scope Of The Framework Problem

- In scope: the state-resolution / "Issue Root State" instructions of the global issue-lifecycle skills that branch on lifecycle phase — `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue`.
- The fix is the same hardening applied consistently across those skills and their Claude/Codex tree copies.
- Out of scope: `seed-issue` (writes a state-free report; performs no phase read) and `init-issues` (creates `state.yaml`; has no phase-gated branch) — record them as exempt with the reason, rather than editing them.

## Recommended Direction

Add a "fresh read" requirement to each affected issue skill's state-resolution step: at invocation start, before any phase-gated branch, read the live `state.yaml` through `lifecycle.ts` and treat any phase value already in context as stale until re-read. Keep the wording identical across the Claude and Codex tree copies (per the existing both-trees parity discipline) and re-bundle through the `init-issues` payload like other shared lifecycle changes. Optionally reinforce with one line in `.claude/docs/llm-context.md`'s Issue Lifecycle Vocabulary: the authoritative `state.yaml` value must be read fresh at decision time.

Series placement (answering the operator's "leaf 08?" question): recommend importing this as a **standalone** issue, not as leaf `08` of `issue-state-refactor`. The fix surface is cross-cutting skill prose (≈5 global skills), independent of leaf 07's merge-approval barriers; the series is winding down (leaves 01–06 merged, 07 in review). Standalone keeps this hardening uncoupled from the series' ordering. If the operator prefers, `consult-issue` can still attach it as a series leaf at import — but standalone is the cleaner default.

## Acceptance Criteria

- Each affected issue skill's state-resolution step explicitly requires a fresh read of the live `state.yaml` before any phase-gated decision.
- The instruction explicitly designates any in-context phase value (prior turn / compaction summary / replayed read) as untrusted until re-read.
- The wording is consistent across the Claude and Codex copies of each skill and re-bundled through the `init-issues` payload.
- `seed-issue` and `init-issues` are explicitly recorded as exempt, with the reason.
- A walkthrough demonstrates that, given a stale in-context phase, the skill's first action is a fresh read and the gate follows the live value.

## Constraints And Exclusions

- No new lifecycle state; no change to the eight phases or their transitions.
- No change to the `state.yaml` schema or `lifecycle.ts` reader/writer behavior — this is a skill-instruction hardening, not a code change (unless a shared reader helper proves the lighter way to enforce it; that trade-off is a planning decision, not assumed here).
- Does not attempt to fix the harness context-replay itself; it makes the skills resilient to it.
- App-local / consumer-project remediation is out of scope — no consumer files are involved.

## Sanitized Evidence Summary

During a continued/compacted `check-issue` run, the runtime resolved the issue's lifecycle phase from a replayed pre-implementation `state.yaml` snapshot and halted as if the issue were a phase behind; the live `state.yaml` had already advanced. A fresh read reconciled the phase. The portable failure is the pattern — a phase-gated skill trusting an in-context state value over the live file — not any specific issue or file.

## Framework Context Anchors

### Skills

- Global issue-lifecycle skills `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue` (their state-resolution / "Issue Root State" steps) — the surfaces that branch on lifecycle phase and need the fresh-read mandate; `seed-issue` and `init-issues` noted as exempt.

### Documentation

- `.claude/docs/llm-context.md` — "Issue Lifecycle Vocabulary" (`state.yaml` is the authoritative lifecycle-phase value) and "Config-grounded issue skills"; grounds the "authoritative ⇒ read fresh" argument.
- `.claude/docs/reference-index.md` — consulted as the configured grounding index; the global issue-lifecycle skills are not catalogued there, so it supplied no additional anchor.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — the config/state reader the skills already call; the fresh read routes through it.
- `issues/<series>/state.yaml` — the authoritative phase file the fresh read must consult at decision time.

## Doc/Code Tensions

- `.claude/docs/llm-context.md` names `state.yaml` the authoritative lifecycle-phase value, but the issue skills' state-resolution wording ("resolve the current lifecycle phase from `state.yaml` through `lifecycle.ts`") does not require that read to be fresh-at-decision-time, so the wording can be satisfied by a stale in-context snapshot. This seed proposes closing that gap.
