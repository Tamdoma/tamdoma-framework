# Review B: deploy-path-reproduction

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `b50774b0380cf562ad161aa2ce4b266f9aa38db8`

## Scope checked

Diff is exactly the two planned files: `deploy-core.ts` (+31) and `deploy-core.test.ts` (+70/-18). No AREA.md in the diff, so no area-path check applies.

## Verification evidence

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` re-run by reviewer: 147 pass, 0 fail, including both new tests.
- `bun run hooks:parity && bun run contracts:verify` exit 0 post-change (run by B after the final worker; only pre-existing test-audit-backlink-portfolio warnings).
- Reproduction record `.temp/deploy-path-repro/reproduction-record.md` names verbatim the commands, both handoff JSONs, and resolved `project_root` / `project_config_path` / `output_dir` / `assets.directory` at HEAD (done-criterion 1).
- Post-fix re-runs of both failing reproduction commands exit 0 with artifacts inside the clone and `assets.directory = "dist"`.

## Judgment against plan and design

- D4/D6 hold: single normalization site inside `parseHandoff`, covering all four `require*Handoff` wrappers and `outputs.log_path` before `writeDone`/`writeFailure`. Pure function, spread not mutation.
- D5 holds: `resolveDeployPathField` reuses `resolveRepoPathField`; native-absolute detection (`isAbsolute(normalized) && resolved === path.resolve(normalized)`) preserves the shared resolver's rooted-artifact-dir semantics exactly, so `/website/...` still resolves repo-rooted when `website/` exists at the root. Rejection is `INVALID_HANDOFF`, matching `invoke-contract.md:124`.
- Descriptors untouched: `output_dir`, `repo_subdirectory`, `affected_files` pass through verbatim; `assetsDirectoryFor` semantics confirmed by the pinning test (`assets.directory === "dist"`).
- The 12 updated test expectations are a legitimate consequence of normalization (context/evidence paths now absolute), not weakened assertions — each still asserts the same resolved location.
- Halts thrown inside `parseHandoff` (schema failure or native-absolute rejection) do not write `deploy-error.json` because `runPrep`'s try starts after `requirePrepHandoff`; this matches pre-existing schema-failure behavior, not a regression.
- Design exclusions respected: no SKILL.md contract change, no setup-core edits, handoff fields unchanged.
- Tests are behavioral against real fs fixtures, no mocks of the unit under test.

## Findings

None. No Fix, no Nit.

## Verdict

ready
