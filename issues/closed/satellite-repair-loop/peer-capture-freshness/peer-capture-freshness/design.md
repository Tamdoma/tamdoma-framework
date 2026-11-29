# Design: peer-capture-freshness

## Binding decisions, verbatim

### Peer capture freshness (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/peer-freshness.md, `## Taken` and chosen option)

- 1a (recommended) Peers recapture only on build record, dist or package drift, or when their capture lacks a state the variety unit reads. Drop the `measurement_hash` leg for peers. Verify unchanged.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a, removes the cause (peers re-measured for no change of their own) by deleting one leg, plus the state check that stops the silent mixed-capture hole B found. Verify and its freshness rule stay one rule. Also taken (C): prepare-rendered-review.ts leaves MEASUREMENT_SOURCE_FILES, so a prep edit no longer changes measurement identity, capture stamps, request fingerprints or recording bindings. Rejected 1b: overwrites the captures a standing peer review cites, two freshness rules. Rejected 1c: paid model reviews of unchanged peers. Standing dissent: B prefers 1b (map-rebuttal-B.md R1). Binding: run-fixtures.ts:6452-6530 flips to "measurement drift recaptures affected sites only, peers byte-identical" and gains a verify call after prep; run-fixtures.ts:6164 stays.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: delete the cause; add only what removal cannot prevent. 6a: a recurrence after #404 names why its proof missed it (verify never ran after a drift recapture) and fixes that cause.
- Exclusion: 7a: no recorded model input changes; the recordings replay green with the entry removed (observed 2026-11-28) (C).

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: criteria 1-2 are bug fixes shown red-first in the network fixture runner that already holds the drift case; criterion 3 is the existing guard; criterion 4 updates the identity test. No recording changes, no grant, no new machinery (B,C).

## Leaf architecture

- Owned: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`peerCaptureCurrent`), `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`MEASUREMENT_SOURCE_FILES` and its comment), `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` (identity test) (B), `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` (the three-source sentence and the peer recapture text) (C), `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (including the drift case's copy of prep into its temp measurement dir) (C).
- A recaptured peer is never added to the round's units. Considered after B's D1 and withdrawn after the focused check (final-check-B.md E1-E4, final-check-C.md 1-3): a peer unit needs its own photo carry, resume flags and prep-log entries, a failing peer review still halts, and a reviewed rebuilt peer outside the cycle could pass verify without being deployed. The existing verify halt naming the peer is the route, as for a rebuilt peer today (A).
- The required peer states are the ones `rendered-satellite-variety.md` Step 2 reads. Open for the plan: read them from the capture library's existing state names rather than a second hand-kept list.
- Consumers of measurement identity: `requirementsFingerprint` (prep), the capture manifest stamp (`captureSite`), `peerCaptureCurrent` (after this leaf, no longer). `reviewFreshness`/`reviewFreshnessSync` (satellite-review-records.ts) compare the capture manifest hash and stay as they are: a peer no longer recaptured for measurement drift keeps its review bound to the capture it judged (B).
- Exclusions: `verify-rendered-review.ts` (unchanged by 1a); the committed rendered-review recordings and case manifests (they replay green untouched, observed 2026-11-28) (C); peer reviews already stale on consumer networks (signposts 4a).
- Stated cost (signposts 4a) (B E5): a capture-library change that adds a state the variety unit reads leaves every live peer without it, so each network's next scoped round halts naming its peers until they enter a cycle.
