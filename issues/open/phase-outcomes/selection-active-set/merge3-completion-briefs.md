# Issue: phase-outcomes

- [selection-active-set](selection-active-set/brief.md): free design count, one active artifact set, guarded selection writer and operator-design import
- [unit-outcome-evaluator](unit-outcome-evaluator/brief.md): one shared per-unit outcome for every batch unit, read by retries, prep and close
- [residue-triage](residue-triage/brief.md): accepted residue as its own outcome, orchestrator triage per problem, one scope-aware disposition
- [phase-close-obligations](phase-close-obligations/brief.md): a phase closes against current obligations keyed by walk, phase and unit
- [excluded-worker-stop](excluded-worker-stop/brief.md): selection retires excluded obligations and stops excluded workers with confirmed termination


# Brief: excluded-worker-stop

## What
When the operator selects a design, the selection records retirement of the excluded designs' obligations and blocks new dispatches for them. Each excluded worker still running is stopped by its recorded task identity, and termination is confirmed before close or any colliding write. Mixed batches are stopped, their proven selected units kept and the rest retried. New HALT and verification signals carry dispatch and unit origin. Only excluded-only signals retire, and unknown-origin signals keep blocking. Every signal writer and effort reconciliation checks retirement inside its state mutation under the progression boundary. Retirement is never recorded as accepted residue or a pass.

It consumes selection-active-set's selection record (which designs are excluded) and active set, and unit-outcome-evaluator's per-unit disposition, which decides the proven selected units a stopped mixed batch keeps (A,B). It produces the confirmed-termination record that phase-close-obligations reads as its live-worker barrier (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#124: after a variant is chosen, abandoned variants and their still-running workers block the mockups phase from closing, and a running excluded worker keeps its output window open.

## Done-criteria
1. After selecting design B from A, B and C, a new dispatch for A is refused with a message naming the retirement.
2. A forked worker building C, still running at selection, is stopped by its recorded task id through the framework's recorded-task lookup. Termination is confirmed, and no file under its output window changes after the confirmation. Shown with a real disposable forked worker writing on a timer to a scratch folder, including a Bash call in flight at stop time (A,B).
3. Close and any write colliding with an excluded worker's output stay refused until its termination is confirmed.
4. A mixed batch holding units for B and C is stopped. B's units with a complete evaluator disposition at the current revision are kept, and B's other units are retried alone (A,B).
5. A pending HALT whose origin is only C retires. A HALT from B, from shared work, or with no recorded origin keeps blocking.
6. A signal written concurrently with the selection is checked against retirement inside the same state mutation and ends retired or blocking, never lost.
7. Retired obligations appear as retired in state, never as accepted or passed.
8. Spine (A,B): this leaf adds the retirement and termination stage to the outcome spine in `bun run hooks:selftest`, replaying the recorded harness termination, and deletes its stand-in.


# Brief: phase-close-obligations

## What
A phase closes against its current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision, instead of its full dispatch history. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Context-delivery, Skill failure, HALT and effort vetoes keep their real scope. The gate-envelope rule (`advance-phase.ts:347-388`) moves to the active scope, so a failed gate covering the selected design reruns against the narrowed scope and never passes by dropping excluded repairs. Attempt records are preserved before hot-registry cleanup. Close reads unit-outcome-evaluator's disposition for every unit, and the output-file presence rule (`advance-phase.ts:183-205`) is removed (A,B).

It consumes unit-outcome-evaluator's per-unit disposition (each unit's complete outcome) and selection-active-set's active set (the scope obligations and gate envelopes are computed over). It reads residue-triage's scope-aware disposition function (the terminal disposition of each problem: open, operator-accepted or fixed), without changing it (A,B). It reads excluded-worker-stop's confirmed-termination record as the live-worker barrier (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#125 (progression should close on checked results, not dispatch run history) and #159 (a partial batch failure never closes because retry rounds skip written units). Killed or abandoned runs and excluded designs keep a phase open forever.

## Done-criteria
1. A batch phase where round 1 completes units 1-4 and fails unit 5, and round 2 completes unit 5, closes. Round 2's dispatch contained only unit 5.
2. A killed dispatch record whose units are all proven complete by later outcomes, and whose termination is confirmed in excluded-worker-stop's termination record, does not block close (A,B). The same record without confirmed termination blocks close (A,B). A unit with no complete outcome blocks close and names the unit.
3. A residue list naming only unit 5 does not prove units 1-4. Each needs its own complete outcome.
4. A HALT or effort veto raised for one unit blocks that unit's obligation and close. A context-delivery or Skill failure for the dispatch blocks every unit in that dispatch.
5. With three designs and a selection of design B, a failed gate envelope that covered A, B and C reruns against B only. Close passes only on the rerun's result for B, never by dropping A and C's repairs.
6. Attempt records (dispatch id, units, cost) survive hot-registry cleanup and remain readable after close.
7. Checkpoint approval, entry freshness and the cohort barrier still refuse close as before.
8. A unit whose output file exists but whose evaluator disposition is not complete blocks close and is named (A,B). This fails at HEAD, where `manifestMissingUnits` counts the file as done.
9. Spine (A,B): this leaf adds the close stage to the outcome spine in `bun run hooks:selftest`, run real on the evaluator's and residue-triage's real outputs, and deletes its stand-in.


