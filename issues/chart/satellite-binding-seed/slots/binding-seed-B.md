# Seat B: binding-seed blind notes

Evidence date: 2026-10-24. BT = better-than-training, inspected repository source or supplied lock text. No peer notes or fork Findings read. No product files changed or proof runs performed. Product paths below start under `.claude/skills/` unless otherwise stated.

## Q1: historical seed for audit identity

### 1. Pick, reason and cost

**D1: use plan-time ledger `config_hash` for `siteSeed`, keeping effective identity inputs live.** This reconstructs the seed that actually produced the existing schema. It permits calibration edits without changing identity, while city/region, persona and intake edits still change the expected binding. Do not redefine or rewrite ledger `config_hash` and do not hash a new identity-only projection.

Cost: a small audit data-source change and meaningful fixture updates. Existing `auditContract` already requires a present supported ledger on the per-site preflight path. Reuse that path resolution and guarantees. Validate the historical hash once where read if its presence/type is not already guaranteed, with no live-hash fallback. Do not run a ledger migration.

### 2. Rejected options and later breakage

- **O1: live config hash.** Rejected because the audit itself demands changing pending thresholds, then treats that required edit as an identity failure. It makes harmless sampling/calibration changes invalidate every site's schema.
- **O2: identity-fields-only hash.** Rejected because existing sites were seeded from the complete historical config hash. Even a correct new projection cannot reconstruct those seeds. Introducing it requires compatibility logic or regeneration of persona, sitemap and schema artifacts, violating the small repair and inviting mixed seed generations.
- **R1 for the pick:** treating the historical hash as proof that live identity is unchanged would bypass real identity checks. Keep `identityBindingHash` over live effective geography, live entity intake and current persona ID. A changed ledger seed must still disagree with existing schema bindings.

### 3. Evidence, tier, source and consumers

All BT, inspected 2026-10-24:

- `test-audit-satellite-network/scripts/audit-core.ts::identityBindingFor` hashes the live config, then calls `identityBindingHash(..., siteSeed(configHash, siteId))` and compares the schema's recorded binding. `checkSchemaValidity` consumes that expected binding for schema checks. `resolvePreflight` rejects uncalibrated thresholds, so post-plan edits are an actual workflow requirement. `auditContract` already checks ledger path, existence and renderer contract.
- `arch-plan-satellite-network/scripts/network-plan.ts::runPlan` checks the live hash against the ledger before planning. `planSites` supplies the plan hash to draws and schema generation. `init.ts::runInit` records the original complete-config hash; `siteSeed` derives the per-site seed from that historical input.
- `_shared/scripts/site-draws.ts::previewSiteDraws` uses `siteSeed(args.config_hash, siteId)` to coordinate persona, contact, sitemap and dilutor draws. Changing global hash semantics could change all those outputs, not just audit acceptance.
- `test-audit-satellite-network/test/run-fixtures.ts` fixture construction currently derives bindings from live config hashes. Its effective-site geography case and existing identity mismatch case need to retain independent expected results after fixtures begin carrying a real historical ledger hash.
- Cited lock `issues/closed/satellite-config-evolution/legacy-config-compat/design.md`, “Binding decisions, verbatim”: operator 4a forbids a migration walk. The previously rejected hash-excluding-drip approach would rehash live networks. D1 does neither.

### 4. Pitfalls, removal and done-criteria

- **DC1:** build a valid original fixture with a recorded planning hash, change calibration/sample settings only, and run the real schema-validity audit consumer successfully. Establish that original hash before the edit, rather than writing a new expected hash after the edit.
- **DC2:** from the same valid baseline, separately change effective target city/override, region, persona ID and entity intake. Each must still halt identity mismatch. Include changing the ledger seed against unchanged schema as another negative.
- **DC3:** missing/malformed historical hash fails explicitly through the existing audit input boundary, with site/ledger context. Existing missing-ledger and unsupported-contract refusals remain. Do not duplicate upstream ledger checks in every helper.
- **DC4:** audit changes no config, ledger, content, photos or schema bytes. Existing init/plan mismatch refusals remain unchanged for Q1. This proves a read-time repair rather than hidden rebind.

Use existing deterministic fixture machinery. No model key, paid recording or external operation is inherently required by D1.

### 5. Missing practitioner question

**Q3:** Is ledger `config_hash` guaranteed immutable across all supported ledger operations while those site artifacts remain in place? The fix requires historical provenance, not merely a field with the right name. Existing init/plan refusal supports that invariant. Preserve it rather than updating the ledger hash to make edits pass.

## Q2: cadence's historical/live config refusal

### 1. Pick, reason and cost

**D2: compare the existing site identity binding, not equality of the complete live config with the historical planning hash. Retain proposal binding to the complete live config.** These checks protect different facts: site identity has not drifted, and the proposal was written for today's operational settings.

