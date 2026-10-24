# Return U1: dilutor-fit contract, producer script, subroutine, routes

Commit: `22fb9ac41` on detached worktree /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u1
(`feat: dilutor eligibility contract, fit producer and research finalize route`, no co-author).

## Changed files and reasons

New:

- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — the shared contract: `FitPage`, `FitInput`, `EligibilityFile`, `FitJudgments`, `FitBinding`, `pagesHash` (one canonical pages hash over `{site_id, pages:[{slug, display_title, page_kind}]}`), `configHash`, `fitInput`, `parseEligibility`, `loadDilutorEligibility`, `eligibleBySlug`, `staleAxis` + `assertFitCurrent` (axis order config → citations → pages), `validateEligibility` and `buildEligibilityFile` (exact page coverage, every eligible URL inside `citations.json`, then schema). `staleAxis` was split out of `assertFitCurrent` so the producer's `--check` prints `STALE <axis>` without parsing its own error message; `assertFitCurrent` keeps the `HALT: PLAN_FIT_STALE: <network_id>/dilutor-eligibility.json: <axis> differs` message for U3.
- `.claude/skills/arch-discover-providers/schemas/dilutor-eligibility.schema.json` — draft 2020-12, `$id` `https://tamdoma.local/schemas/arch-discover-providers/dilutor-eligibility.schema.json`, `additionalProperties: false` at every level, `binding` required with three `^[0-9a-f]{64}$` fields, `eligible` items `format: uri`, optional `recording`.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — CLI `main(argv, stdout, stderr): Promise<number>` with `--preview|--freeze|--check`, `--network-config`, `--output-dir`, `--out`, `--judgments`, `--now`. Artifact root is `dirname(--output-dir)`; the ledger is read from `dirname(--network-config)/ledger.json` when present, else `null`. Exports `boundFitInput` (config read, shared preview, citations + bytes → `fitInput`) and `writeJsonFile` (atomic, `stableJsonForHash`) so the test helper reuses the producer instead of copying it. Halts: `HALT: DILUTOR_FIT_PREVIEW_FAILED`, `HALT: DILUTOR_FIT_JUDGMENTS_INVALID`, `HALT: DILUTOR_FIT_INVALID`; usage errors exit 2.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — the fit rule verbatim, the four-step procedure (preview, judge, freeze, `--check`), the verdict table, and the never-patch rule.
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `previewFitInput(configPath, outputDir)`, `writeEligibility(configPath, outputDir, ledgerPath, judgments, now)`, `FitJudgments` (re-exported from the contract), built on `boundFitInput` + `writeJsonFile`.

Modified:

- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactPrefix` gains `'ELIGIBILITY'` (one line).
- `.claude/skills/arch-discover-providers/SKILL.md` — `finalize/dilutor-fit` appended to the `default` and `finalize` route arrays and to the whole-skill fallback order; subroutine table row; Process step 7 (execution log becomes 8); Output bullet for `dilutor-eligibility.json`; "On a preflight pass" now says with `OK` from the fit check; two validation-checklist lines. `build-pools-file`'s "the build runs last" became "runs after it" because the fit step now runs after it.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — after the exit-0 preflight bullet: run `bun scripts/dilutor-fit.ts --check`; `OK` completes with no writes, `MISSING`/`STALE`/`INVALID` resumes at `finalize/dilutor-fit`, never passes as fitted, never halts.

Not touched, per section 5: `build-pools.ts`, `network-plan.ts`, `link-allocator.ts`, `site-draws.ts`, and every existing test file.

## Tests run

- `check hooks-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-hooks-typecheck-1792343452838-143182.log` — `bun run hooks:typecheck`.
- Direct strict typecheck of the three new TS files (`tsc --noEmit --strict ... dilutor-contract.ts dilutor-fit.ts fit-helpers.ts`): no output, exit 0.
- `check dilutor-fit-producer: 1 .../implementation/check-dilutor-fit-producer-1792343407374-129528.log` — `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — 0 pass, 2 fail. Both failures are staging defects in the locked test, reported below as M1/M2, not product defects.
- `check provider-discovery-suite: 1 .../implementation/check-provider-discovery-suite-1792343428479-136193.log` and `check provider-discovery-suite-final: 1 .../implementation/check-provider-discovery-suite-final-1792343483147-152735.log` — `bun test ./.claude/skills/arch-discover-providers/test/` — 62 pass, 2 fail (the same two). Every pre-existing suite test stays green.
- `check dilutor-fit-plan: 1 .../implementation/check-dilutor-fit-plan-1792343430629-136830.log` — `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — 1 pass, 5 fail. The import of `fit-helpers`, `previewFitInput`/`writeEligibility` and the preview all work: criterion 1 passes end to end (every drawn dilutor is in the artifact, counts kept, no per-page repeats, URLs reused across pages). The 5 failures are all on the consumer side: criterion 2 and criterion 3/6 stop at `network-plan`'s missing fit loader (`plan completed`), criteria 5a/5b stop at `HALT: PLAN_DRIFT` in `checkDrift` (D7 preservation not yet in `network-plan`). That is exactly the boundary section 6 step 4 expects.
- `check dilutor-producer-staging-probe: 1 .../implementation/check-dilutor-producer-staging-probe-1792343473892-150082.log` — a throwaway copy of the locked producer test with the two missing staging lines added (build `providers.json`, copy the fixture's recorded `citations.json`). Criterion 6 goes green: `MISSING` before the artifact, `--preview` exit 0, `--freeze` exit 0 with matching binding, `--check` `OK 93 pages`, and `STALE citations` after truncating `citations.json`. The file was deleted after the run; the tree is clean at the commit.
- Additional in-process CLI proof (scratch scripts, deleted): `--check` on an empty dir → `MISSING dilutor-eligibility.json` exit 1; `--preview` on the fixture with providers staged → 93 pages, 219 citations, three 64-hex hashes; `--freeze` → artifact; `--check` → `OK 93 pages` exit 0; tampered `pages_sha256` → `STALE pages`; changed config → `STALE config`; truncated citations → `STALE citations`; truncated artifact → `INVALID` exit 1; out-of-pool URL → `HALT: DILUTOR_FIT_JUDGMENTS_INVALID: site-1/home: https://outside.example/not-a-citation is not a frozen citation`; empty judgments → `... site-1/home has no judgment`; missing `--judgments` → usage exit 2.
- `bun run skills:scan`: `compliant=92 failures=0`. `biome lint` on the changed files: 1 warning, 33 infos, all `useTemplate` — the same class `build-pools.ts` already carries (exit 0).

