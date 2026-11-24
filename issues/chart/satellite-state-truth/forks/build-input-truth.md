# Build input truth

## Question

Q1 (#860). `finalize-network.ts` sets one `isoTimestamp` from the clock per run and writes it into every `placed_dilutor_urls` row of every affected site's `weave-manifest.json` and into `refusals.json`, then writes both with `atomicWrite` (not the existing `atomicWriteIfChanged`). With no open update cycle, `affectedSites` returns every config site. `currentBuildInputHashes` (`_shared/libraries/build-record.ts`) hashes `weave-manifest.json` raw bytes as `weave_manifest`, so any finalize makes every site's build inputs stale. The stamp is schema-required (`weave-manifest.schema.json` `$defs.placed_dilutor_url`), also written by `assemble-page.ts` (which keeps the prior stamp per row) and `verify-network.ts`, and typed in `record-fixture-weave.ts`; `audit-core.ts` `WeaveManifest` does not read it. How does a finalize leave an unchanged site's build inputs byte-identical?

Q2 (#861). `staleBuildInputs` is called by approval (`admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds`) and by deploy (`dev-cf-pages-deploy` `run-network.ts`, preflight), but not by `prepare-rendered-review.ts`, `verify-rendered-review.ts` (`reviewFreshness` compares the review to build-record, dist and capture-manifest bytes only) or the audit that writes `network-deploy-readiness.json` (`audit-core.ts`, network-comparison mode). So the gate that hands a network to the operator passes builds approval refuses. Where does the one build-input staleness rule run, so the review gate refuses what approval refuses, and in what order does this land relative to Q1?

Q3 (#860, second half). `render-sites.ts` writes the build record with `built_at` from the clock on every render, and `reviewFreshness` keys on the build record's file bytes (`build_record_hash`). A rebuild with identical inputs and an identical dist tree therefore makes every rendered review stale. Deploy also keys pending records and snapshot revisions on `buildRecordFileHash`. What does a review's freshness key on, so an identical rebuild leaves a review fresh, without loosening what approval and deploy rely on?

### Carries

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/INTAKE.md (seeds #860, #861).
- Signposts (session, A's picks): forks/signposts.md. 1a one home per fact, status from the content of owned inputs, never run time or bytes another step can write; 2a the satellite unit is the site, an edit to one site leaves the others fresh; 3a one executable contract every side imports (one staleness function for review gate, readiness and approval); 5a a test exists only as a done-criterion's proof and the leaf deletes what it makes redundant, paid re-records are their own leaves under `by: standing` grants; 8a new walks only, no migration code.
- Needs: N1 supplied (paid_budget), N5 observed denied (no paid launch from the door at charting).
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view, loops and stocks; learn from previous merge mistakes; no flaky or redundant tests.
- Opening map: issues/chart/merge-suite-truth/slots/map-merged.md, G3 and the #860 rebuttal note (B): dropping the stamp spans schema, three writers and a fixture re-record; keeping the prior stamp as `assemble-page.ts` does is smaller. #861 lands with or after #860, otherwise verify halts after every finalize (B).
- Related fork: forks/unit-outputs.md (#800, #856).

## Findings

Blind notes slots/build-input-truth-A.md, -B.md, -C.md; merged slots/build-input-truth-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md; final shapes -final-shape.md and -final-shape-2.md with checks -final-check-B/C.md and -final-check2-B/C.md (2026-11-23, HEAD cd021adb3d). Research tier: better-than-training (HEAD code; the consumer repo of #860/#861 is not on this host, so the reports stay seen once).

- Two clock values sit in hashed bytes: `iso_timestamp` in `weave-manifest.json` (input hash `weave_manifest`) and `built_at` in `07-build/build-record.json` (file hash read by review freshness, capture manifest, request fingerprint, audit payload, approval gate intent, reject and deploy). No code reads either value (A,B,C).
- `staleBuildInputs` runs only at approval and deploy; `verifyPayloadFreshness` in the network comparison, called at the network-build exit and as step 1 of `verify-rendered-review.ts`, checks a narrower hash set (B,C).
- `failNetworkComparison` writes only the log, so a halted comparison leaves an earlier readiness `pass` on disk (B, verified by A).
- Archived-site probe (A, 2026-11-23): approval checks `config.sites` with an optional filter and does not skip archived sites; the comparison skips them. Unchanged by this fork; recorded only.
- `weave-manifest.schema.json` validates on read (`assemble-page.ts`, `verify-network.ts`); `refusals.schema.json` and `build-record.schema.json` validate on write only (B).

## Charting proofs

None needed: no external operation. Every key part rests on HEAD code read above; the dist-determinism and second-nondeterministic-byte risks are leaf done-criteria (render and finalize twice), not pre-existing claims.

## Taken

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
