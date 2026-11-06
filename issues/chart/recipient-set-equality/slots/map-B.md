# Seat B map: recipient-set-equality

## System
- Stocks: receipt applied settings in formspark.yaml; pending update intent with prior and change; remote form settings.
- Flows: requested change becomes update delta, persisted intent, PATCH and GET read-back; intent identity gates reconciliation; provision drift and settings diff compare the same recipients.
- Broken reinforcing loop: reordered read-back rejects a successful PATCH, leaving receipt stale and intent pending; order-sensitive intent identity then refuses the reordered rerun, blocking later changes on that key.

## Forks
- F1 Comparison scope: (a) one recipient-equivalence rule across all six readers, (b) only read-back. Pick a, as locked. Cost: touch update, provision and settings tests. B leaves false conflicts, needless PATCHes and drift; changing a generic array comparator could silently weaken unrelated comparisons later. Use a recipient-named rule in a shared location; do not mutate stored or input arrays.
- F2 Meaning: (a) exact-string set membership, ignoring order and duplicate counts, (b) unordered multiset, (c) lowercase or otherwise normalize addresses. Pick a, matching the locked recipient-set rule. Cost: duplicate-only changes no longer cause a PATCH or drift. B preserves duplicate-count differences but is not set equality; C may merge distinct addresses and is unsupported by the evidence. Inputs allow duplicates; confirm provider duplicate semantics if this distinction matters, without inventing case normalization.
- F3 Recovery: (a) reuse existing intent reconciliation on an equivalent rerun, (b) delete or replace pending intents, (c) send another PATCH. Pick a, as locked. Cost: caller must rerun the same change, allowing reordered recipients; genuinely different changes remain blocked until reconciliation. B loses evidence and can adopt unsafe state; C adds an unnecessary external write and can overwrite remote changes.
- F4 Receipt representation: (a) keep intended order already recorded by the flow, compare as sets, (b) sort or rewrite records and payloads. Pick a. Cost: equivalent records may display in different orders. B causes unrelated record churn and may change payload behavior; equality needs no migration.

## Practitioner checks and pitfalls
- P1 Cover reversed order on PATCH read-back and an already-pending intent rerun with reversed request and remote order: receipt advances, intent disappears, zero additional PATCHes. Also cover receipt already intended, true remote mismatch, true intent conflict, and changed recipient membership.
- P2 Cover order-only update delta as no PATCH, provision input-versus-receipt and remote-versus-receipt drift, unrelated drift, duplicate membership, malformed remote values, and unchanged comparisons of other fields. Replace the existing domain test asserting order matters.
- P3 Existing intent change records the full parsed request while reconciliation derives delta from prior; exercise mixed-field requests and order-only fields so reconciliation cannot accidentally retire an unfulfilled intent.
- P4 No new external operation is needed. Existing update calls GET and PATCH; automated tests should use the existing mock. Any live Formspark proof call requires an operator grant under lock 4a; no live call was made. No client .spec edits.

## Evidence (read 2026-11-05)
- Operator: INTAKE.md, source #556 and operator notes: successful remote update observed reordered, stale receipt and pending intent; one observation, not independently verified.
- Practitioner: forks/signposts.md, Taken: shared equality, records decide, rerun recovery, no client .spec, live call needs grant.
- Better-than-training: integrations/formspark/update-run.ts, UpdateIntent and runUpdate, sameIntentChange, appliedMatches, remoteMismatches, updateDelta, unrelatedDrift: exact comparison and recovery flow; prior and change are persisted in the intent.
- Better-than-training: integrations/formspark/provision-run.ts, sameStrings, driftProblems and runProvision; integrations/formspark/settings.ts, diffApplied: ordered duplicate comparison rules and provision drift.
- Better-than-training: integrations/formspark/receipt.ts, ReceiptApplied; integrations/formspark/update-input.ts, parseUpdateChange: recipient arrays are stored and request addresses trimmed, with no duplicate rejection visible.
- Better-than-training: integrations/tests/formspark-domain.test.ts, diffApplied; integrations/tests/formspark-update.test.ts, interrupted runs; integrations/tests/formspark-provision.test.ts, recorded entries: existing coverage and an order-sensitive expectation need targeted changes. Search of integrations found no other notificationEmails integration.

## Fog
- Provider handling of duplicate recipients and address case is unverified; a live provider call is not authorized by this brief. The observed issue proves reordered distinct addresses only.