## Mismatches returned (test-side, not edited)

- **M1 — the locked producer test never writes `providers.json`.** It stages `provider-observations.json`, `pool-observations.json` and `operator-ranking.json` and runs `build-pools`, but `site-2` is `review_or_comparison`, so `generateSitemap` reads `00-network/providers.json` and the shared preview fails: `HALT: DILUTOR_FIT_PREVIEW_FAILED: site-2: ENOENT ... 00-network/providers.json; site-3: blocked; site-4: blocked`. Criterion 1 of the brief requires `--preview` to fail non-zero on exactly this, so the script cannot make the test's `expected 0` true without building a second providers path inside the fit producer. Fix belongs in the test staging: run `buildProviders` as the plan-side test does (`{minProviders: 8, operatorRanking}`) and write `00-network/providers.json`.
- **M2 — the locked producer test asserts 260 citations but its own staging yields 219.** It copies no `citations.json`; `build-pools` regenerates it from `pool-observations.json`, which carries 219 citations. The fixture's recorded `citations.json` (260) is the file the assertion means. Fix belongs in the test staging: copy `test/fixture-network/00-network/citations.json` after `build-pools`.
- **M3 — the second producer test depends on the first test's mutation.** Test 1 ends by truncating `net00/citations.json` by one to prove staleness; test 2 then reuses test 1's `fit-input.json` and judges `urls.slice(0, count)` for the first page, whose first URL is the deleted one, so `--freeze` reports `... https://www.epa.gov/plumbing-note-site-1-1 is not a frozen citation` instead of naming `outside.example`. With M1 and M2 fixed this test still fails on that ordering. The intended assertion is satisfied by the producer: my scratch run with an in-pool prefix plus one out-of-pool URL names `outside.example` in the halt.

With M1+M2 applied (probe log above) the producer half of criterion 6 is proven green.

## Known limitations

- `writeEligibility` is async (the shared preview is async). The locked plan-side test calls it without `await` inside `seedFitted`; it works because the write lands in a microtask before `runPlan`'s next I/O await (criterion 1 passed on that path), but U3 should `await` it when it touches that test file.
- `--check` recomputes the pages hash through the shared preview, so it needs a drawable state (pools plus `providers.json`). A preview failure during `--check` is not one of the four verdicts: it prints `HALT: DILUTOR_FIT_PREVIEW_FAILED: <detail>` on stderr, exit 1, as the honest answer rather than a false `STALE pages`. U2 should treat it as "fit not verified", not as resume-at-fit.
- `buildEligibilityFile` takes `networkId` as a fourth argument (the contract's `FitInput` has no `network_id`, and the schema requires one). The producer and the test helper both pass `config.network_id`.
- `INVALID <detail>` prints the whole `ArtifactLoadStop` message including the raw ajv error array. Correct but verbose.
- The producer writes `fit-input.json` with `stableJsonForHash`, so key order in that file is sorted, not the sort order of the interface.

## Unverified criteria

None of the six U1 criteria is unverified except the two assertions blocked by M1/M2, which are proven by the staging probe instead of by the locked file: criterion 1's `--preview` write shape and criterion 2's coverage/subset refusals (`--freeze` refusing an out-of-pool URL that names it, and refusing zero coverage) were both exercised through the real CLI.
