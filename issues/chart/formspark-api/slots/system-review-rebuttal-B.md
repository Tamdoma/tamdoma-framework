# System review rebuttal, Slot B

Date: 2026-10-10. Disagreements only.

## C3: the “no Taken reopened” heading drops a condition

I recommended checking room only for missing allocations, but explicitly conditioned reuse at a full workspace on the meaning of the taken cap halt (`issues/chart/formspark-api/slots/system-review-B.md:34`). Account-binding's reshape says the agent halts at the 100-form cap (`issues/chart/formspark-api/forks/account-binding.md:28`). Clarify that this gate applies to new allocation. If it was intended to block reuse too, C3 reopens that interpretation. Retain the paid/quota checks and provider cap-error handling. Do not present the conditional recommendation as an unconditional no-reopen decision.

## C6: a ready ID somewhere in the receipt is insufficient

The merged point omits the exact selected logical key and scope. My review requires exact scoped keys carried to page work and retains the unbound-purpose halt (`issues/chart/formspark-api/slots/system-review-B.md:45`). Form-identity Taken requires route + action matching and checking the selected entry (`issues/chart/formspark-api/forks/form-identity.md:20`), while provenance requires pages to use their own exact ready entry (`issues/chart/formspark-api/forks/provenance.md:21`). State that validation checks the selected key's ID, owner/scope, recorded workspace and ready state. Membership in the client's ready-ID set alone could accept another offer's form.

## K3: “unprovable under the submission lock” is not B's claim

I agree that protection must be ready before page wiring under Taken. My review says moving or removing that gate changes the chosen contract, and that reorganizing routines cannot remove the dashboard prerequisite (`issues/chart/formspark-api/slots/system-review-B.md:38`). I did not say later configuration is technically unprovable without a submission. Today's proof verifies configuration through PATCH/GET without submitting (`issues/chart/formspark-api/proofs.md:16`). The submission lock limits delivery proof, not settings proof. Keep the gate because provenance requires it, and remove the stronger claim or attribute it to A alone.
