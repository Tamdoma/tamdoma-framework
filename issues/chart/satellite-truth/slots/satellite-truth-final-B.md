# Slot B Final-Shape Check: satellite-truth

Date: 2026-12-02
Seat: B

Five concrete breakages/conflicts found in the proposed final shape (`satellite-truth-final.md`):

## 1. Q1 line 5 `[corr]`: remedy order deadlocks on `PLAN_FIT_STALE`

- **Line**: Q1.5 — "rerun the build (step 4 drops it); pages already planned or written with it go through `predeploy-dilutor-swap.ts <network_id> <url>`, then the existing refit for the `STALE` fit."
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): Rewriting `citations.json` in step 4 changes `citations_sha256`, making `dilutor-eligibility.json` immediately `STALE`. `predeploy-dilutor-swap.ts` (`main`) calls `loadSwapContext` (`dilutor-opener.ts`), which runs `assertFitCurrent` before any write and halts `HALT: PLAN_FIT_STALE: <network_id>/dilutor-eligibility.json: citations differs`. By contrast, `predeploy-dilutor-swap.ts` scans page bodies for `<url>` even after a fit refresh drops `<url>` from `dilutor-eligibility.json` (documented in `predeploy-dilutor-swap.ts`'s `citingSlugsFor` comment).
- **Smallest change**: Reverse the last two steps in the remedy: rerun the build (drops provider URLs from `citations.json`), **then** run the existing refit (`dilutor-fit` + `topic-facts`) against the cleaned `citations.json`, **then** run `predeploy-dilutor-swap.ts <network_id> <url>` for any citing pages.

## 2. Q1 line 6 `[corr]`: two of the three deleted-veto tests will emit `PROVIDER_LINK_WRONG_TARGET`, not `OUTBOUND_LINK_UNPLANNED`

- **Line**: Q1.6 — "...its tests move to expect `OUTBOUND_LINK_UNPLANNED`."
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): In `write-satellite-content/test/content-weaver-contract.test.ts`, both `PROVIDER_WEBSITE_LINKED` tests use provider-named anchors (`[Alpha Services](https://www.alphaservices.example/)` and `[Beta Cooling](https://www.betacooling.example/)`). In `content-weaver-contract.ts` (`assertPageLinks`), `PROVIDER_LINK_WRONG_TARGET` runs before `OUTBOUND_LINK_UNPLANNED` whenever a link anchor includes a provider name and targets anything other than that provider's GBP or `clientUrl`. Only `readable-outbound-links-e2e.test.ts` (`[its own site](https://valleycomfort.example/)`) will hit `outbound_link_unplanned`.
- **Smallest change**: Move the two provider-named-anchor tests in `content-weaver-contract.test.ts` to expect `PROVIDER_LINK_WRONG_TARGET`, move `readable-outbound-links-e2e.test.ts` to expect `outbound_link_unplanned`, and add one non-provider-anchor test (covering subdomain and `EMPTY_GEOGRAPHY`) expecting `OUTBOUND_LINK_UNPLANNED`.

## 3. Q1 line 2 `[corr]`: reading `config.client.primary_site` and halting on absent `providers.json` breaks 8 existing test suites and `--about-titles` / `EMPTY`

- **Line**: Q1.2 — "`build-pools.ts` reads `<output dir>/providers.json` and halts when it is absent [corr]... The provider set is every provider website in every geography plus config `client.primary_site`."
- **Evidence**: *Better-than-training* (direct code inspection & grep, 2026-12-02):
  - Zero of the 8 test files calling `build-pools.ts` (`build-pools.test.ts`, `pool-parity.test.ts`, `about-titles.test.ts`, `topic-ownership.test.ts`, `editorial-identity-e2e.fixtures.ts`, `page-records-e2e.test.ts`, `readable-outbound-links-e2e.test.ts`, `recorded-fit-pages.test.ts`) set `client.primary_site` in their test configs, and `build-pools.ts` (`validateConfig`) does not require it. Reading `config.client.primary_site` unconditionally will throw `Invalid URL`.
  - Meanwhile, `providers.schema.json` requires `providers.client.website` (which `build-providers.ts` always populates from `config.client.primary_site`).
  - Also, `build-pools.ts --about-titles`, `build-pools.ts --check` on `EMPTY`, and several of the test suites above (`about-titles.test.ts`, `editorial-identity-e2e.fixtures.ts`, `recorded-fit-pages.test.ts`, `build-pools.test.ts`) invoke `build-pools.ts` without a `00-network/providers.json`.
- **Smallest change**: Build the client host from `providers.client.website` plus `config.client?.primary_site` only when present; scope the absent-`providers.json` halt strictly to citation build/append and non-empty `--check` (never `--about-titles` or `EMPTY`), and include updating the affected test fixtures in the leaf plan.

## 4. Q1 lines 4 and 5 `[corr]`: `mergedCitations` pre-check conflicts with the whole-list drop

- **Line**: Q1.4 + Q1.5 — drop runs in `mergedCitations` over frozen and fresh together (Q1.4) while `--check` refuses frozen provider-site URLs (Q1.5).
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `build-pools.ts` (`mergedCitations`) calls `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` **before** merging/filtering `frozen`. If Q1.5 places the provider-site refusal inside `checkPoolFile`, `mergedCitations` will halt on an old network's frozen `citations.json` and never reach Q1.4's drop. Also, `build-pools.ts` (`main`) calls `checkObservationsNonEmpty(observations)` before `runRecordedBuild`, so "a rebuild with zero fresh observations" only works when passing a non-empty observations file (e.g. the existing `pool-observations.json`, yielding zero `fresh` after dedupe), not an all-empty observations file.
- **Smallest change**: Keep the provider-site refusal in a dedicated helper called by `--check` (`runCheck`, `runRecordedCheck`) and on the post-filter merged output — never on raw `frozen` before filtering inside `mergedCitations`.

## 5. Q3 line 4 `[corr]`: `run-satellite-cadence-capture.ts` `stageFinal` runs on early failures before any `runBun`

- **Line**: Q3.4 — "The other three runners (`run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`) ... refuse a run whose log has no armed line when `trap_preload_flag` is set, after the leaf confirms each spawns a trapped bun process on every path before its hit read."
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): In `run-satellite-cadence-capture.ts`, `materialize` runs `assertNoReplaySeams` (e.g. `--plant canned|alias|pool`) and `checkLogin` before any `runBun` spawn. When `materialize` fails, `state.stage_error` is recorded and `stageFinal` still runs to write `verdict.json` and `run-receipt.json` and return `1`. An unguarded `armed === 0` refusal in `stageFinal` would mask/break those early-guard failure paths.
- **Smallest change**: In `run-satellite-cadence-capture.ts` (`stageFinal`), guard the `armed === 0` refusal under `if (state.stage_error === undefined)` alongside its existing pass-only boundary assertions.
