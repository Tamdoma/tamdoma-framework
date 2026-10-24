# Seat B: update-plan-seed blind notes

BT = better-than-training, inspected code or cited decision. Evidence date 2026-10-24, current HEAD `3eb24abf6be57abce434494d3394d8e3d02e0ece`. Read only Question/Carries of this fork and the permitted binding-seed Taken/rebuttal context. Five-part note definition retained from the earlier exchange. No product changes or tests run.

## Q1: update seed and hash refusal

### 1. Pick, reason and cost

**D1: update runs use the historical ledger `config_hash` for all seed-derived calculations and stop requiring equality with the current complete config hash. Initial planning and `runInit` retain their refusals.** The same historical seed must reach preview draws, affected-site schema generation and peer placement seeds. Keep the live config in `inputHash`: changing operational input should invalidate plan caching without changing site identity. Historical seed and current input fingerprint serve different purposes.

Cost: a narrow branch at the existing update-run distinction and propagation of one chosen seed source, plus the Q2 identity boundary and deterministic integration cases. Do not change `siteSeed`'s algorithm, rewrite the recorded hash, or introduce a second persisted hash. Preserve the existing definition of update mode based on cycle history, including when the last cycle is closed, rather than quietly switching to “some site currently open”.

A plan failure can still leave the already-created cycle open. D1 removes the false config-hash failure for legal edits, but cannot promise that pools, identity or IO never fail. Keep a refused cycle resumable. Prove correcting the input and rerunning planning for that same cycle succeeds without another cadence run. Do not automatically discard useful pending ideas on every error.

### 2. Rejected options and future failures

- **O1: keep the update full-hash refusal.** Leaves the original defect in the next stage, after cadence has already opened a cycle. Subsequent cadence calls refuse `UPDATE_CYCLE_OPEN`.
- **O2: remove refusal but retain live seed.** Changes persona/contact/page draws after harmless edits, causes drift or replaces bindings with a different seed generation, and makes Q1's accepted audit seed disagree with the plan.
- **O3: update ledger hash to the current hash.** Destroys historical seed provenance for every unchanged site and violates the no-rebind scope.
- **R1 for D1:** updating only the schema seed while preview or peer placement still uses live hash yields inconsistent plans. Use one selected historical seed value throughout update planning, preserving current config fingerprinting separately.

### 3. Evidence and consumers

All BT:

- `arch-plan-satellite-network/scripts/network-plan.ts::runPlan` currently hashes current config, refuses mismatch before `affectedSites`, and passes that hash to `planSites`. Its input fingerprint includes current config, pools, citations, providers and effective ideas.
- `network-plan.ts::planSites` passes the hash to `previewSiteDraws`, uses returned seeds for affected sites and `siteSeed(configHash, siteId)` for peer placements. `renderSiteSchema` consumes those seeds for binding.
- `_shared/scripts/site-draws.ts::previewSiteDraws` computes persona, contact, sitemap and dilutor draws from `siteSeed(args.config_hash, siteId)` and live effective inputs. Both planner and read-only preview must agree about the supplied historical seed.
- `lib/update-cycle.ts::affectedSites` selects only last-cycle open sites after any cycle exists. `openUpdateCycle` refuses while the last cycle has open sites. These consumers explain why a fresh cadence run is not the recovery path.

### 4. Pitfalls, removal and done-criteria

- **DC1:** create a genuine baseline plan, calibrate thresholds/change a legal cadence setting, open a cycle through cadence, and run update planning successfully. Verify historical ledger hash unchanged, deployed persona preserved, preview/real plan seed agreement, and final audit binding agreement.
- **DC2:** retain the initial-plan and init mismatch negatives. Missing/invalid historical seed refuses explicitly, without a live fallback.
- **DC3:** after all cycle sites close, planner has no affected sites and does not accidentally treat that historical ledger as an initial plan or redraw every site.
- **DC4:** induce a repairable plan refusal after a cycle opens, correct only its cause, and resume the same cycle through the real update-plan entry point. Preserve suggestions, cycle ID and baseline. Retain an explicit failure log rather than manufacturing success.
- **R2:** `admin-satellite-discard/scripts/discard-update.ts::updateRunInProgress` refuses discard below the human gate. `discardUpdate` also requires a deployed baseline and snapshot. “Use existing discard” is therefore not a complete recovery argument for a halted plan, especially `baseline: none`. Prove repair-and-resume instead. If “no stuck cycle” means no open entry may remain after any failure, that stronger requirement needs a separate cancellation contract, not a catch-all call to discard.

### 5. Missing questions

**Q4:** Does the real update entry path invoke `runInit` before planning? Its hash refusal occurs before its later existing-ledger handling. Since rebind for init is off route, prove the supported update entry bypasses that refusal instead of demonstrating only a direct `runPlan` call that operators cannot reach.

**Q5:** Which non-planner callers supply `previewSiteDraws`'s hash? Any production preview/pool-check path for an existing update must use the same historical seed. Confirm these consumers before declaring preview parity fixed.

## Q2: preserve the original identity boundary

### 1. Pick, reason and cost

**D2: compare the existing identity binding against live effective identity inputs and the preserved persona before update draws or writes. Use the existing kept-persona scan as the place to obtain authoritative deployed persona evidence, not as the complete identity test.** Reuse `identityBindingHash` and the same effective geography rule as the audit. Compare against a recorded pre-update schema binding, preferably the validated deployed snapshot for a deployed site, before replacing that schema.

