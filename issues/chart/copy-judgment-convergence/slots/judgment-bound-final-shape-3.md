# judgment-bound, proposed final shape (A's autopilot pick 1a 2a), round 3

Round 1 shape: judgment-bound-final-shape.md. Round 1 checks: judgment-bound-final-check-B.md (F12, F13), judgment-bound-final-check-C.md (F1-F5). Changes from round 1 are marked [R2], changes from round 2 [R3], each with its source. Round 2 checks: judgment-bound-final-check-2-B.md (none), judgment-bound-final-check-2-C.md (R2-F1, R2-F2).

Q1 (1a):
- The first judged verdict of a cycle is a full whole-network judgment, as today.
- [R2 B F12, C F1] Recorded findings of the latest judged verdict stay stateable and routable on all their original affected pages whether or not those pages changed; a recheck keeps or closes each recorded finding, and an identical returning finding stays visible to the HALT Protocol early end.
- [R2 C F2] "Changed" is measured against the evidence of the latest judged verdict; the baseline advances on every judged pass.
- [R2 B F13, C F3] "Changed" is per page over the page's judged evidence entry (headings, opening_paragraph, client_mentions, heading_sequence, exempt_sentences: the serialized entry without body_sha256), not the body hash; a page absent from the baseline counts as changed (C).
- [R3 C R2-F1] A recheck verdict references each kept recorded finding by its position in the stored latest verdict; a kept recorded finding names a subset of that recorded finding's original pages. A finding without such a reference, or naming a page outside the referenced subset, is new. An identical returning finding is the same reference with the same pages and passages.
- A new finding in a recheck must name at least one changed page, else COPY_VERDICT_INVALID; it routes repairs to its changed affected pages only.
- [R2 C F4] A valid finding that routes to no affected page (its only changed member is a read-only peer or a site outside the run) is a residual for the operator decision, never a silent drop or pass.
- The script counts repair rounds for the copy check in stored cycle state, bound 2 (HALT Protocol). At the bound with findings left, the gate writes no copy repairs and stops for an explicit operator decision per residual finding; exhaustion is never acceptance. Floor findings stay fresh and blocking every run.
- Next forks, not settled here: what marks a cycle (storage location included; ledger not excluded), and the operator decision route through the real gate path.

Q2 (2a):
- One writer per page as today. The verdict carries a direction per routed page: a concrete structure to use and the shapes to avoid. Directions are per round, rewritten against current passages. [R2 C F5] [R3 C R2-F2] Direction presence is checked only over the repairs actually routed in that run; residual and bound-stopped findings require no direction. Quality shown with recorded known-acceptable and known-unacceptable cases.

Proof direction: verify-network.ts driven by recorded verdict and evidence files through its existing tests: an unrepaired recorded finding kept by reference stays routed, also as a page subset; a reference naming a page outside its recorded pages is treated as new; a new recheck finding naming only unchanged pages fails; a new finding on a changed page routes only to that page; a body-only change outside the judged fields does not open a page; the third repair round yields the operator stop instead of repairs.
