# Review A: render-fixture-once (check.review)

Base: 57d386df7 (AKROGON_BASE post-rebase). Reviewed head: b77ae0db9.
Diff scope: 8 files, `git diff origin/main...HEAD`, +317/-39, all inside `dev-render-satellite/test/` plus the `test:renderer-expectations` script line.

## Verification evidence read/rerun

- `implementation/report.md` + run receipts: `c1-green-r2` (fixture-once + record-expectations tests, 5 pass on b77ae0db9), `c2-random-r2` (9/9 randomized runs green across the three files), `c3-merged-r2` (merged run: 12 version checks + source-drift + both scenarios PASS), `c3-break-default-r2` / `c3-break-removed-r2` (each break red on its own check, reverted), verify green (`check-cheap-1792009500975-2417263.log`).
- Frozen record: `fixture-once.test.ts` blob `fc83ca15` matches state `frozen`; unchanged since plan.synthesis.
- `Test-Change` trailers: b77ae0db9 (empty) cites fixture-ctx/record-expectations/render-fixture-run; per-file commits cite their test file; b87140ae9 cites the new fixture-once test. Coverage complete under `src/test-files.ts` rules.
- Rebase conflict resolution in `run-render-sites.test.ts` inspected: keeps both main's strengthened `afterAll` (`existsSync(RUNS)` false) and leaf's `SEED`/`beforeAll`; `--seed` present in `runChild` line 98.

## Behavioral review

- `activateRunRoot` extraction is verbatim; `buildFixtureSites` callers see identical env/cwd behavior.
- `cloneFixtureSites` copies only `seo/` and `.spec/` — verified `buildFixtureSites` writes only those two trees plus `CLAUDE_PROJECT_DIR`-relative `.claude` handling which the caller owns via `linkOrSandboxClaude`. Post-build root files (`render-result.json`, `.fixture-evidence`, `deploy-*`) are run artifacts, not seed content — correctly excluded.
- `--seed` children get a fully reconciled 4-site network even when `--sites` narrows renders (plan D7); unrendered sites are archived pre-audit; criterion-2 `--randomize` runs all green confirms no test depended on unreconciled bytes.
- `record-expectations` merged run: seed built once at `runRoot/seed`, mode roots cloned per check with per-scenario copied-skills lists preserved (`old-pin`: 2 skills, `removed-module`: 1). Order default→old-pin→removed-module safe because each check gets its own root; `runAllChecks` keeps later checks running after a failure.
- Standalone `--scenario`/`--record` preserved; `freeze-renderer.ts` `--record` path untouched; `scratch-writer-isolation` tmpdir contract still satisfied (roots under `runRoot` below the `renderer-expectations-` mkdtemp prefix).
- `operator-photos` seed spawn correctly uses default env; stripped-PATH remains child-only.
- `--prepare-seed` writes no `render-result.json`; beforeAll asserts exit 0 with stderr — a failed seed cannot silently propagate.
- Docs: no documented behavior changed; SKILL.md has no runner contract (line 140 is checklist prose); the two new flags are documented in render-fixture-run.ts's header usage block.

## Findings

Nits:

- N1: plan.md Interfaces declared `mainChecks` exported; it is absent. The criterion-3 composition proof it was meant to serve is covered by `SCENARIOS` (T3) plus the merged run's `[PASS] scenario …` lines, so nothing is unproven; promotion evidence would be a caller needing the check list outside `main`.
- N2: seed-spawn timeout is 600_000 in favicon-e2e but 300_000 elsewhere — cosmetic inconsistency, no consequence.
- N3: `fixture-once.test.ts` T3 asserts `SCENARIOS` keys and `typeof function` only; real scenario coverage comes from the merged run's per-check PASS/FAIL output — shallow but sufficient at this seam.

No Fixes. No AREA.md files in the diff. No lessons to apply or record. No `.env` or grants touched.

## Verdict

nits — all four done-criteria proven green on the reviewed head; findings are non-blocking.
