# Plan: update-cycle-seed

Synthesis (debate off). Sources: `brief.md`, `design.md`, fork `update-plan-seed.md` (Taken), leaf review (`leaf-review-B.md`, `update-plan-seed-rebuttal-C.md`), live code in this worktree.

## Decisions (design applied to live surfaces)

D1. Seed rule. One exported helper `drawSeedHash(ledger: NetworkLedger | null, liveConfigHash: string): string` in `.claude/skills/_shared/scripts/site-draws.ts` (the module that already owns `siteSeed` use and the `update_cycles` cast pattern): `null` ledger → `liveConfigHash`; ledger present → require `typeof ledger.config_hash === 'string'`, else `throw new Error('HALT: LEDGER_CONFIG_HASH_INVALID: ' + ledgerPath + ': config_hash')` (path arg passed in); return `ledger.config_hash`. No live fallback whenever a ledger exists; a no-cycle ledger with a bad hash still yields the ledger halt because the `CONFIG_HASH_MISMATCH` guard runs first in init/plan. `siteSeed` and `identityBindingHash` unchanged.

D2. `runPlan` (`network-plan.ts` ~526): `const cycles = (ledger.update_cycles as UpdateCycle[] | undefined) ?? []; const updateRun = cycles.length > 0; if (!updateRun && recordedHash !== configHash) halt CONFIG_HASH_MISMATCH (unchanged message); if (updateRun && typeof ledger.config_hash !== 'string') halt LEDGER_CONFIG_HASH_INVALID naming ledgerPath + 'config_hash'`. Then `const seedHash = drawSeedHash(ledger, configHash)` passed to `planSites` as the `configHash` arg slot (its only uses are the preview `config_hash` at ~765 and the peer `siteSeed(configHash, siteId)` at ~946; per-site schema `seedHex` already comes from the preview `state.seed`). Phase-log `input_hash` keeps hashing live config bytes.

D3. `init.ts` existing-ledger branch (~140): drift halt only when `(ledger.update_cycles as InitUpdateCycle[] | null | undefined) ?? []` has length 0; when it has length > 0 and `config_hash` is not a string, throw `HALT: LEDGER_CONFIG_HASH_INVALID: <ledgerPath>: config_hash`. `NO_UPDATE_TARGET` gate unchanged. New code path on a cycled ledger is: valid hash → fall through to the existing open/all-terminal checks (zero writes or NO_UPDATE_TARGET).

D4. Identity preflight in `planSites`, placed after the kept-persona scan (~731) and before the pass-1 pool asserts (~743) — earlier than the first mutation (`drawPersona` temp write, `applyIdeaDecisions`, staged file). Skip when `!updateRun`. For each `siteId` of `affected` in order:
- `const current = await currentSnapshot(networkId, siteId)`; `recordRoot = current?.tree_root ?? siteRoot(cli.artifactRoot, siteId)`.
- `personaPath = join(recordRoot, '01-persona', 'persona.json')`; `recordedPersonaId` = `existsSync && loadPersona(...).persona_id` (load errors treated as missing → null; `ArtifactLoadStop` only, other errors propagate).
- `usedPersonaId = keptPersonas.get(siteId)?.doc.persona_id ?? preview.sites.find(s => s.site_id === siteId)?.persona_cell?.persona_id`. If `recordedPersonaId === null || recordedPersonaId !== usedPersonaId` → `halt('PLAN_UPDATE_INPUT_REFUSED', siteId + ': persona: recorded ' + (recordedPersonaId ?? '<missing>') + ' != ' + usedPersonaId)`.
- `schemaPath = join(recordRoot, '02-schema', 'schema.json')`; parse JSON if it exists, else null. `recordedBinding` = parsed `._identity_binding_hash` when a string. `const derived = identityBindingHash(effectiveSite(config, siteId).entity_intake, usedPersonaId, effectiveSiteGeography(config, siteId), siteSeed(seedHash, siteId))`. If `recordedBinding !== derived` → `halt('PLAN_UPDATE_INPUT_REFUSED', siteId + ': binding')`.
- `const ledgerDomain = ledger.sites.find(s => s.site_id === siteId)?.domain?.name`; when a string, compare `canonicalHostname(effectiveSiteDomain(config, siteId).preferred_name)` to `canonicalHostname(ledgerDomain)`; mismatch (incl. either null) → `halt('PLAN_UPDATE_INPUT_REFUSED', siteId + ': domain: ' + preferred + ' != ' + ledgerDomain)`.
New imports in `network-plan.ts`: `identityBindingHash` (schema-mapper), `canonicalHostname` (alongside existing `effectiveSiteDomain` import), `effectiveSiteGeography` already imported via `pool-paths` line 28, `currentSnapshot` already imported.
Design-note conflict for review: the design's "legitimate" list names `site_type` on undeployed sites, but `site_type` feeds the persona cell, so a `site_type` change on a never-deployed affected site halts class `persona` under this rule. The core rule (refuse what changes identity) is implemented; the list item is overridden by it.

