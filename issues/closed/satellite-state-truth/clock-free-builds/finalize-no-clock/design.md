# Design: finalize-no-clock

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### build-input-truth (forks/build-input-truth.md), heading `## Taken`

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and two focused final-shape checks. Signposts that decided: 1a (status from content, never run time), 2a (one site's edit leaves the others fresh), 3a (one freshness function every gate imports), 5a, 8a, and the operator's "remove before add".

Q1 finalize writes no clock (leaf `finalize-no-clock`).
- `finalize-network.ts` (placed rows and the `refusals.json` top-level stamp), `assemble-page.ts` (placed rows and its `priorTimestamps` map) and `verify-network.ts` (`isoNow` row stamp) stop writing `iso_timestamp`; local types drop it.
- `weave-manifest.schema.json` `$defs.placed_dilutor_url` drops it from `required` and keeps it a declared optional property (validated on read; files on disk and committed recordings stay valid). `refusals.schema.json` deletes it (validated on write only).
- Finalize writes its three per-site files with its existing `atomicWriteIfChanged`. Assemble and verify keep `atomicWrite` (they write only on a real change).
- `contract-test.ts` stops requiring the stamp; the stamp assertions in `finalize-network.test.ts` are replaced by the done-criterion proof.
- Done: on one fixture network, finalize twice with no content change leaves every site's `weave-manifest.json`, `refusals.json`, `refusals-explained.md` byte-identical and its `weave_manifest` hash unchanged; after an edit to one site's page only that site's outputs and hash change; no committed recording changes.
Rejected: keep the prior stamp per row (keeps an unread field, new rows still take the clock); delete the property from the read-validated schema (rejects committed recordings, forcing re-records); strip the stamp inside the hash (guards the sensor, leaves churn); drop `weave_manifest` from input keys (every committed record carries it).

Q3 the build record writes no clock (leaf `build-record-no-clock`).
- `built_at` is deleted from the satellite `BuildRecord` type, from `build-record.schema.json` (property and `required`) and from `parseBuildRecord`; `render-sites.ts`, `run-satellite-cadence-capture.ts` and `regenerate-fixture.ts` stop writing it; test literals drop it. Records on disk that still carry it parse (named-key copy). Build time keeps its home in the ledger `site-render` phase log. `writeBuildRecord` unchanged. The website `.build-published.json` is out of scope.
- Done: one fixture network rendered twice at different clocks with unchanged inputs leaves every `07-build/build-record.json` byte-identical and every site's `reviewFreshness` `fresh`; no committed record, review record or recording changes.
Rejected: key review freshness on dist plus inputs (capture, fingerprint, payload and deploy keys still move; reviewer-written record shape changes stale paid recordings); keep the prior `built_at` (compare branch for an unread field); a second content hash (two identities for one record); write-if-changed in `writeBuildRecord` (no consumer keys on mtime; C conceded).

Q2 one build freshness rule before the review spend (leaf `one-build-freshness-rule`).
- One function in `build-record.ts`, `buildFreshness(siteRoot, siteUrl)`: `parseBuildRecord` (its `BuildRecordHalt` propagates), current dist tree hash, `staleBuildInputs`; returns `{ record, distHash, changedInputs }`. No ledger leg.
- Approval (`resolve-gate.ts` `assertReviewedBuilds`) and deploy (preflight `assertRendererBuildFresh`, `run-network.ts` `republishMissingSnapshot`) call it in place of their inline parse, dist hash and `staleBuildInputs`, keep their ledger and audited-hash comparisons, their own site URL and missing-domain halts, and their halt codes.
- New callers: `audit-core.ts` `verifyPayloadFreshness` per held site (covers the network-build exit, `verify-rendered-review.ts` step 1 and readiness) and `prepare-rendered-review.ts` before capture. Halt `BUILD_INPUTS_STALE` names each stale site, dist mismatch, changed keys and the route (re-enter `network-build` for those sites).
- Site URL for the new callers: the writer's derivation, `render-sites.ts` `siteUrlFor`, moves beside `siteAddress` in `domain-purchase-core.ts` (no import cycle with `audit-core.ts`). Open for the plan: how the comparison builds its config and ledger arguments from its handoff paths, and fixture configs with no `per_site_overrides` or domain.
- `failNetworkComparison` writes readiness `overall_status: 'blocked'` with the halt code whenever the handoff declares `outputs.network_dir` or `inputs.network_root` (never the `'.'` fallback); approval's not-pass refusal adds `readiness.halt_code` to its message.
- Seed helpers compute `input_hashes` from seeded inputs: `run-fixtures.ts` `writeRendererArtifacts`, `rendered-pairs-test.ts`, the `satellite-review-spine.test.ts` staged case (its `site.css` drift expectation re-pointed at the halt that fires first), `render-fixture-run.ts`, `run-satellite-update-replay.ts`. No paid re-record.
- Done: (1) a built network where one site's hashed input changed after its build halts at network-build and at review-prep naming that site and key, and readiness says `blocked` with `BUILD_INPUTS_STALE`; (2) a fresh network passes both and readiness says `pass`; (3) approval and deploy refuse the same stale case with their existing halt codes through the shared function.
- No `blocked-by`: Q2 alone moves approval's refusal to the network-build exit and passes after the default all-site render; landing order Q1, Q3, Q2 is a recommendation in the handoff review. Standing dissent C: a real dependency, since a partial rebuild after finalize halts network-build until Q1 lands.
Rejected: the gate-only call in `verify-rendered-review.ts` (A's first view; readiness and the build exit stay blind, the catch comes after the paid review); staleness inside `reviewFreshness` (reports "review stale" when the build is stale, needs ledger in every caller); every input key in the payload (second copy of the input list); render or derive targets from staleness (changes what a run builds); one site URL via `siteAddress` alone (bare host, drops the missing-domain halts).

Recorded only: whether `weave_manifest` belongs in the input keys (B); payload `link_plan_hash`/`persona_hash` duplicates (B); identical-rebuild per-site re-audit rewriting `08-audit/deploy-readiness.json` (C); approval's archived-site scope.

- Correction 2026-11-23 after the leaf review (A's pick, one batch; slots/leaves-review-B.md, -C.md):
  - Owners: #860 is owned by issue `clock-free-builds` (finalize-no-clock, build-record-no-clock) and #861 by issue `build-freshness` (one-build-freshness-rule), so each report closes with the leaves that fix it (C).
  - `one-build-freshness-rule` takes `blocked-by: [build-record-no-clock]`: both edit `build-record.ts` and the same seed helpers that carry `built_at` literals, so in parallel the second merge conflicts (B). The Q1 order stays a recommendation; C's dissent stands.
  - Q2 approval cases start from a passing comparison, since approval refuses a not-pass readiness first; dist change and input change are separate cases (B). The blocked readiness carries `_schema_version: '2.0.0'` (C).
  - Q1 criterion 2 re-assembles the edited page through `assemble-page.ts` (B).

Exclusions: Q3 belongs to build-record-no-clock, Q2 to one-build-freshness-rule; the recorded-only items stay recorded.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the two-run byte-identity case is the proven bug (fails before, passes after) and lives in the existing finalize test file; it replaces the stamp assertions it makes false, which are deleted with that reason. The one-site-edit case is new behavior with one deliberate break. Recordings are test input and are not re-recorded or hand-patched; the read-validated schema keeps the optional property so they stay valid. No machinery.

## Leaf architecture

- Owned surfaces: `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (row stamp, `refusals.json` stamp, the three per-site writes switched to its existing `atomicWriteIfChanged`), `assemble-page.ts` (row stamp and `priorTimestamps`), `verify-network.ts` (`isoNow` row stamp), `data/weave-manifest.schema.json` `$defs.placed_dilutor_url`, `data/refusals.schema.json`, `contract-test.ts`, `finalize-network.test.ts`, and `record-fixture-weave.ts`'s local type.
- Consumers of the changed bytes: `_shared/libraries/build-record.ts` `currentBuildInputHashes` hashes `weave-manifest.json` raw as `weave_manifest` (unchanged; it now sees stable bytes). `audit-core.ts` `WeaveManifest` does not read the stamp. `weave-manifest.schema.json` validates on read in `assemble-page.ts` and `verify-network.ts`, so the property stays declared optional; `refusals.schema.json` validates on write only, so it is deleted.
- `assemble-page.ts` and `verify-network.ts` keep `atomicWrite`: assemble runs only on a body change, verify writes only inside an applied swap.
- `affectedSites` (`update-cycle.ts`) returning every config site with no open cycle is unchanged; with stable bytes it no longer causes churn.
- Criterion 2 re-assembles the page through `assemble-page.ts`, so the evidence stamp matches the body and the finalize `EVIDENCE_UNSTAMPED` check (tightened by unit-complete-by-own-content) still passes whichever leaf lands first (B).
- Open for the plan: which fixture network the two-run test uses, and whether any other writer of `weave-manifest.json` rows exists beyond the three named (search before deleting the member from types).
