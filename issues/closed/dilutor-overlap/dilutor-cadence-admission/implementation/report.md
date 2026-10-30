# Report: dilutor-cadence-admission

Serial-solo implement (plan D8): one unit, no workers.

## Refresh

- Prior base `841baa1b55` (site-cap merge head), new base `841baa1b55`
  (fetch+rebase at implement start; base unchanged, leaf replayed as
  `e96a1af8c4`). Prior head `7200bc9ce0`, head after rebase `e96a1af8c4`.
- Committed head `22ab9453664e3340f5a572c02216e54c9772f4d0` on base
  `841baa1b55ae34b8ac7e062c662ea864af64906c`.

## Changed files and reasons

- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` —
  `readDilutorCarriers` (every ledger site's `04-content/dilutors.json`,
  absent → nothing, unreadable → loader halt), `dilutorAdmissionTally`
  (saved files + `ledger.update_cycles`), `dilutorCapContext` (carried
  URLs, non-keeper over-cap targets via `dilutorKeepers`+`deployedSiteIds`,
  remaining admissions). Imports the merged `dilutor-contract.ts` rule.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` —
  tally built once in `main` before the site loop; `validateSiteEntry`
  gains `dilutorTally`; per fit URL and per refresh candidate:
  `assert(maySiteTakeUrl ...) → DILUTOR_SITE_CAP site:idea:url` then
  `admitDilutorUrls` (in-run reservation, ledger order, K6).
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts` —
  `main` async; per-site `dilutor_urls`, `over_cap_dilutor_targets`;
  top-level `dilutor_url_remaining_admissions` (sorted map of tallied URLs).
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` —
  `deployedSiteIds` params narrowed to the fields it reads
  (`{sites:[{site_id}]}`, `{phase_log:[{phase,site_id,status}]}`) so the
  cadence ledger passes without a cast; `SatelliteNetworkConfig`/
  `NetworkLedger` stay assignable.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  `DilutorTallyInput.cycles` readonly so `ledger.update_cycles ?? []` passes
  without a copy.
- `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` —
  new "dilutor site cap (criteria 1-4)" describe (7 tests) + helpers
  (`writeDilutorsFile`, `runContext`, `sourcedUrl`).
- `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` —
  `recordedProposal` made cap-admissible: fit reuses the site's own
  `dilutors.json` URLs, candidates pick citations with <3 carriers
  counting both saved files and earlier proposal admissions (K6).
- Docs: `kit/quickref.md` (rule + fields + refusal code),
  `subroutines/phases/per-site.md` (rule + over-cap preference),
  `subroutines/mapping/suggest-dilutor-refresh.md` (`DILUTOR_SITE_CAP`),
  `SKILL.md` (engine-validation sentence).

## Proof results (command → head → result)

- `check cap-tests-red` (planning, red record): exit 1 — 6 new legs red,
  engine committed cycles where refusal required.
  `implementation/check-cap-tests-red-1793304150607-707074.log`
- `check cap-break` (deliberate break, checks removed): exit 1 — C1a/C2a/C2b
  red exactly as the cap requires; restored after.
  `implementation/check-cap-break-1793304509731-737391.log`
- Context deliberate break (`over_cap_dilutor_targets` dropped): C3a/C3b
  red on absent field; restored. Output:
  `expect(received).toEqual(expected) + undefined`.
- `check cap-criteria` — `bun test --isolate
  ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts`
  on `22ab945366`: exit 0, 34 pass.
  `implementation/check-cap-criteria-1793304626409-748342.log`
- `check real-inputs` — `bun ./.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`
  on `22ab945366`: exit 0 (`real-inputs: ok`).
  `implementation/check-real-inputs-1793304486740-734009.log`
  (earlier red run `check-real-inputs-1793304473328-726709.log` was the
  pre-correction fixture: DILUTOR_SITE_CAP on site-4 as plan D7 predicted.)
- `check run-fixture` — `bun ./.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`
  on `22ab945366`: exit 0 (`drip fixture smoke: ok`).
  `implementation/check-run-fixture-1793304497871-734706.log`
- `check chain-replay` — `bun test --isolate
  ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts`
  on `22ab945366`: exit 0, 2 pass.
  `implementation/check-chain-replay-1793304616740-748166.log`
