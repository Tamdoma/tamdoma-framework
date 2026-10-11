# Core speed rebuttal, slot C, 2026-10-11

Reproduced today in a fresh scratch clone (T2, no instrumentation, test run alone with `-t`):
- :6368 as committed (`expect(runPrep(...)).rejects.toMatchObject`): 36.2 s. Same line as try/catch plus `expect(thrown).toMatchObject`: 4.8 s.
- Sibling :6343 as committed: 5.6 s. Sibling with its resolving call wrapped to reject and asserted with `.rejects`: 51.4 s.
Correction to my notes and the merged file: the first line is deploy-core.test.ts:6368, not :6369 (:6369 is blank; a swap by line number leaves the slow assertion in place and runs the gate twice, 43 s). The second is :6485.

G1. Disagree with B's deferral. The stages were timed: lap logs in the scratch copy put both builds at 0.0 s and each of the two captures at 17-19 s, and the swap above isolates the assertion form as the only variable. There is nothing left to measure before the two-line edit. Disagree with A's "scheduling only": no scheduling change moves cf below 296 s while these two tests cost 80 s inside one file.

G2. Disagree with B's motion-probe-only split as the rest-a change. It moves about 14 s today and nothing after G1, when rest-a (235 s alone, 327 s in lane) is the pole and cf is about 240 s. A's and my split are the same proposal; balance by the alone-run table, and put motion-probe in the half that gets fewer members.

G3. No disagreement with the step itself. One cost B names is right: once cf is split, rest-b (B's 293 s in lane) caps the lane. I did not measure rest-b; the "(B,C)" on that number should read "(B)".

G4. No strong disagreement with A's ordering. G1 adds no lane and no load, so it does not need to wait for the flake leaf; only the rest-a split does.

Cleanup: scratch clone deleted; the checkout was not written.
