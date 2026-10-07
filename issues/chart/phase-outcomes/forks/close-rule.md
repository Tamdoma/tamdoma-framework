# What closes a phase

## Question
Q1: Does a phase close against its full dispatch history (today), or against the current set of obligations keyed by unit, with attempt history kept as evidence?
Q2: When the operator selects one design, how are the excluded variants' obligations retired: pending HALT/verification/effort/deferred signals tied to them, and any excluded worker still running?

### Carries
- L02 phase close and residue: issues/closed/phase-completion/phase-advance/brief.md:17-28.
- forks/selection.md Taken (S2 active artifact set, S3 operator-made admission).

## Findings
- A F1.1 options: result + checks with dispatch records only as live-writer lock; keep run-record rule plus release controls; narrow: residue-unit supersession (#159) plus release of killed records.
- B C02-Q1: recommend current obligations keyed by unit if targeted retry is supported; keep attempt history; invalidate supersession on changed inputs; decide whether a standalone/direct dispatch can discharge a blueprint obligation and how it proves the link (#125).
- Tests encoding the current rule: phase-advance replay tests r2/r3/r4 (A).
- From selection Taken (B R03): selection must retire excluded obligations in scope. advance-phase.ts:393-414 refuses pending HALT, verification, effort and deferred signals before manifest checks (:485-492); pending-halt.ts:23-30 and verification-gate-failure.ts:26-45 can block the selected artifact's next gate; a running excluded worker keeps its output window (hook-state-tracking.ts:52-57). Failures of the selected artifact or unrelated work stay blocking. Records and cost evidence are kept. Selection and close use the locked progression boundary (hook-state-checkpoint.ts:478-501).
- Round 2 exchange (2026-10-06): B blind round slots/close-rule-B.md, merged slots/close-rule-merged.md, B rebuttal slots/close-rule-rebuttal-B.md.
- Q1 recommendation 1a current obligations keyed by walk, phase, unit (A,B). 1b full supersession with rerun of written units (B). 1c Stopsol residue exemption (A): file presence substitutes for proven outcomes in residue batches; killed runs still need supersession under it (B F2 correction).
- Held disagreement (B F1): A proposed per-unit outcomes from the batch log's structured Coverage residue list keyed by unit_id. B: an id-validated residue list does not prove the other units completed; the outcome contract must be exhaustive for the dispatch and keep context-delivery, Skill failure, HALT and effort vetoes at their real scope (skill-completion.ts:131-181, parallel.md:96-107).
- Q2 recommendation 2a stop excluded workers by recorded task identity and confirm termination before close (A,B); 2b let them finish (B). Output guard accepts any live window for a forked caller (validate-orchestrator-work.ts:340-343).
- Signal retirement (A,B, B F3): new HALT/verification signals carry dispatch/unit origin; only excluded-only signals retire; every signal writer and effort reconciliation (effort-evidence-reconcile.ts:134-155, skill-completion.ts:171-185) checks retirement inside its state mutation under the progression boundary (hook-state-core.ts:501-514, hook-state-checkpoint.ts:478-504).
- Gate scope (B F4): the gate-envelope rule (advance-phase.ts:347-388) moves to the active scope; a failed multi-design gate covering the selected design reruns against the narrowed scope, never passes by dropping excluded repairs. Revises L02 criterion 9 gate rule and coverage rule.

## Taken
Operator 2026-10-06: "1a | 2a - Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Q1-1a: a phase closes against current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Each unit needs its own complete outcome from the shared evaluator; a residue list alone never proves the other units (B F1 carried as binding). Context-delivery, Skill failure, HALT and effort vetoes keep their scope. The gate-envelope rule moves to the active scope; a failed gate covering the selected design reruns against the narrowed scope (B F4). Revises L02 criterion 9 coverage, supersession and gate scope; keeps checkpoint approval, entry freshness and cohort barrier. Attempt records are preserved before hot-registry cleanup.
- Q2-2a: selection records retirement, blocks new excluded dispatches, stops each excluded worker by its recorded task identity and requires confirmed termination before close or any colliding write. Mixed batches are stopped, proven selected units kept, the rest retried. New HALT/verification signals carry dispatch and unit origin; only excluded-only signals retire; unknown-origin signals keep blocking; every signal writer and reconciliation checks retirement inside its state mutation (B F3). Retirement is never recorded as accepted residue or a pass.
- Required pre-handoff proof (pending): the stop path ends a disposable worker's writes, with cleanup checked.

Foreclosed: 1b full supersession with reruns of written units; 1c Stopsol residue exemption trusting file presence; 2b letting excluded workers finish.

## Door proofs (2026-10-06)
- worker-stop: passed.
  - Fixture: a disposable Claude Code background agent (Haiku 4.5) appended a timestamp to a scratch file on each Bash call, with a 4-second cadence.
  - After 3 ticks, TaskStop by its task id returned "Successfully stopped task" with status killed.
  - Result: the tick count stayed at 3 for 26 seconds after the stop, and no worker process was left.
  - Cleanup: the scratch file was deleted.
  - Limits: this covers a Claude Code subagent only. It does not cover the framework's recorded-task lookup or a worker in another harness. It also does not show whether a Bash call that was mid-flight at stop time gets killed.
