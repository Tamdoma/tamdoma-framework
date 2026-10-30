# Cycle and decision: final check B, round 1

## F25. A bound-page edit after the accepted rerun does not void acceptance at close

The new acceptance rule says a changed bound page voids its acceptance. The proposed unchanged close path does not enforce that rule.

Concrete state: the operator accepts the awaiting residual, the closing verify rerun writes its accepted disposition and `repairs: []`, then an operator edits one of that finding's bound pages before running `advance-phase.ts --from content-verify --gate-handoff <that handoff>`. The receipt still matches the completed handoff. `checkGateRule` reads the empty repairs list and permits close without comparing the page's current evidence entry or consulting the gate-local decision state. The operator's answer covered the earlier page revision.

The proposed stale-answer test changes the page before the decision-consuming verifier run. It does not catch this later edit. Add that sequence to the real phase-close proof. A source-current acceptance check must run on the close path, through a shared existing freshness mechanism or a content-specific integration. Comparing evidence only during the verifier rerun cannot establish the stated guarantee.

Evidence: `better-than-training`, inspected 2026-10-30: `advance-phase.ts`, `checkGateRule`, validates the latest completed dispatch, matching receipt and repair-list emptiness but does not inspect `operator_dispositions` or copy-state source bindings. `verify-network.ts`, `collectCopyEvidence`, collects body hashes when invoked, so its generated evidence file alone does not detect a later source edit. `residue-triage.ts`, `residueDisposition` and `bindingsCurrent`, provide live freshness checks for registered residue, but this gate-local option explicitly does not use that decision authority. This is a code-path trace, not a reproduced consumer incident.
