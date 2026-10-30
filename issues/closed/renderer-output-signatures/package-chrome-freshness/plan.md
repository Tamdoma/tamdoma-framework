# Plan: package-chrome-freshness

Bug fix at the library boundary in `.claude/skills/_shared/libraries/build-record.ts`. Package renderers already read `04-content/chrome.json` (nav routes, menu label), yet the `chrome` input hash is pinned `EMPTY_SHA256` for package sites, so a chrome-only edit leaves a package build "fresh" for approval, deploy preflight and snapshot rebuild. A bare restore of the hash would false-stale every existing package record (all hold `EMPTY`), so the migration rule exempts only package records whose stored chrome hash is `EMPTY_SHA256`.

## Decisions

- D1. `currentBuildInputHashes` hashes `04-content/chrome.json` unconditionally: the `chrome` slot loses the `hasSitePackage` pin and becomes `await hashFileBytes(path.join(siteRoot, "04-content", "chrome.json"))`. `variant_assignment` and `chrome_plan` keep their package pins; `design` keeps the package-hash branch. A package build without chrome.json still records `EMPTY` (hashFileBytes fallback), which keeps the exemption reachable for chromeless builds until one has the file — matching the design's freshness limit.
- D2. `staleBuildInputs` skips the `chrome` key only when `hasSitePackage(siteRoot) && record.input_hashes.chrome === EMPTY_SHA256`. The skip is a per-key condition inside the existing filter, not an early return: every other key and the `site_url` suffix still compare and report. Non-package sites are unaffected — a non-package record holding `EMPTY` with a chrome.json present still reports `chrome`.
- D3. Caller audit (the design's open question): every production consumer reads freshness through `staleBuildInputs`, so each sees the skip. `admin-satellite-approve/scripts/resolve-gate.ts` (approval, `SATELLITE_APPROVAL_BUILD_INPUTS_STALE`), `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`STALE_BUILD_DETECTED`), `dev-cf-pages-deploy/scripts/run-network.ts` (`SNAPSHOT_SOURCE_CHANGED`). `dev-render-satellite/scripts/render-sites.ts` writes records through `currentBuildInputHashes`, so new package records carry the real hash. No production code compares `input_hashes.chrome` directly; `satellite-review-records.ts`/`satellite-site-capture.ts` freshness compares record-file, dist-tree and capture-manifest hashes only. Test helpers (`site-fixture.ts`, `network-fixture.ts`, `manual-gate-entry.test.ts`, `resolve-gate.test.ts`, `renderer-deploy-contract.test.ts`, `deploy-core.test.ts`) write records from `currentBuildInputHashes`, so they inherit the new hash with matching record/current pairs — unaffected. No doc asserts the pin; `dev-render-satellite/SKILL.md` documents only `input_hashes.design`.
- D4. Tests extend `build-record.test.ts` in place: a `makePackageSite` helper seeds `05-design-system/site-design/manifest.json` plus its four declared files (enough for `hasSitePackage` and `sitePackageHash`, which reads only declared paths) and a `04-content/chrome.json`. Four new cases, all in the `staleBuildInputs` group. No existing case changes.

## Read-first

- `.claude/skills/_shared/libraries/build-record.ts` — `currentBuildInputHashes` (chrome slot ~line 98), `staleBuildInputs` (~line 174), `EMPTY_SHA256`, `INPUT_HASH_KEYS`.
- `.claude/skills/_shared/libraries/build-record.test.ts` — `makeSite`, `record`, `writeRecord`, existing chrome cases (the non-package guards).
- `.claude/skills/_shared/libraries/site-design.ts` — `hasSitePackage` (manifest presence), `sitePackageHash`/`manifestDeclaredPaths` (minimal manifest requirements).
- Design: `issues/open/renderer-output-signatures/package-chrome-freshness/design.md` (Q3/Correction freshness lines only).
- Brief: `issues/open/renderer-output-signatures/package-chrome-freshness/brief.md`.
- Callers: `admin-satellite-approve/scripts/resolve-gate.ts`, `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`, `dev-cf-pages-deploy/scripts/run-network.ts`, `dev-render-satellite/scripts/render-sites.ts`.

## Needed interfaces

All existing; no new exports required. `EMPTY_SHA256` stays module-private; tests construct the same constant via `createHash("sha256").update("").digest("hex")` (existing test convention). `hasSitePackage` is already imported.

## Units and waves

Serial-solo: one unit, one wave, implemented by A.

### Wave 1 — build-record package chrome freshness

Owns:
- `.claude/skills/_shared/libraries/build-record.ts` (D1, D2)
- `.claude/skills/_shared/libraries/build-record.test.ts` (committed at planning, `31937cffc`)

Shared test resource: none (mkdtemp site roots per test). Depends on: nothing.

Doc checklist: no agent or human doc is affected — the only documented claim is `input_hashes.design` in `dev-render-satellite/SKILL.md`, unchanged; the pooled-pin comment block in `build-record.ts` is edited in place to keep `variant_assignment`/`chrome_plan` scoped and name the new chrome behavior.

## Done-criteria → observations

| # | Criterion | Observation (boundary, before → after) | Proof command | Size | Rerun trigger |
|---|-----------|-----------------------------------------|---------------|------|---------------|
| 1 | Package site records real `input_hashes.chrome`; chrome-only edit reports `chrome` | `staleBuildInputs` on a mkdtemp package site: chrome slot `EMPTY` → sha256 of file bytes; chrome.json edit → `["chrome"]`. Catches: approval/deploy accepting a chrome-stale package build | `bun test --isolate ./.claude/skills/_shared/libraries/build-record.test.ts` | seconds | any edit to `build-record.ts` chrome slot, skip, or `INPUT_HASH_KEYS` |
| 2 | Package record with `EMPTY` chrome + chrome.json present reports no stale inputs | Same boundary: record `{...current, chrome: EMPTY}` → `[]`; also a pre-chrome-key record parsed via `parseBuildRecord` → `[]`. Catches: mass false-stale halting approvals/deploys on untouched networks | same | seconds | any edit to D2's skip or `hasSitePackage` |
| 3 | Non-package behavior unchanged | Existing cases "chrome.json-only change" and "nav_routes-order-only change" stay green. Catches: exemption leaking to non-package sites | same | seconds | same as 1 |

### Condition checks (decisions vs. criterion conditions)

Each case below was shown red at planning by the named temporary edit to `build-record.ts`, reverted after the run. `akrogon run-check` receipts (stderr `check <label>: <exit> <path>` lines) cited; logs under `implementation/`.

- C1a — a built package record must hold the file hash (D1). Case: `built.chrome === sha256(chrome.json bytes)`. Red on base (slot pinned EMPTY): `check build-record-criteria: 1 .../check-build-record-criteria-1793296268010-1862032.log` — expected `30d2c65e…`, received `e3b0c442…`.
- C1b — a chrome-only edit after that build must report `chrome` (D2's skip must be record-gated, not package-blind). Case: same test's second assertion. Red under E0 (skip whenever package, plus D1): `check violation-skip-package-blind-2: 1 .../check-violation-skip-package-blind-2-1793296284130-1863283.log` — expected `["chrome"]`, got `[]`.
- C2 — an EMPTY-chrome package record with the file present reports `[]` (D2 must exist at all). Cases: stored-EMPTY record, missing-key record through `parseBuildRecord`. Red under E1 (D1 without the skip): `check violation-no-skip: 1 .../check-violation-no-skip-1793296288254-1863452.log` — all three exemption tests fail with `chrome` in the stale list.
- C2b — the exemption covers only `chrome` (D2 must be a per-key condition). Case: EMPTY-chrome package record with `tokens` drifted → `["tokens"]`, plus `site_url` on url mismatch. Red under E3 (skip as early `return []`): `check violation-skip-swallows-keys: 1 .../check-violation-skip-swallows-keys-1793296327935-1864451.log` — expected `["tokens"]`, got `[]`.
- C3a — non-package EMPTY record + chrome.json present reports `chrome` (D2 must be package-gated). Case: existing "chrome.json-only change" test. Red under E2 (skip on `record.chrome === EMPTY` for any site, plus D1): `check violation-skip-record-only: 1 .../check-violation-skip-record-only-1793296298567-1863682.log` — expected `["chrome"]`, got `[]`.
- C3b — non-package chrome-only edit reports `chrome` (D1's hash must be the file bytes, not a constant). Case: existing "nav_routes-order-only change" test. Red under E5 (`chrome: EMPTY_SHA256` unconditionally): `check violation-hash-empty: 1 .../check-violation-hash-empty-1793296341248-1864812.log` — both existing chrome tests fail.

A package-blind skip alone (E0 without D1) also red: `check violation-skip-package-blind: 1 .../check-violation-skip-package-blind-1793296273348-1862281.log` (C1 fails at the hash assertion under the unchanged pin).

## Proof-command note

No `package.json` script names `build-record.test.ts`; the criterion command is one direct `bun test --isolate` invocation per the repo's hidden-path and shared-process lessons. The file is also reached by `hooks:selftest`-adjacent suites at merge via `akrogon verify` — no new machinery needed.

## Human blockers

None. `env_names: []` in state; `akrogon status` shows no `Missing:` lines.

## Open limitations (preserved)

A package record holding `EMPTY` chrome stays exempt until its next build that has chrome.json; a chrome.json edit before that build never reports stale. Accepted per design Corrections (B keeps the bare-restore dissent).
