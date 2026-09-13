# Plan: workers-subfolder-deploy

## Decisions

- D1: `repo_subdirectory` is a new prep-only optional input (default `/`, repo-relative path of the workspace artifact root). It replaces `root_directory` everywhere: the prep manifest variant, `PrepHandoff.inputs`, `deploy-handoff.schema.json`, `ProjectDeployConfig.worker`, `project-deploy.schema.json`, and `deploy.yaml`. `root_directory` is deleted from the input contract and the project config; the Cloudflare Builds trigger field keeps its wire name `root_directory` but is populated from `worker.repo_subdirectory` for both production and preview triggers.
- D2: `project_root` stays `path_class: workspace-artifact-root` and is the local build root, unchanged. `configuredBuildRoot(projectRoot, rootDirectory)` is deleted; `assertArtifactAuthority`, `writePublicHeaders`, and `reviewWrapperPath` anchor to `project_root` directly. `writePublicHeaders` drops its `rootDirectory` parameter.
- D3: `wrangler.jsonc` `assets.directory` is `output_dir` made relative to `repo_subdirectory` (`path.posix.relative`, empty result → `"."`). `output_dir` keeps its documented meaning: static-assets directory inside the connected repo clone. A new `assetsDirectoryFor(worker)` helper is shared by `wranglerConfigFromProject` and `wranglerGoLiveConfigFromProject`; when `output_dir` escapes `repo_subdirectory` (relative result starts with `..` or is absolute) it halts `INVALID_CONFIG` at `validation/preflight` naming both values. Root `/` preserves today's verbatim `output_dir` (`./dist` stays `./dist`).
- D4: `repo_subdirectory` normalization lives in `projectConfigFromPrep` (pure, pre-mutation): absent → `/`; strip leading `./` and trailing `/`; `.` → `/`; halt `INVALID_CONFIG` on empty, absolute non-`/`, or any `..` segment. The normalized value is what `deploy.yaml` stores.
- D5: `deploy.yaml` `_schema_version` bumps `2.0.0` → `3.0.0` (worker shape changes). Old files still load through the owned-region projection, which ignores `worker`; prep rewrites the block. A stale `2.0.0` file read by `readProjectConfig` (bring_up/go_live/review_deploy) fails schema validation and requires re-prep — correct, since the field it relied on no longer exists.
- D6: `dev-cf-workers-setup` is in scope as a producer of the prep handoff: `SmokeProjectInput.root_directory` → `repo_subdirectory` (required, matching the deploy.yaml contract), `writePrepHandoff` emits the new key, its five test fixtures rename the field, and the smoke test asserts the emitted `repo_subdirectory`.
- D7: `local-business-website.md` deployment-intake is in scope as the deploy.yaml seed producer: seed block carries `repo_subdirectory` and `_schema_version: "3.0.0"`, and the operator question names the repo subdirectory instead of "root directory".
- D8: Docs updated: `emit-deploy-config.md` step 1 (proof anchors to `project_root`), `kit/quickref.md` (seed block + version + `repo_subdirectory` semantics), `SKILL.md` (variant input swap, `output_dir` description, one invariant clause). `builds-wiring.md` gets one line noting triggers carry `worker.repo_subdirectory`.
- D9: Out of scope: the satellite deploy skill (design exclusion), `dev-cf-pages-deploy`, other blueprints (no deploy.yaml seed), the `build_command` parser contract (unchanged per done-criterion 3), and any `output_dir` semantic change beyond the documented repo-clone-relative meaning.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `configuredBuildRoot`/`reviewWrapperPath`/`writePublicHeaders`/`assertArtifactAuthority` (~:316-390), `projectConfigFromPrep` (:278-310), `wranglerConfigFromProject`/`wranglerGoLiveConfigFromProject` (~:392-420), `runPrep` (~:1080), trigger creation in `runBringUp` (~:1430-1470).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ProjectDeployConfig.worker` (:34-64), `PrepHandoff.inputs` (:160-190).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — worker required/properties (:21-50); `data/deploy-handoff.schema.json` — prep branch (:42-90).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — prep variant inputs (:24-80), optional inputs (:120-140), invariants.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `writePrepFixtureHandoff` (:530-560), inline config literals (:3285, :3480, :3526, :3615, :4114), `installLiveBringUpStubs` request capture (:430-480).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `writePrepHandoff` (:560-595); `scripts/libraries/setup-contracts.ts` `SmokeProjectInput` (:51-72); `test/setup-core.test.ts` (:121, :159, :301, :408, :460, :541-575).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `prepDeployHandoff` (:1827-1860), config-relative entries test (:2199-2210), empty-descriptor tests (:2236-2255), `canonicalCloudflarePrepHandoff` (:2500-2530).
- `.claude/workspaces/website/blueprints/local-business-website.md` — deployment-intake seed (:907-950).
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — seed block (:29-50), artifact-authority note (:105).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — step 1 (:7).

## Interfaces

- `PrepHandoff.inputs`: `root_directory: string` removed; `repo_subdirectory?: string` added (optional; absent means `/`).
- `ProjectDeployConfig.worker`: `root_directory: string` removed; `repo_subdirectory: string` added (required, normalized); `_schema_version: "3.0.0"`.
- `deploy-handoff.schema.json` prep branch: `root_directory` removed from `required` and `properties`; `repo_subdirectory: { "type": "string" }` added to `properties` only (optional, `unevaluatedProperties: false` still rejects `root_directory`).
- `project-deploy.schema.json`: `_schema_version` const `"3.0.0"`; worker `required` swaps `root_directory` → `repo_subdirectory`; worker `properties` swaps the key.
- `assetsDirectoryFor(worker: ProjectDeployConfig["worker"]): string` — new pure helper in `deploy-core.ts`; halts `INVALID_CONFIG` on escape.
- `writePublicHeaders(projectRoot: string, headers: Record<string, string>)` — drops `rootDirectory`.
- `SmokeProjectInput.repo_subdirectory: string` (required); `writePrepHandoff` emits `repo_subdirectory: project.repo_subdirectory`.
- `BuildTriggerInput.root_directory` unchanged (Cloudflare wire name); call sites pass `config.worker.repo_subdirectory`.

## Checklist (ordered)

1. `contracts.ts`: rename in `ProjectDeployConfig.worker` and `PrepHandoff.inputs`; bump worker `_schema_version` literal to `"3.0.0"`. → `grep -n "root_directory" contracts.ts` empty.
2. `project-deploy.schema.json`: const `"3.0.0"`, worker required/properties swap. → schema requires `repo_subdirectory`, rejects `root_directory`.
3. `deploy-handoff.schema.json`: prep branch drops `root_directory` from required/properties, adds optional `repo_subdirectory` string. → prep handoff with `repo_subdirectory` validates; with `root_directory` fails `unevaluatedProperties`.
4. `deploy-core.ts`: delete `configuredBuildRoot`; `assertArtifactAuthority`/`writePublicHeaders`/`reviewWrapperPath` anchor to `project_root`; add `assetsDirectoryFor` + normalization in `projectConfigFromPrep`; `wranglerConfigFromProject`/`wranglerGoLiveConfigFromProject` use `assetsDirectoryFor`; both `createBuildTrigger` calls pass `config.worker.repo_subdirectory`; `projectConfigFromPrep` emits `repo_subdirectory` and `_schema_version "3.0.0"`. → `grep -n "root_directory\|configuredBuildRoot" deploy-core.ts` shows only the two trigger-call sites passing `worker.repo_subdirectory` into the `root_directory` wire field.
5. `SKILL.md`: prep variant drops `root_directory`, `inputs.optional` gains `repo_subdirectory` ("Prep-only; repo-relative path of the workspace artifact root, default `/`"); `output_dir` description updated; invariant clause added. → manifest parses; `root_directory` absent.
6. `emit-deploy-config.md` step 1, `builds-wiring.md`, `kit/quickref.md` (seed + version + semantics). → `grep -rn "root_directory" .claude/skills/dev-cf-workers-deploy/` empty except the `BuildTriggerInput` wire field and trigger call sites.
7. `dev-cf-workers-setup`: `setup-contracts.ts` field rename, `setup-core.ts` emit, test fixtures + emitted-field assertion. → `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` passes.
8. `local-business-website.md`: seed `repo_subdirectory` + `"3.0.0"`, intake question wording. → `grep -n "root_directory" local-business-website.md` empty.
9. `validate-handoff-schema.test.ts`: `prepDeployHandoff`/`canonicalCloudflarePrepHandoff` rename the field; the config-relative test covers `output_dir` (required) + `repo_subdirectory` (optional); delete the empty-`root_directory` test (plain optional strings get no manifest diagnostic — covered by deploy-core halt test instead). → `bun run hooks:selftest` passes.
10. `deploy-core.test.ts`: rename in `writePrepFixtureHandoff` + 5 inline config literals; `_schema_version` expectations → `"3.0.0"`; new tests — (a) subfolder prep: `repo_subdirectory: "website"`, `output_dir: "website/dist"` → prep succeeds (doubled-path halt gone), `deploy.yaml` carries `repo_subdirectory: "website"`, wrangler `assets.directory === "dist"`, wrapper at `project_root`; (b) live bring-up asserts both trigger POST bodies carry `root_directory: "website"`; (c) escape halt: `output_dir: "dist"` with `repo_subdirectory: "website"` → `INVALID_CONFIG`; (d) invalid `repo_subdirectory` values (`""`, `"/abs"`, `"../x"`) → `INVALID_CONFIG`; (e) omitted `repo_subdirectory` → `worker.repo_subdirectory === "/"`. → `bun run test:cf-workers-deploy` passes.
11. Verify: `bun run test:cf-workers-deploy`, `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`, `bun run hooks:selftest`, `bun run test:migrate-deploy-workers:typecheck`, `bun run hooks:parity && bun run contracts:verify`.

## Verification

- `bun run test:cf-workers-deploy` — full deploy-core suite including the new subfolder/escape/default fixtures; console output is the artifact.
- `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — producer rename.
- `bun run hooks:selftest` — manifest/handoff-schema tests including the renamed fixtures.
- `bun run test:migrate-deploy-workers:typecheck` — strict typecheck of `deploy-core.ts` + `cf-rest.ts` (the repo-wide `tsconfig.skills.json` is red at baseline per learnings; do not use it as a criterion).
- `bun run hooks:parity && bun run contracts:verify` — configured blocking `test` check.
- `grep -rn "root_directory" .claude/skills/dev-cf-workers-deploy .claude/skills/dev-cf-workers-setup .claude/workspaces/website/blueprints` — only `BuildTriggerInput.root_directory` and its two call sites remain.

## Open limitation

- `repo_subdirectory` is optional-with-default at the manifest layer, so a monorepo handoff that omits it silently deploys the repo root — the same silent-wrong-root failure mode as today, now with an explicit fix available. Making it required would contradict the brief's "default `/`". The blueprint seeds it explicitly, which is where the canonical layout is produced.