# Brief: residue-triage

## What
Operator-accepted residue becomes its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. When a step ends with problems, the orchestrator reports every problem in plain words (what failed, where, downstream effect, a fix or harmless recommendation with evidence and uncertainty). Only the operator's per-problem answer creates acceptance, recorded with the recommendation, and recording plus the allowed transition happen in one checked operation under the state boundary. Both worker leftovers and failed checker complaints are acceptable per occurrence: the singleton gate record (`hook-state-tracking.ts:900-911`) becomes per-finding, and Skill admission and close gain an operator-accepted gate and repair branch. Hard breaks are classified in code from structured facts recorded at their originating boundary and are never offered. The gate runner keeps every failure without stopping at the first or truncating (`skill-completion.ts:510-517,728-741`), and unrun checks are reported as unknown. One scope-aware disposition check is read by close, Skill admission and effort reconciliation.

It consumes unit-outcome-evaluator's per-unit disposition and the `findings[]` of performed reviews: triage problems and acceptance scope name units from it (A,B). It produces the triage record and the disposition check that photo-intake-optimizer, video-intake-optimizer, image-slot-assignment, phase-close-obligations and log-contract's deliverable-obligations consume.

## Why
GitHub Tamdoma/tamdoma-framework#152: there is no operator path to accept Coverage residue on completion-advanced phases, so one wrong checker or a harmless leftover traps the project, and the operator will not review every checker by hand.

## Done-criteria
1. A step ending with two worker leftovers and one failed checker complaint produces one triage report listing all three, each with location, downstream effect, recommendation, evidence and uncertainty. A problem with unproven harmlessness is recommended "fix".
2. Answering "good enough" to one problem and "fix" to another records one acceptance (operator words, recommendation, problem identity, evidence revision) and routes the other to the normal repair or rerun path. An ambiguous batched reply leaves the unmatched problems open.
3. An accepted checker complaint is recorded as operator-accepted, never as passed, and Skill admission and phase close let the work proceed on it. A second complaint from the same gate on another finding still blocks.
4. A hard break (invalid contract or input, failed context delivery, execution failure, effort veto) recorded from its originating boundary is reported but never offered as acceptable, and an acceptance attempt for it is refused.
5. The gate runner reports every failing check of a run with untruncated evidence to triage, and a check that did not run appears as unknown.
6. Changing the accepted artifact, or re-entering the phase, voids the acceptance and the problem returns.
7. Close, Skill admission and effort reconciliation reach the same verdict on the same state for an accepted, a rejected and an open problem.
8. Skipped required checks run against the accepted revision before close. Acceptance is never recorded as retirement.
9. Real orchestrator run (A,B): one recorded orchestrator session on the criterion 1 fixture produces the triage report through the changed triage instructions, with every problem listed and a "fix" recommendation for the unproven one. A hand-written operator answer then drives the real acceptance script. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
10. Spine (A,B): this leaf adds the triage report stage (replayed) and the acceptance and disposition stage (real) to the outcome spine in `bun run hooks:selftest` and deletes their stand-ins.


# Brief: selection-active-set

## What
The mockup design count becomes free: default 3, any N >= 1, no upper limit, and no gate holds a fixed count or hidden ceiling (pairing.ts:20 two-digit names included). Every mockup consumer (review, content pairing, finalization, repairs, publication, refine input) reads one active artifact set through one shared reader: the full declared plan without a selection, the selected artifact only with one. The operator states a pick in plain words and the orchestrator records it through one selection script, the only writer of the selection fields. Operator-made designs from any source are admitted through an explicit operator-artifact branch, imported as an isolated snapshot with their full local dependency set when they come from outside the project's mockups directory. Selection evidence freshness reuses the existing evidence set and the selection clears on blueprint re-entry.

This leaf produces the active-set reader and the selection record that lens-review-hub-publish, variant-count-and-briefs, motion-coverage-probes, phase-close-obligations and excluded-worker-stop consume.

## Why
GitHub Tamdoma/tamdoma-framework#128 (no state for choosing one design early) and #145 (pairing rejects final.html): the operator builds designs outside the framework, in direct mode or with one variant, but the framework requires three, infers the set from a directory census, and lets workers write `chosen` into summary.json. Later gates then judge designs the operator already rejected.

