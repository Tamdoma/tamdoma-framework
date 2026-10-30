# Leaf review, slot C: phase-validity

Disagreements only, read as the implementer. Source read at HEAD 4561e7959c, 2026-10-29. Items tagged (Correction) are the second check of the Correction 2026-10-29 mechanisms.

## refusal-no-break

### F1. The ledger line is not written by `pushBlock`, and the named proof boundary cannot see it

Design, State relied on: "`hook-logger.ts` `pushBlock` appends the block-ledger line (`appendLedgerLine`) for every blocking rule result." Wrong claim about source. `pushBlock` only emits and pushes into `result.blocks`. The ledger line is appended by `exitBlock` in `hook-logger.ts` when the hook exits blocking. Criterion 1 requires the ledger line, but the design's standing-design line names the proof boundary as the "`handoff-schema` rule run". A rule run observes the block and the absence of a hard-break. It cannot observe a ledger append that happens at hook exit.

Line I would write in the design: "State relied on: the rule's block is written to the block ledger by `exitBlock` in `hook-logger.ts` at hook exit; `pushBlock` itself appends nothing. Criterion 1's ledger proof therefore drives the pretool hook entry that reaches `exitBlock`, while the rule-level run proves the block code and the missing hard-break."

### F2. Two of the three binding readers have no positive done-criterion

