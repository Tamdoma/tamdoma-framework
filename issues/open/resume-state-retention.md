# Seeded Issue

## User Intent Snapshot

The operator of a long-running blueprint-governed session asked why creating the Workspace Resume State before each compaction is "one of the most time-consuming tasks ever," whether the cost is systemic to the framework or operator-caused, and whether it warrants an issue. Diagnosis showed the cost is framework-inherent: the resume-state artifact has mandatory complete carry-forward with no retention contract, so park cost grows with total session history.

## Observed Symptom

Each invocation of `admin-create-resume-state` (the park-before-compact skill) takes progressively longer as a session accumulates parks. In a production session with 19 compaction boundaries, the last 12 park workers measured 6.4 → 11.5 minutes each with a clear upward trend, totaling roughly 1.9 hours of worker time over two days. The maintained artifact had grown to 1,543 lines / 189 KB, holding 280 green verdicts, 105 decisions-register entries, 58 carried authorizations, and 24 open items — every one re-read, re-validated, and re-written verbatim at every park.

## Expected Behavior

Park cost should be roughly proportional to the work done since the previous park (the segment delta), not to the total accumulated session history. A session's twentieth park over a quiet hour should cost about the same as its second park, and the live resume-state artifact should stay bounded in size regardless of session length.

## Violated Intent

The compact-boundary design intends parking to be a cheap, safe checkpoint: "Identify the next phase handoff that should be **cheap to dispatch** after resume" (`compact-boundary-resume.md`). The read side honors this intent — resume only re-grounds `judgment` decisions with `touches_boundary: true`, deliberately bounding resume-time work. The write side does not: nothing ever lets a register entry retire, so the checkpoint that is supposed to make long sessions viable becomes the dominant recurring cost of running one.

## Why This Is Systemic

The growth is produced entirely by the interaction of three framework contracts, not by any project-specific behavior:

1. `compact-boundary-resume.md` mandates a park before every compaction (frequency is session-length-driven).
2. `admin-create-resume-state` Step 3 replaces the artifact whole and requires complete registers: `last_green_verdicts`, `decisions_register`, `operator_authorizations_carried_forward`, `open_items_register`, with decision-laundering explicitly forbidden ("Every carried decision must appear in `decisions_register`").
3. `resume-state.schema.yaml` (v1.2.0) defines the register shapes with no retention, archival, bound, or supersession language anywhere.

Any sufficiently long session hits this curve. Per-park cost is O(total session history); cumulative session cost is quadratic in the number of parks. The observing session amplified it (many compacts, many carried decisions) but did not cause it — a frugal operator only reaches the same wall later. The park worker already runs on a mid-tier model, so this is artifact volume, not model tier.

## Broken Systemic Contract

The Workspace Resume State artifact contract requires **complete carry-forward at every park with no retention mechanism**. There is no defined way for a settled decision, a superseded verdict, or a stale authorization to leave the live artifact — not by age, not by supersession, not by explicit archival. Completeness is specified; expiry is not. The result is an append-only history that every park must fully re-verify and re-materialize.

