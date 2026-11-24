# build-input-truth merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/build-input-truth-A.md, -B.md, -C.md, written blind. Tags name the slots whose own notes hold the line.

## System view

Two clock inflows enter hashed bytes: finalize's `iso_timestamp` into `weave-manifest.json` (hashed as `weave_manifest`) and render's `built_at` into the build record (hashed by every `buildRecordFileHash` consumer: review freshness, capture manifest, request fingerprint, audit payload, gate intent, reject, deploy pending records and snapshot revisions). Any finalize stales every site, the full rebuild stales every review, and the paid review repeats: one reinforcing rework loop (A,B,C). The input sensor `staleBuildInputs` sits only at approval and deploy, after the review spend: late sensor (A,B,C).

## Q1 (#860) finalize leaves unchanged inputs byte-identical

- Option 1a, stop writing the stamp (A,B,C). Delete `iso_timestamp` from placed rows in `finalize-network.ts`, `assemble-page.ts` (with its `priorTimestamps` map) and `verify-network.ts` (`isoNow`); drop it from `required` in `weave-manifest.schema.json` `$defs.placed_dilutor_url`, keeping it a declared optional property so committed recordings and live manifests still validate; drop it from the local types. Finalize writes with the existing `atomicWriteIfChanged`. Cost: net deletion, no fixture edit, no paid launch; every site's manifest changes once at the first finalize after landing (8a).
  - Also drop the top-level `refusals.json` stamp the same way (B,C). A had recorded it only, since `refusals.json` is not a hashed input; B and C show only finalize validates it and readers use the `refusals` array only.
  - `assemble-page.ts` and `verify-network.ts` manifest writes also use write-if-changed (C). B: each file has its own `atomicWriteIfChanged` (`finalize-network.ts`, `verify-network.ts`); use the local one, no new shared helper.
- 1b keep the prior stamp per row as `assemble-page.ts` does (rejected A,B,C): adds a read and map to keep a field no code reads; new rows still take the clock.
- 1c delete the property from the schemas (rejected A,B,C): `additionalProperties: false` rejects committed recordings (`fixture-network/sites`, `client-voice-spine/review/satellite`, `homepage-chain/seed`), cascading to `homepage-chain/audit-evidence/manifest.json` hashes, for no reader's benefit.
- 1d strip the stamp inside `currentBuildInputHashes` (rejected A,B,C): guards the sensor and leaves byte churn.
- 1e drop `weave_manifest` from input keys (rejected A,B): `parseBuildRecord` requires every key and 44 committed records carry it. B's open question: the renderer never reads the file, so whether it is a build input at all matters only at the next record schema bump. Recorded only.

Evidence: no reader of the placed-row stamp (`audit-core.ts` keys site|slug|url; renderer never opens the file) (A,B,C); `affectedSites` returns every site with no cycle (A,B,C); finalize has no other run-varying value by code reading, sorted directory reads (B); precedent excluding bookkeeping from a content hash, `site-design.ts` (B,C); optional-field precedent 0c5a9e3dc6 (C).

Pitfalls:
- A second per-run difference not ruled out (A,B,C). Removed by the leaf done-criterion: finalize twice on one fixture network with no content change leaves every per-site output byte-identical; an edit on one site changes only that site. It replaces the `expect.any(String)` stamp assertions in `finalize-network.test.ts` (B). A also offered a charting probe; the criterion covers it.
- `record-fixture-weave.ts` merge mixes stamped recorded rows with new unstamped rows; the optional property keeps both valid; no committed recording changes (B).
- `contract-test.ts` checks the stamp is non-empty; it checks only if present, or the check goes (B,C).

## Q2 (#861) where the one staleness rule runs

- Option 2a, inside the network comparison plus before capture (B,C). Put the build check in `verifyPayloadFreshness` in `audit-core.ts` (`runNetworkComparisonStrict`). That function has two production callers: `render-sites.ts` network-build exit and `verify-rendered-review.ts` `rerunComparison` (step 1, before the review loop). One call site covers the render exit, the review gate and `network-deploy-readiness.json`; a partial rebuild halts at network-build, before any capture or paid review (B,C). Plus the same call in `prepare-rendered-review.ts` before capture, for a walk that re-enters at review-prep after an input edit (B,C). New audit halt `BUILD_INPUTS_STALE` naming each stale site with its changed keys and the rebuild route.
  - The shared function (B): deploy's `assertRendererBuildFresh` (preflight: record parses, dist equals record equals ledger render hash, `staleBuildInputs` empty) moves to `build-record.ts` and returns its reasons; approval's inline copy and deploy's call it and keep their own halt codes. The three reader copies of the `site_url` derivation (approve `rendererSiteUrl`, preflight, `run-network.ts`) become one (B,C); C names `siteAddress` (`domain-purchase-core.ts`), B names the writer's source in `render-sites.ts`.
  - A halted comparison deletes `network-deploy-readiness.json` (B). Verified by A: `failNetworkComparison` writes only the log and throws, so a prior `pass` stays on disk after a halt.
- 2b verify gate only, beside `reviewFreshness` (A; rejected B,C): readiness and the render exit stay blind and the catch comes after the paid review.
- 2c inside `reviewFreshness` (rejected A,B,C): needs ledger site URL in every caller and the sync twin, and reports "review stale" when the build is stale, so the operator re-reviews instead of rebuilding (B).
- 2d payload carries every input key (rejected B): a second copy of the input list and a payload schema bump.
- 2e render stale non-target sites automatically, or derive render targets from staleness (B rejects; A asked): changes what a run builds and hides the cause.

