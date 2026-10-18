# Brief: residue-verdicts

## What
Admission, completion, `recheck-completion.ts` and `advance-phase.ts` read one evaluation of whether a gate finding or hard break is still live. Evidence is scoped to the same work: the same workspace walk, phase entry, skill and gate, plus the unit for unit-scoped phases. A later finished run of the same gate for the same work replaces the earlier findings, and a hard break stops blocking only when a completed attempt replaced it.

## Why
Each reader decides "still live" its own way. Admission honors a current acceptance and completion does not, findings clear only when a gate passes, and a hard break on a handoff outlives a rerun that ends with accepted residue. Phases then never close and the next dispatch is refused (#240 items 2 and 4, #261).

## Done-criteria
1. A gate finding with a current operator acceptance blocks none of: the dispatch's completion, a completion recheck for that step, the next dispatch's admission, and the phase's close. (A,B)
2. When the same gate runs again for the same work and fails with different findings, the earlier findings block nothing, the new ones block until they pass or are accepted, and the earlier ones stay readable as history. A passing rerun retires the earlier findings the same way.
3. A finding or hard break from one unit, skill, phase entry or walk is never retired by a run of another, including two units of one parallel phase running the same gate.
4. After a hard break on a handoff, the phase closes once a later attempt on the same handoff, or a newer handoff for the same phase and skill, completed with its own evidence passed or accepted, including when that attempt ended with accepted residue.
5. The hard break keeps blocking while the replacing attempt is unfinished, failed and not accepted, or missing, including when the dispatch window was replaced but the new attempt has not completed.
6. In a blueprint phase whose entry time is known, an acceptance stamped with no entry time does not excuse a finding. Acceptances outside a blueprint entry behave as today.
7. The active triage report lists no finding or hard break that has stopped blocking under these rules. (A,B)
8. A gate finding recorded before this change is retired by a later finished run of the same gate for the same work, judged from the record's own skill, gate, phase, recording time against the current phase entry, and unit. A record missing the unit a unit-scoped phase needs stays live. (A,B)