D5. `run-drip-cadence.ts` `main` (~430): delete the `isCycleLedger` `CONFIG_HASH_MISMATCH` block only. `PROPOSAL_BINDING_MISMATCH`, `NETWORK_ID_MISMATCH`, `UPDATE_CYCLE_OPEN`, `DRIP_APPLY_FROZEN_LEDGER`, baseline checks unchanged.

D6. Research previews: `build-pools.ts` `planSites` gains a `seedHash` param (or module-level resolution) so `previewSiteDraws` and `siteSeed` calls inside use `drawSeedHash(ledger, configHash(args.configRaw))` (~278-282, 833); `parityGate` (~817) and `main` resolve it the same way; eligibility `fitInput` binding keeps the live hash. `dilutor-fit.ts` `boundFitInput` (~112) passes `drawSeedHash(ledger, configHash(configRaw))`; `fitInput`'s `config_sha256` binding stays live. `topic-facts.ts` needs no change (it goes through `boundFitInput` at ~290). No-ledger case keeps the live seed.

D7. Docs: `arch-plan-satellite-network/SKILL.md` init paragraph (~68) and `network-plan` paragraph (~80): scope `CONFIG_HASH_MISMATCH` to ledgers with no update cycle, add the seed rule and `PLAN_UPDATE_INPUT_REFUSED` classes. `seo/satellite-network/runbook.md` ~13 `client_target_url` parenthetical: the bound-network failure becomes `PLAN_DRIFT` on deployed sites / `PLAN_UPDATE_INPUT_REFUSED` on identity-domain changes; `CONFIG_HASH_MISMATCH` only before any cycle. `run-fixture.ts` `patchConfig` comment and `run-real-inputs.ts` `refreshConfigHash` comment: the ledger-hash refresh is for fixture parity, not an engine requirement.

Open limitation (preserved): `drawSeedHash` halts `LEDGER_CONFIG_HASH_INVALID` inside previews for a ledger that is present but has a non-string `config_hash`; `dilutor-fit` surfaces it as exit 1, `build-pools` as a thrown error. Criterion 5 requires this.

Dependency note (D6 open question resolved): `dilutor-fit` is on the update path — `arch-discover-providers/SKILL.md` step 7 runs it after pools on every invocation, and `build-pools --check` exit 4 resumes there. Criterion 1 covers it via `boundFitInput`'s preview seed.

## Read-first

- `issues/chart/satellite-binding-seed/forks/update-plan-seed.md`, `binding-seed.md`
- `issues/open/satellite-binding-seed/update-cycle-seed/{brief,design}.md`
- `.claude/skills/arch-plan-satellite-network/scripts/{init,network-plan,schema-mapper}.ts`
- `.claude/skills/_shared/scripts/site-draws.ts`
- `.claude/skills/arch-discover-providers/scripts/{build-pools,dilutor-fit,topic-facts}.ts`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
- `.claude/workspaces/seo/satellite-network/lib/{update-cycle,deployed-snapshot,pool-paths}.ts`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`canonicalHostname`, `effectiveSiteDomain`)

## Checklist (product/doc work, waves ≤3)

