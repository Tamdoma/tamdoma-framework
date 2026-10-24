# Plan: pool-parity

## Goal

`build-pools.ts` fails exactly when `network-plan`'s draws would fail on the same pools, in both modes: build mode validates the candidate files before freeze, `--check` validates the frozen files. Both gates run `previewSiteDraws` (page-draw-preview leaf) plus the `dilutor-eligibility.json` gate (dilutor-fit leaf). The check reports every independently checkable failure and the first failed dependent draw with later draws blocked, then every page-level fit shortage once draws succeed. EMPTY and no-write results stay.

## Decisions

- **D1 — one parity routine, two pool sources.** A new `parityGate` in `build-pools.ts` runs `previewSiteDraws` and the eligibility check. `--check` calls it against `artifactRoot = dirname(outputDir)` with frozen pools already on disk. Build mode calls it after the existing pre-write gates (file checks, needs, smell) with a scratch artifact root: `mkdtempSync` under `os.tmpdir()`, candidates written to `<scratch>/00-network/` at the same relative paths `expectedFiles` produces (so the preview resolves identical pools paths), `providers.json` copied from the real `00-network` when present, removed in `finally`. Candidate bytes are `stableJsonForHash` output, the same bytes a successful build would commit, so the preview sees exactly the frozen set.
- **D2 — config normalization, not new requirements.** `previewSiteDraws` needs `dilutor_count_range` and `per_site_overrides`; `build-pools`' subset `validateConfig` does not require them and older fixtures omit them. The gate spreads `{ dilutor_count_range: {min:0,max:0}, per_site_overrides: [], ...config }` into the preview config so missing fields are zero dilutor counts and no overrides; `config_hash` is computed over the raw parsed object (identical bytes to `dilutor-contract.configHash` and network-plan's hash), so seeds never drift from the plan's. A zero range yields zero dilutor need, so no shortage is invented for configs that never provisioned dilutors.
- **D3 — ledger at `dirname(configPath)/ledger.json`.** Same convention as `dilutor-fit.boundFitInput`: the ledger is read when it exists; absent means fresh preview. When the loaded ledger has `update_cycles` the network is an update run and the eligibility gate is skipped, matching `network-plan.ts`'s `!updateRun` condition.
- **D4 — draw-report layout (the design's open question).** Draw failures halt exit 1 on stderr with code `POOL_DRAWS_FAILED`, detail lines `site_id: <CODE> <detail> [need <n>] [have <n>]` carrying `failure.code`, `failure.detail` and the numeric `need`/`have` the preview maps from `SitemapGenerationError.details` (`PAGE_RECORD_GROUP_CAPACITY` carries both); each site carrying `independent_failures` appends `site_id: independent: <code> <detail>`; blocked sites append `site_id: blocked`. `preview.status === 'uncertified'` halts `POOL_DRAWS_UNCERTIFIED` naming `missing_inputs`. `run_failures` are emitted with their own codes (e.g. `CONTACT_POOL_TOO_SMALL`'s detail already carries required/available) as `POOL_DRAWS_FAILED` detail lines.
- **D5 — fit evidence is a separate verdict, exit 4.** On a fresh run after draws pass, `dilutor-eligibility.json` under `outputDir` is evaluated: absent → stdout `MISSING dilutor-eligibility.json`, `ArtifactLoadStop` → `INVALID <message>`, a `staleAxis` hit (expected `configHash`/`pagesSha256`/`citationsSha256` computed the same way `dilutor-fit --check` computes them) → `STALE <axis>`; all three print on stdout and return exit 4, mirroring `dilutor-fit.ts --check`'s verdict vocabulary so the finalize subroutine resumes `finalize/dilutor-fit` instead of halting the pools step. Update runs skip this gate entirely.
- **D6 — fit shortages halt exit 1.** With a bound eligibility file, each drawn page's `eligible.length` is compared to `site.dilutor_counts[slug]` (the per-page count `allocateEligibleDilutors` recomputes); every page with fewer candidates is reported and the run halts `POOL_FIT_SHORTAGE` with detail `<site_id>/<slug>: subject <subject> need <count> candidates <eligible>` joined per page, where `subject` is `sitemap page.subject ?? display_title` — the same fields `INSUFFICIENT_AUTHORITIES` carries. A missing eligibility entry counts as 0 candidates, matching `eligibleBySlug.get(slug) ?? []` in `allocateEligibleDilutors`. In build mode without an eligibility artifact the preview's per-site `dilutor_shortage` (drawn needed vs citations supply, the only evaluable bound pre-judgment) reports `POOL_FIT_SHORTAGE` instead; when an artifact exists and binds, build mode enforces the same per-page check as `--check`.
- **D7 — exit contract.** 0 `OK <n> files pass`, 1 `HALT: <CODE>: <detail>` on stderr (existing codes plus `POOL_DRAWS_UNCERTIFIED`, `POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`), 2 usage, 3 `EMPTY`, 4 fit evidence `MISSING|STALE|INVALID` on stdout. Exit 1/4 both mean network-plan exits non-zero on the same inputs; 4 distinguishes "pools are fine, run the fit step" from "fix the research."
- **D8 — `main` becomes async.** `previewSiteDraws` is async (update mode awaits `currentSnapshot`), so `main` returns `Promise<number>` and the tail does `process.exit(await main(...))`, the pattern `dilutor-fit.ts` already uses. Every in-repo caller is updated to await; the two fixture callers that run `--check` before seeding eligibility are reordered so `writeAllEligible` runs first (real pipeline order), and `run-fixture-network.execPoolBuild` accepts exit 4 or reorders identically.
- **D9 — the check's fit gate mirrors plan order, not plan internals.** Report order follows network-plan: `missing_inputs` → `run_failures` → first `failed` site → fit gate → shortages. The plan's `assertPoolPathsExist` pre-pass is the same observation as `independent_failures` (both are `POOL_PATH_MISSING` on pool paths); the check reports them per site instead of halting on the first, per the binding "every independently checkable failure" clause.