The Q1 decision names three readers: `triageRefusals`, `problemBlocking`, `attemptEvidenceClear`. Criterion 2 proves only `triageRefusals` inside `advance-phase.ts` `decide`. Criterion 3 proves the `context-delivery` negative. Nothing proves the `contract-input` skip in `problemBlocking` (read by `readBlockingProblems` and `record-residue-acceptance.ts`'s report) or in `attemptEvidenceClear`'s `carriesBreak` arm, where an attributed hard-break problem recorded at or after the attempt opened makes the attempt not clear. An implementation that skips only in `triageRefusals` passes every criterion while stored `contract-input` problems still list as blocking and still taint supersession.

Criterion line I would add: "4. With a stored `contract-input` problem attributed to a clean completed attempt's dispatch, the active report's blocking list omits it and the attempt still counts clear for supersession; the same seed with boundary `execution` lists the problem and the attempt is not clear."

### F3. The remaining-writers claim is wrong

Design, State relied on: "`skill-completion.ts` `recordHardBreak('context-delivery', …)` stays the only hard-break writer at a dispatch boundary." `hook-state-tracking.ts` also writes hard-break facts at dispatch boundaries: `recordDispatchFailure` writes boundary `execution` and `setEffortFailure` writes boundary `effort` through `writeHardBreakFact`. An implementer who trusts the sentence will look for the remaining producers in the wrong module when a criterion fails.

Line I would write: "After this leaf the hard-break writers are `skill-completion.ts` (`context-delivery`), and `hook-state-tracking.ts` `recordDispatchFailure` (`execution`) and `setEffortFailure` (`effort`). No code writes `contract-input`."

## closed-phase-history

### F1. "A phase leaves only with its residue accepted-current or retired" is false on the auto-advance path

Design, State relied on: "`advance-phase.ts` `triageRefusals` and `pendingRefusals` judge only `from`-phase items at close, so a phase leaves only with its own residue accepted-current or retired." Those two functions run only inside `advance-phase.ts` `decide`. A plain phase closes through `posttool-core.ts` progression on skill completion, which calls `advanceFromChecked` and `deleteBlueprintPhaseRecords` with no triage read. A completed dispatch can therefore leave unaccepted leftover and checker problems behind, and the phase still advances. That is precisely the residue criterion 3 rules on. Read as written, the design tells the implementer criterion 3's setup is unreachable state.

Line I would write: "State relied on: `advance-phase.ts` closes judge the `from` phase's residue at close; posttool auto-advance does not, so a phase can leave with unaccepted residue. Criterion 3 is the rule for that residue, not an unreachable seed."

## phase-leave-retention

### F1. (Correction) The TTL arm deletes same-window hard-break replacement evidence

Correction, Q3 legacy attribution rules that an unattributable attempt record "serves only same-window retry, guarded next", because attribution readers parse the handoff. Wrong for one reader. `hardBreakReplaced` in `residue-triage.ts` collects replacement candidates two ways: cross-window, which parses handoffs, and same-window, which collects attempt records by `dispatch_id === fact.dispatch` and never parses the candidate's handoff. So a clean same-window rerun, preserved into `attempt_records`, is the replacement evidence for an `execution` break even after its handoff file is deleted. Under this leaf, once one hour passes from `preserved_at` and no live record holds the window, the prune deletes that evidence while its phase is still open. At close, `triageRefusals` then reads the break as unreplaced and refuses, and the only recovery is rerunning work that already passed. That is the #493 cost pattern re-entering through the TTL arm. The live-retry guard does not cover it, since by then no retry is live. Criterion 4's "a hard-break is still replaced by a same-phase clean attempt record" passes on a fresh seed and misses this arm.

Guard line I would write in brief and design: "The TTL arm also keeps any attempt record whose `dispatch_id` is named as a standing hard-break fact's `dispatch`; those records leave with their phase, not by the hour." And in the Correction ruling, replace "serves only same-window retry" with "serves same-window retry and same-window hard-break replacement".

### F2. The outside-slot sweep has no criterion for its largest residue classes

Taken Q3 deletes "the same classes for every blueprint phase outside the new slot". The design's attribution deletes triage problems, pending findings and gate runs by their own `phase` field. But What bounds the sweep to "items that a handoff file attributes to any walk phase outside the new slot", and criterion 1 repeats that bound ("It holds none for any other walk phase outside the new slot that a handoff file attributes"). Triage problems, acceptances and hard-break facts of earlier walk phases are attributed by their `phase` field and problem id, not by a handoff file, so as written no criterion requires the next close to remove pre-update residue. An implementation faithful to the brief leaves every legacy triage problem in hot state forever.

Criterion line I would write instead: "It holds none for any other walk phase outside the new slot: items a surviving handoff file attributes (dispatch and attempt records), and items their own `phase` field or problem id attributes (triage problems, acceptances, hard-break facts, pending findings, gate runs)."

### F3. Criterion 5's replay-lane half names a live operation with no grant and no recorded-output proof

Criterion 5: "The homepage-design replay lane logs each design step before `network-homepage-design` advances." Proving what the lane does means running it. The lane's sessions are real model calls through `runBatchChunk` launches, `recordStep` spawns `record-design-step.ts`, which refuses without an effort-evidence record and prices a real transcript. readiness.yaml carries empty `grants` and `proofs`, and standing-design allows a fresh model call only under a covering grant. That is the audit refusal in shapes.md Preflight: a brief naming an external operation with no recorded proof or grant. `runBatchPhase` is also not an exported seam today, so the design's named proof boundary, "the replay lane's batch-phase function over a scratch network", does not exist as something a test can call without first restructuring the lane.

Criterion line I would write instead: "5. `record-design-step.ts` logs a non-null elapsed time for a design step whose dispatch record is still live, and for one whose record exists only as an attempt record. The homepage-design caller's pre-advance step, run over a scratch walk with seeded live records, writes those log lines before the scratch phase advances." The lane ordering itself is then the design's "Open for the plan" mechanism, proven at the seam it creates, not by a live replay.

## single-close-contract

### F1. Criterion 1's extension arm is unrepresentable today and its fix is outside the leaf's ownership

Criterion 1 requires refusal when a dual-flag phase is "inserted by a selected extension". The real registry path cannot produce one. Extension manifest phases pass through `coercePhase` in `extension-registry.ts`, which builds an `ExtensionPhase` with no `repairs_with` field and drops the key; `composeEffectivePhases` then normalizes that already-coerced object, so `repairs_with` is absent before the check ever runs. The criterion can only be exercised by hand-building a registry literal that bypasses `coercePhase` against its own type. Making the state representable means adding `repairs_with` to `ExtensionPhase` and `coercePhase`, and `extension-registry.ts` is not among this leaf's owned surfaces. As drafted, the criterion cannot pass within ownership through the real boundary.

Line I would write, one of these two. Either own the surface: add to owned surfaces "`.claude/hooks/infrastructure/extension-registry.ts` (`ExtensionPhase.repairs_with`, carried by `coercePhase`)" and keep the criterion. Or drop the arm: "1. A blueprint whose composed phase list holds a phase declaring both flags resolves to `invalid-selection`...; the composed-list check covers extension insertions by construction, and `coercePhase` cannot carry `repairs_with` today, so no extension-inserted case is claimed."