Order: Q2 halting after every finalize until Q1 lands. A, B: no real dependency; landing order Q1 (and Q3) before Q2 is a recommendation, and Q2 alone moves today's approval refusal to before the review spend. C: a real dependency, so `blocked-by` Q1.

Evidence: production callers of `staleBuildInputs` are approve, preflight, `run-network.ts` only (A,B,C); `reviewFreshness` reads no input file (A,B,C); payload freshness covers dist, image manifest, link plan, persona, record hash, favicon only (B,C); `renderSites` renders only its targets while the comparison covers every held site (B).

Pitfalls:
- Committed case sites are input-stale against their own records: `unit-outcome/rendered-review/distinct-15` and `photo-carry` case sites, `fixture-network/sites`, drip fixture; `run-fixtures.ts` `writeRendererArtifacts` and `rendered-pairs-test.ts` write synthetic or placeholder hashes; `satellite-review-spine.test.ts` changes domain and plants a package without updating the record and expects `SITE_REVIEW_STALE` on a `site.css` drift that now halts first as `BUILD_INPUTS_STALE` (B,C, C by a live read-only probe). Removed inside the leaf without a paid launch: seed helpers compute `input_hashes` from seeded inputs with `currentBuildInputHashes` (as `run-fixture-network.ts` does); recorded review hashes are rebound at seed, so no recording goes stale (B,C).
- Held sites (comparison excludes archived) and approval's `config.sites` loop differ by archived sites (B,C). Removed by a charting probe (B) or one shared held-site filter in the leaf (C).
- Two proof cases, never a new file per gate: an input edit on a built site halts the comparison naming the key; a fresh network passes (B).

Open questions: payload `link_plan_hash` and `persona_hash` repeat the rule after 2a; deleting them needs a payload schema bump, leave (B). Should the dist-equals-record check join the shared helper so hand-edited dist halts at prep (C)? Under B's shared function it does.

## Q3 an identical rebuild keeps the review fresh

- Option 3a, delete `built_at` from the satellite build record at the producer and change no consumer (A,B,C). Remove it from `required` in `build-record.schema.json` keeping it declared, from the `requireString` in `parseBuildRecord`, from the `BuildRecord` type (optional), and from the three writers (`render-sites.ts`, `run-satellite-cadence-capture.ts`, `regenerate-fixture.ts`). Build time keeps its one home in the ledger `site-render` phase log (B,C). Every `buildRecordFileHash` consumer becomes content-keyed with zero edits; any real change (inputs, dist, renderer version, site URL) still moves the hash (A,B,C). Cost: one type, one schema, one parse line, three writers, test helper literals; no committed record, review record or recording changes; no paid launch.
  - C adds: `writeBuildRecord` skips the write when disk bytes match. Not adopted by A or B: identical bytes rewritten change only mtime, and no consumer keys on mtime.
- 3b key review freshness on dist plus input hashes (rejected A,B,C): the capture manifest, request fingerprint, audit payload and deploy keys still move with the clock; changes the reviewer-written review record shape, staling paid recordings (B).
- 3c keep the prior `built_at` when the rest is equal (rejected A,B,C): a compare branch to keep an unread field.
- 3d a second content hash beside `buildRecordFileHash` (rejected B,C): two identities for one record.
- 3e skip rendering when inputs are fresh (rejected B): a different feature.

Evidence: no satellite reader of `built_at`; acting readers belong to the website `.build-published.json` (A,B,C); the twelve file-hash consumers (B,C).

Pitfalls:
- Dist determinism rests on one observation (A,B,C). Removed by the leaf done-criterion: render one fixture network twice at different clocks with unchanged inputs; record bytes identical, `reviewFreshness` fresh on every site (B,C), and prep resumes without recapture (C).
- `.build-published.json` keeps its own `built_at` (B). The leaf names the satellite record only.
- An identical rebuild no longer supersedes a pending deploy or forces a new snapshot revision; correct for identical bytes; `republish` stays the forced path (B).
- A drift check comparing the drip fixture to `regenerate-fixture.ts` output would regenerate by its pure script, no paid launch; charting probe: grep for it (B).

C's open question: render runs per-site audit even on an identical rebuild, rewriting `08-audit/deploy-readiness.json`; intentional for the evidence TTL or not. Recorded only.

## Leaves

- A: three leaves (`finalize-no-stamp`, `review-gate-staleness`, `build-record-no-stamp`), none dependent.
- B: three leaves (`finalize-no-clock`, `one-build-freshness-rule`, `build-record-no-clock`), none dependent, merge order Q1, Q3, Q2 recommended.
- C: two leaves, Q1 with Q3 (`clock-free-build-state`), Q2 (`shared-build-input-staleness`) blocked-by the first.

## Points where slots differ

1. Q2 placement: A's gate-only versus B,C's comparison plus prep (A now leans to B,C on evidence: one call site covers three consumers and catches before the spend).
2. Q2 order: dependency (C) or recommendation (A,B).
3. Q2 shared function: B's moved `assertRendererBuildFresh` with dist check, versus C's `staleBuildInputs` plus one URL helper.
4. Q3: C's write-if-changed in `writeBuildRecord`.
5. Leaf count: two (C) or three (A,B).
6. C's extra: `verify-network.ts` swap synthesis writes `verified_at` into `dilutors.json` (a hashed input); it rides a real content change (a swap), so it does not flip on no change. A records it only.
