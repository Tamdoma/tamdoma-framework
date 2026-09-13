# Implementation brief: workers-subfolder-deploy

## 1. Goal

Add `repo_subdirectory` so the git-connected Workers deploy builds a subfolder of the connected repo: `project_root` stays the local build root, the Cloudflare root-directory descriptor and `wrangler.jsonc` `assets.directory` derive from `repo_subdirectory`, `deploy.yaml` carries it, and `root_directory` leaves the input contract entirely. Plan decisions D1–D9.

## 2. Acceptance criteria

1. Prep handoff accepts optional `repo_subdirectory` (default `/`); `root_directory` is rejected by `unevaluatedProperties` and absent from the manifest, contracts, and schemas.
2. `deploy.yaml` worker block carries `repo_subdirectory` (required, normalized) under `_schema_version "3.0.0"`; `root_directory` is gone.
3. Local build root is `project_root` everywhere: `configuredBuildRoot` deleted; finalizer pair, package script, `public/_headers`, and review wrapper all anchor to `project_root`.
4. `wrangler.jsonc` `assets.directory` = `output_dir` relative to `repo_subdirectory`; escape (`..`/absolute) halts `INVALID_CONFIG`; `/` preserves verbatim `output_dir`.
5. Both `createBuildTrigger` calls pass `worker.repo_subdirectory` as the Cloudflare `root_directory` wire field.
6. `dev-cf-workers-setup` emits `repo_subdirectory` in generated prep handoffs; blueprint seed and quickref carry the new field and `"3.0.0"`.
7. Fixtures: `repo_subdirectory: "website"` + `output_dir: "website/dist"` preps cleanly (no doubled-path halt), emits `assets.directory: "dist"`, and bring-up wires triggers with `root_directory: "website"`; omitted `repo_subdirectory` still works as `/`.
8. `build_command` parser contract unchanged (`bun|npm run <script>` only).

## 3. Read-first

