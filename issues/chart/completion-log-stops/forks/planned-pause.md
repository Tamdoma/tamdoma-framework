# planned-pause (#739)

## Question

1. How do provision's planned operator pauses end? 1a typed halt codes; honest PARTIAL residue log; reply starts `HALT: <code>`; hook reports HALT ahead of LOG_RESIDUE when the reply carries a HALT line, triage filing unchanged; 1b new WAITING result and third completion outcome; 1c pause log DONE/complete.

### Carries

Signposts 3a, 4a; hard limit: no live mutating Lens call. No seed decision section.

## Findings

- provision.md Steps 2, 4 and 5 are planned waits with no halt code; connector-halt-codes.ts has none; doctor's wait is the typed HALT MOCKUP_HOST_UNREACHABLE (A, B, C).
- Hook order: FAILED, residue, then HALT (skill-completion.ts:321-326, 415-420) (A, B, C).
- validate-phase-sequence.ts:303-358 admits the next phase on any current-phase log not FAILED and not residue, reading no failure evidence (C; A, B confirmed).
- A HALT still files one dispatch-failure triage problem (skill-completion.ts:389-391) and blocks close until a re-run supersedes it (halt.md Missing-Input HALT) (B, C rebuttals).
- log-facts contract is injected into every forked skill (context-build.ts:407) (B, C).
- No parity check between connector-halt-codes.ts and the SKILL.md Halt Codes table (A searched; B P5).

## Taken

A's pick under full autopilot, 2026-11-19, not operator words: **1a**, narrow form (reorder only, no triage change).

Reason: a HALT is the framework's existing "operator acts, then re-run" path, and the skill's own doctor already ends a wait this way; the honest residue log keeps the phase closed; the reorder reports the specific halt code with its operator action instead of LOG_RESIDUE. Signpost 4a (price) and removing over adding decide against 1b.
Rejected: 1b (contract text change stales every recording; 8+ hook files), 1c (next phase admitted on a DONE pause log), splitting the route (a DONE first part can arm the lens-client-review checkpoint, C), B's variant that also stops filing residue for halted runs (C: real halts would lose per-step residue).
Cost: a wait still reads "blocked: HALT <code>" and keeps its triage entries until the re-run supersedes them.
Standing dissent: C holds 1b (the seed asks that a wait not read like a failure).
Binding avoidance mechanisms: provision text states the pause log shape (PARTIAL, residue naming unrun steps, reply `HALT: <code>`); real halts such as REVIEW_EVIDENCE_MISSING still block, proven by fixture; Step 5 does not reuse MOCKUP_HOST_UNREACHABLE; model adherence to the new wording stays unproven (no live Lens run allowed), stated in the leaf.
