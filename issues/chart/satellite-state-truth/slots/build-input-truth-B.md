# build-input-truth: slot B notes

All code read at HEAD cd021adb3d on 2026-11-23. Tiers: `op` operator, `pr` practitioner, `btt` better-than-training (code read today), `mk` model-knowledge. Consumer repo `vein-center-doctor` is not on this host (`Vein Center Doctor` exists, holds no satellite network), so #860 and #861 stay `pr`, seen once.

## System view

One stock per site: the reviewed build. Flow: inputs → build record → capture → review → verify gate → approval → deploy. Two clock inflows enter hashed bytes: finalize's stamp into `weave-manifest.json` (hashed as `weave_manifest`) and render's `built_at` into `build-record.json` (hashed by nine consumers). The input sensor (`staleBuildInputs`) sits only on the last two valves. Result is one reinforcing loop: any finalize → every site stale → full rebuild → every review stale → full paid review → next edit repeats.

## Q1 (#860): finalize leaves an unchanged site byte-identical

**Pick P1: stop writing the stamp.** Delete `iso_timestamp` from placed rows in all three writers (`finalize-network.ts:495`, `assemble-page.ts:735-747` including the `priorTimestamps` map, `verify-network.ts:1238,1258`) and from the refusals doc (`finalize-network.ts:507`). In both schemas remove it from `required` and keep it as an optional property, so committed recordings and live manifests still validate. Drop it from the four types. Switch finalize's three per-site writes (`:540-542`) to the existing `atomicWriteIfChanged` (`:89`).

Reason: the stamp has no reader. `audit-core.ts:151` omits it, the renderer never opens the file, and the only code that touches the value copies it (`assemble-page.ts:737`) or checks it is non-empty (`contract-test.ts:140`). It has three meanings across three writers. With it gone, the manifest is a pure function of its inputs, which is the Destination's "no run-time stamp".

Cost: 3 scripts, 2 schemas, 4 types, stamp literals in 5 test files, one field name in `contract-test.ts:140`. No fixture edit, no paid launch. The first finalize after the update changes every site's manifest once (8a accepts).

**Rejected**
- R1a keep the prior stamp per row, as assemble does. It adds a read and a map to finalize, keeps a dead field, and the clock still writes hashed bytes for every new row. It contradicts the Destination wording.
- R1b delete the property from the schemas too. `additionalProperties: false` then rejects four committed fixture sets (`fixture-network/sites` and `client-voice-spine/review/satellite` come from paid captures, the second is proven byte-for-byte against `original/`), and `verify-network.ts:392` rejects live manifests that no finalize rewrites (which sites it loads was not traced, low confidence). The strict schema buys nothing, because nothing reads the field.
- R1c only `atomicWriteIfChanged`. The content still differs every run, so it never skips.
- R1d hash the manifest without the stamp in `currentBuildInputHashes`. It guards the sensor, changes the `weave_manifest` hash of every existing record, and leaves git noise on every site.
- R1e drop `weave_manifest` from the input keys. Right in principle, because the renderer does not read the file. But `parseBuildRecord` requires every key and 44 committed records carry it.

**Evidence**
- `btt` one clock value per run, two uses, plain `atomicWrite`: `finalize-network.ts:384,495,507,540-542`.
- `btt` finalize never reads the prior manifest, sorts its directory reads, and has no other run-varying value: `:165,176,202-208,497-502`. Code reading only, no double run.
- `btt` no cycle means every config site: `update-cycle.ts:143-148`.
- `btt` raw-byte hash: `build-record.ts:91`.
- `btt` no reference to `weave-manifest` or `placed_dilutor` under `dev-render-satellite/scripts` or `renderers/` (grep).
- `btt` refusals readers use only the `refusals` array (`record-fixture-weave.ts:1015-1023`). Only finalize validates it (`:508`).
- `btt` precedent for the same defect on the `design` key, fixed by excluding bookkeeping fields: `site-design.ts:1081-1087`.
- `pr` #860: site-1 rows all carry one stamp, and no before/after byte diff was taken.

**Pitfalls**
- PF1 a second per-run difference is not ruled out. Removed by the done-criterion: finalize twice on one fixture network leaves every per-site output byte-identical. That proof replaces the `expect.any(String)` assertions at `finalize-network.test.ts:607,626`.
- PF2 `record-fixture-weave.ts` `mergeManifest` (`:330-358`) will mix recorded rows with stamps and new rows without. The optional property keeps both valid. Leaf criterion: no committed recording changes.
- PF3 `_content-manifest.yaml` gets a clock `updated:` on every sync (`batch-lane.ts:924-960`). It is network-level and not hashed. Out of this fork.
- PF4 `atomicWriteIfChanged` is defined twice (`finalize-network.ts:89`, `verify-network.ts:280`). The leaf uses the local one and does not widen.

