# Completion evidence merged view
Date: 2026-10-08. Sources: completion-evidence-A.md, completion-evidence-B.md.
- M1 Keep the 2026-09-18 lock. Done = API read-back (form ID, workspaceId, BOTPOISON, settings) + deterministic browser tests of the wiring + real blueprint dispatch proof. Report delivery unverified; protected forms stay WARN, not PASS. (A,B)
- M2 "ready" in formspark.yaml means setup verified, not delivered to an inbox. (B)
- M3 Live submission per form would reopen the lock and add submissions:read/write scope, spend quota, fire notification emails that deletion cannot unsend, and quarantined spam cannot be deleted early (409). Reject as default. (A,B)
- M4 Raw POST to a protected form skips Botpoison and proves nothing about the real path. (B)
- M5 Charting API proofs (disposable create/read/PATCH/delete) still run before handoff; this choice does not waive them. (B)
- M6 Scope fix: workspaces:write is stale after the account-binding reshape. Token needs workspaces:read (plan check) and forms:read/write. (B, A agrees)
- M7 Who sets notification emails on new forms is open; moved to the form settings fork. (B)
