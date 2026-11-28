# Brief: peer-capture-freshness

## What

Rendered-review prep stops recapturing peers for a measurement-code change: `peerCaptureCurrent` drops its `measurement_hash` leg and instead recaptures a peer whose manifest lacks a state the variety unit reads (default per judged kind, desktop header, phone menu-open). `prepare-rendered-review.ts` leaves `MEASUREMENT_SOURCE_FILES`, so prep edits no longer change measurement identity. Verify is unchanged. The identity changes once for every network when this lands: each network's next prep opens a new request and recaptures its affected sites; peers are untouched (B).

## Why

After a measurement-source edit, prep recaptured every peer and verify then found each peer review bound to the old capture, so a scoped update dead-ended (#924). The #404 proof showed peers recapture after drift and never ran verify afterward. Prep is hashed only because it once held the capture contract version; today every prep edit invalidates all stored captures, request fingerprints and recording bindings.

## Done-criteria

1. After a measurement-source change, a scoped rendered-review round recaptures only the affected sites, leaves every peer's capture bytes and manifest unchanged, and verify accepts the round with no `PEER_REVIEW_STALE`. Proof: run-fixtures.ts, the existing measurement-drift case flipped to this expectation and extended through verify, red on today's code and green after.
2. A peer whose capture manifest lacks a state the variety unit reads is recaptured, and verify then halts `PEER_REVIEW_STALE` naming that peer instead of passing with incomplete variety evidence; the route is the one a rebuilt peer takes today, putting the peer into the cycle (B,C). Proof: run-fixtures.ts, a peer manifest with one such state removed, run through prep and verify, red before (no recapture, verify passes silently) and green after.
3. A peer whose build record, dist tree or site package changed is still recaptured, and a peer manifest byte change still halts verify. Proof: the existing run-fixtures cases stay green.
4. Measurement identity hashes `page-measure.mjs` and `satellite-site-capture.ts` only. Proof: satellite-site-capture.test.ts, its identity test updated to the two sources. The committed rendered-review recordings stay untouched and replay green (observed at charting with the entry removed: check-unit-outcome-proof.test.ts 41 pass, run-fixtures exit 0) (C).
