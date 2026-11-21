# Rebuttal B: completion-log-stops forks

Slot B, 2026-11-19. Disagreements only.

## Fork 1 · apply-change-context

- S1, partial disagreement. Accept naming the no-change run: skeleton Step 5 halts `AFFECTED_FILES_UNAVAILABLE` when "the modified path list cannot be determined", and a no-change run has an empty list, so the text is ambiguous for exactly one of the two skip shapes. Reject adding the `DONE`/`Log:` reply to the skeleton. Each parent owns it already (`write-content/SKILL.md` "Return Format"), and the 3 skipping forks had that section in their prompt (B F3). Consequence if built as written: the reply format has two owners across 11 skills, and one can drift.
- S3: no disagreement. I withdraw "write-content only".

## Fork 2 · positional-completion

No disagreement.

## Fork 3 · planned-pause

- I withdraw 3b. The trap is real: `validate-phase-sequence.ts:303-358` (`currentPhaseDoneLogPath`) is existential, reads only log facts, and never reads `failure_evidence`. A `DONE`/`complete` pause log would admit the next phase.
- I support 3a over 3c, with two corrections to how 3a is written.
  1. "Does not file that run's residue as triage problems" must be scoped to a residue log with a `HALT:` reply. Every other log must still reach `recordLeftoverProblems` (`skill-completion.ts:328`), because a complete log clears stale leftovers there (`skill-completion.ts:585-586`). Consequence if the call is skipped for any halting run: leftovers from an earlier attempt at the same log path stay open and block close.
  2. The cost line understates what stays. A HALT still files one triage problem through `recordUnattributedFailureProblem` (`skill-completion.ts:389-391`), and its `failure_evidence` still blocks close until a rerun supersedes it (`halt.md` "Missing-Input HALT"). So 3a changes the notice code and removes the per-step residue problems. A wait still leaves one triage entry, and the chart should say so.
- 3a needs the provision text to state the pause log shape (`PARTIAL`, residue naming the unrun steps, reply starting `HALT: <code>`). `provision.md` "Final Step" names no shape today (B F12). Without it the hook reorder fixes nothing when the model writes `DONE`, and that log hits the same phase-sequence trap. This belongs in the provision leaf's done-criterion.
- 3c rejection: agree, and add one reason. `renderLogFactsContract` is injected into every forked skill (`context-build.ts:407`), so under 4a a new state stales every recording.

## Fork 4 · split

- "Overlap, not a dependency" (C P10) is right under 5a, but with 3a both the #738 leaf and the #739 hook leaf edit the same ternary chain (`skill-completion.ts:415-423`): one reorders the residue and HALT arms, the other narrows the last NO_LOG arm. Consequence if dispatched in parallel: a textual conflict at merge and a second review of the combined order. Fix without a blocked-by edge: name the shared lines in both briefs, and give each leaf a fixture for the other's case (positional HALT blocks as HALT, handoff residue plus HALT reports HALT).
- #739 under 3a is two leaves (hook order, then provision text and codes). The merged edge is correct.
