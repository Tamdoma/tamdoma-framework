# runner-tests — implementation report

Base: `3008d9008` (origin/main at implementation). Head: `7331b5912` on branch `runner-tests` (16 commits, 29 files, +966/−1294).

## Changed files and reasons

### Scripts (in-process entries; plan D2/D3)
- `.claude/skills/_shared/scripts/batch-lane.ts`, `gate-repairs.ts`, `inject-context.ts`, `pool-smell.ts` — exported `main(args)`/`run(args)`/`emitRepairs`/`formatFailure`; `process.exit` → return codes / thrown `CliError`; module-level `execFileSync git rev-parse` → lazy `repoRoot()`. Byte-identical stdout/stderr pinned by the suites' kept CLI runs.
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — root resolution `git rev-parse on cwd` → lazy `repoRoot()` (same binding as batch-lane); without it in-process calls could not bind fixture roots.
- `.claude/skills/write-satellite-content/scripts/{prepare-briefs,finalize-network,verify-network,assemble-page}.ts` — exported `main(args)` behind `import.meta.main`; internal `Bun.spawnSync` calls (pool-smell, batch-lane fit/create/sync, gate-repairs emit) replaced by in-process calls with stdio capture; refusal text and codes unchanged.

### Tests (plan D1/D4/D7/D8)
- Added: `write-satellite-content/test/no-test-respawn.test.ts` (guard, committed red-first), `test/run-in-process.ts` (`runMain` root/env binding + stdio capture + repo-root and skill-registry cache resets).
- Converted: `prepare-briefs.test.ts`, `verify-network.test.ts`, `finalize-network.test.ts`, `assemble-page.test.ts`, `readable-outbound-links-e2e.test.ts`, `content-batch-negative.test.ts`, `page-kind-brief-fields.test.ts` — spawn→`runMain`, `git init` removed, one kept CLI run per script per D8 (live-plan file for prep; AC7.1 verify; AC6.1 finalize; AC5.2 assemble; INJECT spawn stays in page-kind; phase-close keeps real checkout + batch-lane spawn).
- Deleted (D7): `selftest-aggregation.test.ts` (+`test:analytics-selftest-aggregation` lane, removed from `framework:verify:rest-b`), `variant-review-shared-browser.test.ts`, `runner-aggregation.test.ts` (×2), `fixture-reporting.test.ts`, `pitch-motion-mount.test.js`, `diagnostic-retention.test.ts`, dead `test:content-prep-live-plan` lane.
- Deleted (brief criterion 4, corrected at check.fix): `runner-reporting/runner-reporting.test.js` + `test:sb-runner-reporting` lane — the runner is test-only (see criterion-4 section).
- `mpa-navigation/run.js` — `astro check` step + two `--self-test` gates dropped (D7).
- `hooks/tests/scratch-writer-isolation.test.ts` — entry spawning the deleted `selftest-aggregation.test.ts` removed.
- `package.json` — lane removals above only.

## Proof results (all on head 7331b5912; host load recorded per updated cost-proof rule)

| Check | Command | Result | Load (1m) |
|---|---|---|---|
| no-test-respawn | `akrogon run-check --name 'no-test-respawn' -- bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` | 7 pass, 0 fail | — |
| satellite-content | `akrogon run-check --name 'satellite-content' -- bun run test:satellite-content` | 260 pass, 0 fail, 4.0 s | 9.8 |
| sb-runner-reporting | `akrogon run-check --name 'sb-runner-reporting' -- bun run test:sb-runner-reporting` | 2 pass, 0 fail (pre-deletion) | — |
| satellite-cpu | plan's awk-wrapped `time` run-check | pass (exit 0) | 17.4 |
| satellite-cpu detail | same lane timed directly: **9.0 CPU-s** (user 5.5 + sys 0.6 + ~3 s bun overhead), wall 3.9 s | ≤ 20 CPU-s, first run | 16.7 |
| mpa-navigation | `akrogon run-check --name 'mpa-navigation' -- bun run test:mpa-navigation` | exit 0, `mpa-navigation: ok`, all 13 gates pass, no astro check | 24 |
| cheap | `akrogon run-check --name 'cheap' -- ...` (install + `akrogon guard own-modules` + `framework:verify:cheap`) | exit 0 | 10.5 |
| shared-process | `bun test ./.claude/skills/write-satellite-content/test/` (no --isolate) | 260 pass, 0 fail | — |
| hooks:selftest spot | `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts` | 51 pass, 0 fail | — |

CPU before/after: baseline `bun test --isolate` was 35.6 s wall / 58.7 CPU-s at plan time; now 3.9 s wall / 9.0 CPU-s at load ~17.

## Criterion-4 evidence (runner-reporting decision)