**Extra question:** is `weave_manifest` a build input at all, given the renderer never reads it? It only matters at the next record schema bump.

**Leaf:** `finalize-no-clock`. Depends on nothing.

## Q2 (#861): where the one staleness rule runs

**Pick P2: inside the network comparison, plus one call before the review spend.**
- Put the build check in the per-site loop of `verifyPayloadFreshness` (`audit-core.ts:1911-1918`). `runNetworkComparisonStrict` is the only writer of `network-deploy-readiness.json` and has two production callers: `render-sites.ts:1062` (network-build exit) and `verify-rendered-review.ts:203` (`rerunComparison`, before the review loop at `:887`). One call site covers the build exit, the review gate and readiness. A partial rebuild then halts at network-build, before any capture or paid review.
- Call the same function in `prepare-rendered-review.ts` before capture, for the path that enters at `review-prep` after an input edit.
- The function is deploy's `assertRendererBuildFresh` (`preflight/index.ts:69-83`: record parses, dist equals record equals ledger render hash, `staleBuildInputs` empty), moved to `build-record.ts` and returning its reasons. Approval's inline copy (`resolve-gate.ts:97-116`) and deploy's copy call it and keep their own halt codes. The three reader copies of the `site_url` derivation (`resolve-gate.ts:60`, `preflight/index.ts:86-89`, `run-network.ts:119`) become one, taken from the writer's source (`render-sites.ts:176-181`).
- A halted comparison deletes the readiness file. Today `failNetworkComparison` (`audit-core.ts:926-933`) leaves the old `pass` on disk.

Cost: two call sites and one new audit halt code that names the changed keys and the sites to rebuild. Net code falls: two inline copies and three URL derivations go.

**Order.** No real dependency on Q1. Without Q1 the new halt fires after every finalize plus partial rebuild. That is the same refusal approval gives today, moved to before the review spend. Recommended merge order is Q1, Q3, Q2, so a new walk never halts on a no-op finalize.

**Rejected**
- R2a inside `reviewFreshness`. It reports "review stale" when the build is stale, so the operator re-reviews instead of rebuilding. It also needs the ledger and changes the status report and live-replay callers.
- R2b only in the per-site loop of `verify-rendered-review.ts`. Readiness and the build exit stay blind and the catch comes after the paid review.
- R2c add every input key to the payload's `source_artifact_hashes`. That is a second copy of the input list and a payload schema bump.
- R2d render stale non-target sites automatically. It changes what a run builds and hides the cause.

**Evidence**
- `btt` production callers of `staleBuildInputs`: `resolve-gate.ts:114`, `preflight/index.ts:78`, `run-network.ts:120` only.
- `btt` `reviewFreshness` reads no input file: `satellite-review-records.ts:1019-1060`.
- `btt` the payload check covers only dist, image manifest, link plan, persona, record hash and favicon: `audit-core.ts:616-636`.
- `btt` `renderSites` has one production caller (`run-sites.ts:84`) and renders only its targets (`render-sites.ts:617`), while the comparison covers every held site (`:1048-1062`).
- `btt` no test or doc names `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` (grep).
- `pr` #861: verify DONE and readiness `pass` while eight sites were stale.

**Pitfalls**
- PF5 committed case sites are input-stale against their own records: `distinct-15/case` (15 sites), `photo-carry` (case and recording), `fixture-network/sites` (4), drip fixture (2). A subagent ran `staleBuildInputs` read-only on them, medium confidence. Removed inside the leaf without a paid launch: `seedSite` (`rendered-review-case.ts:333-347`) sets `input_hashes` from the seeded inputs, as `run-fixture-network.ts:435` already does. Review hashes are rebound at seed (`:394`), so no recording goes stale. Leaf criterion: `satellite-review-spine.test.ts` and `run-fixtures.ts` pass with no committed recording changed.
- PF6 held sites (comparison) and config sites (approval) differ by archived sites only. Charting probe: confirm approval never sees an archived site in `config.sites`.
- PF7 the leaf's proofs are two cases, never a new file per gate: an input edit on a built site halts the comparison and names the key, and a fresh network passes.

