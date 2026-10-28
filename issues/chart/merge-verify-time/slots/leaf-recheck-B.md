# Slot B leaf recheck

Inspected corrected drafts on 2026-10-28. Evidence tier: primary contract and design text. No measurements run.

## Previous findings

- F1: Resolved. The chain brief removes the named test files and historical build count from its criteria. Stub mechanics now live in the design, and the timeout multiplier is definite.
- F2: Resolved. Capture owns font refusal, including both invalid bytes and a valid face the text does not use. The package manifest sha is updated in the invalid-font case so upstream validation does not substitute for the capture proof.
- F3: Resolved. The capture design requires loaded faces, actual text use and no decode errors, and explicitly rejects either a decode-only or computed-family-only check. Choosing the browser API that implements this settled contract can remain in the plan.
- F4: Resolved. Chain criterion 5 and the time-limit contract require command failure and termination of active child work.
- F5: Resolved. The lane criterion now times cheap followed by core against the total target, as permitted by this recheck brief, rather than subtracting a historical cheap duration.
- F6: Resolved. Base execution multiplicities and results are preserved.
- F7: Resolved. The lane design now requires before/after measurement of both stages against the total target.
- F8: Resolved. Both chain designs explicitly supersede the runtime-binding claim and state that machine-runtime drift remains unproven.

## New defects

- F9. The capture-to-replay interface does not specify enough diagnostic data to meet the replay refusal contract. The capture brief and design define the evidence key as an aggregate hash, and the manifest lists that key. The replay brief requires the error to name the changed input. Comparing aggregate hashes identifies a mismatch but cannot identify which input changed. Have the prerequisite capture leaf retain the per-input hashes or equivalent diagnostic data in its manifest and shared interface, then have replay use it. Evidence: chain-evidence-capture brief “What,” criterion 1 and design “Evidence key contents”; chain-recorded-audit brief “What” and criterion 3. This is a prerequisite output consumed by the next leaf, so its interface needs a home in the capture contract.

The dependency order is correct. No other new defect found.
