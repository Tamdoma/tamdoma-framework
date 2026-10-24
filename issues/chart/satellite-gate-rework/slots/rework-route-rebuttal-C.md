# Seat C rebuttal: rework-route (disagreements only)

T1 = live code at origin/main `042d4644d`, read 2026-10-21.

**D1. A's refinement drops `/satellite-reject` and sanctions entry from a live gate.** Dispute: `typed-entry.ts` passing proves nothing about gate safety; the hook only refuses typed skills whose argument-kind is handoff and passes everything else unchanged (T1, `.claude/hooks/userprompt/typed-entry.ts`). The merged Q1 lists entry from an `awaiting_user` gate as the unguarded case; the refinement makes it the route, so one entry command deletes a live gate and all dispatch records with no stopped state to fall back to. Also, rework would call reject with no sites, which on the cycle path discards nothing and records the gate intent; "reject halts or discards" describes reject with sites. Change: keep stop-first (reject, no sites) before `enter --at`; the stopped gate blocks every Skill spawn until the deliberate entry.

**D2. Q3 settles who edits bodies as "at the gate or inside content-review, either way."** Dispute: a gate edit followed by approve (operator changes their mind) ships the old copy silently, because the build/review-prep floor never runs on that path. Approve asserts dist, build inputs, and review freshness, never bodies (T1, `admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds`). Change: put the same body-binding floor in `assertReviewedBuilds`, or restrict body edits to inside `content-review`.

**D3. B's copy-review receipt.** Dispute: the reviewer writes the evidence hashes and its own `session_id` (T1, `write-review-copy` satellite lane, `assemble-page.ts`), so a receipt proves the same self-asserted consistency the weave manifest already proves, at new-schema cost. Change: drop the receipt; keep the body-binding floor at build and review-prep.

**D4. B's RESUME requirement and stopped-gate refusal at entry.** Dispute: `RESUME` deletes a stopped gate without moving the phase, which is forward-continue, not rework (T1, `resumeCheckpoint`); replay stage C4 enters after stop with no RESUME. Change: no RESUME step, no new refusal in `enterBlueprintChecked`.

**D5. B's invalidate-envelope-and-STATUS at entry.** Dispute: the envelope and build record are the baselines the hash checks compare against; invalidating them forces re-review of a byte-identical rebuild and can only lose information. Approve never reads STATUS (T1, D2 source). Change: keep all records; STATUS regenerates at verify.
