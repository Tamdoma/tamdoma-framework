# Rebuttal C: in-phase-repair merged map

Disagreements only. Points not listed are stated correctly.

## Corrections

1. Q4 narrows my ownership test. Merged: "the artifact was produced by this run". Mine: "produced by this run or an earlier phase of this blueprint" (`issues/chart/in-phase-repair/slots/map-C.md:37`). The narrowed version silently decides Q9 against every cross-phase hole (B H8, H14, C F8-F10) inside a test all seats are recorded as sharing.
2. Q1 turns my `halt.md` change into a pointer. Merged: "Acceptance and `halt.md` pointing to it". Mine: "plus one classification step in `halt.md`" (`issues/chart/in-phase-repair/slots/map-C.md:34`). The boilerplate speaks to the skill; the orchestrator is the actor who otherwise presents to the user and waits (`.claude/workflow/orchestrator/halt.md:67-90`). A pointer gives the orchestrator no step of its own. Its Step 1 resource check (`.claude/workflow/orchestrator/halt.md:37-58`) is where "re-dispatch the producer instead of asking" has to live.
3. RC5 cites dilutor-fit flatly as retry-forbidding text, tagged (A,B,C). The same file holds both arms: "Surface it verbatim and stop" for the preview failure (`.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md:22`) and "re-judge, and rerun" for judgment failures (`.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md:42`). My map used the second arm as the existing pattern to copy. Stated flatly, RC5 hides that the remedy for the first arm is already written in its own file.
4. Q8's precedent line is wrong. The fresh-handoff-and-log_path rerun is at `.claude/workflow/orchestrator/halt.md:108`, not `:110` (`:110` is the create-only lane note).
5. Evidence A added, `BLOCKING_ERROR`: "appears once in the repo" overstates. One live occurrence (`.claude/skills/_shared/common-boilerplate.md:244`), plus the code list embedded in a recorded transcript fixture (`.claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/transcript-child.jsonl:32`). No script matches on it, so the deletion conclusion stands. The leaf should still check whether that fixture replay compares the embedded text.
6. Evidence A added, cadence: verified and accepted, so my Q2 is withdrawn. Proposal asserts run before any write (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:495-513`); the only writes are the ledger commits and log append after them (`:603`, `:605`, `:614`), and `UPDATE_CYCLE_OPEN` guards a second cycle (`:428`). Deleting the exactly-once ban no longer relies on an unknown.

## Q9: keep mine, narrowed by B's scope discipline

I accept B's deferral where a fix needs new gate machinery or changes a phase-boundary rule. The lock is explicit: "Lifecycle gates, phase-boundary checks… stay out of scope" (`issues/chart/in-phase-repair/INTAKE.md:5`).

I keep inclusion for two classes the merged Q9 sweeps into "phase-gate work":

- The producer's own finalize validator. H10-H12 are not a gate phase; the detector is `design-create-compositions` checking its own output in finalize (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:108`). That is in-phase by the intake's own definition, "errors an agent finds in its own work during a phase or subphase" (`INTAKE.md:5`).
- Detectors whose whole fix is emitting the existing envelope with a FAIL verdict instead of HALT. H20 already writes repairs, then halts (`.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:134`, `:142`), and the `fail` verdict already exists (`.claude/skills/_shared/scripts/gate-repairs.ts:31`). This uses the gate lane exactly as designed (`.claude/workflow/orchestrator/parallel.md:192`) and changes no acceptance rule.

Merged Q9 also misstates my basis. It is not that the switch-on (`INTAKE.md:17`) overrides the lock. It is that the lock excludes gate and boundary rules, and neither class above touches one.

## Q10: keep mine, with B's narrowing as the boundary

I accept B's position under B's claim: if a leaf claims only that the text now instructs repair and the script routes function, fixtures plus a static trace are enough and no paid run is needed.

I keep the paid run for the destination as charted, because the destination claim is behavioral: errors "go back to the producing agent… and are rechecked, instead of halting to the operator" (`INTAKE.md:5`). The shared rule will live in markdown that no script executes (`.claude/skills/_shared/common-boilerplate.md:230`). A static trace proves the instruction exists and is reachable. It cannot prove a model follows it. Conceded weakness in my own option: one run of a probabilistic agent is smoke evidence, not proof of the general claim (`issues/chart/in-phase-repair/slots/map-C.md:73`). It is still the minimum evidence that separates "instructed" from "done", and it should test only the text, with all machinery already fixture-proven.
