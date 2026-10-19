# Worker brief 2: caller adaptation for async build-pools main + exit-4 (plan U2)

## 1. Goal

`build-pools.ts`'s `main` is now `async` (lands in the lane as `dc48ed8f4`) and `--check` gains exit 4 (`MISSING`/`STALE`/`INVALID` `dilutor-eligibility.json` evidence verdicts on stdout) plus halt codes `POOL_DRAWS_UNCERTIFIED`, `POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`. Every in-repo caller must await `main`, callers that run `--check` before seeding eligibility must reorder so the artifact exists first, and the `observations-pools.json` fixture's question groups must align with its `qa_topics` so the "valid build" fixture actually survives the shared draw preview.

## 2. Numbered acceptance criteria

1. `build-pools.ts`'s `main` is `Promise<number>`; every call site in the tree awaits it or treats the returned promise's resolution as the exit code. Zero remaining sync `const code = buildPoolsMain(`/`mod.main(`/`pools.main(` call sites.
2. `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — `runCli`/`runBuild` await `main` (helpers become async, tests await them). The `--check` describe block keeps its assertions but adapts: `full pass exits 0 with every byte unchanged` now requires a seeded `dilutor-eligibility.json` (use `writeAllEligible` from `fit-helpers.ts` against the temp output dir, after building pools, before `--check`); the missing/invalid-frozen tests keep asserting exit 1; add nothing else.
3. `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — `buildPoolsMain` awaited in `buildInputs`.
4. `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — `buildPoolsMain` awaited in `buildInputs`.
5. `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` — `buildPoolsMain` awaited in the chain call and inside `expectHalt` (make `expectHalt` async and await it at call sites, or await the inner call — minimal diff).
6. `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — `buildPoolsMain` awaited.
7. `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts` — `mod.main` awaited in `invoke` (make `invoke` async and await its calls); reorder so `writeAllEligible` runs BEFORE the `--check` invoke (the real pipeline order — pools build, then eligibility seed, then `--check` exits 0).
8. `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts` — `pools.main(...)` awaited (`const code = await pools.main(...)`); it runs after `execProviderBuild`, and eligibility is seeded elsewhere in its flow — check whether a `--check` call there needs the artifact; if it doesn't call `--check`, no reorder needed.
9. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execPoolBuild` — `mod.main` awaited in `invoke` (make `invoke` async); reorder the `--check` invoke AFTER seeding eligibility so it exits 0. If `execPoolBuild` doesn't seed eligibility itself, accept exit 4 as pools-good there instead: `if (code !== 0 && !(checkMode && code === 4)) throw`.
10. `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts` — `mod.main` awaited; its `writeAllEligible` runs before `--check` already (verify) — if `--check` precedes the seed, reorder.
11. `.claude/workflow/scripts/run-satellite-live-replay.ts` `buildResearchOutputs` — the spawned `build-pools.ts --check`: treat exit 0 or 4 as pools-good (rebuild only on other non-zero, e.g. `poolsCheck.code !== 0 && poolsCheck.code !== 4`).
12. `.claude/skills/arch-discover-providers/test/fixtures/observations-pools.json` — each `qa_questions[].group` value must slug-match a `qa_topics[]` value (`slugify(group)` ∈ `slugify(topic)`), because `generateSitemap`'s QA joint draw matches children to sections by `slugify`. The probe showed `GROUP_CAPACITY need 34 have 0` for `local_qa` site-3: groups `cost`/`repair` match no topic. Repair minimally and labelled: e.g. rename each question's `group` to the topic value it belongs to (`leak-repair`, `drain-cleaning`, `water-heaters`, `pipe-materials`, `fixture-install`, `emergency-prep` are the topic values — use the topic's display value, not the slug, since `slugify` normalizes), spreading questions across all 6 topics so the joint draw satisfies `need`.
13. `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` and `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` pass fully.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — the landed `async main` + `parityGate` (read the diff against `5eaef4f46` if needed: `git show dc48ed8f4`).
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `writeAllEligible(configPath, outputDir, ledgerPath, now)`; for tests with no ledger on disk pass a path under the config's dir (the helper tolerates a missing ledger file: `boundFitInput` reads it only when it exists).
- `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — the `stage`/`buildInputs` pattern for seeding eligibility in-process.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `jointSelection`/QA joint (`slugify(topic)`/`slugify(record.group)`) — the fixture rule in criterion 12.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `pagesHash`/`configHash`/`citations_sha256` binding axes if you need to understand why `writeAllEligible` must run after pools are frozen (it binds citations bytes).

## 4. Change list and needed interfaces

Owned paths (exact list):
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`
- `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts`
- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts`
- `.claude/skills/arch-discover-providers/test/fixtures/observations-pools.json`

Prerequisite: U1 (`dc48ed8f4`) is already the worktree HEAD — the async `main` is live. Shared test resource: the `fixture-network` plumbing fixture and `fit-helpers` (read-only). You own every file above; no other unit runs.

Grep for every `buildPoolsMain|build-pools|mod.main|pools.main` call to catch a site this list missed; only sites calling the script's `main`/`--check` need changes.

## 5. Do-not, reasons and exceptions

- Do not edit `build-pools.ts` or `pool-parity.test.ts` — U1 landed the script and the leaf tests are A's. A red `pool-parity.test.ts` with correct callers returns a mismatch.
- Do not change assertions' meaning beyond the `--check` full-pass rework — the byte-unchanged assertions stay.
- Do not rewrite `observations-pools.json` wholesale: only `qa_questions[].group` values change; counts, urls and every other field stay.
- Do not add `Test-Change` trailers to YOUR commit — those land when A commits; actually YES do add them: every changed test-file path in `src/test-files.ts`'s rule needs a `Test-Change: <path> <reason>` trailer in your commit (the phase gate checks the last commit touching each test file). One trailer per changed test file, e.g. `Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts pool-parity async main + exit-4 contract`.
- Do not widen `config-pools.json` or other config fixtures (D2 normalization handles missing fields).
- Do not write `.env`, add dependencies, or touch files outside the owned list.

Restating: return a mismatch with evidence instead of changing scope or tests; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
2. `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — record the baseline red (expect sync-`main` breakage and parity halts on the `observations-pools` fixture).
3. Fix `observations-pools.json` question groups per criterion 12; rerun until the valid-build tests pass.
4. Adapt `build-pools.test.ts` (await + full-pass eligibility seed).
5. Adapt the remaining callers per criteria 3–11.
6. Rerun the two test commands in section 7; all green.
7. Commit with per-file `Test-Change:` trailers for every test file changed.

Advisory size: ~11 files, under 60 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — must end fully green.
- `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — must stay fully green.
- `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — must end green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — must end green.
- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` — must end green (it's a bigger run; if slow, still run it).
- `bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — must end green.
- Do NOT run other e2e runners (`run-fixture-network`, chrome-copy, contact-page e2e, live-replay) — A verifies via `akrogon verify`.
- Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All listed test commands green; every sync `main` call site gone; fixture draws pass; commit id and `Test-Change` trailers returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
