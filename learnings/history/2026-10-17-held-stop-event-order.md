# Held-stop event order

Date: 2026-10-17. Case: dispatch-records/fork-terminal-stop, review-A F1.

The host can resume a worker after a stop while the caller's Skill receipt is delayed, as the p12 recording shows. The implementation appended the stop to the lifecycle ledger, then stored its pending hold in a separate mutation. The drain compared resume timestamps against the later hold-write timestamp. A resume between those writes, or a start sharing that timestamp, escaped the check and closed the resumed worker's dispatch.

Evidence: `issues/open/dispatch-records/fork-terminal-stop/implementation/check-repair-B-F1-red-1792268608476-3303713.log` records the real receipt drain claiming a resumed worker. `check-repair-B-F1-green-1792268629244-3315609.log` records the same regression passing for equal timestamps and a delayed hold write. Test commit: `27a9595e6`. Fix commit: `23a0f43ec`.

Learning: review how event identity crosses separately locked mutations. Wall-clock comparisons do not establish write order. Preserve the stop's position in the existing ordered ledger and reject any start after that position. This is a judgment lesson: whether a timestamp represents event occurrence or a later storage operation requires tracing the contract, not a fixed syntax check. No additional intake is needed for the repaired case.
