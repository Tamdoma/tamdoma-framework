# Peer capture freshness (#924)

## Question

1. How does a scoped update stop dead-ending after a measurement-code change?
   - 1a (recommended) Peers recapture only on build record, dist or package drift, or when their capture lacks a state the variety unit reads. Drop the `measurement_hash` leg for peers. Verify unchanged.
   - 1b Verify treats a peer as fresh on build record and dist; peers still recapture.
   - 1c Prep emits review_only units for peers whose review went stale.

### Carries

Signposts 1a, 6a (a recurrence after #404 names why the earlier proof missed it). Operator words on reducing lines.

## Findings

Research: better-than-training · prepare-rendered-review.ts:304-331 (peerCaptureCurrent), 637-648, satellite-site-capture.ts:96-100 (MEASUREMENT_SOURCE_FILES holds prepare-rendered-review.ts), verify-rendered-review.ts:934-945, satellite-review-records.ts:1019-1046,1372-1408, run-fixtures.ts:6164,6452-6530, read 2026-11-28 · peers are recaptured on any measurement-source edit (including any edit to prep), verify then finds the peer review bound to the old capture · picked the leg to remove.

- Why #404's proofs missed it (B,C): run-fixtures.ts:6452-6530 proves peers are recaptured after a measurement-source change and never runs verify afterward; run-fixtures.ts:6164 tests verify alone on a hand-mutated peer manifest.
- 1a (C; B's O3): keeps each peer's review and the capture it was judged on as one pair (the review's evidence paths keep pointing at the PNGs that were judged), stops needless browser runs, keeps one freshness rule.
- B rebuttal R1: `varietyCoverageComplete` never opens a capture, so a peer capture missing a newly required state would pass coverage silently. Removed by the state check in 1a (C's addition): a peer whose manifest lacks any state rendered-satellite-variety.md Step 2 reads (default per judged kind, desktop header, phone menu-open) is recaptured.
- 1b (B): peers still recapture, so the peer review's evidence paths point at overwritten PNGs; two rules (affected vs peer) in reviewFreshness and reviewFreshnessSync.
- 1c (A's map): a model review of every peer on every live network after any prep edit (B).
- C asked to drop prep from MEASUREMENT_SOURCE_FILES. Verified 2026-11-28: prep holds no measurement code now (it imports only launchIsolatedBrowser and closeBrowser from page-measure.mjs and calls captureSite with no options, prepare-rendered-review.ts:38-42,637-648); it was hashed when it still held CAPTURE_CONTRACT_VERSION (issues/closed/satellite-review-render/package-chrome-measure design Q1). Committed recordings bind input_revision over the capture manifests' measurement_hash (rendered-review/photo-carry/recording/evidence.json:72,98, re-derived without model calls by precedent 3f6e2e05cd, a904c2db53), so today every prep edit forces a recording re-derivation and a peer recapture. Removing the entry ends that class; one re-derivation pays for it.
- Baseline: run-fixtures.ts exit 0 in 45 s at a1eaa34974, 2026-11-28.

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: signposts 1a, removes the cause (peers re-measured for no change of their own) by deleting one leg, plus the state check that stops the silent mixed-capture hole B found. Verify and its freshness rule stay one rule. Also taken (C): prepare-rendered-review.ts leaves MEASUREMENT_SOURCE_FILES, so a prep edit no longer changes measurement identity, capture stamps, request fingerprints or recording bindings.
- Rejected 1b: overwrites the captures a standing peer review cites, two freshness rules. Rejected 1c: paid model reviews of unchanged peers.
- Standing dissent: B prefers 1b (map-rebuttal-B.md R1).
- Binding: run-fixtures.ts:6452-6530 flips to "measurement drift recaptures affected sites only, peers byte-identical" and gains a verify call after prep; run-fixtures.ts:6164 stays.

### Correction 2026-11-28 (A, after leaf review, from B check-B.md D1)

- A peer prep recaptures, for any reason (missing variety state, build record, dist or package drift), joins the round as a site unit, so its review is rebound to its new capture. Reason: a recaptured peer with no new review halts verify `PEER_REVIEW_STALE` (verify-rendered-review.ts PEER_REVIEW_STALE block), the #924 dead end. With the measurement leg gone, a peer recaptures only for a change of its own, so its review cost is that change's cost, not 1c's review of every peer after any prep edit. Sent to B and C for one focused check (slots/final-check-brief-B.md, -C.md).
- Withdrawn the same day after the focused check (final-check-B.md E1-E5, final-check-C.md 1-3): a peer unit needs its own photo carry, resume flags and prep-log entries, a failing peer review still halts, and a reviewed rebuilt peer outside the cycle could pass verify undeployed. Final shape: a peer missing a variety state is recaptured and verify's existing `PEER_REVIEW_STALE` halt names it, the route a rebuilt peer takes today. Stated cost: a capture-library state addition halts each network's next scoped round until its peers enter a cycle (B E5).
- Recording re-derivation dropped (C check-C.md Task 2): with the entry removed the recordings replay green untouched.

## Charting proofs

- 2026-11-28, door A (t1xr), free. Throwaway worktree at a1eaa34974 with the prepare-rendered-review.ts entry deleted from MEASUREMENT_SOURCE_FILES: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` 41 pass 0 fail; `bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` 7 pass 1 fail (the three-source identity test); `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` exit 0. Cleanup: `git worktree remove --force`, pruned, none listed. Limits: proves the removal alone needs no recording or runner change; does not prove the peer behavior.
