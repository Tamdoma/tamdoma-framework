# Design: provision-pause-halt-codes

## Binding decisions, verbatim

### planned-pause (#739), from issues/chart/completion-log-stops/forks/planned-pause.md

A's pick under full autopilot, 2026-11-19, not operator words: **1a**, narrow form (reorder only, no triage change).

Reason: a HALT is the framework's existing "operator acts, then re-run" path, and the skill's own doctor already ends a wait this way; the honest residue log keeps the phase closed; the reorder reports the specific halt code with its operator action instead of LOG_RESIDUE. Signpost 4a (price) and removing over adding decide against 1b.
Rejected: 1b (contract text change stales every recording; 8+ hook files), 1c (next phase admitted on a DONE pause log), splitting the route (a DONE first part can arm the lens-client-review checkpoint, C), B's variant that also stops filing residue for halted runs (C: real halts would lose per-step residue).
Cost: a wait still reads "blocked: HALT <code>" and keeps its triage entries until the re-run supersedes them.
Standing dissent: C holds 1b (the seed asks that a wait not read like a failure).
Binding avoidance mechanisms: provision text states the pause log shape (PARTIAL, residue naming unrun steps, reply `HALT: <code>`); real halts such as REVIEW_EVIDENCE_MISSING still block, proven by fixture; Step 5 does not reuse MOCKUP_HOST_UNREACHABLE; model adherence to the new wording stays unproven (no live Lens run allowed), stated in the leaf.

Exclusion: the hook reorder belongs to leaf halt-outranks-residue.

### Signposts: 3a, 4a, hard limits (issues/chart/completion-log-stops/forks/signposts.md)

Hard limit: no live mutating outside call (Lens). 4a: re-record a model stage only when a leaf changes its model-facing input, under an operator grant.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: the provision.md and SKILL.md wording is model-facing input; no recording of a provision run exists on main, so nothing goes stale, and a fresh run would create a live Lens project, which the hard limits forbid. What stays unproven: that a worker at a real pause writes the stated log shape and halt line; the next consumer provision run shows it. The code names are the model's (implementing seat's) recorded choice in the plan, with Step 5's rule cited; they take no test. Criteria 1-2 are one-right-answer checks (names match, inventory check passes, text present). The completion code a pause reports is proven by leaf halt-outranks-residue, not here. (A,B)

## Leaf architecture

- Owned: `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`, `.claude/skills/dev-lens-connector/SKILL.md` (Halt Codes table), `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` (Steps 2, 4, 5, Final Step, Return). (A,C)
- No blocked-by: nothing this leaf builds consumes the hook reorder. (A,B)
- Parity, settled: `verify-connector-fixtures.ts:1389` (halt-code-inventory) fails when a listed code is missing from SKILL.md; the table-to-list direction is a reviewer read. No switch over ConnectorHaltCode exists in that file. (B,C)
- Exclusions: doctor.md's wait stays `MOCKUP_HOST_UNREACHABLE`; no route split; no log-facts change; no live Lens call.