## Read-first paths

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — owned surface: `runCheck` `:689`, `main` `:772`, candidate validation `:792-808`, writes `:810`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `DrawPreview`/`SiteDrawResult`/`PreviewFailure` shapes, `previewPoolPaths`, `readPlanCitations`.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `loadDilutorEligibility`, `assertFitCurrent`/`staleAxis`, `eligibleBySlug`, `pagesHash`, `configHash`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `:689-750` — halt order and fit gate the check mirrors.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `:221-267` — `allocateEligibleDilutors`' `INSUFFICIENT_AUTHORITIES` fields (site_id, page, subject, need, candidates).
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `previewFitInput`, `writeAllEligible`, `writeEligibility`.
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — staging pattern (`stage`, `buildInputs`, `seedFitted`, `planError`).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — the plumbing fixture (`control/` + `00-network` observations); recorded eligibility is seeded per run via `writeAllEligible`/`writeEligibility`.
- `learnings/LESSONS.md` — leaf-artifacts-to-registered-checkout, `bun test` `./` prefix, leaf-worktree `bun install`, exit-handler cleanup needs `afterAll`.

## Needed interfaces (existing)

- `previewSiteDraws({config, config_hash, artifact_root, ledger})` → `DrawPreview` — no changes required.
- `loadDilutorEligibility(path)`, `staleAxis(file, expected)`, `eligibleBySlug(file)` — existing.
- `configHash(raw)`, `pagesHash(preview.sites)` — existing.
- `siteSeed(configHash, siteId)` is already reproduced inside `previewSiteDraws`; `build-pools.planSites`' manual `sha256|site_id` formula already matches it.

No new interfaces, no changes outside `build-pools.ts`, its tests/docs, and caller `await`/ordering updates.

## Checklist

### Wave 1

