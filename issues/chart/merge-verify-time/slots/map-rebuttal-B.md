# Slot B rebuttal

## Evidence

None.

## System view

- F1. “Nobody reads” the timing logs overstates the evidence. Intake F3–F4 used those logs to identify the bottleneck on 2026-10-28. The supported finding is that existing timing did not prevent the regression; whether anyone routinely reads the logs is unverified.

## Options per fork

- F2. Fork 3 assigns me a specific implementation, filtering inside child run 2. My map proposed excluding the chain after tracing dependencies; it did not decide whether to filter there or move it out. Either implementation must retain the first chain and the existing determinism proof (source: slot B map, design recommendation, 2026-10-28).
- F3. Fork 5 says I chose hand-list rebalancing. I recommended measuring the new critical path and rebalancing or reducing work if needed, without choosing a scheduler or hand-list implementation (source: slot B map, design recommendation, 2026-10-28).
- F4. Fork 6 attributes per-script duration history to me. I recommended a visible regression trigger using existing timing and repeated comparable runs, not a specific history mechanism or destination (source: slot B map, design recommendation, 2026-10-28).

## Pitfalls

None.

## Points where slots differ

- D-a: Keep a current-build font/browser proof unless an existing independent proof covers the demonstrated failure; identical recorded inputs alone do not establish browser behavior under a changed runtime (observed defect: cutover review-B F2, 2026-10-27; design inference, 2026-10-28).
- D-b: Propose under 4 minutes for a representative full verify, but treat feasibility as unproven until measured (observed 255 s core lane plus 14.5 s cheap in latest merge log, 2026-10-28).
- D-c: Remove the second chain only after tracing dependencies and demonstrating the original comparison still detects a difference; choose the simplest implementation after that trace (source: runner and slot B map, 2026-10-28).
- D-d: Require missing or stale recordings to fail without live fallback; use an existing enforcement boundary if sufficient, and add a separate guard only if it catches a distinct failure (standing design and slot B recommendation, 2026-10-28).
