# Leaf review B

## F26. The locked direction-quality proof has no owner

`copy-repair-directions/design.md` copies judgment-bound Q2's binding decision, “Quality shown with recorded known-acceptable and known-unacceptable cases,” then its standing-design interpretation says only hand-written verdicts are used and real direction quality remains unproven. Its brief has no criterion for the recorded cases, and readiness names no recording or covering grant. `copy-judgment-bound` explicitly excludes Q2, so it does not own the missing proof either.

Hand-written verdicts can prove direction presence and propagation. They cannot satisfy the separately locked requirement for recorded acceptable and unacceptable model cases. Assign that proof to the directions leaf with a matching observable criterion and the required recording inputs or authorized capture. If the intended contract is presence/propagation only, the quality-proof decision must be changed explicitly before handoff rather than contradicted by its interpretation.

Evidence: `operator` tier, read 2026-10-30: `forks/judgment-bound.md`, “Taken”, Q2, explicitly requires those recorded cases. Draft `copy-repair-directions/{brief.md,design.md,readiness.yaml}` and `copy-judgment-bound/design.md`, “Exclusion”, leave no delivering owner. `better-than-training`, read 2026-10-30: standing-design.md, “Standing design lines”, requires recorded real model outputs under its recorded-output rule; shapes.md, “Leaf files”, requires self-contained designs and an owner who accepts each cross-leaf responsibility.

## F27. The new phase-entry precondition breaks consumers outside the bound leaf's ownership

`copy-judgment-bound` requires missing or mismatched phase entry to halt, but limits its owned tests to `verify-network.test.ts` and `v2-close-order.test.ts`. Other existing tests invoke the real verifier without that state. For example, `readable-outbound-links-e2e.test.ts` builds an isolated network, invokes `verifyMain` using its isolated spec root, and expects success. It creates no workspace phase-entry state. `content-batch-negative.test.ts` likewise runs the real verifier from its own fixture without phase-entry state. Updating only the two owned files cannot preserve those consumers under the new precondition.

Name the bound leaf as owner of the affected consumer fixture updates, including any required blueprint/network binding setup. Include the existing verifier consumers in its compatibility inventory. Do not add a context-free production fallback or weaken their outcomes to avoid updating their inputs.

Evidence: `better-than-training`, inspected 2026-10-30: `write-satellite-content/test/readable-outbound-links-e2e.test.ts`, `makeRepo` and the real verifier invocation in “AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green”; `content-batch-negative.test.ts`, `makeRepo`, `runScript` and `runVerify`; `run-in-process.ts`, `runMain`, which binds the fixture spec root without creating phase state. `package.json`, `test:satellite-content`, runs these consumers. Draft `copy-judgment-bound/design.md`, “Leaf architecture”, assigns only two test files while introducing the new precondition. This is a source trace of the compatibility change, not a test run of an implementation.
