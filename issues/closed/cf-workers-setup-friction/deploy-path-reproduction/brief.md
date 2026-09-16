# Brief: deploy-path-reproduction

## What
Reproduce the reported deploy path failure at HEAD before changing anything: a `dev-cf-workers-deploy` handoff in the documented repo-path form (`invoke-contract.md:124`, marker-rooted or repo-relative) with `repo_subdirectory: website` and `output_dir: website/dist`, run through `scripts/deploy-core.ts` prep in a scratch consumer clone. Record where prep artifacts land (:1099/:1103/:1105) and the computed assets directory from `assetsDirectoryFor` (:287-297). The correct result is every prep artifact inside the clone and an assets directory of `dist`, the path relative to `repo_subdirectory`, not `website/dist` (B). If that holds, the leaf ends with the reproduction record and no source change. If not, normalize the local filesystem fields once where the handoff is read (:123) so every downstream fs call receives a clone-rooted absolute path; `output_dir` stays a clone-relative descriptor and the handoff contract is unchanged.

## Why
The report shows EACCES on prep writes and confusion between `website/dist` and `dist`. At HEAD, `run-prep.ts` is a 5-line delegate and `SKILL.md:60` already states output_dir is inside the clone, so the reported surfaces have changed. A fix without reproduction targets stale code.

## Done-criteria
1. The leaf report contains the reproduction command, the handoff used, and the resolved values of project_root, project_config_path, output_dir and the assets directory at HEAD.
2. If no defect reproduces: no source diff; the reproduction record is the closure evidence (B).
3. If a defect reproduces: a test pins the resolved paths for a `repo_subdirectory: website` handoff and passes after the change, and a negative test shows a native absolute local path in the handoff is still rejected per `invoke-contract.md:124`.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
