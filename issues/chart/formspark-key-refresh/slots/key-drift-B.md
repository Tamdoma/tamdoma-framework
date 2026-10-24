# Key drift: blind notes, Slot B

## Pick, reason and cost

D1. Refresh the recorded public key from the current `BOTPOISON_PUBLIC_KEY` for each requested existing entry after the aggregate preflight has passed, and persist it before the protection loop can skip an already-ready entry. Keep the receipt schema and the existing protection state machine. New entries already take their key from this environment value.

A ready entry whose form GET reports `BOTPOISON` remains ready and needs no PATCH. A ready entry whose GET reports another protection mode follows the existing demotion to pending and PATCH/GET flow. Pending entries retain that flow. An unverified entry must pass its existing settings read-back before becoming eligible. Creating entries remain unresolved and block the run without another POST. A key change alone neither makes an entry ready nor creates a problem or dashboard action. The run result still follows the existing problems, actions and final protection states.

Reason: the receipt is a stored copy of the configured frontend public key. Provision currently initializes that copy only at creation. Refreshing it at the successful preflight boundary fixes the omitted update without adding another source of configuration or another operator checkpoint.

Cost: a wrong environment key can replace a correct receipt key. The existing provider check establishes that Botpoison protection is enabled, not that the configured public key matches the dashboard secret. This is already the limit for newly created entries. The operator must configure the matching pair. This leaf should not claim to add pair verification.

Done criteria I would write:

- DC1. With receipt key A, environment key B, an existing ready entry and a matching settings GET reporting `BOTPOISON`, provision persists B, returns `ok: true` / `status: ready`, retains ready protection and performs zero POSTs and PATCHes. A second run remains ready with B.
- DC2. Refresh every requested eligible entry, including multiple ready entries and pending entries. Pending plus PATCH 400 persists B but stays pending and returns the existing paste action. Successful PATCH plus `BOTPOISON` read-back persists B and permits ready. A ready entry reading non-BOTPOISON still follows the existing demotion flow.
- DC3. Creating entries still block without re-POST. Unverified entries still require matching settings read-back. Any aggregate preflight problem prevents the new key-refresh write and all POST/PATCH operations. Existing recovery writes retain their current behavior.
- DC4. Do not refresh receipt entries absent from this invocation's input. Retain form IDs, ownership, names, workspaces, intent timestamps, applied settings and recipient confirmation. Preserve the existing creation behavior for missing entries.
- DC5. Persist refreshed keys even when every ready entry skips PATCH. A receipt write failure must throw and cannot yield a successful result. Consumers continue resolving the refreshed key through the existing receipt path, without schema or consumer changes.
- DC6. Add focused mocked regressions for the cases above and run the Formspark provision tests. With distinct A/B fixture values, neither value may appear in serialized stdout, including problems, actions and info. Preserve the existing token and spam-word exclusions.

## Rejected options

- O1. Keep the old key and return ready. This is the reported defect, and downstream wiring treats that receipt key as authoritative.
- O2. Report a blocking key mismatch and require a manual receipt edit. This satisfies the intake's alternative but leaves ordinary configuration synchronization to the operator and makes a generated receipt an extra configuration input.
- O3. Refresh the key and force every changed entry through pending and PATCH. PATCH sends only `spamProtection: BOTPOISON`. It adds a write without establishing which secret is installed, so it cannot resolve the pair-verification concern.
- O4. Require another dashboard paste, acknowledgment flag, receipt state or live submission for every refresh. These expand the readiness contract and workflow beyond the local stale-key defect. The current evidence does not justify that expansion.

## Evidence and external operation proof

- E1. Tier `operator`, source `issues/chart/formspark-key-refresh/INTAKE.md`, issue #312 and operator intake dated 2026-10-19. The operator reports changing the dashboard secret and environment public key together, then receiving ready with the old receipt key. The expected behavior explicitly allows recording the current key. This supports automatic local refresh for the reported sequence. The original issue's observation date is not supplied separately.
- E2. Tier `better-than-training`, source `integrations/formspark/provision-run.ts`, inspected 2026-10-20. `botpoisonKey` is read on every invocation but assigned only in the new-entry object. Recorded ready entries can skip PATCH after their drift GET reports `BOTPOISON`. `enableProtection` sends only the protection mode. This identifies both the missing update and why another PATCH adds no public-key check.
- E3. Tier `better-than-training`, sources `integrations/formspark/receipt.ts` and `integrations/tests/formspark-provision.test.ts`, inspected 2026-10-20. The receipt already stores the key and saves through temporary-file rename. Existing tests cover recovery, all-problems gating, ready-entry PATCH avoidance, protection transitions and stdout exclusions. These provide the implementation boundary and regression surface.
- E4. Tier `better-than-training`, sources `prep/forms-provision.md` steps 2–3 and `forms/formspark.md` step 1, inspected 2026-10-20. Prep publishes keys only on `ok: true`, and wiring resolves its authoritative key from the ready receipt. Fixing receipt persistence reaches both consumers without changing them.
- E5. Tier `better-than-training`, source `issues/closed/formspark-api/formspark-integration/readiness.yaml`, section `proofs`, measured 2026-10-10. Before dashboard paste PATCH returned 400. After paste protection was already BOTPOISON and PATCH returned 200. Submission proofs include a successful Botpoison browser submission. These results establish the existing operations, not rotation or arbitrary public/secret matching.

D2. No additional external operation proof is required for D1. The change is local receipt synchronization using the same reads and protection operations already recorded. Mocked tests can prove that behavior. No live calls were made for these notes. A stronger requirement to certify the new public/secret pair would need additional evidence, such as a successful protected submission using that new pair. The recorded proofs cannot establish that stronger claim.

## Pitfalls and what removes each

- R1. Refresh placed only in the PATCH-success branch misses ready entries and pending entries receiving 400. Persist eligible key updates before the protection loop and its early continue.
- R2. Updating every receipt entry changes forms outside the invocation. Select entries through the provision input, preserving unrelated entries.
- R3. Key synchronization bypasses existing recovery or drift blocks. Keep it after the aggregate preflight gate and preserve every protection transition.
- R4. Diagnostic messages expose old or new keys. Keep key values out of stdout and test both distinct fixture values across the whole result.
- R5. Tests or done criteria describe `BOTPOISON` as pair verification. State the narrower guarantee: current configured public key persisted, provider protection enabled under existing checks.

## Question missing from the fork

Q2. Does `ready` need to certify an actual public/secret match, or retain its current meaning of provider protection enabled with the operator responsible for the matching pair? My recommendation retains the current meaning. Requiring the stronger guarantee changes both scope and proof requirements.