A secondary asymmetry sharpens the defect: orchestrator practice (and the skill's own invoke-handoff pattern) captures each park as a *delta over a named baseline*, but the output contract forces full materialization of all history anyway — delta at input, complete rewrite at output.

## Scope Of The Problem

- The `admin-create-resume-state` skill contract (Step 3 register requirements, whole-artifact replacement).
- `resume-state.schema.yaml` register definitions (no retention fields or archival pointers).
- `compact-boundary-resume.md` park/resume workflow (would need to define how resume treats archived entries).
- The resume freshness predicates and dispatch gate that validate the artifact (`freshness-predicates.ts`, resume-dispatch lane) — any format change must keep these sound.
- The regression suite for resume-state versions and park roles (`test-resume-state-contract.ts`).

Not in scope: any single session's oversized artifact, and any specific project's park cadence.

## Recommended Direction

Introduce a retention contract for the Workspace Resume State, versioned as a schema bump (e.g., 1.3.0). Any one of these shapes fixes the curve; they are ordered by estimated fit:

1. **Archival sidecar (recommended):** entries that are superseded, closed, or older than N parks move to a workspace-scoped `resume-state-archive.md`; the live artifact keeps only active-boundary entries plus archive pointers with digests. Preserves the "never launder a decision" invariant — decisions are relocated with their authority and evidence intact, never summarized away. Resume-side re-grounding rules continue to operate on the live artifact only, which they already effectively do.
2. **Delta-chain format:** the artifact becomes a baseline snapshot plus per-park deltas, materialized only when a resume actually needs full history. Bigger change to the freshness predicates and validators.
3. **Register scoping:** bound `last_green_verdicts` to the active blueprint's phases and `open_items_register` to open items only (closed items archive). Smallest change, but leaves `decisions_register` growth unsolved unless combined with option 1.

Whichever shape is chosen, the park worker's verification burden should scale with the live artifact, and the archive should be integrity-pinned (digest recorded in the live artifact) so the chain of custody survives.

## Acceptance Criteria

- The live resume-state artifact is bounded: its size after park N+1 depends on active/open state and the segment delta, not on N.
- Park worker wall-clock is roughly flat across a session (no monotonic per-park growth attributable to artifact size).
- No carried decision loses its authority classification or evidence; archived entries remain retrievable and digest-pinned.
- Resume-side re-grounding of boundary-touching `judgment` decisions still operates correctly on the live artifact.
- The resume-dispatch freshness predicates and the park-role conditions (`armed_gate` / `reentry_reference`) validate the new format; the regression suite covers the retention/archival behavior and a migration path from 1.2.0 artifacts.

## Constraints And Exclusions

- Excluded: cleanup or manual pruning of any existing session's oversized artifact (local remediation, not the contract fix).
- Excluded: the separately-observed operator-side deviation where an `armed_gate` parked handoff was authored with `user_confirmation.proceed: true` and blocked at dispatch — the framework surfaces were internally consistent there; at most it merits a doc-clarity note, not scope in this issue.
- Constraint: do not weaken the anti-laundering invariant — retention must relocate history, never silently drop or summarize it.
- Constraint: no change to dispatch-gating semantics (intent gates, proceed conditions, digest verification of the parked handoff).

## Sanitized Evidence Summary

- During a long-running blueprint-governed session, each compact-boundary park re-read, schema-validated, and fully re-wrote the entire accumulated resume-state artifact; measured worker durations rose from ~6.5 to ~11.5 minutes as the artifact grew to 189 KB across 19 parks, with ~1.9 hours cumulative park time in two days.
- The skill contract requires all four carry-forward registers complete in every replacement artifact and forbids recording carried decisions anywhere less durable; the schema defines no retention, bound, or archival mechanism for any register (verified by direct inspection).
- The resume (read) path was designed to scale — only boundary-touching judgment decisions are re-grounded — confirming the asymmetry is confined to the write path.
- Orchestrator invoke-handoffs for parks describe themselves as baseline-plus-delta captures, yet the output contract forces full-history materialization every time.

## Grounding Anchors

- `.claude/skills/admin-create-resume-state/SKILL.md`
- `.claude/schemas/resume-state.schema.yaml`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/docs/reference-index.md`
- `.claude/hooks/validation/freshness-predicates.ts`
- `.claude/hooks/pretool/pretool-agent.ts`

## Doc/Code Tensions

- Park invoke-handoff practice frames each park as "captures only the delta since the baseline," while `admin-create-resume-state` Step 3 requires full materialization of all registers in the replaced artifact. Resolved term: the resume-state artifact is a **replacement snapshot**, never a delta; the delta framing is input-side only.
- `compact-boundary-resume.md` promises parks make the next dispatch "cheap," but no contract bounds the park itself; the cheapness promise is honored on the read path (bounded re-grounding) and unhonored on the write path (unbounded rewrite).
