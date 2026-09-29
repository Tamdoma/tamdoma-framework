# Review A — plan-script (check.review)

Base: `409eb0264` (fixture-network head). Reviewed head: `6842cb004`.
Debate: off (`debate: "no"`); no positions/rebuttal artifacts, expected.

## Verified

- Ran: `bun run hooks:parity` (17 pass), `bun run contracts:verify` (ok, pre-existing backlink-portfolio warnings), `bun run hooks:selftest` (1779 pass), `bun run skills:scan` (compliant=83, failures=0), `bun run hooks:typecheck` (clean), `bun test` on all nine new test files (114 pass incl. 50x interleave suites and version-preservation cases), `bun run test:satellite-fixture-network` end to end (17 steps, determinism 350 files / 0 mismatches, CONTRACT/BOUNDARY/NEGATIVE all PASS).
- `satellite-ledger.ts` primitive matches design D8: lock moved verbatim, `LEDGER_VERSION_CHANGED`, schema gate, `link()`-based refuse-overwrite in `createNetworkLedger`. All 8 in-file writers + audit-io, deploy ledger, teardown-core, run-drip-cadence migrated; deploy `withLedgerLock`/`upgradeLedgerForWrite` deleted.
- Schema: 0.3.0/0.4.0 enum + `update_cycles` with the documented `then:{properties:{update_cycles:false}}` exclusion; seven teardown root fields added per report R1 and tested.
- generate-sitemap D4: whole `QuestionRecord` draw, slug/text/parent from the record, `QUESTION_RECORD_FIELD_MISSING` + `QUESTION_GROUP_CLUSTER_MISSING` tested; non-local_qa byte-freeze fixtures present.
- network-plan D3/D12: `affectedSites`-gated config-order loop, `.plan-tmp` staging, one `network-plan` entry, `failed` entry on site halt, `--now` excluded from `input_hash`, `PLAN_DRIFT`/`TITLE_COLLISION`/`UPDATE_SITE_HANDED_OFF` tested, appended pages after drawn.
- schema-mapper D5: `payload[0]` reorder to `top_entity` (verified CollectionPage-leading local_qa clusters), Review/Person ban, null-intake preimage pinned by fixed vectors.
- link-allocator D6: largest-remainder quotas, `sha256(slug|seed)` dilutor counts, qa_client_cta rule, one client link per page, frozen citations only, `INSUFFICIENT_AUTHORITIES` names needed/available, `applyDilutorSwaps` verbatim.
- Fixture D13: schema/link/sitemap/persona recorded outputs deleted, runner drives real `runInit`/`runPlan`, `site_url` taken from ledger planned name in build + deploy preflight.
- CLI: six commands per design block (the plan note documents "seven" as a doc drift; six is authoritative).
- A17 caveat: `bun run framework:verify` fails on 9 biome lint errors in `.claude/hooks/infrastructure/*`; those files and `biome.json` are byte-identical to base `409eb0264` and to `origin/main` `0723ac0a5`. Pre-existing breakage, not this leaf; report disclosed it accurately. The configured blocking checks (`parity`, `contracts`, `selftest`) are green above.

## Findings

### F1 (Fix) — Legacy `per-site-image-bootstrap` can no longer run; design exclusion broken

Design "Excluded here": "Legacy networks keep their per-site phases, phase-input-map.json, the orchestrator wrapper and the per-site CLIs until they finish." The leaf changed `design-bootstrap-image-slots/scripts/load-model.mjs` to require `output_path/06-images/slot-plan.json` (schema-validated, `SLOT_PLAN_SCHEMA_DRIFT`/`SLOT_PLAN_DRIFT`), but nothing on the v1 path produces that file: `phase-input-map.json:26` still lists only persona/schema/tokens for `per-site-image-bootstrap`, `orchestrator-wrapper.ts` `resolveImageBootstrapHandoffInputs` does not generate or deliver it, and the slot planner is reachable only through `arch-plan-satellite-network` route `plan`, which blueprint-route has not wired into v1 (`satellite-network.md` is still the registered blueprint). Reproduce: any network dispatched on the legacy blueprint reaching `per-site-image-bootstrap` halts with an untyped ENOENT on the missing file. The targeted `regenerate-*` subroutines break identically for any site bootstrapped before this change. The plan's "Human docs" claim that legacy wrapper phases "keep working unchanged" is falsified by this input change. No live network is exposed today (control root holds no ledgers), but the preserved contract is concretely broken; a repair needs either a producer for `slot-plan.json` on the legacy path or a scoped record of the contract break.

## Nits

