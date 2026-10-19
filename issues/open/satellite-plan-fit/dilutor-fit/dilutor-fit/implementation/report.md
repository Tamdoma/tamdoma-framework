# Implementation report — dilutor-fit

Base: `5a37b06bd` → refreshed to `1eb289ae` then `origin/main` again during the repeated check.fix (no conflicts). Head: `e6c4e76e1`.

## Changed files and why

**Producer + contract**
- `arch-plan-satellite-network/scripts/dilutor-contract.ts` (new) — artifact contract: `FitInput`, `EligibilityFile`, `pagesHash`, `loadDilutorEligibility`, `eligibleBySlug`, `assertFitCurrent` (axes config → citations → pages), `buildEligibilityFile`.
- `arch-discover-providers/scripts/dilutor-fit.ts` (new) — `--preview|--freeze|--check` CLI; shared `boundFitInput`/`writeJsonFile`.
- `arch-discover-providers/schemas/dilutor-eligibility.schema.json` (new), `subroutines/finalize/dilutor-fit.md` (new), `test/fit-helpers.ts` (new: `previewFitInput`, `writeEligibility`, `writeAllEligible`), `artifact-contract.ts` (`ELIGIBILITY` prefix), SKILL.md routes/subroutine/output/checklist, `build-pools-file.md` resume-at-fit on `OK`+missing/stale.

**Consumer + allocator**
- `link-allocator.ts` — `allocateEligibleDilutors` (per-page `hashOrder(eligible).slice(0,count)`, `INSUFFICIENT_AUTHORITIES` with `{site_id,page,subject,need,candidates}`), `AllocateSiteLinksArgs.dilutors` injection.
- `network-plan.ts` — fresh plans (no update cycles) require + verify the artifact after the shared preview/pool guards (`PLAN_FIT_MISSING`/`PLAN_FIT_INVALID`/`PLAN_FIT_STALE`), allocate eligible-only per site; updates skip the artifact, preserve `04-content/dilutors.json` verbatim, keep the append exclusion and recorded swaps; the artifact's bytes joined `input_hash` on fresh plans (B F4).

**Drivers + template**
- `run-fixture-network.ts` — `execDilutorFit` preserves a staged recorded artifact, synthesizes all-eligible only when absent; `dilutor-fit-assert` verifies existence, schema, binding currency and per-page eligible membership (B F2/A F1).
- `run-satellite-update-replay.ts` — `planFirstBuild` requires the research judgment; no synthesis on the real-session path (B F3).
- `run-satellite-live-replay.ts` — `printPlan` seeds when absent (print-plan is offline-only).
- `subroutines/targeted/page-kind-topic_cluster.md` — `dilutor_link_count` is the length of the brief's `dilutors[]`.

**Tests (all cited via Test-Change trailers)**
- `arch-plan-satellite-network/test/dilutor-fit.test.ts` — criteria 1,2,3,5a,5b,6 + B's F3/F4 regressions; 5b restaged on real pre-fit allocator bytes (F5 repair).
- `arch-discover-providers/test/dilutor-fit.test.ts` — producer criterion-6 + freeze refusals.
- `run-fixture-network.test.ts` — B's F2 regression (recorded artifact retained, binding + membership asserted).
- Seed edits across `network-plan.test.ts`, `site-draws-preview.test.ts`, `appended-page-records-e2e.test.ts`, `page-records-e2e.test.ts`, `one-client-link-e2e-runner.ts`, `site-nav-e2e-run.ts`, `contact-page-e2e.fixtures.ts`, `editorial-identity-e2e.fixtures.ts`, `satellite-live-replay-cases.test.ts` (route list), `page-kind-brief-fields.test.ts` (criterion 7), `plumbing-plan-baseline.json` (fitted re-record).

## Verification (akrogon run-check logs in implementation/)