- `plan.md` (this leaf) — decisions D1–D9 and interfaces.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `configuredBuildRoot` (:316), `projectConfigFromPrep` (:278), `assertArtifactAuthority` (:380), `wranglerConfigFromProject` (:392), `runPrep` (:1080), trigger calls (:1430-1470).
- `scripts/libraries/contracts.ts` — `ProjectDeployConfig.worker`, `PrepHandoff`.
- `data/project-deploy.schema.json`, `data/deploy-handoff.schema.json` — worker block, prep branch.
- `test/deploy-core.test.ts` — `writePrepFixtureHandoff` (:530), `installLiveBringUpStubs` (:430), inline config literals (:3285, :3480, :3526, :3615, :4114).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` `writePrepHandoff` (:560); `libraries/setup-contracts.ts` `SmokeProjectInput` (:51).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `prepDeployHandoff` (:1827), config-relative test (:2199), empty-descriptor test (:2248), `canonicalCloudflarePrepHandoff` (:2500).
- `.claude/workspaces/website/blueprints/local-business-website.md` (:907-950); `kit/quickref.md` (:29-50, :105).
- `.pi/agent/skills/implement-issue/ponytail.md` (skill folder) — lazy-senior rules.

## 4. Change list and needed interfaces

- `contracts.ts`: `worker.root_directory` → `repo_subdirectory: string`; `_schema_version` → `"3.0.0"`; `PrepHandoff.inputs` `root_directory` → `repo_subdirectory?: string`.
- `project-deploy.schema.json`: const `"3.0.0"`; worker required/properties swap.
- `deploy-handoff.schema.json`: prep branch drops `root_directory` (required + properties), adds optional `repo_subdirectory` string property.
- `deploy-core.ts`: delete `configuredBuildRoot`; `reviewWrapperPath(projectRoot)` drops config param; `writePublicHeaders(projectRoot, headers)` drops `rootDirectory`; `assertArtifactAuthority` uses `project_root`; new `normalizeRepoSubdirectory` + `assetsDirectoryFor`; `projectConfigFromPrep` emits normalized `repo_subdirectory` + `"3.0.0"`; both trigger calls use `config.worker.repo_subdirectory`.
- `SKILL.md`: prep variant drops `root_directory`; `inputs.optional` gains `repo_subdirectory`; `output_dir` description + one invariant clause.
- `emit-deploy-config.md` step 1; `builds-wiring.md` one line; `kit/quickref.md` seed/version/semantics.
- `dev-cf-workers-setup`: `SmokeProjectInput.repo_subdirectory: string` (required); `writePrepHandoff` emits it; test fixtures + emitted-field assertion.
- `local-business-website.md`: seed `repo_subdirectory` + `"3.0.0"`; intake question wording.
- `validate-handoff-schema.test.ts`: field renames, config-relative test rework, delete empty-`root_directory` test.
- `deploy-core.test.ts`: renames, `"3.0.0"` expectations, five new tests (subfolder prep, trigger wiring, escape halt, invalid values, default `/`).

## 5. Do-not, reasons and exceptions

- Do not change `build_command` parsing or accept `cd`-prefixed commands — done-criterion 3 locks the contract.
- Do not keep `root_directory` as a deploy.yaml field or manifest alias — the brief requires it out of local path math and the term collision is the defect; the only survivor is the Cloudflare `BuildTriggerInput.root_directory` wire field.
- Do not make `repo_subdirectory` manifest-required — the brief fixes default `/`.
- Do not touch the satellite deploy skill (design exclusion), `dev-cf-pages-deploy`, or other blueprints.
- Do not use `tsc -p tsconfig.skills.json` as a gate — red at baseline (158 unrelated errors); use `test:migrate-deploy-workers:typecheck`.
- Do not write leaf artifacts into the worktree `issues/` tree — they belong in the registered checkout only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: scope and interfaces are fixed by plan D1–D9; conflicts come back to B as mismatches, not unilateral edits.

## 6. Ordered steps

1. brief-1: deploy-core code + contracts + schemas + SKILL.md manifest + emit-deploy-config.md + deploy-core.test.ts (new tests red first, then green).
2. brief-2: dev-cf-workers-setup producer rename + its tests, quickref, builds-wiring, blueprint seed.
3. brief-3: validate-handoff-schema.test.ts updates against the landed manifest.
4. B: full verification suite, report, commit.

Advisory size: brief-1 ~6 files / ~35 turns; brief-2 ~6 files / ~25 turns; brief-3 1 file / ~8 turns.

## 7. Commands

Changed-tests gate (all workers): `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Per-brief targeted evidence: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (brief-1), `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` (brief-2), `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` (brief-3).

## 8. Done-when, evidence and report

All acceptance criteria green with pasted command output; `grep -rn "root_directory" .claude/skills/dev-cf-workers-deploy .claude/skills/dev-cf-workers-setup .claude/workspaces/website/blueprints` shows only the `BuildTriggerInput` wire field and its two call sites; blocking checks pass; code committed on the leaf branch.

Changed files and reasons: deploy-core.ts (configuredBuildRoot deleted; normalizeRepoSubdirectory + assetsDirectoryFor added; project_root anchors all local math; triggers wired to worker.repo_subdirectory; _schema_version 3.0.0), contracts.ts (field renames + 3.0.0), project-deploy.schema.json + deploy-handoff.schema.json (field swap, optional repo_subdirectory, 3.0.0), SKILL.md (manifest swap + invariant), emit-deploy-config.md + builds-wiring.md + quickref.md (docs/seed), deploy-core.test.ts (renames + 5 new tests), setup-contracts.ts + setup-core.ts + setup-core.test.ts (producer rename), local-business-website.md (seed + intake question), validate-handoff-schema.test.ts (fixture renames, reworked config-relative test, deleted obsolete empty-descriptor test).
Tests run: `bun run test:cf-workers-deploy` 145 pass / 0 fail (red-then-green: new tests failed INVALID_HANDOFF before the schema change); `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` 17 pass / 2 fail — both git ENOENT environmental, reproduced identically on stashed base; `bun run hooks:selftest` 1321 pass / 0 fail; `bun run test:migrate-deploy-workers:typecheck` clean; `bun run hooks:parity` 13/0; `bun run contracts:verify` ok (pre-existing warnings).
Known limitations: `repo_subdirectory` optional-with-default means an omitted value silently deploys the repo root (locked by brief default `/`); stale `2.0.0` deploy.yaml files fail `readProjectConfig` and require re-prep (intended).
Unverified criteria: none.
