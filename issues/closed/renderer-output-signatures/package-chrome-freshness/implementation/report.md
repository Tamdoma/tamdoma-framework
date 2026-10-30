# Report: package-chrome-freshness

Serial-solo implement (plan has one wave of one unit). Base `bdea35f0c` → head `c8c420900`.

## Commits

- `31937cffc` test(build-record): package chrome.json hashing and legacy EMPTY exemption cases — planning commit, four new `staleBuildInputs`/`currentBuildInputHashes` cases plus `makePackageSite`; red on base for criterion 1, no existing expectation changed.
- `cb3fe49c9` fix(build-record): hash chrome.json for package sites, exempt legacy EMPTY records — D1+D2: `chrome` slot hashes `04-content/chrome.json` unconditionally; `staleBuildInputs` skips the `chrome` key only for a package site whose record holds `EMPTY_SHA256`. `variant_assignment`, `chrome_plan`, `design` pins unchanged.
- `c8c420900` test(chain-evidence): re-capture audit-evidence manifest — see verification below.

## Changed files

- `.claude/skills/_shared/libraries/build-record.ts` — chrome slot unconditional hash; per-key exemption in `staleBuildInputs`; pooled-pin comment rescoped to the two remaining pinned slots.
- `.claude/skills/_shared/libraries/build-record.test.ts` — `makePackageSite` helper + 4 cases (committed at planning).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` — re-captured `build_input_hashes.chrome` values and evidence keys for all three states.

## Refresh

`git fetch origin` + rebase onto `origin/main` before implementation: branch already up to date; `AKROGON_BASE` `bdea35f0c` unchanged.

## Proof (done-criteria)

Command: `bun test --isolate ./.claude/skills/_shared/libraries/build-record.test.ts` — all criteria proved by one file per plan.

- On `cb3fe49c9`: 16 pass, 0 fail. `check build-record-implemented: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-build-record-implemented-1793296400046-1907377.log`
  - Criterion 1: "a package site records the chrome.json hash and stales on a chrome-only edit" — pass.
  - Criterion 2: "a package record holding the empty chrome hash stays exempt once chrome.json exists" + "...written before the chrome key stays exempt through parseBuildRecord" — pass.
  - Criterion 3: existing "staleBuildInputs reports chrome after a chrome.json-only change" and "...nav_routes-order-only change" — pass.
  - Guard: "a package site's chrome exemption covers only the chrome key" — pass.
- Rerun not needed on `c8c420900`: that commit touches only the audit-evidence manifest, outside the proof command's inputs.

## Verification

- First `akrogon verify` (head `cb3fe49c9`): red. `verify cheap: 1 .../check-cheap-1793296425592-1916215.log` — `test:satellite-fixture-network` step `chain-per-site-site-render` failed `CHAIN_EVIDENCE_MISMATCH: site-2 vs site-2: build_input_hashes.chrome; re-capture with: bun run chain-evidence:capture`. Cause in the leaf's diff: `chainEvidenceInputs` binds `build_input_hashes.*` from `currentBuildInputHashes`, so the intended hash change moved every package state's evidence key.
- Repair: ran the named remedy `bun run chain-evidence:capture`. Capture plan reported `live=[site-1,site-2,site-2-repair]`; all three states re-ran their audited pass (local render + lighthouse + blepsis; no model calls). Result: manifest-only diff — new `build_input_hashes.chrome` values equal each site's `content.chrome_json`, keys/timestamps rebound, lighthouse/contrast/exiftool evidence byte-identical because dist bytes are unchanged.
- Second `akrogon verify` (head `c8c420900`): `verify leaf c8c4209000c699361ecee2f3117c18f96f34ee0f: green`.

## Wall time

`akrogon verify`: ~35–40 min per run. `chain-evidence:capture`: ~2 min. Criterion proof: <1 s test time.

## Known limitations / unverified criteria

Preserved design limit: a package record holding `EMPTY_SHA256` for `chrome` stays exempt until its next build that has chrome.json (the exemption is reachable for chromeless package builds too, per `hashFileBytes`). No unverified criteria.

## Docs

No doc affected (plan checklist): `dev-render-satellite/SKILL.md` documents only `input_hashes.design`; the pooled-pin comment in `build-record.ts` was edited in place.

## check.fix round 1 (2026-10-29)

Trigger: merge verify red on `afbc07e6` (base `bee577fdb5`), recorded in review-B.md "Merge verification red: handed to A". Reproducing command and disposition per finding:

- F1 `test:audit-satellite-network` / `all-kind-review.test.ts:290` "chrome hash must be gated on hasSitePackage" — reproduced red on the rejected head via `check repro-all-kind-review: 1 .../check-repro-all-kind-review-1793298072881-2534904.log` (command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`). Cause in leaf diff: the source-text guard asserted `chrome` stays pinned for package sites, contradicting brief criterion 1 / plan D1. Repaired in `2d6e813f3` by removing `chrome` from the pinned-key list (the merge-skill exception routes test-expectation corrections to A). Passing rerun: `check all-kind-review-fixed: 0 .../check-all-kind-review-fixed-1793298077681-2535092.log`, 15 pass 0 fail. `variant_assignment` and `chrome_plan` pins remain covered by the same loop; package chrome hashing is covered by the criterion-1 case in `build-record.test.ts`.
- F2 `test:cf-workers-deploy` / `deploy-core.test.ts:10206` settle-bound flake (expected <1800, got 2168) — no leaf cause; retry `check retry-deploy-core: 0 .../check-retry-deploy-core-1793298145736-2536599.log`, 417 pass 0 fail. Inconsistent.
- F3 `test:satellite-network` / `chain-capture-font-gate.test.ts:154` `CHAIN_FONT_REFUSED site-2` Target.getTargets cdp_timeout — no leaf cause. First retry red on a stale blepsis browser left by the timed-out run (`browser_already_running`, cleared via `blepsis quit`); second retry red on a different test (browser closed mid-run, 40 s under contention); third retry green: `check retry-font-gate-3: 0 .../check-retry-font-gate-3-1793298290260-2553129.log`, 9 pass 0 fail. Inconsistent — blepsis lifecycle contention, no product defect in the leaf's path.

Refresh: `git fetch origin` + rebase — branch already at the rejected head `afbc07e6`, origin/main `bee577fdb` unchanged.

Post-repair proof: criterion proof unchanged inputs keep its `cb3fe49c9`/`afbc07e6` green run (build-record files untouched this round). `akrogon verify` on head `2d6e813f3`: `verify leaf 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3: green`. Wall time ~35 min.

Before/after commits for the repair: red state `afbc07e6` → fixed `2d6e813f3`.