## Done-criteria
1. A blueprint mockup walk planned with N = 1 and one with N = 12 both plan, build, pair and finalize without a count error. Content pairing resolves `variant-100` against a declared active-set fixture: this case fails at HEAD, where `pairing.ts:20` requires exactly two digits, and passes after the change (A,B).
2. With no selection, the shared active-set reader returns every planned variant including missing outputs, and review, pairing, finalization, repair and publication inputs list exactly that set. With a selection, each returns only the selected artifact. Shown on one project fixture with three variants, one missing output, and a stray extra HTML file in the mockups directory that never appears in any set.
3. A single-candidate set records distinctness as not applicable, never `distinct`.
4. The selection script records selected path and hash plus a selection log entry with the operator's words verbatim and the date. A Write or Edit touching the selection fields is refused for every caller, and the script refuses a forked caller (agent_id present). Proven by `bun run hooks:selftest`.
5. Selecting an operator-made design under the mockups directory admits it with path, hash and operator provenance, discharges generation inventory without a dispatch record, and feeds the real content requirements into a single-artifact review. With no plan requirements the review fails, never passes vacuously.
6. Selecting a design given by an outside path copies its HTML, relative and root-absolute references (query strings and fragments kept), and files referenced from copied CSS and modules into an isolated destination, hashes the snapshot, then points the selection at it. A missing required local file fails admission and leaves the previous selection and assets byte-identical.
7. Changing the selected artifact or one of its local assets before refine voids its review evidence and the next admission requires a fresh review. The refined final.html becomes the active artifact as today and the refine-round review exemption still applies.
8. Blueprint re-entry clears the selection fields the same way the extension fields clear.


# Brief: unit-outcome-evaluator

## What
One shared evaluator records a per-unit outcome (pending, failed, complete, unresolved) for every batch unit (A,B). It has one path for ordinary generation units and adapters for the three existing-file kinds: extraction review (dev-extract-batch), update application on existing satellite pages (write-satellite-content) and rendered site re-judgment (test-audit-satellite-network). The outcome comes from the worker's explicit unit result plus the existing domain evidence and is bound to request identity and final artifact revision. Output-file presence alone never makes a unit complete (A,B). One retry helper replaces `batch-size-fit.ts:89-93` and `prepare-briefs.ts:711-713`, so retry rounds carry only unfinished units. Prep status (`prepare-briefs.ts:839-847`) and phase close read the same disposition, and batch-lane sync never overwrites it. Re-running prep in the same walk and phase resumes the existing request with its prepared inputs. Compared-peer freshness joins rendered review freshness. A family review is recorded as a sample of its representative.

The worker instructions of the three existing-file kinds state their unit result in log-facts-reader's frontmatter format (`done`, `failed` or `not_run` plus `findings[]`), replacing the body result line in dev-extract-batch `SKILL.md` Turn 2 (A,B).

It consumes log-facts-reader's shared log reader: the per-unit results a worker writes in its log frontmatter are the explicit unit result this evaluator reads. It produces the per-unit disposition that residue-triage, phase-close-obligations and excluded-worker-stop consume (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#158 (batch-lane re-emits review_only units in every retry round) and #159 (retry rounds skip written units, so the phase never closes): an existing-file unit has its output file before work starts, so file presence cannot tell done from not done, and each consumer guesses differently.

## Done-criteria
1. For each of the three review-only unit kinds, a batch where one unit reports `done`, one reports `failed` and one reports `not_run` produces exactly one disposition per unit: complete, failed, unresolved. The next retry round built by the shared helper carries the failed and unresolved units only.
2. A performed review with findings (`done` with non-empty `findings[]`) is recorded complete and its findings are handed to triage, not retried. A review that did not run or report stays unresolved.
3. batch-lane sync after a later round leaves an earlier recorded disposition unchanged.
4. A correction the reporting worker makes to its unit's artifact inside the same request does not void its outcome: the outcome records the post-correction revision (A,B). A later edit to that artifact by anyone else voids it until a new evaluation certifies the new revision (A,B). A change to request, requirements or review inputs also voids it, creating a new obligation with distinguishable request and attempt evidence. Both the kept and the voided case are shown.
5. Running prep twice in the same walk and phase resumes the existing request: prepared inputs are kept, no recapture runs and no round-1 handoff identity is reused.
6. Changing a compared peer's captured page hash makes the dependent rendered satellite review stale, and prep status lists it as needing review.
7. A family review's recorded evidence names its representative and states the sampled scope. Sibling units keep the extraction script's mechanical validation result.
8. Ordinary generation (A,B): across two attempts of one batch, units reported `done` with outputs that pass domain validation are complete in whichever attempt reported them. A unit whose output file is present but whose result is not `done` stays unresolved. A missing log, or one the shared reader refuses, leaves every dispatched unit of that attempt unresolved.
9. Real worker runs (A,B): one recorded run per existing-file kind (extraction review, satellite update application, rendered re-judgment) writes a log the shared reader accepts, and the evaluator produces the expected disposition from it. Each recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
10. Spine (A,B): this leaf adds the evaluator stage and the retry and prep-status stage to the outcome spine in `bun run hooks:selftest` and deletes their stand-ins. The stages import the real log-facts-reader output.
