# Seat B rebuttal

- Q2: I withdraw O2 and pick O1, exact-string multiset equality. It changes only order sensitivity; set equality also accepts changed duplicate counts. `update-input.ts` parseUpdateChange accepts and trims duplicate addresses, and `update-run.ts` UpdateIntent schema does not require unique items. No inspected provider evidence establishes that duplicates are interchangeable, so collapsing them adds an unsupported rule.
- Scope edge: Keep the proof script out of this leaf. `run-formspark-build-wiring-proof.ts` checkRetainedReadBack has an independent fixed-fixture order comparison that could false-fail, but it is not a CLI recipient comparer or part of the stuck-intent recovery. Track separately if that proof must tolerate provider reordering.
