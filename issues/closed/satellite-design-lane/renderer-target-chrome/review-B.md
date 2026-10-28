# Review B: renderer-target-chrome

Date: 2026-10-27. Phase: initial `check.review`. Verdict: **ready**.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.
Reviewed head: `2a9f0880bb6dd0ce705cd1c883d4e74004cbb2b1`.

No Fixes, Nits, unresolved questions, or operator actions. Reviewed all seven changed files against brief, design, plan and implementation report. Code remained unchanged and the worktree was clean. No peer review was read.

## Criteria and contracts

| Criterion | Review result |
|---|---|
| C1: admitted built site below floor | Intent filters the site's own parsed build record and targets `RENDERER_VERSION`. Migration uses the resolved renderer, preserves labels and selects `sectionRoots` in the existing root order. The real prep-to-content-gate test passes. `loadSiteInputs` accepts the migrated file, exercising the chrome parser used by `checkPackagePagesRender` inside `check-site-design`. |
| C2: never-built admission | Absent build records exclude the site from intent. Resolution uses current renderer and migration still runs. Both the mixed fixture and exclusively never-built fixture pass. |
| C3: unadmitted package at or above floor | Excluded from intent and migration. Test checks chrome bytes and unchanged renderer resolution. |
| C4: plan-only run | Early branch no longer writes intent. Existing-byte and absent-file cases pass. |
| C5: migration refusal | Routes validation precedes the chrome write and exits nonzero naming site and field. Valid roots already guarantee unique, non-noindex sitemap routes and matching labels, so refusal is unreachable under today's rules. The recorded deliberate break proves the halt and makes the boundary tests red. |
| C6: refusal diagnostics | Every `ChromeCopyHalt` row carries resolved renderer and source. Source precedence matches the unchanged resolver. Tests cover upgrade intent, build record and current. |

Traced absent-list handling through `resolveRendererVersion`, `resolveTargetVersions`, `run-sites`, `photo-gate`, content `verify-network`, and `record-homepage-chain`'s `--upgrade` argument. None requires every designed site to be listed. Existing below-floor package sites remain listed without migration when unadmitted, as explicitly required by the locked design.

Opened the changed behavior's docs: design skill phase lane, satellite runbook, content prep instructions, and unchanged shared chrome-copy instruction, following `docs/reference-index.md` and skills `AREA.md`. Changes describe narrowed intent, admitted migration and diagnostic fields. No `AREA.md` is changed or deleted. No lesson removal is present.

## Verification evidence

Reused completed evidence on the unchanged reviewed head instead of repeating checks. Read each cited log with `akrogon log`. Test files were last changed in planning commit `3576c20291541029a4de09731a52f894fa3584df`, before the recorded final runs. No proof-command correction, test filtering, disabled case or runner change is present.

- E1: `check impl-design-prep: 0 implementation/check-impl-design-prep-1793131869881-909304.log` — planned `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, 17 pass, 0 fail.
- E2: `check impl-chrome-gate: 0 implementation/check-impl-chrome-gate-1793131873831-910090.log` — planned `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`, 17 pass, 0 fail.
- E3: `check plan-design-prep-red: 1 implementation/check-plan-design-prep-red-1793131219057-812449.log` and `check plan-chrome-gate-red: 1 implementation/check-plan-chrome-gate-red-1793131225920-815893.log` — 5 and 2 failures before product changes, covering over-broad intent, plan-only overwrite, missing migration and missing diagnostic context.
- E4: `check c5-halt-break: 1 implementation/check-c5-halt-break-1793131863474-907399.log` — discarded mutation produces `CHROME_MIGRATION_REFUSED: site=site-1 field=nav_routes:/bogus-route`; final E1/E2 runs follow the mutation's removal.
- E5: `check cheap: 0 implementation/check-cheap-1793131893940-910976.log` — configured check retained by `akrogon verify`; report records `verify leaf 2a9f0880bb6dd0ce705cd1c883d4e74004cbb2b1: green`. Includes typechecks, scans and configured tests. No failed required check remains.

All evidence paths above are relative to this leaf. No external/model operation or grant was needed.

## Test-Change trailers

Only commit `3576c20291541029a4de09731a52f894fa3584df` changes old test files. Both paths match `src/test-files.ts`'s `test` segment rule. Its trailers are:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts added cases for criteria 1-5 plus fixture upgrades (valid build records, real sitemaps, chrome, directions toggle); replaced 'the renderer upgrade pin lists every designed site' with the narrowed list assertions — old expectation contradicts the Q4-correction intent rule (brief criteria 1-3)
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts added cases for criteria 1 (prep+gate e2e) and 6 (renderer+source on refusal lines); added runDesignPrep helper; no existing expectation changed
```

