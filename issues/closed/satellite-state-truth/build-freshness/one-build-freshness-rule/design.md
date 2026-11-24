# Design: one-build-freshness-rule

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

Exclusions: Q1 belongs to finalize-no-clock, Q3 to build-record-no-clock; the archived-site scope and the other recorded-only items stay recorded.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the stale-input halt at network-build and review-prep is new behavior proven by own tests with one deliberate break; approval and deploy keep their existing tests, re-pointed through the shared function. Seed helpers compute `input_hashes` with `currentBuildInputHashes` from the inputs they seed (test setup, not machinery); the `satellite-review-spine.test.ts` staged `site.css` drift case is re-pointed at the halt that now fires first, with that reason. No paid recording changes. Writer and checker share one rule: `buildFreshness` is that rule for every gate.

## Held disagreements

Not a decision, the decision stands. Against: no `blocked-by` on finalize-no-clock. Fact: a partial rebuild after a finalize that still stamps the clock changes every site's `weave_manifest` input, so this leaf's new check halts network-build for the sites not rebuilt until finalize-no-clock lands. Evidence: `finalize-network.ts` clock stamp, `currentBuildInputHashes` raw `weave_manifest` hash. Consequence: landing this leaf first moves approval's refusal earlier for a caller-chosen subset. Raised by C at the rebuttal and held; state: unanswered (A's pick under autopilot keeps the recommended order instead).

## Leaf architecture

- Owned surfaces: `_shared/libraries/build-record.ts` (`buildFreshness`), `admin-satellite-approve/scripts/resolve-gate.ts` (`assertReviewedBuilds`, the not-pass readiness message), `dev-cf-pages-deploy` preflight `assertRendererBuildFresh` and `run-network.ts` `republishMissingSnapshot`, `test-audit-satellite-network/scripts/audit-core.ts` (`verifyPayloadFreshness`, `failNetworkComparison`), `prepare-rendered-review.ts`, `domain-purchase-core.ts` (receives `siteUrlFor`), `render-sites.ts` (imports it), and the seed helpers `run-fixtures.ts` `writeRendererArtifacts`, `rendered-pairs-test.ts`, `satellite-review-spine.test.ts`, `dev-render-satellite/test/render-fixture-run.ts`, `workflow/scripts/run-satellite-update-replay.ts`.
- `buildFreshness` returns `{ record, distHash, changedInputs }`; `distMatches` is `record.dist_tree_hash === distHash` at each caller. It holds no ledger leg: approval and deploy keep their ledger `site-render` `output_hash` comparison and approval its audited-dist comparison.
- `siteUrlFor` moves to `domain-purchase-core.ts` because `render-sites.ts` imports `audit-core.ts`; importing back would close a module cycle.
- Readiness consumers: `admin-satellite-approve` `resolve-gate.ts` refuses `overall_status !== 'pass'` (`SATELLITE_APPROVAL_BLOCKED`) before `assertReviewedBuilds`, so approval's own stale cases start from a passing comparison (B). `validateNetworkReadiness` requires `_schema_version: '2.0.0'`, the run id and completion time; the blocked document carries all three (C). `failNetworkComparison` never writes with the `'.'` fallback.
- Archived sites: approval loops `config.sites`, the comparison skips archived sites; unchanged here.
- Open for the plan: `failNetworkComparison` catches every `AuditHalt` of `runNetworkComparisonStrict` (no held payloads, assignment stale, halted site, missing inputs, frozen ledger), some before the network folder exists; name whether the blocked write creates the folder or skips when it is absent, and which existing halt cases assert no readiness file (C).
- Open for the plan: how the comparison builds the typed config and ledger `siteUrlFor` needs from its handoff paths (`network_config_path`, `ledger_path`) without reading by network id; fixture configs with no `per_site_overrides` or site domain (`effectiveSiteDomain` reads `config.per_site_overrides` unguarded).
