# Brief: satellite-spread-copy

## What

Homepage direction spread shares print for the network designer instead of failing (enums and exact duplicate sites still fail). `COPY_RESIDUAL` no longer waits for an operator answer per finding: the copy judge records its disposition in the cycle state verify-network already persists, and `COPY_BOUND` still halts past the round bound. The 22-character label cap (`chrome-copy.ts` MAX_LABEL_LENGTH) and the 3-line home display cap are dropped.

## Why

The two-thirds spread cap was an autopilot pick with no operator ratio (network-spread/forks/design-axes.md). The per-finding operator stop stands in for the copy judge's call. The label and line caps have no source; the file cited for 22 does not exist.

Blocked-by: satellite-prose-pins (outputs consumed are named in the design).

## Done-criteria

1. A directions file where one value covers every site passes `homepage-directions-valid` with per-axis counts printed; two sites with identical directions and an invalid enum still fail. Proof: own test, both kept cases as deliberate breaks.
2. A copy cycle with residual findings completes on the judge's recorded disposition with no operator wait, and `COPY_BOUND` still halts past the bound. The design names what still catches a real cross-site defect on a peer page, or states the gap. Proof: own test for the cycle; record takes function checks (present, finding key valid, reason not blank).
3. A 30-character nav label and a 4-line home display pass, and a blank label still fails. Proof: own test.