- Criteria file: `check-checkfix-criteria-1792346223110-1873256.log` — 8/8 on head `f9435e1cf` (criteria 1,2,3,5a,5b,6 + the two B regressions).
- Producer: `check-u1-producer-1792343607549-187367.log` — 2/2.
- Suites: `check-plan-suite-2` 157/0 (pre-repair head), `check-repair-B-planned-suites-final` (B): satellite-network-plan 159/0, provider-discovery 64/0, satellite-content 285/0, satellite-network 76/0, network-link-plan green, `check-repair-B-fixture` 19-step fixture chain green, `check-satellite-anatomy` 14/0, `check-page-records-e2e` 7/0, `check-render-satellite` 169/0.
- `akrogon verify`: `check-cheap-1792346051719-1741496.log` green at B's head `e2bd8c92a`; current head re-verify below.
- Wall time: all commands seconds; the only hours-sized command (live replay) was not run — see unverified.

## check.fix repairs this pass

- F5 (B's handoff): criterion 5b now stages the legacy baseline by writing each site's `dilutors.json` with `allocateDilutors` output (the pre-fit allocator, unchanged by this leaf) after the seeded plan and artifact removal, so the preserved set is genuinely legacy (site-wide unique, old exclusion rule), not a fitted copy. Commit `f9435e1cf`. Green: `check checkfix-criteria: 0` above.
- F1 partial: this report file now exists; the recorded-judgment half is accepted absent by operator decision O1 below.
- M1 repair (memberless, by B): `4ba37eb57` renamed the criterion-7 local `file` binding to `templatePath` to clear a scratch-inventory false positive.
- M2 (merge attempt `aa64e263-3868-4d20-9dbc-087299d210bc`, rejected base `e074c1a1a`, head `4ba37eb57`): the full merge verify exposed two fresh-plan fixtures the A-side seeding pass missed — `test:entity-identity` (`editorial-identity-e2e.test.ts` real `runPlan`) and `test:drip-cadence` (`run-real-inputs.ts` fixture first build), both `HALT: PLAN_FIT_MISSING`. Fixed in `07c25cf8a`: editorial's `buildNetworkInputs` seeds via `writeAllEligible` like the other sandboxes; `run-real-inputs.ts` seeds bound eligibility on the restored snapshot under a scoped `TAMDOMA_TEST_SPEC_ROOT` before `network-plan` runs. Green: `check fix-m2-drip-cadence: 0 implementation/check-fix-m2-drip-cadence-1792349757093-3308997.log` (both cadence commands), `check fix-m2-entity-identity: 0 implementation/check-fix-m2-entity-identity-1792349760302-3312970.log` (27/0), `akrogon verify` green at `07c25cf8a` (`check-cheap-1792349793881-3314501.log`).

Head after M2: `07c25cf8a` (on top of `e6c4e76e1` + `4ba37eb57`).

## Operator decision O1 (2026-10-18)

The operator ruled: no live run for this leaf; the missing live proof is accepted as is. This resolves OA1 (the criterion-8 replay) and the recorded-judgment half of criterion 4. Consequence recorded plainly:

- Criteria 4 and 8 have no live evidence. Offline proof stands instead: the producer/consumer mechanism (preview → judgments → freeze → check → fitted plan) is exercised end-to-end by the criteria tests, the 19-step fixture chain and its `dilutor-fit-assert` step, and the update-replay first-build boundary now refuses a missing judgment rather than synthesizing one (B F3). A replay driver that finds a recorded `dilutor-eligibility.json` preserves and consumes it (B F2), so the artifact lands cleanly when a live run does happen on a later leaf.
- Criterion 1's fixture proof uses synthesized all-eligible/restricted judgments; criterion 5b uses the real pre-fit allocator's output. No claim of model judgment quality is made.
- `implementation/live-replay/` was never created; `test/fixture-network/00-network/` carries no `dilutor-eligibility.json`.

## Known limitations

- Criterion 1/4/5/6 proofs use synthesized all-eligible or deliberately restricted judgments; model judgment quality is unproven by operator decision O1.
- `assignSiteAnchors` instability on partial-site update cycles is pre-existing at base (U3's investigation, `return-u3.md`); criteria 5a/5b hold the affected set constant so the drift gate isn't tripped. Worth a seed-issue.
- `recording` is schema-optional; only the live path (OA1) is expected to write it.