- `check cap-siblings` — `bun test --isolate
  ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts
  ./.claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts`
  on `22ab945366`: exit 0, 13 pass (the touched shared files' consumers).
  `implementation/check-cap-siblings-1793304603096-747824.log`
- `akrogon verify` on `22ab945366`: **green** (full `checks.cheap` receipt).
- `bun run hooks:typecheck`: clean.

### Criterion map

1. 4th-site `dilutor_fit` → `DILUTOR_SITE_CAP` naming site/idea/URL, ledger
   unchanged; carrier reuse passes. Proven: tests "criterion 1: fourth
   site's dilutor_fit…" + "criterion 1: a site reuses…" (cap-criteria log).
2. 4th-site refresh candidate refused; one-slot run-order refusal on the
   later site. Proven: "criterion 2: a dilutor_refresh candidate…" +
   "criterion 2: with one admission slot left…" (cap-criteria log).
3. Context lists `dilutor_urls`, `over_cap_dilutor_targets`,
   `dilutor_url_remaining_admissions` through the same rule; a refresh of
   the site's own listed target with an admissible candidate applies and
   commits. Proven: "criterion 3: producer context…" + "criterion 3: a
   proposal refreshing the site's own listed target…" (eligible full site-9
   as the non-keeper carrier; committed suggestion asserted in
   `drip_history`), `check fix2-green` log, 35 pass on `fae70d503`.
4. Producer instructions state the rule. Proven: "criterion 4: producer
   instructions…" (cap-criteria log).

## Plan-test corrections (A exceptions)

- `proposal-boundary.test.ts` criterion-3 keeper expectation moved from
  site-4 to site-5: deployed carriers (site-1, site-2) then config order
  (site-4) are the keepers, so site-5 is the non-keeper. Wrong planned
  expectation corrected, `Test-Change:` trailer on `22ab945366`.
- `run-real-inputs.ts` `recordedProposal` admits earlier sites' proposed
  candidates into the carrier count; first corrected run still refused
  `DILUTOR_SITE_CAP` on site-4 because only file carriers were counted.
  `Test-Change:` trailer on `22ab945366`.

## Fixture-correction evidence (plan D7)

Restored the pilot-trials snapshot, patched the config, ran the real
`network-plan` (fresh run): each site carries 4 URLs; none carries the
authored proposal's `citations[1..3]` — pre-correction the proposal
newly admitted 3 URLs on all 4 sites (refused at site-4). Post-correction
the replay is green end to end (`check real-inputs`).

## Known limitations / unverified

- Pending-cycle reservations are unreachable at the engine boundary by
  design (open-cycle gate precedes validation; plan T-C). The shared
  function's reservation semantics are proven in
  `dilutor-site-cap.test.ts` criterion 5 (merged).
- Unreadable `dilutors.json` propagates the loader's `ArtifactLoadStop`
  (shared `loadDilutors` contract), not a `DripCadenceError` wrapper —
  matches network-plan's rule.
- `over_cap_dilutor_targets` can name deployed sites too: only the first
  three carriers keep, so a fourth deployed carrier is a non-keeper and
  lists the URL. The criterion-3 leg asserts an eligible non-keeper
  (site-9) correctly; a listed target can appear whenever the keeper set
  ranks a carrier fourth.
- Sibling `dilutor-rebalance/brief.md` remains 0 bytes; restore from the
  chart transcript before its plan pass (plan F1).
- No env credentials required (`env_names: []`, no Missing lines).

## check.fix (round 1)

- Refresh: prior base `841baa1b55`, prior reviewed head `746496a145`;
  new base `ab2010ba3c`, leaf replayed (test `17f973c242`, fix
  `8f2e1a724c`, docs `ee4a6afc02`); no conflicts.
- B repaired F1 (per-idea reuse scope, `8f2e1a724c` + repro
  `17f973c242`) and F3 (producer instruction wording, `ee4a6afc02`).
- A repaired handed item F2 in `fae70d503`: criterion-3's passing leg now
  runs the refresh through the non-keeper proposal site. Site-9
  (handed_off/full) is the fourth carrier behind deployed site-1/site-2
  and ledger-order site-4, lists `OVER_CAP_URL` in
  `over_cap_dilutor_targets`, replaces it with `TWO_CARRIER_URL`
  (remaining 2), and the committed refresh is asserted in
  `drip_history.suggestions.dilutor_replace_urls` (handed_off sites
  commit to history, not `update_cycles`). Deliberate break (context
  field dropped) showed the new leg red: `check fix2-red: 1`
  (`implementation/check-fix2-red-1793305263427-1034168.log`); green:
  `check fix2-green: 0` (`implementation/check-fix2-green-1793305276300-1034384.log`,
  35 pass).
- Report claims corrected: deployed carriers are keepers only up to the
  cap; the non-keeper proof runs through site-9.

## Commands run

All proof commands recorded via `akrogon run-check` (logs under
`implementation/check-*.log`); `akrogon verify` green on head.
