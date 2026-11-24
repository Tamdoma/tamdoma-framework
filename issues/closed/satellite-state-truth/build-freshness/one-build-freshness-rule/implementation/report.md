# Implementation report: one-build-freshness-rule

## Result

Every gate that reads build-record freshness now imports one implementation
from `build-record.ts`. The network comparison, rendered-review prep,
satellite approval and deploy preflight halt `BUILD_INPUTS_STALE` (or their
own recorded codes) when any recorded `input_hashes` key or `site_url`
differs from the live tree. `siteUrlFor` lives in `domain-purchase-core.ts`
shared by render-sites, resolve-gate and audit-core, with a record `site_url`
fallback for the gone-domain case. All five committed criterion cases green;
the full audit fixture suite, dev-render-satellite suite, resolve-gate,
satellite-review spine, cf-pages-deploy and the fixture-network runner green.

## Changed files and reasons

### Shared libraries

- `.claude/skills/_shared/libraries/tree-hash.ts` — exported `listFilesSync`
  (sync twin used by the status-report gather path).
- `.claude/skills/_shared/libraries/homepage-design.ts` — added
  `homepageDesignHashSync(siteRoot)`: byte-identical sync twin of
  `homepageDesignHash`.
- `.claude/skills/_shared/libraries/build-record.ts` — added
  `hashFileBytesSync`, `treeHashOrEmptySync`, `currentBuildInputHashesSync`
  (14-key sync twin), and `buildFreshness(siteRoot, siteUrl)` returning
  `{ record, distHash, changedInputs }`: `parseBuildRecord` +
  `treeHash(07-build/dist)` + `staleBuildInputs` in one call (plan D1/D9).
- `.claude/skills/_shared/libraries/build-record.test.ts` — sync/async parity
  and `buildFreshness` cases.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` —
  added `SiteDomainLookupConfig` (all-optional sites/domain/overrides) so
  `AuditConfig` shapes satisfy `siteAddress`; added `siteUrlFor(ledger,
  config, siteId, recordSiteUrl?)` — ledger `domain.name`, else config
  `preferred_name`, else the record's `site_url`, else
  `DomainPurchaseHalt('SITE_URL_MISSING')` (plan D2).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — deleted its
  private `siteUrlFor`; imports the shared one.

### Gates

- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` —
  `assertReviewedBuilds` resolves `siteUrlFor` then calls `buildFreshness`;
  keeps `SATELLITE_APPROVAL_BUILD_RECORD_INVALID`, `_DIST_STALE`,
  `_BUILD_INPUTS_STALE`; the not-pass refusal appends `(halt_code=...)`
  (plan D6).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` —
  `verifyPayloadFreshness(sites, payloads, config, ledger)` runs the
  build-input loop per held site (skipping `current_state==='building'`)
  before the retained `STALE_PAYLOAD_DETECTED` leg; `failNetworkComparison`
  writes `network-deploy-readiness.json` `{overall_status:'blocked',
  halt_code, audit_run_id, network_id, network_audit_completed_at}` when the
  network dir resolves (plan D3/D5).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`
  — freshness loop over `allSites` minus `archived`/`building` before
  fingerprint/capture; `PrepHalt('BUILD_INPUTS_STALE', '<site>: <keys>
  route: re-enter network-build')` (plan D4).
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
  and `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — adopt
  `buildFreshness`; `MISSING_RECORDED_HASH`, `STALE_BUILD_DETECTED`,
  `SNAPSHOT_SOURCE_CHANGED`, `DOMAIN_NOT_READY` unchanged (plan D7).

### Seeds and tests (plan D8/D10)

- `run-fixtures.ts` — `refreshRecordedInputs` models the rebuild a post-record
  input mutation requires: re-pin `input_hashes`, the payload's
  `source_artifact_hashes` (same `audit_run_id`), and the review's
  `build_record_hash`/`dist_tree_hash`; unparseable reviews left untouched
  (fixture state). `makeLocalQaSite` writes the declared package files
  (chrome.html/site.css/logo.svg/mark.svg) and re-pins after its own writes;
  `touchDist` re-pins with the dist touch; the copy-edit, regenerated-bytes
  and verdict-swap cases refresh so `PHOTO_REPAIR_REQUIRED`/
  `PHOTO_VERDICTS_INVALID` keep firing.
- `rendered-review-case.ts` — `seedSite` recomputes `input_hashes` from the
  seeded tree like every other seeded hash binding.
- `satellite-review-spine.test.ts` — record re-pins over the planted package
  (package-transition keys); the drift case re-pins record, payload and
  review so `SITE_REVIEW_STALE` still fires.
- `rendered-pairs-test.ts` — real `input_hashes`, config-matching `site_url`,
  per-site distinct `tokens.yaml` so `design_system_uniqueness` still passes;
  fixed a 6-level import the type-only sibling imports masked.
- `run-fixture-network.ts` — `execChainVarietyReview` materializes the
  package-stamped `tokens.yaml` bytes the render recorded (seed restores
  authored tokens; record binds rendered bytes).
- `photo-gate.test.ts`, `dilutor-liveness-prepass.test.ts`,
  `render-fixture-run.ts`, `run-fixtures.ts` writeRendererArtifacts /
  writeReviewNetwork — `site_url` resolved exactly like `siteUrlFor`
  (ledger `domain.name` → config `preferred_name` → fixture fallback).
- `resolve-gate.test.ts` — `approveSatelliteGate` calls pass
  `(undefined, RECORDED_INTENT)` to reach the intent arm.

## Base and head

- Prior base: `6c71a5c918`; prior head: `6fed66f0d4`.
- Refreshed base: `f51388f168`; committed head: `a877412481`.
- Refresh: clean rebase onto `origin/main`, no conflicts.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 comparison halts `BUILD_INPUTS_STALE`, readiness blocked | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (full suite) | `a877412481` | 0 failures (check `full-audit-fixtures-6`) |
| C2 prep halts before capture | same suite, case `review-prep halts BUILD_INPUTS_STALE before capture` | `a877412481` | pass |
| C3 approval refuses `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` | `bun test ./.claude/hooks/tests/resolve-gate.test.ts` | `a877412481` | 29 pass incl. both committed cases |
| C4 deploy preflight keeps its codes | `bun test --isolate` deploy suite + `framework:verify:cheap` | `a877412481` | 165 pass; cheap green |
| C5 record shape: input hashes real, sync twin parity | `bun test ./.claude/skills/_shared/libraries/build-record.test.ts` | `a877412481` | 19 pass |

Other proofs: `bun test --timeout=30000 --parallel=4
./.claude/skills/dev-render-satellite/test/` 338 pass;
`bun test ./.claude/hooks/tests/satellite-review-spine.test.ts` 3 pass;
`timeout 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
green; `bun run hooks:typecheck` clean; `akrogon verify` on `a877412481`
**green** (receipt written).

