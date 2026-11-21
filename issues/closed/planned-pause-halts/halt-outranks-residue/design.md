# Design: halt-outranks-residue

## Binding decisions, verbatim

### planned-pause (#739), from issues/chart/completion-log-stops/forks/planned-pause.md

A's pick under full autopilot, 2026-11-19, not operator words: **1a**, narrow form (reorder only, no triage change).

Reason: a HALT is the framework's existing "operator acts, then re-run" path, and the skill's own doctor already ends a wait this way; the honest residue log keeps the phase closed; the reorder reports the specific halt code with its operator action instead of LOG_RESIDUE. Signpost 4a (price) and removing over adding decide against 1b.
Rejected: 1b (contract text change stales every recording; 8+ hook files), 1c (next phase admitted on a DONE pause log), splitting the route (a DONE first part can arm the lens-client-review checkpoint, C), B's variant that also stops filing residue for halted runs (C: real halts would lose per-step residue).
Cost: a wait still reads "blocked: HALT <code>" and keeps its triage entries until the re-run supersedes them.
Standing dissent: C holds 1b (the seed asks that a wait not read like a failure).
Binding avoidance mechanisms: provision text states the pause log shape (PARTIAL, residue naming unrun steps, reply `HALT: <code>`); real halts such as REVIEW_EVIDENCE_MISSING still block, proven by fixture; Step 5 does not reuse MOCKUP_HOST_UNREACHABLE; model adherence to the new wording stays unproven (no live Lens run allowed), stated in the leaf.

Exclusion: the provision text and halt codes belong to leaf provision-pause-halt-codes.

### split, from issues/chart/completion-log-stops/forks/split.md

Binding avoidance mechanism: both skill-completion.ts leaves name the shared lines and carry a fixture for the other's case.

### Signposts: 3a, 4a (issues/chart/completion-log-stops/forks/signposts.md)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: a deterministic reorder of which code a blocked completion reports, proven by synthetic completions through `completeDispatch` (`.claude/hooks/tests/completion-result-notice.test.ts`), each new case red first. The halt line is text a script parses with one right answer (`matchHaltSignal`, halt-signal.ts). No model stage.

## Leaf architecture

- Owned: `.claude/hooks/posttool/skill-completion.ts` result chain (the residue and HALT arms, skill-completion.ts:415-420 on main) and the failure-evidence order written to the dispatch record (skill-completion.ts:374-378, recorded at :388), so the record names the halt line; completion tests. (A,C)
- Not owned: the gate-skip reason (skill-completion.ts:348-352), which is the text of skipped-check triage records; it stays as is, since triage filing does not change. (A,B)
- Unchanged: `recordLeftoverProblems` call and residue excuse logic (skill-completion.ts:318-337); `recordUnattributedFailureProblem` (:389-391); validate-phase-sequence.ts.
- State the change alters: which code a blocked result carries and its `field`/`file`. Consumers: formatCompletionNotice; the orchestrator's routing table (`.claude/workflow/orchestrator.md` rows "Skill returns HALT" and "Step ends with problems"). Settled: an accepted residue plus a HALT line already reports HALT on main (an excused residue skips the log-failure arm, skill-completion.ts:417-419); keep it with one fixture. (B,C)
- Shared lines: leaf positional-fork-completion narrows the NO_LOG arm of the same chain. No blocked-by; the second to merge rebases.