- N1 `init.ts` `NO_UPDATE_TARGET` dropped the design's "On a 0.4.0 network" qualifier: a matching-hash rerun on a finished 0.3.0 ledger now halts instead of no-ops. Reachable only by running this script on a legacy network, which v1 never does — but the check should gate on `_schema_version` per design.
- N2 `init.ts` reads `<control-root>/ledger.json` but creates via `networkLedgerPath(networkId)` (report R5). Divergent roots split-brain silently; a guard or using the control-root path for create would close it.
- N3 `peerState` halts `PLAN_PEER_INPUT_MISSING` when an unaffected peer lacks 01-persona/03-ia/04-content (report R3, invented code). A valid cycle run over a network with one never-planned site is refused at pass 1 — narrow, and the halt is typed and correct in spirit.
- N4 `hashIndex` is now exported from `generate-persona.ts` with no importer in this diff (D5's "no second copy" consumer is not present); harmless one-line export.

## Verdict

`fix` — one Fix (F1), four Nits.

## Re-check after check.fix (repair head `1634953b9`, reviewed over `6842cb004..1634953b9` only)

F1 resolved: `load-model.mjs` `loadSlotPlan()` derives the slot plan in memory via `planImageSlots` when `06-images/slot-plan.json` is absent, keeps schema + drift validation when present, and never writes the file. A byte-parity test (`legacy bootstrap without slot-plan.json is byte-identical`) proves the fallback equals the fed path, so the legacy `per-site-image-bootstrap` contract is restored without resurrecting the old duplicated derivation.

N1 resolved: `NO_UPDATE_TARGET` now requires `ledger._schema_version === '0.4.0'`, with a 0.3.0 no-op test. N2 resolved: `assertControlRoot` halts `INIT_CONTROL_ROOT_MISMATCH` on a divergent `--control-root` in both `init.ts` and `network-plan.ts`. N3/N4 untouched, remain Nits.

Repair extras, all improvements within scope: two-phase plan write (stage + drift-check all affected sites, then rename; a second-site `PLAN_DRIFT` now leaves every final file untouched, tested down to mtimes); `link-plan.json`/`dilutors.json` `site_id` now carries the config site_id while sitemap/schema keep the derived id, per the new test asserting exactly that (fixes the file-identity inconsistency); `verified_at`/`output_hash` now hash staged bytes; seeds write before the ledger so a create-crash self-heals (tested); CLI JSON flags halt `LEDGER_CLI_INVALID_JSON`; `persona.id` doc drift in entity-intake.md corrected.

Verification on `1634953b9`: `bun test` on `arch-plan-satellite-network/test/` + `satellite-ledger-cli.test.ts` + `slot-plan-parity.test.js` → 90 pass, 0 fail; `bun run test:satellite-fixture-network` → all steps PASS, determinism 350 files / 0 mismatches.

New non-blocking notes: `pipeline-contract.test.js` is unwired and not runnable under `node --test` (`.ts` import), and its token-gate case fails on a missing `--canonical-path` requirement — pre-existing harness state, `bun test` runs it (17/18 pass, the token-gate leg is unrelated to this leaf). `orchestrator-wrapper.test.ts` comment still calls slot-plan.json "required" (stale wording only). `runPlan` reuses the `INIT_`-prefixed `INIT_CONTROL_ROOT_MISMATCH` code — typed and tested, slightly mislabeled.

No blocking defect introduced by the repair. Amended verdict: **ready**.

---

## Merge pass (slot A, merge)

Rebased `1634953b9` onto `origin/main` `0723ac0a5` (main gained research-pools bded79384, design-tokens 23b3740c6, session-lease 0723ac0a5 and misc wips since the 409eb0264 base). Resolved head: `a96cd9eaf` (3 commits). Range-diff `409eb0264..1634953b9` → `0723ac0a5..a96cd9eaf`: commit 1 modified (conflict resolution + integration adaptations), commit 2 identical, commit 3 new (merge-integration work).

### Conflict surface

- ~190 artifact conflicts: curated `00-network/pools/*` deleted upstream (accepted), recorded site artifacts kept then regenerated.
- 5 semantic conflicts: `run-fixture-network.ts`, `negative-suite.ts`, `phase-lib.ts`, `README.md`, `package.json` — merged both sides (network-init/network-plan steps kept between provider-discovery→pool-build and design-system; token generator step kept; union of new test scripts).

### Integration adaptations (required for a green merged state)

- `network-plan.ts`: `EffectiveSite` gains `region` resolved via `siteRegion(site, config.geography.region)` — main's schema 0.5.0 declares per-site `region` (site-3/4 are NM).
- `satellite-ledger.ts`: `SatelliteNetworkConfig.sites[]` gains `region?: string` to match the schema.
- `build-pools.ts` (`arch-discover-providers`): `planSites` seeds `siteSeed(configHash, site_id)` and uses persona geography `'city, region'` — the fixture's pools provision must match what network-plan draws (old `network_id:site_id` seeding diverged).
- `pool-observations.json`: extended slug pools for the archetypes the plan seeds draw (pragmatic/local_expert/luxury/master_practitioner), `qa_topics` capped at 6, `qa_questions` restricted to those groups (every drawn question finds its topic_cluster parent), citations grown to 200 (dilutor need 46/site), name_topics +2.
- Recorded `04-content`/`07-build` artifacts regenerated via `record-model-artifacts.ts` against merged plan output; site-3 `site.css` gained a dark-scheme block (`theme_mode: both` from generated tokens); `writeToolEvidence` emits per-scheme contrast pages.

### Evidence

- `test:satellite-fixture-network`: PASS — 275 files, 0 mismatches; contract/boundary/negative/pools phases all pass.
- `hooks:parity` 17/17, `contracts:verify` ok, `hooks:selftest` 1876/1876, `hooks:typecheck` clean, `skills:scan` 83 compliant, `test:satellite-tokens` PASS, ledger suites (write-paths/instructions/concurrency/schema/cli/core/update-cycle) PASS.
- `framework:verify:core`: lint leg fails on 9 pre-existing biome errors in `.claude/hooks/infrastructure/*` (byte-identical on `origin/main`; the 10th reported on head is the same diagnostics surfacing under biome's diagnostic cap — verified identical rule/file set on both heads). Not a leaf regression.
- Push: `plan-script -> main` fast-forward `0723ac0a5..a96cd9eaf`.