Delete the historical/live equality assertion on cycle ledgers, but do not claim `PROPOSAL_BINDING_MISMATCH` alone proves identity continuity. Reuse Q1's identity re-derivation rule for sites that cadence would actually process for work, before output/commit. A narrowly extracted shared binding calculation/check avoids a second identity definition. Do not call the whole audit with Lighthouse/ExifTool preflight from cadence. Do not add a new stored hash, identity projection or migration.

Cost exceeds deleting one assertion: shared access to the existing identity evidence, a clearly defined processed-site contract and deterministic cadence tests. That cost is justified by INTAKE's explicit requirement that cadence itself still halt on a real identity change. If the intended requirement instead permits cadence to open a cycle and defer identity refusal to a later audit, the cheaper deletion-only option becomes sufficient, but that is a different acceptance contract.

### 2. Rejected options and later breakage

- **O3: keep the current full-hash halt.** Rejected for this destination because the calibrated network still cannot run cadence after Q1. It preserves an old autopilot decision while failing the newly stated outcome.
- **O4: drop the halt and rely only on proposal binding.** Rejected under the stated scope. A newly generated proposal legitimately binds to a config whose city or entity intake was changed, and can still match the old persona ID. The proposal checks freshness, not historical identity. Later callers could mistake cadence acceptance for identity validation.
- **O5: compare a newly stored narrowed config hash or permit only an allowlist of edited keys.** Rejected because there is no historical projection to compare without migration. An allowlist accumulates policy for every future operational field. Existing schema identity binding already expresses the supported identity relationship.
- **R2 for the pick:** applying renderer-era schema requirements to frozen 0.3.0 or skipped/typed-empty sites could create new refusals unrelated to useful work. Preserve frozen apply refusal and existing read behavior. Define required evidence for eligible full sites explicitly, rather than inventing a missing-schema fallback.

### 3. Evidence, tier, source and consumers

All BT, inspected 2026-10-24:

- `write-satellite-publish-cadence/scripts/run-drip-cadence.ts::main` rejects open cycles, then compares cycle-ledger `config_hash` to `configHashOf(config)`. It subsequently requires proposal config hash and ledger timestamp equality, matches persona IDs/versions, validates site ideas and checks update baselines. It does not compare target city, geography or entity intake with recorded schema identity. The present whole-config assertion incidentally catches those edits as well as harmless ones.
- `proposal-context.ts::main` publishes `configHashOf(config)` from today's config and today's ledger timestamp. `proposal-inputs.ts::configHashOf` hashes the complete passed config. A fresh producer can therefore satisfy proposal binding after an identity edit. Keep these hashes live and complete.
- `run-drip-cadence.ts::main` uses current cadence limits, recency and ban policy when validating proposals. Those consumers need live operational settings, not the historical planning config. The existing proposal/ledger timestamp, open-cycle, baseline and ban checks already protect their own failure classes and should remain.
- The carried “config changes respect the config_hash refusal” is explicitly A's 2026-10-18 autopilot pick, not operator 4a. D2 revises that pick openly. Operator 4a remains satisfied because no files are migrated or normalized and no historical hash is rewritten.

### 4. Pitfalls, removal and done-criteria

- **DC5:** start from a cycle-capable fixture with no open cycle and valid site identity, change only calibrated thresholds/sample settings or legal cadence settings, regenerate a proposal bound to the live config, and prove dry-run and apply succeed under existing cadence prerequisites. Preserve historical ledger `config_hash` and original site identity artifacts byte-for-byte.
- **DC6:** retain the old proposal after that config edit. Both dry-run and apply must fail `PROPOSAL_BINDING_MISMATCH` before output writes. A stale ledger timestamp remains rejected too.
- **DC7:** bind a fresh proposal to a config with a real effective city/region/intake change, or alter the site persona against schema identity. Cadence itself must refuse before opening a cycle, writing history or emitting a successful result. This distinguishes D2 from deletion-only O4.
- **DC8:** existing open-cycle, frozen-ledger apply, baseline, site-set, persona-match, ban and recency refusals remain. Exercise both sides of each changed rule, rather than adding blanket checks for rules already enforced.
- **R3: accepted cadence is not yet a working update pipeline.** `network-plan.ts::runPlan` and `init.ts::runInit` still reject config drift, and `previewSiteDraws` depends on the agreed planning hash. Do not remove those guards silently. A full cadence-to-replan success claim needs a separate explicit decision about reusing historical seeds with live planning inputs. Keep the current destination's proof honest if it only establishes cadence acceptance.

Q1's shared identity rule is a real prerequisite for D2's shared consumer behavior, not merely file overlap. Script-only tests need no paid model run. A test of a genuinely regenerated model proposal would need a covering grant, but hand-written proposal negatives and existing deterministic producer-output fixtures can prove these engine checks.

### 5. Missing practitioner questions

**Q4:** Does “still halt on a real identity change” bind cadence itself, or only the later build audit? INTAKE currently says both, so D2 follows that stronger requirement.

**Q5:** Is opening a cadence cycle after calibration useful while `runPlan` still refuses that same live config? If the desired outcome includes completing that update cycle, Q1/Q2 do not settle the planning-consumer contract and this chart needs that explicit additional fork before a complete leaf can be promised.
