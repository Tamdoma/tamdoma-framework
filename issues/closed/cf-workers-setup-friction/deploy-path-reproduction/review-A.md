# Review A: deploy-path-reproduction

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- Reviewed head: `b50774b0380cf562ad161aa2ce4b266f9aa38db8` (`fix(dev-cf-workers-deploy): normalize handoff repo-path fields at parseHandoff`)
- Debate artifacts: none (`debate: no`; no positions/rebuttals expected)

## Verification evidence

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 147 pass, 0 fail, including both new tests.
- `AKROGON_BASE=d6e72a03… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- Reproduction record `.temp/deploy-path-repro/reproduction-record.md` verified against the diff: three runs recorded verbatim (commands, both handoff JSONs, exit codes, full stderrs, artifact paths, resolved values). HEAD failures confirmed as the reported defect: marker-rooted arg → `ENOENT` on `/.temp/...`; marker-rooted fields → `EACCES: mkdir '/.temp'`; repo-relative form → exit 0, artifacts inside clone, `assets.directory = "dist"`.
- Diff scope: `deploy-core.ts` (+31) and `deploy-core.test.ts` (+70/-18) only. No AREA.md files in the diff.
- `resolveDeployPathField` correctness traced against `_shared/libraries/repo-paths`: marker-rooted (`/.temp/...`) and repo-relative inputs resolve repo-rooted; native absolute inputs halt `INVALID_HANDOFF` via the `resolved === path.resolve(normalized)` pass-through check. Rooted-artifact-dir semantics (`/issues/...` → repo-rooted when `issues/` exists at root) preserved per plan D5 and the report's stated limitation.
- `parseHandoff` normalizes `handoffPath`, `project_root`, `project_config_path`, optional `registry_path`/`analytics_config_path` (typeof-guarded), and `outputs.log_path` — matching D4/D6 exactly. `output_dir`, `repo_subdirectory`, `affected_files` untouched. Single normalization site, all four `require*Handoff` wrappers covered.
- Schema check: `project_root`/`project_config_path` are required strings in all four action branches; `outputs.log_path` is typed required (`BaseHandoff`) though schema-optional — pre-existing gap, unchanged by this diff.
- New tests are real: marker-rooted test builds a `repo_subdirectory: website` fixture, runs `runPrep` end-to-end, asserts `assets.directory === "dist"` and `project_config_path` written at resolved location; negative test asserts `INVALID_HANDOFF` on `/etc/deploy-path-repro`. No mocks of the unit under test.
- invoke-contract.md:124 confirmed: handoff path argument is marker-rooted or repo-relative; native absolute unsupported. Rejecting native absolute fields matches the documented contract.

## Findings

### Fix

- F1 — Report fails done-criterion 1. The criterion requires the leaf report to contain the reproduction command, the handoff used, and the resolved values of `project_root`, `project_config_path`, `output_dir` and the assets directory at HEAD. `report.md` contains the commands and `assets.directory = "dist"`, but the verbatim handoff JSON and the resolved `project_root`/`project_config_path`/`output_dir` values exist only in `.temp/deploy-path-repro/reproduction-record.md`, which is gitignored (`.temp/` in `.gitignore:4`) and will be deleted with the worktree. The plan's verification section explicitly invokes the lesson that criteria naming items require them written verbatim in the report; the report's "Unverified criteria: None / all four verified" claim is inaccurate. Repair: copy the handoff JSON and the resolved-values block from the record into `report.md`.

### Nits

- N1 — `resolveDeployPathField` compares `resolved === path.resolve(normalized)`, but `resolveRepoPathField` resolves the raw input (`operations.resolve(inputPath)`). A native absolute value carrying literal quotes or backslashes (e.g. `"/etc/x"`, which `normalizePath` strips to `/etc/x`) bypasses the `INVALID_HANDOFF` halt and resolves to a bogus repo-local path like `<cwd>/"/etc/x"`. Still fails downstream with ENOENT; only the error shape is wrong. Comparing against `path.resolve(value)` would close it.

## Verdict

`fix` — F1 is an unmet done criterion; implementation itself is correct and fully verified.

## Re-check after check.fix round 1

- Prior reviewed head: `b50774b0380cf562ad161aa2ce4b266f9aa38db8`
- Repair head: `575483346083b17bf1ed4fac945979548be664ee` (`fix(dev-cf-workers-deploy): reject quoted native-absolute handoff paths`)
- Repair diff scope: `deploy-core.ts` (1 line), `deploy-core.test.ts` (+9), `implementation/report.md` (verbatim handoff + resolved values inlined).

### Findings confirmed

- F1 — resolved. `report.md` now carries the verbatim handoff JSON and all four resolved values (`project_root`, `project_config_path`, `output_dir`, `assets.directory`) inline under Reproduction record; the `.temp/` file is demoted to full-stderr appendix. Done-criterion 1 met.
- N1 — resolved. `resolved === path.resolve(value)` now compares against the raw input, so a quoted absolute (`'"/etc/deploy-path-repro"'`) resolves equal to the resolver's pass-through and halts `INVALID_HANDOFF`. New test case asserts it. Marker-rooted and repo-relative resolution unchanged.

### New defects introduced by repair

None. The one-line change only widens which native-absolute spellings halt; it cannot turn a previously accepted path into a pass-through, since `path.resolve(value)` equals the resolver's own pass-through expression.

### Verification evidence (re-run)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 147 pass, 0 fail (752 expects; quoted-absolute case included).
- `AKROGON_BASE=d6e72a03… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).

### Re-check verdict

`ready` — both findings repaired, no new defects, all checks green.

## Merge evidence (slot A)

- Rebase onto `origin/main` `ab16f44787f4441764855442b3c0cb199dc7378f` (`readiness-by-operation` merge): clean, no conflicts. Prior head `575483346` → rebased head `2cba49bb6` (two commits: `80bb4abab` + `2cba49bb6`).
- Post-rebase checks: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warnings), `hooks:selftest` 1434/1434, `deploy-core.test.ts` 147/147.
- First push rejected non-fast-forward (`route-and-parity` landed mid-merge). Second rebase onto `03e0f5195`: clean, no conflicts. Checks re-run: `hooks:parity` 13/13, `contracts:verify` ok, `hooks:selftest` 1439/1439, `deploy-core.test.ts` 147/147.
- Push: `03e0f5195..ab9d5f2bd HEAD -> main` fast-forward.