- W1-U1 `init.ts`: D3. (`arch-plan-satellite-network`)
- W1-U2 `run-drip-cadence.ts`: D5. (`write-satellite-publish-cadence`)
- W2-U3 `site-draws.ts` `drawSeedHash` + `network-plan.ts` D2+D4 + `arch-plan-satellite-network/SKILL.md`, runbook.md D7. Depends on nothing; owns the helper others import.
- W2-U4 `build-pools.ts` + `dilutor-fit.ts` D6. Depends on U3 (`drawSeedHash`).

## Criterion proofs

### C1 (red → green): update path accepts calibration/drip_cadence drift

`network-plan.test.ts` new test `an update run with calibration and drip_cadence drift replans from the ledger seed`:

```
setupNetwork(twoCityConfig); runPlan(NOW)
const pristine = artifactBytes()
publishAll(config, 'rev'); pushCycle('cycle-1', both sites open, ideas [])
readLedger().config_hash as recordedHash
runPlan(NOW_RERUN) unedited → artifacts equal pristine          (C3 arm)
const unedited = artifactBytes()
read labeled config; config.strategy.audit_evidence_ttl_days = 30;
  config.drip_cadence.internal_link_count_per_quarter = [5, 9]; writeJson(configPath, config)
runInit(configPath, controlRoot, artifactRoot, NOW_RERUN)        (C1: init zero writes — assert ledger bytes unchanged)
runPlan(configPath, controlRoot, artifactRoot, NOW_RERUN)        (must not throw)
artifacts equal unedited; site-1 persona bytes equal pre-cycle;
site-1 `02-schema/schema.json` `_identity_binding_hash` unchanged;
readLedger().config_hash === recordedHash byte-identical
```

