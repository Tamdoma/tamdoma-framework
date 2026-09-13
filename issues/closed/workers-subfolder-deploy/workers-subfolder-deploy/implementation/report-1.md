# Report: brief-1 — deploy-core + contracts + schemas + manifest + tests

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ProjectDeployConfig._schema_version` → `"3.0.0"`; `worker.root_directory` → required `repo_subdirectory: string`; `PrepHandoff.inputs.root_directory` → optional `repo_subdirectory?: string`.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — const `"3.0.0"`; worker required/properties swap `root_directory` → `repo_subdirectory`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — prep branch drops `root_directory` from required+properties; adds optional `repo_subdirectory` string property (`unevaluatedProperties: false` still rejects `root_directory`).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — deleted `configuredBuildRoot`; added `normalizeRepoSubdirectory` (absent/`"."`/`"/"` → `"/"`; strips leading `"./"` and trailing `"/"`; halts `INVALID_CONFIG` at `validation/preflight` on empty-after-strip, absolute non-`/`, or `..` segments) and `assetsDirectoryFor` (`"/"` → verbatim `output_dir`; else `path.posix.relative`, empty → `"."`, escape → `INVALID_CONFIG` naming `output_dir` + `repo_subdirectory`); `assertArtifactAuthority` proves the finalizer pair and package script at `project_root`; `writePublicHeaders(projectRoot, headers)` and `reviewWrapperPath(projectRoot)` dropped the extra params (all `reviewWrapperRelativePath`/`reviewContractRelativePath`/`reviewInstalledFiles`/`installReviewWrapper`/`runReviewDeploy` call sites updated); both `createBuildTrigger` calls pass `root_directory: config.worker.repo_subdirectory`; `projectConfigFromPrep` emits normalized `repo_subdirectory` and `"3.0.0"`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — prep variant required drops `root_directory`; `inputs.optional` gains `repo_subdirectory` (string, "Prep-only; repo-relative path of the workspace artifact root, default `/`"); `output_dir` description notes prep emits `assets.directory` relative to `repo_subdirectory`; added invariant line anchoring build-closure proof/review wrapper/`public/_headers` to `project_root` with `worker.repo_subdirectory` as the Cloudflare root-directory descriptor.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — step 1 proof anchors to `project_root`; step 2 `_headers` path reworded to `project_root` (same rename, no stale term).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `writePrepFixtureHandoff` uses `repo_subdirectory: "/"`; four inline `ProjectDeployConfig` literals renamed + `"3.0.0"`; rerun expectation → `"3.0.0"` (legacy `"1.0.0"` seeds and the `GoLiveEvidence` `"2.0.0"` literal untouched); five new tests: subfolder prep (`assets.directory === "dist"`, wrapper at `projectRoot`), trigger wiring (both `POST /builds/triggers` bodies carry `root_directory: "website"`), escape halt, invalid values (`""`, `"/abs"`, `"../x"`), omitted → `"/"`.

## Tests run

- Red first: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 68 pass / 77 fail; new tests failed with `DeployHalt: INVALID_HANDOFF: handoff schema validation failed: data/inputs must have required property 'root_directory', data/inputs must NOT have unevaluated properties` (expected red — schema rejected `repo_subdirectory`).
- Green: same command → `145 pass, 0 fail, 748 expect() calls`.
- Changed-tests gate: `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify` → parity 13 pass / 0 fail; `contracts: ok` (pre-existing warnings only).
- `bun run test:migrate-deploy-workers:typecheck` → clean.
- `grep -n "root_directory\|configuredBuildRoot" scripts/deploy-core.ts` → only the two trigger call sites (`root_directory: config.worker.repo_subdirectory` at :1465, :1481).

## Known limitations

- `kit/quickref.md:43` still seeds `root_directory: /` — owned by brief-2 per the overall brief, intentionally untouched.
- The worktree had no `node_modules`; `bun install --frozen-lockfile` was run to execute the suite (one pre-existing test shells out to `tsc`). No dependency changes.
- `repo_subdirectory` optional-with-default means an omitted value silently deploys repo root — locked by the brief (default `/`).

## Unverified criteria

- None.