Accepted both. The removed all-designed-sites expectation contradicts the binding Q4 correction and criteria C1–C3. Fixtures now provide valid build records and chrome inputs required at the real boundary. Other existing assertions remain. Direct parser assertions supplement real CLI tests rather than mocking the product. The redundant self-hash assertion does not weaken the subsequent byte-equality assertion or leave C4 unproved.

## Merge, 2026-10-27

Attempt: `6e378d98-1a87-4a34-8b67-d863bf98e3e7`, solo.
Prior reviewed base/head: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` / `2a9f0880bb6dd0ce705cd1c883d4e74004cbb2b1`.
Fetched rebase target: `origin/main` at `ab3d72c2018bd13761f1ab8038ed583fd93544d3`.
Resolved head: `58907c1ce26c794e4b9d2673cf42c7ee6e8566a6`.
Final head before verification: `1c841919b80882321e82eee3dc836a0033ef23a4` (same tree, new trailer-only commit).

The test commit conflicted in `design-prep.test.ts`. Resolution keeps main's client-link placement fixture/assertions and design-attempt identity tests, reuses main's `writeDirections`, and retains this leaf's valid build records, chrome fixtures and criterion tests. No expectation was corrected at merge. Product commits replay unchanged.

Before checks, ran and read back `git range-diff 4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..2a9f0880bb6dd0ce705cd1c883d4e74004cbb2b1 ab3d72c2018bd13761f1ab8038ed583fd93544d3..58907c1ce26c794e4b9d2673cf42c7ee6e8566a6`: `check merge-range-diff: 0 implementation/check-merge-range-diff-1793135237133-1807727.log`. Only the test patch changes to accommodate the merged fixtures. Added trailer-only commit `1c841919b` for the changed frozen test path, citing main's client-link and attempt-identity sources. The retired-lesson helper returned `none`, so no lesson edit was needed.

### Mechanical fixture repair

The first `akrogon verify --attempt 6e378d98-1a87-4a34-8b67-d863bf98e3e7` on target `ab3d72c2018bd13761f1ab8038ed583fd93544d3`, head `1c841919b80882321e82eee3dc836a0033ef23a4`, exposed four failures in `test:homepage-design` (`bun test --isolate ./.claude/skills/design-satellite-homepage/test/`). Its command logs are `implementation/capture-verify-e13a19fe-59a6-480c-a3e0-e4f8de14fc52-out.log` and `implementation/capture-verify-e13a19fe-59a6-480c-a3e0-e4f8de14fc52-err.log`; read the failure output with `akrogon log`. Error: `SITEMAP_INVALID`, field `/_schema_version`, in the existing repair-regression fixture, before any behavioral assertion. This leaf's new `loadSitemap` call now reaches the schema on admission, as plan D3 requires.

Reproduced with `bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts`: `check merge-repair-red: 1 implementation/check-merge-repair-red-1793135646097-2009960.log` (0 pass, 4 fail). Commit `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0` supplies only missing sitemap/home metadata. No test, assertion or expectation changes, and a `Test-Change` trailer names the actual failing runner and plan source. Same command after the repair: `check merge-repair-green: 0 implementation/check-merge-repair-green-1793135654875-2010892.log` (4 pass, 0 fail). Both logs read back.

Stopped superseded verification run `ab8e2f6d-5657-4939-96da-a0c4bddf5458` with `akrogon stop-run` after that completed narrow reproduction and committed repair. The stopped full run is incomplete evidence and is not a verification pass. A fresh full verify is required on repaired head `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.

### Final verification

Fresh run `c3402cdf-5290-4e38-9dd7-d660980a22a8`: `akrogon verify --attempt 6e378d98-1a87-4a34-8b67-d863bf98e3e7` completed successfully on `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.

`verify verify: 0 implementation/check-verify-1793136959576-2023042.log`.
`verify merge 1fc2ba495eded9333c488c4b4f2565cd29bd8fa0: green`.

Read the retained log with `akrogon log`. Includes 55 passing homepage-design tests, 447 passing content tests, and both complete fixture-network runs with 327 compared files and no determinism mismatch. All configured merge checks passed, with no advisory command configured. Final worktree clean. No product edits at merge, no new live/model operation, no open operator action.

Gathered completion-owner context from `satellite-design-lane/ISSUE.md` and all six linked leaf briefs before the merge call.
