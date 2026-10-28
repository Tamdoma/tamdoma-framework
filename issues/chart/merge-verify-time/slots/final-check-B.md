# Final-shape check, slot B

## Forks

1. **Defect:** Input and tool-version binding does not bind the browser runtime or prove that the captured evidence checked font loading. The fork itself says contrast evidence has no font family; cutover review-B F2 observed a font decode failure in Chromium. Lighthouse and blepsis versions alone do not establish the browser version or environment. Keep a current-build browser/font check unless an existing independent check demonstrably catches that failure, or explicitly bind and validate the actual browser runtime and show the capture detects the failure. My earlier position remains: the new measurement does not settle this evidence gap.
2. **Agree:** The new one-build measurement makes removing repeated builds a low-value change. The estimated 8 s is a projection by subtraction, not a measured replay time; validate it after L1.
3. **Defect:** The proposed balancing loop guards this chain's live calls but does not compare total merge time against a target when a different future change adds cost. Timeouts on two chain tests and a truthful summary do not close that loop. Add an owned, visible regression trigger using comparable full-verify timings; it need not fail merges on a noisy hard wall-clock cap. Also `lanes-and-loop.md` Q3 requires both no tool processes and reduced chain builds, while fork 2 explicitly keeps all seven. Remove the contradictory build-count criterion. Scope the no-process proof to the chain audit, unless all other verify uses of these tools have been shown absent.

## Leaves

- **L1: Defect.** Fork 1's font evidence gap applies to its acceptance criteria. Specify the current-build evidence or demonstrate an equivalent existing check, and verify the replay timing rather than treating 8 s as observed.
- **L2: Defect.** Beating the historical 5.95-minute median can still be slower than the historical 4.01-minute best and does not establish the operator's faster-than-before outcome across the stated 4–6 minute range. Retain under 4 minutes as the proposed target, measured on comparable runs, and report if it cannot be achieved rather than treating the median alone as completion. The new measurement does not establish feasibility. Include an owner and trigger for future total-time regressions, not only a one-time lane rebalance.