- **U1 — parity gate in build-pools.ts.** Owns `.claude/skills/arch-discover-providers/scripts/build-pools.ts`. Implement D1-D8: async `main`, `parityGate` (scratch materialization for build mode, frozen read for `--check`), draw report D4, fit evidence exit-4 D5, shortage halts D6, exit contract D7.
- **U3 — subroutine/skill doc.** Owns `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` and `.claude/skills/arch-discover-providers/SKILL.md`. Update the `--check` exit-code section: exit 4 verdict vocabulary (`MISSING`/`STALE`/`INVALID`), resume-at-`finalize/dilutor-fit` on 4, new `POOL_DRAWS_*`/`POOL_FIT_SHORTAGE` halt codes, and SKILL.md's checklist line for the preflight verdicts. Disjoint paths from U1 → same wave.

### Wave 2

- **U2 — caller adaptation.** Owns `.claude/skills/arch-discover-providers/test/build-pools.test.ts` (await `runCli`/`runBuild`, rework the `--check` "full pass" test to seed eligibility first so exit 0 stays meaningful and keep byte-unchanged assertions), `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` (await `buildPoolsMain`), `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` (await), `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (await `buildPoolsMain` in the chain and `expectHalt`), `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` (await), `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts` (await + reorder `writeAllEligible` before `--check`), `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts` (await), `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (await + reorder or accept exit 4), `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts` (await + reorder `writeAllEligible` before `--check`), `.claude/workflow/scripts/run-satellite-live-replay.ts` (spawned CLI: treat check exit 0 or 4 as pools-good), and fixture data only if a surviving caller's fixture fails the new gate (expected candidates: `observations-pools.json` question `group` values not matching `qa_topics` slugs — probe showed site-3 `GROUP_CAPACITY need 34 have 0`; fix question `group` fields to match topic values so the valid-build fixture actually draws). Prerequisite: U1 (needs the exit-4 verdict and halt codes to adapt against).

Serial order: U1+U3 parallel, U2 after U1.

## Done-criteria → proof map

Criterion tests are committed (`5eaef4f4`) and red against the unmodified script:

| # | Criterion | Test | Proof command | Size | Red evidence |
|---|-----------|------|---------------|------|--------------|
| 1 | Pools network-plan accepts pass the check | `criterion 1+4` first half: build → check exits 0 after eligibility seeded → `runPlan` resolves | `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'criterion 1'` | minutes | red: `check without eligibility` expected 4, got 0 (check ignored fit evidence) |
| 2 | Group-capacity refusal fails naming site/need/have, later sites blocked | `criterion 2+4`: corrupt comparison record groups in frozen `page-records.json` → check exit 1 naming `site-2`, `PAGE_RECORD_GROUP_CAPACITY`, `need`/`have 0`, `site-3`+`site-4` `blocked` | same, `-t 'criterion 2'` | minutes | red: `check must refuse the same pool: OK 17 files pass` |
| 3 | Page fit shortage fails naming page/subject/need/candidates, every shortage listed | `criterion 3+4`: seed eligibility with two pages' `eligible` sliced below `count` → check exit 1, stderr contains each `site/slug`, `subject`, `count`, `candidates 1` | same, `-t 'criterion 3'` | minutes | red: `check must refuse the same shortages: OK 17 files pass` |
| 4 | Check exit agrees with network-plan exit | inside the three tests: `planError()` asserts `PAGE_RECORD_GROUP_CAPACITY`/`INSUFFICIENT_AUTHORITIES` before the check, and criterion 1 asserts `runPlan` success; check exit asserted per case (1 on plan refuse, 0 on plan accept) | covered by the criterion 1/2/3 tests | minutes | red evidence above |
| 5 | Candidate failing in build mode writes nothing | `criterion 5`: shrink `citations` to 2 in observations → build exits 1 `HALT:`, `pools/` and `citations.json` absent | same, `-t 'criterion 5'` | minutes | red: build exited 0 and wrote 17 files |
| 6 | EMPTY and no-write keep their results | `criterion 6`: empty `00-network` → exit 3 `EMPTY\n` (already green today); no-write byte-preservation is covered by `build-pools.test.ts`'s `--check` tests after U2 reworks them around the exit-4 contract | same, `-t 'criterion 6'`; plus `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | seconds/minutes | criterion 6 green at red time — it proves EMPTY is unbroken, no new behavior needed |

