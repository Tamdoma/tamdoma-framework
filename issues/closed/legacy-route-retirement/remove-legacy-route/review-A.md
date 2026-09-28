# Review A: remove-legacy-route

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f`
Reviewed head: `dee5dd96460d7693d347af63799f17e3fc279d11` (15 commits, 167 files, +461/−6872)
Debate: no — no positions/rebuttals to re-read. Initial blind review, slot A.

## Verified

- **Deletions (criterion 1, C1.1–C1.10)**: `dev-anonymize-dom/` gone entirely, v1 blueprint `blueprints/satellite-network.md` gone, `phase-input-map.json` gone, `force-reset.ts` + `force-reset.test.ts` gone, all 10 D6 content subroutines gone, `anonymize-deploy-contract.test.ts` gone, handoff fixture + anonymizer-network-config gone, `test:legacy-scoped-style` removed from `package.json` and from `framework:verify:core`.
- **D2 wrapper**: `orchestrator-wrapper.ts` is 123 lines; only image-bootstrap, content-weave and ia resolvers plus 3-command CLI. No `phaseInputPaths`, `decidePhaseRun`, `StatusDebouncer`, `readNetworkConcurrencyCap`, Astro handoff, or wrapper class anywhere in the tree (grep clean).
- **D5/C5 refusals**: republish throws `SATELLITE_REPUBLISH_REFUSED` on `_schema_version === '0.3.0'` before the state check; drip `--apply` throws `DRIP_APPLY_FROZEN_LEDGER` before any write, dry-run path untouched; approve throws `SATELLITE_APPROVAL_REFUSED` first and the 0.3.0 branch is collapsed; audit `auditContract` throws `AUDIT_CONTRACT_REFUSED` for non-renderer ledgers.
- **D7 routes**: `write-satellite-content/SKILL.md` routes = `default: []` + prep/finalize/verify; mode enum `[prep, finalize, verify]`; the three phase manifests trimmed to the same enum. `batch-admission.test.ts` asserts `enforce()` refusal on removed-mode handoffs.
- **Criterion 5 live surface**: `v2-resume.test.ts` (3 cases, direct-run green here) proves retired phase id `per-site-build` is `unknown-phase`, `satellite-network` fails `BLUEPRINT_UNAVAILABLE` byte-identical to gibberish via `enter-blueprint.ts`, and the resume SKILL offers no `--from-phase`/`force-reset` (the file indeed has neither; `scripts/force-reset.ts` deleted).
- **Criterion 3**: I reran the search correctly (the report's quoted command is BRE with literal `|` — see N1). With `grep -rlnE` the hit set matches the report's classification exactly: keep-set files (`build-record.ts`, `ledger.ts`, `paths.ts`, `preflight/index.ts`, two shutdown-proof `anonymizer-report.json` fixtures), negative tests (`test-satellite-network-blueprint.ts` `V2_ABSENT_TOKENS`, `v2-resume.test.ts`, `batch-admission.test.ts`), and the excluded `render.js` vendored js-yaml bytes.
- **Criterion 4 keep-set zero-diff**: `build-record.ts`, `preflight/index.ts`, deploy `libraries/{ledger,paths,contracts}.ts`, `satellite-ledger.ts`, `ledger.schema.json`, and `shutdown-proof/` fixtures all unchanged vs base (git diff --quiet).
- **Docs**: runbook rewritten to the v2 route; the only remaining legacy-adjacent sentence is the accurate frozen-network refusal rule (line 82). README reworded; `arch-discover-page-schema/process.md` contract 2 deleted, contract 3 renderer-only; v2 manifest Verification section updated; `meta-create-blueprint` example repointed; `preflight.md:86` reworded accurately (the 0.3.0 path constants still literally name `anonymizer-*.json`, kept per D3).
- **AREA.md / index**: no AREA.md files in the diff; `docs/reference-index.md`, `.claude/README.md` and the three AREA.md files contain no deleted-path or legacy-route references.
- **Checksums**: surgical refresh only — 1 delete (`force-reset.test.ts`) + refreshes for edited hooks tests; no unrelated entries touched. `context-loading-coverage.md` regenerated.

## Checks rerun at head (all pass)

- `bun run hooks:parity`: 17/17.
- `bun run contracts:verify`: `contracts: ok` (only pre-existing backlink malformed-outputs warnings).
- `bun run hooks:selftest`: 1877 pass / 0 fail.
- `bun run test:satellite-shutdown-proof`: `SHUTDOWN_PROOF PASS` (criterion 4 fixture green after deletion).
- `bun run test:satellite-network-blueprint`: all PASS (v2 validator, rewritten `validateCheckpointBehavior` + `validateLifecycleIsolation`).
- `bun test republish.test.ts resolve-gate.test.ts`: 29 pass / 0 fail.
- `bun write-satellite-publish-cadence/test/run-fixture.ts`: `drip fixture smoke: ok`.
- `bun test v2-resume.test.ts`: 3/3.

## Nits

- **N1 (report)**: The criterion-3 command quoted in `report.md` uses `grep -rln "a|b|c"` without `-E`, so `|` is literal and the command as written yields no output. The classification itself is correct (verified by rerunning with `-E`); only the recorded command is non-reproducible. Doc-evidence inaccuracy, not a behavior defect.
- **N2 (report note R1 confirmed, not a defect)**: I verified the R1 claim — `shutdown-core.ts:183` verifies the frozen dist against the deploy receipt `_deployed_dist_tree_hash`, and no shutdown path references `assertBuildFresh`/`readRecordedOutputHash`/the anonymizer baseline. Criterion 4 as worded ("0.3.0 baseline reads in dev-cf-pages-deploy preflight that the shutdown operation calls") describes a mechanism that doesn't exist at this base; the keep-set is still correct — the files are byte-unchanged and the shutdown fixtures pass. Worth a brief/doc follow-up, not a repair.
- **N3**: `v2-resume.test.ts` is not wired into any `package.json` runner or `hooks:selftest` (which globs only `hooks/tests`). This was also true at base, so not introduced here; the file passes when invoked directly.

## Verdict

`ready`

## Merge pass (slot A)

- Rebase: `dee5dd964` (prior reviewed head, base `c52e78ff`) → `16408d081` onto `origin/main` `cbfc72c66`. Clean, no conflicts. `git range-diff` shows all 15 commits `=`, except one context-line drift in commit 4 (upstream added `refusals.json` to a neighboring SKILL.md table cell). `AKROGON_BASE` refreshed to `cbfc72c66`.
- B verdict: `nits` (one runbook wording nit, non-blocking); aggregate moved to merge.
- Checks at rebased head: `hooks:parity` 17/0; `contracts:verify` ok (pre-existing backlink warnings); `test` and `test_changed` equivalents green; `hooks:selftest` 1877/0.
- Learning written: `learnings/LESSONS.md` + `history/2026-09-28-quoted-grep-bre-literal-pipe.md` (N1, left uncommitted in the registered checkout for the operator).