Red on base: `runInit`/`runPlan` throw `CONFIG_HASH_MISMATCH` on the drifted config.
Proof: `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (minutes; serial suite).

`pool-parity.test.ts` new test `an update --check after a non-identity edit still sizes pools from the ledger seed`: stage, buildPools, runInit, writeAllEligible, runPlan, publishSnapshot ×4, openUpdateCycle(site-1 open). The fixture ships every archetype's slug pool with headroom, so a live-seeded redraw cannot fail on its own; the test therefore starves every `pools/slug-pools/<kind>/<archetype>.json` whose archetype no site drew under the ledger seed (slugs emptied, file kept schema-valid). It then probes `audit_evidence_ttl_days` until site-1's `brand_archetype` flips under the live hash, writes that config and asserts `checkPools()` exit 0. Red on base: the live-seeded needs demand the starved file → `FROZEN_POOLS_INVALID`. Signal guard: the recorded flip proves the live and ledger seeds disagree on site-1's draw. Boundary: real `build-pools --check`.
Proof: `bun test .claude/skills/arch-discover-providers/test/pool-parity.test.ts`.

`dilutor-fit.test.ts` new test `boundFitInput seeds the update preview from the ledger config_hash`: write `join(controlRoot, 'ledger.json')` = `{ _schema_version:'0.4.0', network_id, config_hash: sha256(stableJsonForHash({...config, marker:'update-cycle-seed'})), sites: config.sites.map(s => ({site_id, current_state:'building'})), update_cycles:[{cycle_id:'c', opened_at:NOW, sites: all 4 {site_id, suggestions_sha256:'a'*64, baseline_revision:'b'*64, baseline_dist_tree_hash:'c'*64, ideas:[], state:'open'}, gate_intent:null}] }`; call `boundFitInput(configPath, net00, ledgerPath)`; assert `bound.preview.sites` all `status 'certified'` and `seed === siteSeed(staleHash, site_id)`; rm ledger. Imports add: `boundFitInput` from `../scripts/dilutor-fit`, `siteSeed` from `../../arch-plan-satellite-network/scripts/init`, `sha256` (extend hash-canonical import).
Proof: `bun test .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`.

### C2 (red → green): cadence runs on edited drip_cadence with a stale ledger hash

`run-fixture.ts` new block (after the CAP_OVERFLOW block ~318): `regenerate()`; snapshot `readJson(ledgerPath).config_hash` as `recordedHashBefore`; edit `drip_cadence` directly (`internal_link_count_per_quarter = [0,0]` + `refresh_cap_per_page_days = 7`) without touching the ledger; `writeProposal(readProposal())` binds the edited config. `runExpectFailure(engineArgs(), 'PROPOSAL_BINDING_MISMATCH')` fires first — then re-write the proposal and `runExpectFailure(engineArgs(), 'CAP_OVERFLOW')` proves the edited value drove the run (site-1 has internal_links ideas); restore the recorded config bytes, `writeProposal(readProposal())`, `runEngine(['--apply','--force'])` commits; assert `update_cycles.length === 1` and `readJson(ledgerPath).config_hash === recordedHashBefore`.
Red on base: the first refusal is `CONFIG_HASH_MISMATCH`, not `PROPOSAL_BINDING_MISMATCH`.
Proof: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (minutes).

`run-real-inputs.ts` edit (~545-554): the `wrongConsumer` stale `config_hash` block now expects a passing `--dry-run` (the `0.4.0` ledger's cycle history makes the assert inert); keep `assertTreeUnchanged` and the hash restore.
Proof: `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` (minutes; real-inputs replay).

### C3 (kept): unedited update rerun is identical

Covered by the unedited `runPlan(NOW_RERUN)` arm in the C1 network-plan test plus the existing byte-identity rerun asserts at `network-plan.test.ts` ~771-777 and init no-op tests.
Proof: same `network-plan.test.ts` command.

### C4 (kept, plus new arms): pre-cycle drift still halts; closed-cycle drift reaches NO_UPDATE_TARGET

- Existing `network-plan.test.ts` 'the plan refuses a config that drifted after init' (~686, `CONFIG_HASH_MISMATCH` on a cycle-less ledger) and `init.test.ts` drift test (~284) stay green unchanged.
- `init.test.ts` new test `a drifted all-terminal ledger with a closed last cycle still halts NO_UPDATE_TARGET`: `writeExistingLedger([ledgerSite('site-1','live'), ledgerSite('site-2','live')], [closedCycle(['site-1'])])`; mutated config via `haltMessage(writeConfig(mutated))`; assert message `NO_UPDATE_TARGET`. Red on base: `CONFIG_HASH_MISMATCH` fires first.
- `init.test.ts` new test `an open-cycle ledger drifted since planning is a zero-write init no-op`: same ledger with `openCycle`; mutated config; `runInit` returns; ledger bytes equal before. Red on base: `CONFIG_HASH_MISMATCH`.
- `network-plan.test.ts` new test `a drifted ledger whose last cycle is closed writes only its phase entry`: setup + plan + publishAll + `pushCycle` with `state:'deployed'` for both sites (closed last cycle); then drift the config; `runPlan(NOW_RERUN)` succeeds; `phase_log` grows by exactly one `completed` entry and `artifactBytes()` unchanged. Red on base: `CONFIG_HASH_MISMATCH`.
Proofs: the two `bun test` commands above.

### C5 (red → green): missing/non-string ledger config_hash halts naming the field

`network-plan.test.ts` new test `an update run with a missing or non-string ledger config_hash halts naming the field`: setup + plan + publishAll + pushCycle(open); for `missing` and `42`: write ledger variant, `planError(configPath, NOW_RERUN)` message includes `LEDGER_CONFIG_HASH_INVALID` and `config_hash`; restore ledger.
`init.test.ts` same-shape test on `runInit` (asserts `LEDGER_CONFIG_HASH_INVALID` + `config_hash` in message) — init on a cycled ledger uses the ledger hash as state, so the halt applies there too.
Red on base: messages are `CONFIG_HASH_MISMATCH` (`'<missing>'`) and never name `config_hash`.
Proofs: the two `bun test` commands above.

### C6+C7 (red → green): identity/domain edits halt pre-mutation; revert+rerun plans the same cycle

`network-plan.test.ts` new test `an update run refuses identity and domain edits before the first mutation`:

```
setupNetwork(twoCityConfig); runPlan(NOW); const pristine = artifactBytes()
publishAll; pushCycle('cycle-1', both open)
for each edit (write config, planError, restore):
  a. site-2 (partner_business) entity_intake.streetAddress change → 'PLAN_UPDATE_INPUT_REFUSED' + 'site-2' + 'binding'      (non-first affected)
  b. site-1 domain.preferred_name 'site-1.example'→'renamed-site-1.example' → ... + 'site-1' + 'domain'
  c. rm deployed/site-2 snapshot tree; config.client.industry 'HVAC'→'plumbing' → ... + 'site-2' + 'persona'  (site-1 kept persona passes; site-2's fresh draw differs)
each arm: phase_log grew by exactly one entry with status 'failed'; update_cycles deep-equal snapshot taken before the edits; artifactBytes equal pristine
domain-canonical pass: ledger.sites[site-1].domain.name = 'https://site-1.example/'; unedited config runPlan(NOW_RERUN) succeeds; artifacts equal pristine
C7: with config restored and ledger domain restored, runPlan(NOW_RERUN) succeeds; cycle id/sites/suggestions unchanged; artifacts equal pristine
```

`entity_intake` on `TestSite` needs a `(mutated as FullConfig & { sites: TestSite[] })`-style cast to mutate. Snapshots live under `deployed/` in `controlRoot` (`deployedSnapshotRoot` already imported).
Red on base: halt arms get `CONFIG_HASH_MISMATCH`.
Proof: `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`.

## Red evidence

Recorded through `akrogon run-check` on the unmodified product head:

- C1 network-plan + C3 + C4 (closed-cycle arm) + C5 (plan) + C6/C7: `check red-network-plan: 1 implementation/check-red-network-plan-1792844704946-451008.log` — the four new tests fail on `HALT: CONFIG_HASH_MISMATCH` where the brief requires a pass or a classed `PLAN_UPDATE_INPUT_REFUSED`; the unedited-rerun and byte-identity asserts never reached.
- C1 pool-parity: `check red-pool-parity6: 1 implementation/check-red-pool-parity6-1792844692173-449304.log` — `HALT: FROZEN_POOLS_INVALID: slug pool service/luxury: size 0 below need 4`: the live-seeded check demanded the starved file; the ledger-seeded check never needs it.
- C1 dilutor-fit: `check red-dilutor-fit: 1 implementation/check-red-dilutor-fit-1792843314668-3980148.log` — `boundFitInput` drew `5405f5d4…|site-1` (live seed) instead of `02abac61…|site-1` (the recorded ledger hash).
- C4 init arms + C5 init arm: `check red-init: 1 implementation/check-red-init-1792843312344-3979769.log` — 3 new tests fail: drifted open-cycle ledger throws `CONFIG_HASH_MISMATCH` instead of returning zero writes; bad `config_hash` message lacks `LEDGER_CONFIG_HASH_INVALID`/`config_hash`; drifted closed-cycle terminal ledger throws `CONFIG_HASH_MISMATCH` before `NO_UPDATE_TARGET`.
- C2 cadence: `check red-run-fixture: 1 implementation/check-red-run-fixture-1792844713955-456032.log` — the first engine run on the edited `drip_cadence` fails `CONFIG_HASH_MISMATCH` instead of `PROPOSAL_BINDING_MISMATCH`.
- C2 stale-hash replay: `check red-run-real-inputs: 1 implementation/check-red-run-real-inputs-1792844732939-477738.log` — the `config_hash: "stale"` dry run fails `CONFIG_HASH_MISMATCH` (recorded `stale` != live) where the edited expectation is a passing `--dry-run`.

Notes for implementers: `run-real-inputs.ts` also drops the old `CONFIG_HASH` assertion lines and relaxes `patchConfig`/`refreshConfigHash` comments; those are expectation edits for removed halts, not new machinery. Earlier `check-debug-parity*`/`check-red-pool-parity[2-5]` logs are probe iterations superseded by `check-red-pool-parity6`; `check-smoke`/`check-red-init`/`check-red-init-1792843304232` were command-shape probes (missing `./` prefix, missing CWD state).
