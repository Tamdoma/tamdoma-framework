# Signposts missed angles: framework-model-judgment (slot C)

Q1. Order: fix the creation path or clean up existing checks first?
Options: (a) batch-close on a recorded judgment first, then lessons and check judgments; (b) lessons and #645/#647 first; (c) all in parallel.
Pick: a. Until a phase can close on a judgment, cleanup leaves still need a gate-bound finding to close, so they rebuild what they remove. Steers leaf order and what unblocks paid runs first.

Q2. How much structure does a judgment record need, and where does it live?
Options: (a) reuse an existing outcome field if one fits, else one key value plus a non-blank reason in an artifact the work already writes; (b) a new typed judgment outcome with set fields; (c) free text anywhere in the unit output.
Pick: a. The standing line allows function checks on the record only. Option b risks rebuilding a proxy form. Option c gives advance-phase nothing valid to read. Steers advance-phase, parallel.md step 8, and every skill that writes outcomes. Code inspection settles whether a field exists. It cannot settle how loose the record should be.

Q3. When a wrong judgment is costly, who else reads it before close?
Options: (a) nobody, the worker decides; (b) a second seat reads the choice and reason on a run already made, with no mechanical gate; (c) operator residue for high-cost cases.
Pick: b for paid, client-facing, or hard-to-undo work, a elsewhere. Never c per item, which is the stop pattern that caused THIN_READ. Steers the checker role, stop conditions, and how much trust a single model call carries.

Q4. Do old numeric defaults from earlier signposts count as a named source?
Options: (a) no, only operator words for this outcome, an outside standard, a provider limit, or a literal contract; (b) yes, prior chart defaults stand until recharted; (c) the model may treat any existing number as binding or not, case by case.
Pick: a, with literal contracts kept. Serp S5 ("brief's numbers as named defaults") is a proposed answer only and conflicts with the new akrogon line, which also says the door's own pick under autopilot never supplies a source. Pick b keeps unsourced thresholds deciding under a new name. Steers #645, #647, and most existing gates this chart touches.

Q5. Do lessons get deleted on transfer, or kept as a local copy?
Options: (a) transfer to the akrogon rule, add Transferred lines, and remove the lesson lines including the two that say the opposite (LESSONS 72, 268); (b) keep a short local pointer restating the rule; (c) transfer only, leave all current lines in place.
Pick: a. Two copies drift, and option c leaves instructions that contradict the rule the chart installs. Steers LESSONS edit size, history files, and contact with #640 (lesson-retirement test, a separate defect).

Q6. Does this chart apply to work already in flight, and must it prove itself on a real case?
Options: (a) new phases only; (b) new phases plus named in-flight work blocked by a judgment gate (serp-wireframing), no reopening closed phases; (c) everything open, retroactively.
Pick: b, and require one real already-made run or recording read as the proof case (#645 or #647 data, or the loose-judgment amendment). Without a real case this becomes another lesson with cases in its history and no Applied line. No new paid run for proof, per the standing line. Steers migration scope, done-criteria, and whether closed work reopens.

## Operator-only needs

- Dropping the agent-latitude "Check reviews" duty: it is recorded as an operator-owned pending step, so closing it under autopilot needs that ownership accepted as waived.
- Lesson transfers: if transfer lines require operator approval by repo practice, that approval is operator-only. All other work here needs no grant, key, or budget.
- A live paid capture as extra proof would need a spend grant. Not recommended. Use existing runs and recordings.
