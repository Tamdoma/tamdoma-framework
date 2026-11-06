# Brief: passed-outcome-verdict

## What

A finished attempt's verdict comes from its `completion_outcome`. When `recheck-completion` passes an attempt, that attempt counts as clear even though its old `failure_evidence` text is still stored, as long as no hard break was recorded against it and no unaccepted problem is attributed to it. Every place that decides whether an attempt is clear reads the same verdict through `attemptEvidenceClear`, including the manifest-phase unit check in advance-phase and the waiting list printed by recheck-completion. The stored evidence text is kept, never deleted or matched by wording.

## Why

On MDConsultingNY/dr-v-wellness, a `design-satellite-homepage` dispatch failed before running and recorded an execution hard break. The re-dispatch finished, its gate was unrun, and recheck-completion ran the gate and marked the attempt passed. The phase close was still refused on the hard break, because the replacement test read the stale `GATE_UNRUN` text. Execution breaks are never acceptable, so the only ways out were hand-editing state or a needless re-dispatch (Tamdoma/tamdoma-framework#563).

## Done-criteria

1. After an execution hard break on a dispatch, a later attempt on the same dispatch that finishes with an unrun gate and then passes recheck replaces the break, and `advance-phase` closes the phase.
2. A state already holding that shape (passed outcome, stale evidence, the earlier break) closes on a plain `advance-phase` rerun, with no state edit and no new command.
3. In a manifest phase, an attempt that passes recheck after an unrun gate counts toward unit completion, and a later recheck of another attempt in the same phase does not list the passed attempt as waiting.
4. These still block the close: an attempt whose outcome is blocked and whose attributed problems are not all accepted-current, an attempt carrying a hard break recorded at or after it opened, an attempt passed over a finding whose acceptance has since voided, and a passed attempt that is outside the break's replacement timing or scope.
5. Attempts with no recorded outcome give the same verdicts as before.
6. Stored `failure_evidence` text is unchanged by a pass, and killed-run classification and replay choice are unchanged.