Wall time: the audit fixture suite ~28 min total across six runs;
`framework:verify:cheap` ~4 min; fixture-network ~22 s; `akrogon verify`
~5 min; everything else under a minute each.

## Held dissent (carried, per plan)

Partial rebuilds (one site re-entering network-build) hold un-rebuilt
sibling records stale on `weave_manifest` until `finalize-no-clock` lands;
the plan records this as accepted interim behavior, not a bug.

## Known limitations

- `rendered-review-case.ts` lives outside `src/test-files.ts` matching; its
  trailer was included anyway.
- The unparseable-review fixture keeps corrupt bytes under the re-pin
  deliberately: a real rebuild would rewrite the review wholesale.
- Hooks full-suite run showed ~370 environmental cross-test failures
  (`validate-handoff-schema`, `trust-facts`, etc.); the same files pass in
  isolation on both base and head, and the leaf's own suites are clean.

## check.fix round 1 — review F1–F4 repairs (2026-11-24)

Prior reviewed base/head: `f51388f168` / `a877412481`. Rebased refresh:
`origin/main` unchanged (`8cb0f14ee1`); a parallel pass had already
committed the F4 criterion case on this branch as `6a4061e884`
(`chain-recorded-audit.test.ts`, replayed `67b3467eab`). Handed-off base
`8cb0f14ee1`, head `de59393fed`.

Repairs (delegated wave, 3 workers; commits cherry-picked onto the lane):

- **F1 — dist leg + aggregate stale names** (`b4f7a5fe05`, worker u1 `adcaff93`):
  `verifyPayloadFreshness` and `prepareRenderedReview` now destructure
  `distHash`, compare it to `record.dist_tree_hash`, accumulate
  `<site>:<detail>` (`dist`, `dist,<keys>`, or keys) over every held site,
  and throw one `BUILD_INPUTS_STALE` naming all stale sites with the
  `re-enter network-build` route.
