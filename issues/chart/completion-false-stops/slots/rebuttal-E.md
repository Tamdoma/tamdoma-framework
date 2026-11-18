# Rebuttal E: completion-false-stops

## Corrections to my own map as merged

- My "fixture first, pick after" condition on #691 (merged F-a, "Also raised") is withdrawn. B/C's serial proof settles the sub-condition my map left open: completion itself calls `evaluateAttempt` (`.claude/hooks/posttool/skill-completion.ts:280`) before `consumeVerificationGates` (`:355`), writing inside `${network_root}`. The failing sub-condition no longer needs naming by a new fixture.
- Merged K2 says "both the fork and inline collectors". There is one collector, `collectObserved` (`.claude/hooks/infrastructure/effort-evidence.ts:288`), called from both paths. One skip at the function covers both; a leaf patching two sites would be patching one site twice or the wrong one.

## F-a #691: pick changed to O1

- Pick O1 (never tree-hash a directory arg). My O2 (per-file revisions for files present at run time) is dead on B/C's evidence: completion's own write at `skill-completion.ts:280` edits a file inside the bound tree that exists from the second dispatch on, so O2 still voids serial runs unless machinery-owned files get exclusions. An exclusion list is the binding-accretion loop again, and it must be kept for every skill sharing the pattern.
- O3 rejected: a declared read set is a second copy of what the gate script reads. It drifts the day a script reads one more file without a declaration edit, silently passing stale runs, and it fixes nothing for any gate until its declaration is written. The read file for `home-display-complete` is derived inside the script from config plus site, not named in the gate config (`.claude/skills/write-satellite-content/verification-gates.json:30-31`), so the declaration cannot be checked against anything.
- O1's known cost stands and is accepted: editing a file reached only through a directory arg after the gate ran no longer voids the run. What still catches stale passes is the attempt triple, declared-artifact hashes (`gateRunCurrent`, `.claude/hooks/infrastructure/residue-triage.ts:487-495`), and phase-close coverage. P3's failing case (an edit to a bound file input voids) is still required.

## F-b #702: pick changed to O1

- Pick O1 (stamp admission facts on the dispatch record). My O2 (stop pruning) is insufficient on a fact my map did not hold: the final manifest also ends `units: []`, so surviving handoffs alone make `advance-phase --manifest` pass while checking no site. O2 also fixes only this one producer, leaving every other handoff re-read exposed to the next deletion or rename.
- My map's objection to record-carried evidence (a second copy that can drift) is reversed by the same facts: the file is the copy that drifts, because producers rewrite and delete it after admission (`design-prep.ts:231-235`). A stamp written once at admission from the parse that admitted the dispatch is the frozen fact; the file read at `advance-phase.ts:157` is whatever survives.
- O3 rejected: a durable phase inventory is a new store with a new writer, duplicating the role the dispatch record already holds as the admission ledger. It invites inventory-versus-records drift, the two-copies defect this chart keeps hitting. Condition on my O1 pick: manifest coverage must take its unit inventory from the stamped unit ids on admitted records, not from the final manifest's `units`, or the vacuous close survives the fix.

## Settled shapes

- One disagreement, on B's addition to K2 (reclassify retained evidence for an already-blocked attempt before demanding a rerun). Reclassification cannot run on the stored observed arrays: `collectObserved` stores models, efforts and versions as separate lists (`effort-evidence.ts:301-308`), so after storage nobody can tell which entry the missing effort belonged to, and filtering `<synthetic>` out of the stored models list cannot rebuild the count alignment `classifyEvidence` requires (`effort-guard.ts:172-177`). It also risks clearing a genuine mismatch that happened to share a transcript with a synthetic entry. Acceptable only if it re-collects from the retained transcript; as stated, no.
- K1, K3b: none.
