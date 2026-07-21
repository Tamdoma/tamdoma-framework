# Position

Implement this as a two-file contract correction: first retype the two descriptor entries in the deploy skill's `prep` manifest, then extend the existing manifest-vocabulary regression suite with one explicit prep handoff and three boundary checks. The runtime, shared validator, path resolver, package scripts, and test registration should remain untouched.

The production change is sufficient by itself. `string` already means a non-empty string, while `path` adds repository-relative security and local-existence checks; changing the declarations therefore removes only the checks that do not apply to Cloudflare clone descriptors. `.claude/docs/input-manifests.md` (`Type Reference`, `Path Security Rules`); `.claude/hooks/validation/validate-handoff-schema.ts` (`validatePathInput`, `validateStringInput`). The same retype also removes `output_dir` and `root_directory` from mandatory `verified_inputs`, because that requirement is derived from `type === 'path'` or `source === 'deliverable'`. `.claude/hooks/validation/validate-handoff-schema.ts` (`requiresVerification`, `validateVerifiedInputs`).

No runtime compensation is needed. Prep copies both values as strings into the project deploy config, maps `root_directory: "/"` to `project_root` for artifact-authority preflight, and passes `output_dir` unchanged into the Workers static-assets renderer. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`, `configuredBuildRoot`, `assertArtifactAuthority`, `wranglerConfigFromProject`); `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (`renderWorkersStaticAssetsConfig`). The skill-local JSON schema also already models both fields as strings, so the manifest is the mismatched layer. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (`prep` branch).

# Recommended Direction

1. In `.claude/skills/dev-cf-workers-deploy/SKILL.md`, change only the `prep` entries for `output_dir` and `root_directory` from `type: path` to `type: string`. Describe both as Cloudflare Workers Builds locations inside the server-side repository clone. Preserve the `/` repository-root convention for `root_directory`, and mention its local prep preflight use rather than claiming it is remote-only. The live manifest declares these fields only in `prep`; `bring_up` and `go_live` should remain unchanged. `.claude/skills/dev-cf-workers-deploy/SKILL.md` (`inputs.variants[deploy_action=prep]`).

2. In `.claude/hooks/tests/test-input-manifest-vocabulary.ts`, add a dedicated `prepDeployHandoff(): HandoffObject` fixture beside the existing `deployHandoff`. Populate the global `deploy_action` discriminator plus every one of the seventeen live prep-variant entries explicitly. Use `root_directory: '/'`, `output_dir: 'dist'`, existing fixture-backed paths for `project_root` and `project_config_path`, and `verified_inputs: ['project_root', 'project_config_path']`. Do not derive fixture values from the manifest and do not assert a numeric required-entry count; explicit construction makes future required additions fail until deliberately handled. `.claude/skills/dev-cf-workers-deploy/SKILL.md` (`inputs.required`, `inputs.variants[deploy_action=prep]`); `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (`createFixture`, `deployHandoff`).

3. Add focused assertions in that same file:
   - the canonical prep handoff is valid and reports no descriptor or descriptor-verification error;
   - a non-existent `project_root` is invalid with `Input path "project_root" references non-existent file`;
   - an empty `output_dir` is invalid with `Invalid value for input output_dir: string cannot be empty`;
   - an empty `root_directory` is invalid with `Invalid value for input root_directory: string cannot be empty`.

   These diagnostics come directly from the unchanged validator and prove the intended boundary instead of accepting an unrelated fixture failure. `.claude/hooks/validation/validate-handoff-schema.ts` (`validatePathInput`, `validateStringInput`); `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (`validateHandoffSchema` tests).

4. Run the focused test with its required sandbox preload, then the repository gates:
   - `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts`
   - `bun run hooks:typecheck`
   - `bun run hooks:verify`

   The vocabulary test is already part of the explicit `hooks:selftest` command chain, so this implementation needs no new test file or package-script registration. `package.json` (`hooks:selftest`, `hooks:typecheck`, `hooks:verify`).

# Risks

