# Adjudication — judge picks (blind)

## R1
- pick: A
- smallest-change reasoning: SKILL.md is internally consistent that the input is optional at the handoff boundary: Step 0 extracts it "when present" and Step 1 reads it "when the selected subroutine requires upstream context". The six subroutine manifests list it under `required:` with identical copy-paste text that contradicts itself ("required because the upstream-comparison read condition is content-dependent"), and the same bodies then read it conditionally ("when needed"). Keeping Side A means editing six manifest lines from `required` to `optional`; Side B would force every handoff — including foundation and first-phase routes that have no previous phase — to carry the input, and require rewriting the conditional logic in Step 0, Step 1, and each spec body.
- what would change my mind: evidence that handoffs dispatched to these six routes are contractually guaranteed to carry a previous-phase handoff, i.e. "required" is enforced per-route rather than describing the skill input.

## R2
- pick: A
- smallest-change reasoning: An unsupported `verify_recipe.kind` means the skill lacks the machinery to run the check, not that the phase's artifacts failed verification; that is a halt condition in the same class as `MISSING_INPUT`. A FAIL verdict would write findings and emit a repairs unit aimed at the verified phase when the defect lives in the invariant declaration, and the finding likely has no entry in the finding-to-kind table (emit would hit UNMAPPABLE_FINDING). Keeping Side A means deleting one clause from the FAIL threshold line; Side B means deleting the hard-fail rule and inventing a repairs mapping for a non-artifact defect.
- what would change my mind: if the repairs pipeline is designed to remediate handoff declarations themselves, so a FAIL repair unit on the unsupported kind reaches an actor that can fix the recipe.

## R3
- pick: B
- smallest-change reasoning: An invalid sanctions register is an infrastructure failure: with the register untrusted, findings cannot be classified as sanctioned vs unsanctioned, so any FAIL verdict and emitted repairs envelope would be built on broken data, and emit would clobber a prior good `repairs.json`. The epilogue explicitly enumerates `SANCTIONS_REGISTER_INVALID` as a HALT outcome, which makes it the stated rule; Step 3's "fail the verification" reads as generic stop-language rather than the `FAIL` verdict keyword. Keeping Side B means rewording one Step 3 line to "halt with `HALT: SANCTIONS_REGISTER_INVALID`"; Side A means carving an exception out of the halt bullet and defining findings semantics for an infra error.
- what would change my mind: if downstream gate consumers hard-require a findings.json/repairs.json on every run, making halt a protocol violation rather than a safety property.
