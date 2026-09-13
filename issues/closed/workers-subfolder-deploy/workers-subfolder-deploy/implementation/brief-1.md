# Brief 1: deploy-core + contracts + schemas + manifest + tests

## 1. Goal

Land the `repo_subdirectory` contract in `dev-cf-workers-deploy`: input surface, deploy.yaml schema, local-path math, wrangler `assets.directory` derivation, trigger wiring, and the test suite. Plan D1–D5, D8 (emit-deploy-config.md only).

## 2. Acceptance criteria

1. `PrepHandoff.inputs` drops `root_directory`, gains `repo_subdirectory?: string`; `deploy-handoff.schema.json` prep branch drops `root_directory` from required+properties and adds `repo_subdirectory` as an optional string property.
2. `ProjectDeployConfig.worker` drops `root_directory`, gains required `repo_subdirectory: string`; `_schema_version` becomes `"3.0.0"` in the type, `project-deploy.schema.json` (const + worker required/properties), and `projectConfigFromPrep` output.
3. `configuredBuildRoot` is deleted. `assertArtifactAuthority` proves the finalizer pair and package script at `handoff.inputs.project_root`. `writePublicHeaders(projectRoot, headers)` drops `rootDirectory`. `reviewWrapperPath(projectRoot)` drops the config param (update `reviewWrapperRelativePath`, `reviewContractRelativePath`, `reviewInstalledFiles`, `installReviewWrapper`, `runReviewDeploy` call sites).
4. New `normalizeRepoSubdirectory(value?: string): string` — absent/`"."` → `"/"`; strip leading `"./"` and trailing `"/"`; halt `INVALID_CONFIG` (phase `validation/preflight`, context includes the observed value) on empty-after-strip, absolute non-`/`, or any `..` segment. Called in `projectConfigFromPrep`; normalized value stored in `worker.repo_subdirectory`.
5. New `assetsDirectoryFor(worker: ProjectDeployConfig["worker"]): string` — `repo_subdirectory === "/"` → `output_dir` verbatim; else `path.posix.relative(repo_subdirectory, output_dir)`, empty → `"."`, and halt `INVALID_CONFIG` (phase `validation/preflight`, context naming `output_dir` and `repo_subdirectory`) when the result starts with `..` or is absolute. Used by `wranglerConfigFromProject` and `wranglerGoLiveConfigFromProject` in place of `config.worker.output_dir`.
6. Both `createBuildTrigger` calls in `runBringUp` pass `root_directory: config.worker.repo_subdirectory`.
7. `SKILL.md`: prep variant `required` drops `root_directory`; `inputs.optional` gains `repo_subdirectory` (type string, "Prep-only; repo-relative path of the workspace artifact root, default `/`"); `output_dir` description stays "static-assets directory inside the connected repo clone" and notes prep emits `assets.directory` relative to `repo_subdirectory`; add one invariant line: local build-closure proof, review wrapper, and `public/_headers` anchor to `project_root`, while `worker.repo_subdirectory` is the Cloudflare Workers Builds root-directory descriptor.
8. `emit-deploy-config.md` step 1: proof anchors to `project_root` (the workspace artifact root), not `root_directory`.
9. Tests in `deploy-core.test.ts`: `writePrepFixtureHandoff` uses `repo_subdirectory: "/"`; the five inline `ProjectDeployConfig` literals (:3285, :3480, :3526, :3615, :4114) rename the field; `_schema_version` expectations become `"3.0.0"` (the `"1.0.0"` legacy seeds stay). New tests:
    a. subfolder prep: handoff `repo_subdirectory: "website"`, `output_dir: "website/dist"` → `runPrep` succeeds (no doubled-path halt), `deploy.yaml` `worker.repo_subdirectory === "website"`, `wrangler.jsonc` `assets.directory === "dist"`, wrapper installed at `projectRoot`.
    b. trigger wiring: live bring-up via `installLiveBringUpStubs` on a config with `repo_subdirectory: "website"` → both `POST /builds/triggers` request bodies carry `root_directory: "website"`.
    c. escape halt: `repo_subdirectory: "website"` + `output_dir: "dist"` → `runPrep` rejects `INVALID_CONFIG`.
    d. invalid `repo_subdirectory` (`""`, `"/abs"`, `"../x"`) → `runPrep` rejects `INVALID_CONFIG`.
    e. omitted `repo_subdirectory` → `worker.repo_subdirectory === "/"` (default).
10. `build_command` parser untouched.

## 3. Read-first

- `implementation/brief.md` (overall brief) and `../plan.md`.
- `scripts/deploy-core.ts` — all sites listed in the overall brief read-first.
- `scripts/libraries/contracts.ts`, `data/project-deploy.schema.json`, `data/deploy-handoff.schema.json`, `SKILL.md`, `subroutines/prep/emit-deploy-config.md`.
- `test/deploy-core.test.ts` — `writePrepFixtureHandoff` (:530), `installLiveBringUpStubs` (:430), `prepareReviewDeployFixture`, inline literals.
- `.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files: `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `data/project-deploy.schema.json`, `data/deploy-handoff.schema.json`, `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `test/deploy-core.test.ts`.

Interfaces (exact):
```ts
const normalizeRepoSubdirectory = (value: string | undefined): string
const assetsDirectoryFor = (worker: ProjectDeployConfig["worker"]): string
const writePublicHeaders = async (projectRoot: string, headers: Record<string, string>): Promise<void>
const reviewWrapperPath = (projectRoot: string): string
```
`BuildTriggerInput.root_directory` keeps its name (Cloudflare wire field).

## 5. Do-not, reasons and exceptions

- Do not change `build_command` parsing — locked contract.
- Do not keep `root_directory` anywhere in this skill except `BuildTriggerInput` and its two call sites — the term collision is the defect.
- Do not make `repo_subdirectory` required in the manifest or handoff schema — default `/` is locked.
- Do not add migration shims for old deploy.yaml files — prep rewrites `worker` wholesale; `readProjectConfig` failing on a stale file is the intended behavior.
- Do not touch `dev-cf-workers-setup`, blueprints, quickref, or hooks tests — later briefs own those.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: interfaces above are fixed; conflicts come back to B as mismatches.

## 6. Ordered steps

1. Write the five new tests (criteria 9a–e) plus the fixture/literal renames in `deploy-core.test.ts`; run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and capture red output (new tests must fail — `repo_subdirectory` is rejected by the handoff schema today).
2. `contracts.ts` renames + `"3.0.0"`.
3. `project-deploy.schema.json` + `deploy-handoff.schema.json`.
4. `deploy-core.ts`: delete `configuredBuildRoot`, add helpers, rewire all call sites, trigger fields.
5. `SKILL.md` + `emit-deploy-config.md`.
6. Rerun the targeted suite to green, then the changed-tests gate.

Advisory size: ~7 files, under 35 turns.

## 7. Commands

Changed-tests gate: `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Targeted evidence: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

## 8. Done-when, evidence and report

All criteria green with pasted output; red-then-green evidence for the new tests; `grep -n "root_directory\|configuredBuildRoot" scripts/deploy-core.ts` shows only the two trigger call sites.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
