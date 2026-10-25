# check.review — slot A — update-cycle-seed

Base: `89cec7291`. Reviewed head: `0f098a954` (tests `900537181` first, product after).

## Diff judged against plan/design

- D1 `drawSeedHash` in `site-draws.ts`: null ledger → live hash; non-string `config_hash` → `LEDGER_CONFIG_HASH_INVALID` naming the field and path. Matches D1 and criterion 5.
- D2 `runPlan`: `CONFIG_HASH_MISMATCH` gated on `cycles.length === 0`; `LEDGER_CONFIG_HASH_INVALID` on cycled ledger with bad hash; `seedHash` feeds `planSites` → preview `config_hash` (775), peer `siteSeed` (1011) and the fresh-run `assertFitCurrent` axis (864 — value-identical there: `!updateRun` implies a cycle-less ledger already proven equal to live). `input_hash` still hashes live config (565), per design.
- D3 `init.ts`: same gating; `NO_UPDATE_TARGET` ordering preserved (closed-cycle all-terminal drift now reaches it — criterion 4).
- D4 preflight (792–845): after `previewSiteDraws` + kept-persona scan, before the pass-1 pool asserts and the first `.plan-tmp` write; per affected site compares recorded persona_id (snapshot else working tree) to used (kept doc else preview cell), derives `identityBindingHash(entity_intake, usedPersonaId, effectiveSiteGeography, siteSeed(seedHash, siteId))` against the recorded `_identity_binding_hash`, and canonical-compares effective domain to ledger domain when recorded. Missing recorded input refuses; `planSiteId` set on every throw. Classes match the brief (binding/persona/domain); missing recorded binding halts per design Q2.
- D5 `run-drip-cadence.ts`: the `CONFIG_HASH_MISMATCH` assert line removed; `PROPOSAL_BINDING_MISMATCH`, `NETWORK_ID_MISMATCH`, `UPDATE_CYCLE_OPEN`, `DRIP_APPLY_FROZEN_LEDGER`, baseline checks untouched.
- D6 `build-pools.ts`/`dilutor-fit.ts`: `planSites` and `parityGate` seed via `drawSeedHash` on the same `ledgerPath` derivation; `boundFitInput` preview seeds ledger-side while `fitInput`'s `config_sha256` binding stays live (dilutor-contract.ts:116) as designed.
- D7 SKILL.md + runbook.md: claims match the code paths verified above; no stale `CONFIG_HASH_MISMATCH` references outside the two edited docs, which now state the correct scoping.
- site_type: persona-class on undeployed affected sites (persona_id hashes site_type) and `PLAN_DRIFT` on deployed ones via the redrawn sitemap — consistent with the design's line; plan.md already flags the design-list override.

## Evidence

Read back cited logs: `check-red-network-plan-…451008` (CONFIG_HASH_MISMATCH fails), `check-red-pool-parity6-…449304` (`FROZEN_POOLS_INVALID: slug pool service/luxury: size 0 below need 4`), `check-green-network-plan-…2010805` (56 pass/0 fail), `check-green-run-real-inputs-…2062256` (c1–c5 ok). Report also cites green init (34), dilutor-fit (3), pool-parity (8), fixture smoke, cheap and `verify leaf 0f098a954: green`. Green runs postdate the last test edit and ran on committed bytes.

## Findings

- No Fix. No AREA.md in the diff. No `.env` or missing-env involvement.
- N1 (Nit, non-blocking): criterion 6's `region` override arm shares the `effectiveSiteGeography` → `geoKey` → binding path with the tested city arm and has no dedicated arm; region is read correctly from `site.region` in `pool-paths.ts`, so no missing-test block.
- N2 (Nit, non-blocking): `assertFitCurrent` reads `seedHash` where the file binds the live hash; unreachable today (`!updateRun` forces seed = live), but the two values can only diverge under an update run, which never reaches the call. Rename-only risk, no defect.

Verdict: ready.
