# Evidence timing

## Question
Q1 · Remove the pre-dispatch host-version check?
Q2 · What does `unverified` effort evidence block?

### Carries
- Lock Y2-A (opus-effort-tiers, 2026-09-23): block dispatch below 2.1.280, read from the running session's transcript.
- Lock N3-A: missing evidence is "unverified", never a pass. Confirmed mismatch fails.
- Operator priority: simplicity, clarity and elegance first, cost second.
- Slots: [map-A](../slots/map-A.md), [map-B](../slots/map-B.md), [map-C](../slots/map-C.md), [merged](../slots/map-merged.md), [rebuttal-B](../slots/map-rebuttal-B.md), [rebuttal-C](../slots/map-rebuttal-C.md).

## Findings
See [map-merged](../slots/map-merged.md) for root cause and attribution.
- Hooks docs (read 2026-09-27): transcript writes are asynchronous and may miss the current turn at hook time. (A,B,C)
- Local measurement on 2.1.280: the gated call's own entry is absent while the tool runs. (C) One sample, not a promised ordering. (B)
- The 5 s early-stop wait (9381facec) landed after #85 was filed. Untested against item 1. (C)
- A complete transcript missing model, effort or version fields classifies as `mismatch`, not `unverified` (`effort-guard.ts:153-165`). (B)
- B wants confirmed mismatches to block only their own result. C: out of scope, taken decision, no report of a false block from a real mismatch.

## Taken
Operator 2026-09-27: "1a, 2a"

- Q1-A: remove `host-version-unknown` and `host-version-below-floor` from the pre-dispatch guard and the running-version transcript read from the dispatch path. Keep `HOST_VERSION_FLOOR` in post-run evidence classification. Remove the 3 s own-entry wait in the inline-interval close (`pretool-skill.ts:109-116`). Preflight reports the installed version only. Reason: the transcript entry for the gated call is not on disk at PreToolUse (hooks docs, C's measurement), and post-run evidence already catches a host below the floor. Replaces lock Y2-A. Foreclosed: undocumented env-var version source (B), latest-versioned-entry fallback.
- Q2-A: `unverified` evidence defers only its own dispatch's progression and writes no `effort_failures` entry. Only `mismatch` writes one and blocks later Skill spawns. Reconcile acts only on dispatches still pending and never recreates a failure for a settled or cleared dispatch. Reason: missing evidence is lag, not a contradiction. N3-A still holds: unverified is never a pass. Foreclosed: observational-only unverified (B), longer waits.
- Edge case carried to the leaf: a complete transcript whose assistant entries lack model, effort or version fields classifies as `mismatch` (`effort-guard.ts:153-165`). (B)
