# Implementation report: content-prep-forecast

## Outcome

Delegated run, two waves. Wave 1: U1 (`planRun` extraction) + U2 (projected-input evaluation) in parallel. Wave 2: U3 (`forecast-content.ts`). One worker mismatch (test fixture gap) resolved by an A-side test correction.

Base: `1a3c6108f2` (refreshed from `5450d748cf` mid-run; site-address-lookup merge, disjoint files). Head: `2588a9caa`.

## Commits on the leaf branch (base → head)

- `07d1847d5c` tests: `content-forecast` describe + `content-run-baseline` fixture (plan.synthesis pass).
- `08b53217be` U1 cherry-pick of `ec401786df`: `planRun`, `PlannedRun`, `planFile`, `pruneTargets`, `smellFailures` collector; `main` = arg-parse → planRun → apply; placeholder `forecast-content.ts`.
- `481729f7a4` U2 cherry-pick of `61d699abd4`: `bytesFor` resolver through `inputRevisionFor`/`revisionsMatch`; `readOutcomes` `projected` param; `unfinishedUnits` `opts.inputBytes`.
- `16015480b4` A: baseline re-recorded at base `5450d748cf` on a fixed `/var/tmp` path under flock with `<REPO>` normalization (see D-test fix below).
- `ad0280b56d` A: seed `writeEvidence` in arm 2 so the five-path delete assertion is honest.
- `3fb364bec5` U3 cherry-pick of `b70e5687a6`: real `forecast-content.ts` (rebases cleanly onto the test fix).
- `2588a9caa` A: `context: fork` on the fixture `SKILL.md` in both writers and the recorded input (contracts:verify).

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — compute/apply split (D1, D3, D9): `planRun` performs every read and derives `units`/`briefWrites`/`keepSets`/`requestUnits`/`requestId`/`fingerprint`/`windowsDoc`/`covered`/`smellFailures` with no write; `main` applies in the original order. `pruneSiteContent` delegates enumeration to `pruneTargets` (D2). `planFile` resolves `planRoot` overrides for sitemap/link-plan/dilutors/persona/editorial-direction/citations/topic-facts only (D3).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — optional projected request on `readOutcomes`/`unfinishedUnits` (D4): projected manifest counts live and indexed; input hashing reads `inputBytes` then disk; artifacts always disk. Absent-`opts` callers unchanged (`prepare-briefs`, `prepare-rendered-review`, `advance-phase` lazy structural call all verified green).
- `.claude/skills/write-satellite-content/scripts/forecast-content.ts` — `forecastContent(networkId, {planRoot?})` + `main` CLI printing `ContentForecast` (D5–D8): `sites` in config order, `covered` from `plan.covered`, `emit` = unfinished `requestUnits` per site (`{unit_id, path}`, request order), `delete` = `pruneTargets` relativized sorted, `refusal` on pool-smell, `emit/delete: null` for uncovered sites.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` + `test/fixtures/content-run-baseline/` — planned criterion tests and 50-file settled-run snapshot.

## Done-criteria → evidence

- C1 same files byte-for-byte: `content run baseline` — green on `3fb364bec5` and after rebase `rebase-suite` (check log `check-rebase-suite-1794411931849-1412679.log`, 59/0). Baseline recorded at base `5450d748cf` in a detached base worktree; frozen clock + fixed repo path because `request.json` fingerprints absolute `absPath` — caught at planning only after U1's mismatch run proved env-binding.
- C2 emit/delete equality: `forecast answers` arm 1 (title-only → `site-1/page-01` surgical emit, request id unchanged) and arm 2 (add+drop+retitle → new request id → all 8 units of both sites; `site-1.delete` equals the five stale `page-02` paths; real run deletes exactly those). Green in `impl-suite` + `rebase-suite`.
- C3 sibling re-emit: same test arm 2 — `site-2.emit` is all four site-2 units under unchanged plan files, matching the real run's round-3 handoffs.
- C4 no writes: `forecast leaves` — repo tree, planRoot and pinned `TMPDIR` scratch all byte/emptiness-identical. Green.
- C5 plan files outside the network: same test — `planRoot` under `os.tmpdir()` supplies all plan inputs; `unit-outcomes.json` only ever exists at the real `artifactRoot` (asserted by emit correctness against real-run handoffs).
- Design says-so: `forecast says so` — open-cycle site reports `covered:false`, `emit:null`, `delete:null`.

## Commands and results

- `check impl-suite` → `implementation/check-impl-suite-1794411921537-1402349.log`: 59 pass, 0 fail on `3fb364bec5`.
- `check rebase-suite` → `implementation/check-rebase-suite-1794411931849-1412679.log`: 59 pass, 0 fail on `3fb364bec5` rebased onto `1a3c6108f2`.
- `akrogon verify` attempt 1 on `3fb364bec5`: red — `contracts:verify` flagged fixture `SKILL.md` effort-pin without `context: fork`. Cause inside leaf diff → fixed in `2588a9caa`, no retry needed.
- `akrogon verify` attempt 2 on `2588a9caa`: **green** — full `framework:verify:cheap` in a fresh checkout.
- `bun run lint`: exit 0 (only warnings/infos, none in changed files).
- Worker-run checks (in their worktrees): `u1-baseline-seat`, `u1-suite`, `u2-declared`, `u2-phase-close`, `u2-review-callers` + `run-fixtures.ts` (248 assertions), `u3-baseline`, `u3-nowrite`, `u3-covered`, `u3-suite`.

## Worker returns folded

- U1 (`ec401786df`): refactor + placeholder; reported baseline env-binding correctly — root-caused to `absPath` in the fingerprint, fixed on the lane by A (fixed path + flock + normalization).
- U2 (`61d699abd4`): optional projected path, all callers green, `run-fixtures` 248/248.
- U3 (`b70e5687a6`): correct implementation; returned one mismatch — arm-2 test expected a 5-file delete but seeded only 4 files. A corrected the test (added `writeEvidence` seed; the forecast's 4-file answer was right) in `ad0280b56d`, then cherry-picked.

## Known limitations

- The forecast answers `covered:false`/nulls for open-cycle sites, per design scope — the preview leaf handles or omits them.
- The baseline fixture is path-locked to `/var/tmp/akrogon-content-run-baseline-repo` (documented in the test); it is an input snapshot, never re-recorded after this leaf.
- `emit` lists units, not page titles; the preview maps `unit.path`/`spec_path` to names if needed.

## Unverified criteria

None. All five done-criteria have green proofs on the committed head.

## check.fix — F1 repair (2026-11-11)

B's only Fix: the locked design proof for criterion 2 (deliberate break omitting the added page) was missing — `check-forecast-stub-red-answers` never reached arm 2, stopping at `forecast.request_id` on `sha256:wrong`.

- Red: `check fix-omit-added-red` → `implementation/check-fix-omit-added-red-1794412440099-1960719.log` (exit 1). Temporary edit dropped `site-1/page-new` from `forecast-content.ts`'s emit filter; the run reached the arm-2 emit assertion and failed on `site-1/page-new` missing, with a valid request id intact. Edit discarded via `git checkout` after the run.
- Green: `check fix-omit-added-green` → `implementation/check-fix-omit-added-green-1794412443322-1964160.log` (exit 0, 1 pass) on restored head `2655f06ab`.
- Plan proof account corrected: the D4 row now describes the stub log as the arm-1 request-id break and cites `fix-omit-added-red`/`fix-omit-added-green` for the added-page break.
- No code or test committed; head remains `2655f06ab` (tree `21c73065`, unchanged from the verified `2588a9caa`). No covered operation; refresh before repair was clean.

## check.fix — red merge repair (2026-11-11)

Merge attempt `b408459a-666a-4b29-920a-44438be21f96` ran the configured merge check `bun run framework:verify` (rejected run `0e1951f2`, base `1a3c6108f2`, head `2655f06ab`, kept output `implementation/check-verify-1794412858976-2046873.log`). Two failing units, both inside the leaf diff:

**F2 — checkout-write record branch.** Failing unit `hooks:selftest` → `scratch-root inventory`: `fs.rmSync(FORECAST_BASELINE)` under `CONTENT_FORECAST_RECORD` violates checkout-write isolation.
- Red repro: `check fix2-scratch-red` → `check-fix2-scratch-red-1794412988875-2780315.log` (1 fail, 6 pass) on `2655f06ab`.
- Repair `b7fe7c34b`: removed the record branch; the comparison is untouched (baseline is final by design).
- Green: `check fix2-scratch-green` → `check-fix2-scratch-green-1794413008677-2804874.log` (7/0). Baseline proof rerun: `check fix2-baseline-suite` → `check-fix2-baseline-suite-1794413018141-2819506.log` (1 pass, 55 expects).

**F3 — stale context-loading coverage.** Failing unit `hooks:verify-libraries`: the fixture's nested `SKILL.md` adds a `write-satellite-batch` row to the generated inventory.
- Red repro: `check fix3-coverage-red` → `check-fix3-coverage-red-1794412989202-2785890.log` (1 fail).
- Repair `a791482f0`: `bun .claude/hooks/tests/scan-context-loading.ts`; scoped diff = one added duplicate row.
- Green: `check fix3-coverage-green` → `check-fix3-coverage-green-1794413008995-2809544.log`.

Refresh after repairs: target `1a3c6108f2` unchanged, no rebase needed. `akrogon verify` green on head `a791482f0`. Both reproducing commands green per the red-merge rerun rule; the full merge suite reruns at the next merge attempt.