Boundary notes: every proof runs the real `main`/CLI path against the real `previewSiteDraws`, `runPlan`, `loadDilutorEligibility` and fixture pools — no model of the draw. The rerun trigger for each row is `bun test` on the file (or `-t` filter); no whole-suite requirement beyond the repo `checks.cheap` the leaf already runs.

## Credentials / blockers

None. `akrogon status` `Missing:` lines: none for this leaf (`env_names: []`). No grants, produces or external APIs — all proofs are deterministic local tests.

## Implementation notes (2026-10-18)

- 2026-10-18 check.repair: preserve existing config-site persona/sitemap context in candidate staging, as required by the design’s same-input calculation and update-state distinction (Capacity check 1); build the print-plan provider dossier before pool validation, completing D8 caller adaptation.

- `run-fixture-network.execPoolBuild` and the two fixture callers (`contact-page-e2e.fixtures.ts`, `editorial-identity-e2e.fixtures.ts`) run `--check` before `writeAllEligible`; U2 reorders so eligibility is seeded first (the real pipeline order), keeping `invoke`'s `code !== 0` strictness rather than special-casing exit 4.
- `run-satellite-live-replay.ts`'s spawned `--check` is a preflight gate: it rebuilds only on a hard fail. U2 treats exit codes 0 and 4 both as "pools good" — the eligibility seed (`seedEligibilityWhenAbsent`) already handles the missing artifact downstream.
- The `observations-pools.json` repair binds each `qa_questions[].group` to a slugged `qa_topics[]` value (the `jointSelection` child-key function), keeping the 34-question spread so `local_qa` question draws satisfy `need` — the minimal fixture change that makes the valid-build fixture actually draw, verified by rerunning the affected tests under U2.
- `expectHalt`-style sync helpers that call `main` become async callers (`await`), not sync wrappers — there is no sync `previewSiteDraws`.
- `main`'s async signature changes only its own call sites; `HaltError` catch semantics are unchanged.

## Notes for review

- Brief/design say the check's citation need was 0; the parity gate is the fix, not a change to `GROUP_MINIMUMS` or allocation rules (design exclusions hold).
- Exit 4 is new surface: `run-satellite-live-replay.ts`'s spawned preflight and the subroutine docs are updated in U2/U3 so a `MISSING` verdict still routes to `finalize/dilutor-fit`, never to a rerun build or a halt.
- `observations-pools.json`'s question `group`/`qa_topics` mismatch means the "valid build" fixture never actually drew; U2 aligns question groups to topic slugs so the fixture stays honest under the new gate. No other fixture data change is expected; if U2 finds another, it keeps it minimal and labelled.

### Plan correction (2026-10-18, post-U1 probe)

- **D6 corrected — no aggregate shortage.** The landed gate halted on the preview's `dilutor_shortage` (drawn-needed vs citation supply) whenever the eligibility verdict was not bound. That is stricter than the plan's real failure: `allocateEligibleDilutors` halts only when a page's eligible set is smaller than its per-page count, and eligible URLs are reused across pages, so aggregate supply is no bound. Corrected: without a bound artifact the gate halts `POOL_FIT_SHORTAGE` only when a drawn page's `dilutor_counts[slug]` exceeds the citation count itself (the one pre-judgment guarantee); per-page eligible-vs-count checks still apply when an artifact binds. The probe that caught it: `readable-outbound-links-e2e` (2 citations, range 2-4) would halt on aggregate yet draws fine under a bound artifact.
- **U2 remainder added:** `readable-outbound-links-e2e.test.ts` needs an 8-provider dossier for its `review_or_comparison` draw (5-8 `provider_review` pages): extend `provider-observations.json` with labelled synthetic entries, `minProviders: 8`, reorder `buildProviders`/`providers.json` before the pools build, update `provider_context` in `best-tucson-hvac.json` and the `ranking.order` assertion; `dilutor-fit.ts`'s `boundFitInput` defaults the same two preview fields U2's F2 fix added (kept: it normalizes for the preview only, hashing raw bytes — the D2 normalization applied at the sibling loader so the eligibility seed binds fixture configs without dilutor fields).