Cost: a focused comparison with already required recorded artifacts. Reuse the calculation rather than defining a list of forbidden config keys or another hash format. For an existing planned site without a deployed snapshot, identify its existing schema/persona as the pre-update baseline before writing anything. If required identity evidence is missing, refuse explicitly. Do not silently skip the boundary or fabricate a baseline from the newly generated schema.

An identity refusal leaves the cycle open. It is recoverable by restoring the supported identity inputs and retrying that same cycle. The Q1 DC4 test must demonstrate this while the workflow is still below the human gate. No automatic closure, schema rebind or ledger edits are needed to recover from an accidental config change.

### 2. Rejected options and future failures

- **O4: kept-persona path alone.** Preserves a deployed persona and checks a business-name override, but does not compare entity intake or effective city/region with the old binding. It cannot establish identity continuity for all named inputs.
- **O5: accept identity edits on open sites.** Makes this a rebind feature and allows the later audit to validate a newly rewritten identity. That contradicts the destination's refusal of real identity edits.
- **O6: rely on existing `checkDrift` alone.** It catches many actual page changes, so keep using it for that purpose. Its schema branch compares `pages` entries and then continues, skipping top-level `_identity_binding_hash`. Missing snapshot files are also skipped. It is not a complete substitute for the existing identity invariant.
- **R3 for D2:** checking a mutable working schema after overwriting it proves only self-consistency. Compare all required identities before the first persona temp, idea mutation or artifact replacement, using the pre-update recorded evidence.

### 3. Evidence and consumers

All BT:

- `network-plan.ts::planSites` already scans kept personas before preview and raises `PLAN_KEPT_OVERRIDE_MISMATCH` for a business-name override mismatch. Its current scan has no city/region/intake comparison. Later it stages regenerated schema from effective live site intake/geography and the selected persona.
- `schema-mapper.ts::identityBindingHash` includes canonical intake, persona ID, geography and seed. `audit-core.ts::identityBindingFor` re-derives that relation against whichever schema is present when audit runs. Once planning replaces both sides consistently, audit cannot discover that the earlier identity was different.
- `network-plan.ts::checkDrift` checks existing schema page entries but does not compare the schema root hash. It also permits missing snapshot files. It remains valuable for unchanged deployed page content, links and slots, with no reason to add another duplicate drift system.
- `site-draws.ts::previewSiteDraws` mirrors kept-persona override validation. Put identity refusal in the existing shared pre-write calculation where practical, so preview and planner do not disagree or duplicate the complete rule.

### 4. Pitfalls, removal and done-criteria

- **DC5:** separate city, per-site region, intake and persona-identity mutations must refuse update planning before schema replacement or idea outcomes change. Test a later affected site too, proving the preflight scans the whole affected set before writes for the first site.
- **DC6:** calibration/cadence-only edits pass the same comparison. A kept persona remains byte-identical. Scope persona validation to the persona actually consumed: a working persona replaced by the validated kept snapshot does not constitute an output identity change. A modified authoritative snapshot must still fail its existing snapshot validation.
- **DC7:** after identity refusal, restore the input and retry the same open cycle successfully. Do not require a second cadence apply or an unavailable below-gate discard. Failure bookkeeping may be appended, but cycle suggestions, baseline and final site artifacts must remain intact.
- **DC8:** cover a supported existing planned site without a snapshot and a missing required identity record explicitly. A `baseline: none` cycle must not turn an existing identity into an unguarded redraw. New identities with no prior planned artifacts are a separate contract, not an implicit fallback.

### 5. Missing question

**Q6:** Is the refusal required only for affected sites being replanned, or for changed peer identity too? `affectedSites` excludes peers, and they retain old artifacts. A later network audit can reject peer drift, but that would still halt the cycle later. State the boundary explicitly rather than claiming an affected-only scan detects every network identity edit.

## Q3: resolve remaining calibration markers in memory

### 1. Pick, reason and cost

**D3: off route.** After historical-seed fixes, explicit calibration edits no longer change identity. Keep the existing threshold requirements. Resolving the remaining markers would change which uncalibrated networks pass quality gates, a separate product decision. Cost is zero added implementation and no new calibration behavior to prove.

### 2. Rejected options and future failures

- **O7: resolve every marker to schema defaults.** Removes the need for some edits but weakens the calibration contract and can make “passes” depend on defaults never established for that network.
- **O8: rewrite defaults into config/ledger.** Adds normalization/migration behavior, conflicts with operator 4a, and changes historical seed provenance if recorded hashes are updated too.
- **R4 for D3:** fixing hash provenance alone must not be presented as removing calibration obligations. The expected operator step remains editing the required live settings and rerunning.

### 3. Evidence and consumers

BT, `test-audit-satellite-network/scripts/audit-core.ts::resolvePreflight` excludes only overlap from `requiredThresholdFields` marker refusal, calls `resolveOverlapThreshold`, and otherwise halts `THRESHOLDS_NOT_CALIBRATED`. The live audit config consumers still require actual usable threshold values. The carried operator 4a decision permits load-time validation, not a migration walk.

### 4. Pitfalls, removal and done-criteria

- **DC9:** pending required non-overlap markers still halt `THRESHOLDS_NOT_CALIBRATED`. Valid calibrated values pass that preflight and no longer cause an identity or update-plan hash failure. Existing overlap resolution behavior stays intact.
- Use existing deterministic fixtures. No fresh model recording, external API, key, deployment or human-only action is needed to prove these engine changes. Operators still supply real calibration values.

### 5. Missing question

**Q7:** Is there evidence the other calibration requirements themselves are wrong? None in this permitted context establishes that. If so, chart their actual quality impact separately rather than treating the whole-config hash defect as permission to remove them.
