# Seat B: leaf review disagreements

Static review against `origin/main` `042d4644d18e1485bea39b754d75b208285eb58c`, 2026-10-21. Taken decisions are accepted for this review.

## F1. The proposed extraction checks the wrong body

`body-binding-floor` What 1 says the existing content-verify comparison can become the shared guard that catches raw body edits. It cannot do that unchanged. `verify-network.ts` `checkPage` reads `04-content/pages/<slug>.md` and hashes the parsed assembled body. It never reads `bodies/<slug>.body.md`. Conversely, directly hashing the raw file against `generation.body_sha256` rejects valid unchanged content: assembly injects the client link, removes its sentinel and normalizes the leading whitespace before recording that hash.

**Evidence:** `better-than-training`, `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `checkPage`; `scripts/assemble-page.ts`, `assemble`, especially `injectClientLink`, `finalBody`, and `finalEvidence.generation`; inspected 2026-10-21.

**Exact change:** Rewrite What 1 and the shared-function contract to distinguish raw source from assembled body. Give this leaf ownership of factoring assembly's deterministic source-to-final-body transformation into a shared pure function, covering its refusal and update branches. Compare that computed body with the existing generation bindings without writing output. Preserve content-verify's assembled-page consistency check. Add observable criteria that an unchanged sentinel-bearing source passes and a raw-only prose edit refuses while assembled pages remain unchanged. This implements Taken Q3 without a new review receipt.

## F2. The design makes a binding call site optional

Taken Q3 requires the check in approve's `assertReviewedBuilds`. The body-binding design instead leaves placement inside that function versus beside it in the two approval functions open. The latter omits a real consumer: reject calls `assertReviewedBuilds` for kept sites before recording intent. Both versions can pass the current approval criteria, but only one matches Taken.

**Evidence:** `operator` tier, named decision record `forks/rework-route.md`, Taken Q3, 2026-10-21. `better-than-training`, `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `assertReviewedBuilds`; `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, `rejectSatelliteGate`; inspected 2026-10-21.

**Exact change:** Mandate the shared call inside `assertReviewedBuilds`, preserving its `onlySiteIds` scope. Remove the alternative placement. Add a criterion that reject refuses a stale kept-site body before recording intent or changing site state.

## F3. Entry acceptance leaves the promised review rerun unproven

`rework-entry-phases` criterion 2 ends at pretool acceptance and predecessor-path resolution. Its design explicitly leaves acceptance of already-finalized outputs by finalization and review checking open. The leaf can therefore satisfy every criterion while the newly sanctioned content-review route still fails before producing rebound content.

**Evidence:** `better-than-training`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`, Process/Exit; `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `main`; `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, `recordLane`; inspected 2026-10-21. The draft's Leaf architecture also names this unresolved prerequisite.

**Exact change:** Extend criterion 2 to require the entered review's real assembly, finalization and structure-check consumers to accept an edited, already-built network and produce current evidence/manifests. Keep the accepted handoff criterion. Name ownership of any required rerun corrections in those scripts, rather than leaving a promise outside the owned surfaces.