**Extra question:** after P2 the payload's `link_plan_hash` and `persona_hash` repeat the rule. Deleting them needs a payload schema bump, so I would leave them.

**Leaf:** `one-build-freshness-rule`. Depends on nothing (order above is a recommendation).

## Q3 (#860 second half): what review freshness keys on

**Pick P3: delete `built_at` from the satellite build record and change no consumer.** Remove it from the `BuildRecord` type (`build-record.ts:59-67`), the schema (`build-record.schema.json:14,54`), the `requireString` line (`build-record.ts:162`) and the three writers (`render-sites.ts:515`, `run-satellite-cadence-capture.ts:802`, `regenerate-fixture.ts:213`).

Reason: `built_at` is the only clock byte in the record and no code acts on it. Without it the record is a pure function of site id, renderer version, site URL, dist tree hash and input hashes. The file hash then moves exactly when the build moves, so review freshness, the capture manifest, the request fingerprint, the audit payload, the gate intent, deploy pending records and snapshot revisions all become content-keyed with zero edits. Approval and deploy lose nothing, because every one of those fields still changes the hash. Build time keeps its one home in the ledger phase log (`render-sites.ts:925`).

Cost: one type, one schema, one parse line, three writers, and one line out of each test helper that builds a record literal. `parseBuildRecord` builds its object from named keys (`:157-163`) and the schema is checked on write only (`:116-118`), so existing records still parse and keep their hashes. No committed record, review record or recording changes. No paid launch.

**Rejected**
- R3a keep the prior `built_at` when the rest is equal. It adds a read-and-compare branch to render and the field then means "first build of these bytes".
- R3b drop `build_record_hash` from `reviewFreshness`. The capture manifest embeds the same hash (`satellite-site-capture.ts:601`), and the request fingerprint (`prepare-rendered-review.ts:245`), audit payload (`audit-core.ts:635`) and deploy keys still move with the clock. That is five fixes instead of one. The review record is written by the reviewer model from prose (`rendered-satellite-review.md:53`), so a shape change makes paid recordings stale.
- R3c a second "content hash" beside `buildRecordFileHash`. Two identities for one record, and every consumer must pick.
- R3d skip rendering when inputs are fresh. It changes what a build run does and is a different feature.

**Evidence**
- `btt` record fields and writer: `build-record.ts:59-67,116-125`, `render-sites.ts:507-517`.
- `btt` nine file-hash consumers: `satellite-review-records.ts:1056`, `satellite-site-capture.ts:601`, `prepare-rendered-review.ts:245,292-296`, `audit-core.ts:635,1914-1916`, approve `resolve-gate.ts:125,270-275`, reject `resolve-gate.ts:94`, `deploy-core.ts:455,486,573,724-727`, `run-network.ts:122-135`.
- `btt` no reader of the satellite `built_at` (grep). The acting readers belong to `.build-published.json` (`verification-gates.ts:315-324`).
- `pr` #860: a full rebuild reported dist tree hashes identical to the reviewed ones.

**Pitfalls**
- PF8 dist determinism rests on one observation. Removed by the done-criterion: render one fixture network twice with no frozen time, the record bytes are identical and `reviewFreshness` is `fresh` on every site.
- PF9 `.build-published.json` has its own `built_at` with a real reader. The leaf names the satellite record only.
- PF10 an identical rebuild no longer supersedes a pending deploy (`deploy-core.ts:724-728`) or forces a new snapshot revision (`:455`). That is correct for identical bytes. `republish` stays the path to force a redeploy (`satellite-network/README.md:143`).
- PF11 if a drift check compares the drip fixture to `regenerate-fixture.ts` output, that fixture is regenerated by its pure script (the revision folder name is the file hash). No paid launch. Charting probe: grep for such a check.
- PF12 `frozen_time_iso` stays. Ledger stamps use it (`render-sites.ts:864,925`).

**Leaf:** `build-record-no-clock`. Depends on nothing.

## Summary

| Q | Pick | Leaf | Depends on | Stale recordings | Paid launch |
|---|---|---|---|---|---|
| Q1 | P1 stop writing the stamp, schema tolerates old files | `finalize-no-clock` | none | none | no |
| Q2 | P2 one build check in the comparison and before capture | `one-build-freshness-rule` | none (merge after Q1, Q3) | none, seed helper recomputes | no |
| Q3 | P3 delete `built_at` | `build-record-no-clock` | none | none | no |