- **Fixture false negative:** an incomplete prep handoff could fail for a missing field and make negative tests look successful. Build one valid base fixture first, assert it passes, and derive each negative case from that base without mutating it. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (`deployHandoff` and test harness pattern).
- **Accidental safety regression:** including `output_dir` or `root_directory` in `verified_inputs` after the retype would hide whether their verification requirement was actually removed. Keep the list explicit and limited to the two real path entries. `.claude/hooks/validation/validate-handoff-schema.ts` (`requiresVerification`, `validateVerifiedInputs`).
- **Misleading description:** calling `root_directory` exclusively remote would omit its local artifact-authority preflight role. Describe the Cloudflare descriptor semantics and the local preflight interpretation together. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`configuredBuildRoot`, `assertArtifactAuthority`).
- **Scope creep:** edits to validator or runtime code would duplicate behavior already established by the existing type dispatch and deploy preflight. Keep those surfaces unchanged and verify through tests. `.claude/hooks/validation/validate-handoff-schema.ts` (`MANIFEST_VALUE_VALIDATORS`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertArtifactAuthority`).

# Simpler Alternative

The absolute minimum patch is the two manifest type changes with no regression. It would unblock dispatch, but it would not lock the descriptor/local-path boundary or the `verified_inputs` consequence. The recommended two-file patch is still the lowest net-complexity complete implementation because it reuses an already-registered test suite and adds no production abstraction, validator branch, runner entry, or index row. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (live handoff validation coverage); `package.json` (`hooks:selftest`).

# Checklist

- [ ] Retype only prep `output_dir` and `root_directory` to `string`.
- [ ] Rewrite both descriptions around Cloudflare Workers Builds clone-relative semantics.
- [ ] Preserve `/` semantics and disclose `root_directory`'s local prep preflight use.
- [ ] Leave `project_root`, `project_config_path`, other variants, validator code, and runtime code unchanged.
- [ ] Extend `createFixture` only as needed for a valid prep handoff's local files.
- [ ] Add an explicit complete prep handoff fixture with canonical descriptor values.
- [ ] List only `project_root` and `project_config_path` in `verified_inputs`.
- [ ] Prove the canonical handoff passes.
- [ ] Prove missing `project_root` fails with the local-existence diagnostic.
- [ ] Prove each empty descriptor fails with its non-empty-string diagnostic.
- [ ] Run the sandboxed focused test, `hooks:typecheck`, and `hooks:verify`.
- [ ] Confirm the indexed deploy-skill and vocabulary-test descriptions remain accurate; expect no index edit. `.claude/docs/reference-index.md` (deploy-skill and `test-input-manifest-vocabulary.ts` rows).

## Rebuttal Addendum

Claude and Codex agree on the material implementation: two manifest retypes, one existing-test-file extension, explicit prep inputs, descriptor-free `verified_inputs`, exact boundary diagnostics, and no validator/runtime/package/index edits. Claude's correction on fixture plumbing is valid and should be adopted: `createFixture()` already creates the directory used by `project_root` and the file used by `project_config_path`, so implementation should leave that helper unchanged. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (`createFixture`, `FIXTURE_ROOT_RELATIVE`, `PROJECT_CONFIG_RELATIVE`). My checklist's conditional “extend `createFixture` only as needed” should therefore resolve to no edit rather than remaining an implementation option.

Claude's red-then-green ordering is also a useful proof that the regression detects the original mismatch. The one required correction is the command used for both focused runs. The repository's registered hook tests run with `spec-sandbox-preload.ts`, which redirects framework-owned `.spec/` fixture state to a temporary root; the test otherwise resolves `FIXTURE_ROOT_RELATIVE` and creates/removes that directory directly. The red and green commands should therefore both be `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts`, not an unpreloaded direct invocation. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (`FIXTURE_ROOT`, `createFixture`, `cleanupFixture`); `.claude/hooks/tests/harness/spec-sandbox-preload.ts`; `package.json` (`hooks:selftest`). This preserves the repository's fixture-isolation contract while retaining Claude's test-first evidence.

I would also keep the canonical success assertion stronger than `valid: true` alone: explicitly confirm the result contains no `output_dir`, `root_directory`, or descriptor-verification diagnostic. The omitted descriptor keys in `verified_inputs` already exercise the positive contract, while the additional diagnostic check makes the intended boundary visible and protects against a future non-blocking warning path. `.claude/hooks/validation/validate-handoff-schema.ts` (`requiresVerification`, `validateVerifiedInputs`). With those refinements, Claude's execution sequence is the best merged implementation direction and no user decision remains.

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
- Added Codex's independent implementation position from the approved planning synthesis and live execution surfaces.
- Added implementation rebuttal round 1: accepted the no-fixture-plumbing correction and red-then-green order, required sandbox preload for both focused runs, and retained explicit descriptor-diagnostic assertions.
