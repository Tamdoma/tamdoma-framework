# judgment-bound, proposed final shape (A's autopilot pick 1a 2a), round 1

Corrections against the merged notes are marked [NEW].

Q1 (1a):
- The first judged verdict of a cycle is a full whole-network judgment, as today.
- [NEW] Every later judged pass in the cycle is a recheck scoped by changed pages: `verify-network.ts` compares each page's `body_sha256` in the current evidence with the evidence the stored verdict was bound to; a recheck verdict whose finding names no changed page is COPY_VERDICT_INVALID; a recheck finding routes repairs only to its changed affected pages (unchanged pages were already judged acceptable and are never re-flagged).
- Recorded findings whose pages were repaired are rechecked inside that same rule (their pages changed).
- The script counts repair rounds for the copy check in stored cycle state, bound 2 (HALT Protocol). At the bound with findings left, the gate writes no copy repairs and stops for an explicit operator decision per residual finding; exhaustion is never acceptance. Floor findings stay fresh and blocking every run.
- Not settled here, next forks: what marks a cycle (storage location included; ledger not excluded, B F11), and the operator decision route through the real gate path so content-verify can close after acceptance.

Q2 (2a):
- One writer per page as today. The judge's verdict carries, per affected page of each finding, a direction: a concrete structure to use and the shapes to avoid. [NEW] Directions are per round: a recheck that keeps or raises a finding writes new directions against the current passages. The script checks presence only; quality is shown with recorded known-acceptable and known-unacceptable cases.
- Exact replacement passages (B) and per-finding owners (A) rejected.

Proof direction: verify-network.ts driven by recorded verdict and evidence files through its existing tests: a recheck finding naming only unchanged pages fails; a recheck finding on a changed page routes only to that page; the third repair round yields the operator stop instead of repairs.
