# review-outcome merged round (A + B)

Sources: slots/review-outcome-A.md, slots/review-outcome-B.md. HEAD 09f8b8047, read 2026-10-06. A spot-checked B's producer citations (prepare-briefs.ts:283-294, 403-412; prepare-rendered-review.ts:222-236; compute-content-batch-assignments.md:99-107).

Context (A,B): `review_only` is one read-mode flag shared by three kinds of work. Extraction review of a script-extracted family representative (dev-extract-batch SKILL.md:55). Applying update ideas to an existing satellite page (prepare-briefs.ts:283-294, 403-440; write-satellite-batch SKILL.md:69-73) (B). Re-judging a rendered site review and overwriting it (prepare-rendered-review.ts:153-159; test-rendered-satellite-batch SKILL.md:54). In all three the output file exists before the work starts, so file presence proves nothing. Retry filters always re-emit the flag (batch-size-fit.ts:89-93; prepare-briefs.ts:711-713, duplicated rule). sync and close coverage count file presence (batch-lane.ts:482-505; advance-phase.ts:185-205). Content prep's manifest renderer also marks existing files complete (prepare-briefs.ts:839-847) (B).

## Q1 · Where is a review-type unit's "done" proof recorded?
- 1a (recommended, A,B) The shared evaluator records one per-unit outcome from the worker's explicit unit result plus the existing domain evidence (extraction verdict; applied cycle/ideas and evidence; schema-valid rendered review). Every retry builder (one shared helper replacing both filters), prep status and close read that one disposition. Bound to request identity and final artifact revision, so a correction does not void itself.
- 1b (A as receipt file, B as certificate) A separate completion file beside each artifact, validated and projected into the outcome. Cost: a second evidence channel that can go stale or mismatch on interrupted writes.
- Rejected (A,B): Stopsol round-1-only rule. It skips a failed or never-run review whenever the old file exists.
- A review that ran and found problems is a performed review with unresolved findings, routed to triage (accepted-residue). A review that did not run or did not report stays unresolved. (A,B)

## Q2 · Re-running prep in the same phase: resume or start a fresh review? (B)
- 2a (recommended, A,B) Resume by default. Reuse completed or accepted unit outcomes only while request, requirements, artifact and review inputs are current. Compared-peer freshness must be added: the helper checks only the site's own build/dist/capture hashes (satellite-review-records.ts:736-761, 781-785) while P2 records peer capture hashes (rendered-satellite-review.md:129) (B rebuttal 1). Resume keeps the existing request and its prepared inputs (no recapture, no reused round-1 handoff identities, prepare-rendered-review.ts:132-145, 214-236); a genuinely fresh prep gets distinguishable request and attempt evidence (B rebuttal 2). An explicit fresh-review request, new update cycle, changed captures or sources create new obligations.
- 2b (B) Every prep run starts a new request and reviews again. Cost: repeated review spend, and automation that re-preps while retrying can loop.

## Q3 · Does a family review certify only the representative or every member? (B)
- 3a (recommended, A,B) Representative only. The script's mechanical validation stays responsible for siblings, and the evidence says "sampled". Cost: a sibling-specific error can slip past.
- 3b (B) The family unit covers every member, with all members' files read and recorded. Cost: more reading, may exceed unit limits, one bad member blocks the unit.

Pitfalls avoided (A,B): no done-ness from file presence, round number, timestamp, residue omission or exact log wording; batch-lane sync never overwrites a substantive outcome; excluded units are never recorded as reviewed; a changed artifact or input voids the outcome; a dispatched rendered review still judges fresh.