- **F2 — approval's ledger-only URL restored** (`9ae49d4af0`, worker u2
  `fd322b50`): `rendererSiteUrl` restored verbatim from base
  (`SATELLITE_APPROVAL_DOMAIN_MISSING` on `domain: null`); `siteUrlFor`
  import dropped.
- **F3 — duplicate reads removed** (`9ae49d4af0`, `c7e0692358`, workers u2
  `fd322b50` / u3 `9a3daadb`): approval consumes `buildFreshness`'s
  `record`/`distHash`/`changedInputs` once (no second `parseBuildRecord`,
  no second `treeHash`); `republishMissingSnapshot` dropped its `distHash`
  parameter and validates/publishes on the helper's hash.
- **F4 — proof already on the branch**: the committed chain case
  (`67b3467eab`) drives the real `renderSites` exit (phase-log `error`
  carries `BUILD_INPUTS_STALE`), asserts blocked readiness, and rebuilds
  the same network back to `pass`. Fail-before evidence: deliberate break
  of `verifyPayloadFreshness`'s halt condition ran the case red
  (`check f4-fail-before`, `network-build accepted the stale peer`);
  post-repair green (`check f4-green`, 8 pass).

Worker u1 correctly returned a test-side mismatch (its repair was sound):
fixture records seeded `dist_tree_hash` before post-record dist writes.
Repaired by A in `8f943a0f9c` (rendered-pairs record binds the written
dist) and `de59393fed` (`faviconize`, `refreshRecordedInputs`,
`writeRendererArtifacts`, `writePairFavicon` re-pin `dist_tree_hash` over
the tree their mutations model; new `rebindRecordDist` helper re-pins
only the record for the STALE_PAYLOAD / sitemap-missing / 23-site /
variety-peer cases whose trigger is a *later* check).

### Proofs on `de59393fed`

| Proof | Command | Result |
| --- | --- | --- |
| F4 stale→rebuilt | `bun test ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` | 8 pass (fail-before: `check f4-fail-before` red on deliberate break) |
| C1–C4 fixture cases + suite | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 281 pass, 0 fail |
| Approval | `bun test ./.claude/hooks/tests/resolve-gate.test.ts` | 29 pass |
| Deploy | `bun test ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts` | 12 pass |
| Spine | `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts` | 3 pass |
| Render pinned sites | photo-gate + dilutor-liveness | 28 + 8 pass |
| Typecheck | `bun run hooks:typecheck` | clean |
| Full gate | `akrogon verify` on `de59393fed` | **green** |

## check.fix round 2 — review round 2 F1/F4 repairs (2026-11-24)

Reviewed head `de59393fed`; B repaired F5 itself in `b20aec7d7`
(payload assertion now requires `dist_tree_hash`). Handed-off head
`a6d8927f4`; base `8cb0f14ee1` unchanged.

- **F1 building-state bypass** (`c095a4e0d4` worker u1 `6aa4c51a99`, then
  A's `a6d8927f4` refinement): the exemption is now record-conditional —
  a `building` site that keeps a record is freshness-checked (the F1
  bypass), while a `building` site with no record (mid-build, the
  `unbuilt non-worked` fixture) stays skipped.
- **F4 nested halt code** (`2ad98f9067`, worker u2 `78530758`): the
  `runAudit` catch prefixes `error.code` so `NETWORK_BUILD_FAILED` and
  the failed `network-build` phase-log entry carry
  `BUILD_INPUTS_STALE: ...`.
- **Regression proof** (`57e91e46ab`, `6aeacaac3b`, A): the chain case
  asserts `BUILD_INPUTS_STALE` on the thrown error and phase-log entry,
  and re-runs both gates after a `planned -> building` transition on the
  stale peer. Fail-before: `check r2-test-red` red at the code assertion
  on the unfixed head. The bound `chain.ledger_fields` row is restored
  directly via `updateNetworkLedger` ('planned' is unreachable by
  transition) before the rebuild leg.

### Proofs on `a6d8927f4`

| Proof | Result |
| --- | --- |
| `bun test ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` | 8 pass (all legs: audited + building refusal, code on error/phase log, blocked→rebuilt→pass) |
| `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 281 pass, 0 fail |
| resolve-gate + spine + deploy-contract | 44 pass |
| photo-gate + dilutor-liveness | 36 pass |
| `bun run hooks:typecheck` | clean |
| `akrogon verify` on `a6d8927f4` | **green** |
