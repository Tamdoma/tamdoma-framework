# Design: peer-capture-freshness

## Binding decisions, verbatim

### Peer capture freshness (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/peer-freshness.md, `## Taken` and chosen option)

- 1a (recommended) Peers recapture only on build record, dist or package drift, or when their capture lacks a state the variety unit reads. Drop the `measurement_hash` leg for peers. Verify unchanged.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a, removes the cause (peers re-measured for no change of their own) by deleting one leg, plus the state check that stops the silent mixed-capture hole B found. Verify and its freshness rule stay one rule. Also taken (C): prepare-rendered-review.ts leaves MEASUREMENT_SOURCE_FILES, so a prep edit no longer changes measurement identity, capture stamps, request fingerprints or recording bindings. Rejected 1b: overwrites the captures a standing peer review cites, two freshness rules. Rejected 1c: paid model reviews of unchanged peers. Standing dissent: B prefers 1b (map-rebuttal-B.md R1). Binding: run-fixtures.ts:6452-6530 flips to "measurement drift recaptures affected sites only, peers byte-identical" and gains a verify call after prep; run-fixtures.ts:6164 stays.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: delete the cause; add only what removal cannot prevent. 6a: a recurrence after #404 names why its proof missed it (verify never ran after a drift recapture) and fixes that cause.
- 7a: recorded inputs are re-derived, never hand-patched; this leaf needs no model call (precedent 3f6e2e05cd, a904c2db53).

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: criteria 1-2 are bug fixes shown red-first in the network fixture runner that already holds the drift case; criterion 3 is the existing guard. The recording re-derivation is a recorded-input refresh with no model stage rerun, so no grant applies. No new machinery.

## Leaf architecture

- Owned: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`peerCaptureCurrent`), `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`MEASUREMENT_SOURCE_FILES` and its comment), `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, the committed recordings under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/` (re-derived bindings only).
- The required peer states are the ones `rendered-satellite-variety.md` Step 2 reads. Open for the plan: read them from the capture library's existing state names rather than a second hand-kept list.
- Consumers of measurement identity: `requirementsFingerprint` (prep), the capture manifest stamp (`captureSite`), `peerCaptureCurrent` (after this leaf, no longer). `reviewFreshness`/`reviewFreshnessSync` (satellite-review-records.ts) compare the capture manifest hash and stay as they are: with peers no longer recaptured, the peer review stays bound to the capture it judged.
- Exclusions: `verify-rendered-review.ts` (unchanged by 1a); peer reviews already stale on consumer networks (signposts 4a).