Decision: **delete the reporting tests and the `test:sb-runner-reporting` lane; the runner is test-only machinery.** Corrected at check.fix (review-B F1); the first decision's evidence was wrong.

Who runs the runner and from where: `verify-route-source-fixtures.js` is run only by lane `test:sb-route-source` (`package.json:96`, inside `framework:verify:rest-a`). It loops seven hardcoded cases under `test/route-source-fixtures/` and takes no project argument; `dev-build-astro/verification-gates.json` (15 product gates) contains no fixture-runner entry, and `post-build-gate.md:101` names it fixture coverage for Check 24 — not a gate agents run as a product verify step. The kept D4 case therefore re-ran a test lane inside a test (criterion-1 violation) and the D5 case tested Bun's `--sequential --no-exit-on-error` reporting (cut A4: tests of the test runner). Under the brief's conditional rule both go. `test:redirect-continuity`'s chain composition stays live in every `framework:verify` run; `pitch-motion-mount.test.js` and `diagnostic-retention.test.ts` stay deleted.

Dropped coverage for `diagnostic-retention.test.ts`: the `.diag/` retention behavior of run.js lanes is no longer asserted (plan D6 approved this cut). Other deletions duplicate kept rules or live lanes (`test:nonindexable-archetypes`, `test:mockup-prefix`, per-script `--self-test` lanes still exist and run real).

## Worker returns (folded)

- U2 shared scripts: commit `5fc52eb36` — all four files; typecheck clean; 220 tests green. `emitRepairs` params named `findingsArg`/`repairsArg` (nit, kept).
- U3 assemble-page: commit `b5664b6ea` — exported main, exits→returns; suite green.
- U4 deletions/reporting: commit `66161c02d` — all deletions + run.js + package.json edits; runner-reporting rewritten to 2 cases.
- U5 prepare-briefs internals: commit `9f775876d` — smellGate/fitRegroup/create in-process via `captureStdio`.
- U6 finalize-network internals: commit `b9d9cb2ed` — sync in-process.
- U7 verify-network internals: commit `4fdc704d6` — emit via `gateRepairsMain` (emitRepairs throws instead of returning codes; main matches subprocess semantics exactly).
- U8 prepare-briefs.test: commit `97b16730a` — converted; noted `check-batch-reads` `git rev-parse` needing the root fix (fixed at `ab573e9c9`, gitdir skeleton then removed).
- U9 assemble-page + readable-outbound-links: commit `ce4366e3f` — 49 green.
- U10 content-batch-negative + page-kind: commit `2228546cd` — mismatch reported on the same `check-batch-reads` root issue; verified green after `ab573e9c9`.
- U11 verify-network + finalize-network tests: commit `dda6f022e` — 50 green.

## Fixes found during verification

1. `check-batch-reads.ts` `git rev-parse` on cwd → `repoRoot()` (U10 mismatch + U8 workaround removed).
2. `runMain` now brackets `invalidateCache()` with the root reset: `getSkillRegistry` caches a fixture-root scan for 5 s which leaked to `writer-handoff-no-layout-key` in shared-process runs (spawned scripts discarded it at exit).
3. `no-test-respawn.test.ts` comments contained literal `playwright test`, tripping `browser-owner`'s adoption scan — reworded.
4. `scratch-writer-isolation.test.ts` still spawned the deleted `selftest-aggregation.test.ts` — entry removed.

## Known limitations

- `emitRepairs` in gate-repairs throws `CliError` instead of returning a code; callers use the exported `main` (identical semantics).
- `verify-network`/`finalize-network` kept-CLI runs live inside their test files rather than a dedicated smoke file.
- Full `akrogon verify` (merge_checks) intentionally not run — per skill, merge_checks run at merge; `checks.cheap` (the leaf gate) ran green.

## Unverified criteria

None. All five done-criteria hold with evidence above (1: guard green; 2: mpa-navigation green without astro check; 3: behaviors asserted + one CLI run each per the guard's criterion-3 section; 4: decision + evidence in this report; 5: 9.0 CPU-s ≤ 20).

## check.fix — 2026-10-14 (review-B F1)

Prior reviewed head: `1425eb3a8`. Repair head: `e1cd2fb44`.

F1 repaired by A: deleted `runner-reporting/` + `test:sb-runner-reporting` (commit `e1cd2fb44`), corrected plan D6 (Implementation notes) and this report's criterion-4 evidence. Evidence: `verification-gates.json` holds no fixture-runner entry; `verify-route-source-fixtures.js` takes no project arg and is looped only by `test:sb-route-source`; `post-build-gate.md:101` calls it fixture coverage. Post-repair proofs on `e1cd2fb44`: `no-test-respawn` 7 pass (guard unaffected — the deleted file was inside a scanned dir), full `bun test` of the satellite dir and `framework:verify:cheap` rerun below.
