# Position

The planning brief identifies the correct root cause: `output_dir` and `root_directory` are Cloudflare Workers Builds descriptors, but the `prep` input manifest declares them as local `path` values, so the shared validator applies repository-path security, local existence checks, and `verified_inputs` enforcement to the wrong kind of data. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep]`; `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`, `requiresVerification`)

Retyping both fields to `string` is not a workaround; it aligns the skill manifest with the skill-local deploy schema, which already declares both fields as JSON strings, and with the shared input-manifest vocabulary, where `string` means a required non-empty string while `path` carries filesystem security semantics. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` `inputs.output_dir`, `inputs.root_directory`; `.claude/docs/input-manifests.md` `Type Reference`)

The retype preserves the meaningful safety boundaries. `project_root` and `project_config_path` remain `path` inputs, while a non-`"/"` `root_directory` is resolved relative to `project_root` and checked by deploy preflight before config emission; `output_dir` remains intentionally untransformed when written as the Wrangler assets directory. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep]`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `configuredBuildRoot`, `assertArtifactAuthority`, `wranglerConfigFromProject`; `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig`)

# Recommended Direction

Apply the operator-locked retype in the `prep` variant only:

- Change `output_dir` to `type: string` and describe it as the Cloudflare Workers Builds static-assets directory descriptor inside the connected repository clone. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required[output_dir]`)
- Change `root_directory` to `type: string` and describe it as the Cloudflare Workers Builds root-directory descriptor, explicitly retaining `/` as the repository-root convention. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required[root_directory]`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `configuredBuildRoot`)
- Do not edit `validatePathInput`, `resolveRepoPathField`, deploy runtime code, or the shared renderer; those surfaces already behave correctly for their declared responsibilities. (`.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`; `.claude/hooks/infrastructure/paths.ts` `resolveRepoPathField`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `wranglerConfigFromProject`; `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig`)

Place the regression in `.claude/hooks/tests/test-input-manifest-vocabulary.ts`. That file already owns live-manifest typed-input semantics, creates the required deploy path fixtures, builds `dev-cf-workers-deploy` handoffs, and is already registered in `hooks:selftest`; extending it avoids a second deploy-handoff fixture harness and new package-script wiring. (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`, `createFixture`; `package.json` `hooks:selftest`; `.claude/docs/reference-index.md` row `.claude/hooks/tests/test-input-manifest-vocabulary.ts`)

Add a prep-specific handoff fixture that fills every required prep input, lists only the genuine local paths (`project_root`, `project_config_path`) in `verified_inputs`, and proves all four boundaries in the brief: canonical `/` and `dist` values pass, missing `project_root` still fails, empty descriptor strings fail, and omission of the descriptors from `verified_inputs` creates no error. (`.claude/hooks/validation/validate-handoff-schema.ts` `validateStringInput`, `validateVerifiedInputs`; `.claude/hooks/tests/test-input-manifest-vocabulary.ts` `FIXTURE_ROOT_RELATIVE`, `createFixture`)

No `reference-index.md` edit is needed for the manifest retype or the proposed test extension: the deploy row does not state these input types, and the test row already claims typed-input semantic coverage. (`.claude/docs/reference-index.md` rows `.claude/skills/dev-cf-workers-deploy/`, `.claude/hooks/tests/test-input-manifest-vocabulary.ts`)

# Risks

- **Low — incomplete prep fixture:** A test that omits unrelated required prep fields could fail before exercising descriptor semantics. Fill the complete active variant and assert the exact descriptor/path diagnostics, not only `valid`. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep]`; `.claude/hooks/validation/validate-handoff-schema.ts` `activeVariantInputs`, `validateManifestInput`)
- **Low — accidental safety regression:** If `project_root` is omitted from `verified_inputs` or changed from `path`, the passing case would no longer prove the intended split between local paths and remote descriptors. Keep `project_root` unchanged and assert the non-existent-path error separately. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required[project_root]`; `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`, `validateVerifiedInputs`)
- **Low — description overstatement:** `root_directory` also drives local preflight against `project_root`, so its wording should describe the Cloudflare descriptor without claiming it has no local consumer. The runtime uses the same descriptor to locate the corresponding build root before mutation. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `configuredBuildRoot`, `assertArtifactAuthority`)

# Simpler Alternative

The retype is already the simplest correct production change. The only simplification is test placement: extend the existing live typed-input regression file instead of creating a new test file and adding another entry to the long `hooks:selftest` command. (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `live deploy validation rejects or accepts`; `package.json` `hooks:selftest`)

Do not replace the retype with a global validator exemption, a new descriptor type, or fabricated local directories. Those options either weaken every real `path` input, exceed the operator-locked scope, or make an incorrect Cloudflare value appear valid. (`.claude/docs/input-manifests.md` `Path Security Rules`; `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`; `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig`)

# Checklist

- [ ] Retype only `prep.output_dir` and `prep.root_directory` from `path` to `string`; leave every `project_root` declaration unchanged. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants`)
- [ ] Rewrite both descriptions with Cloudflare Workers Builds descriptor semantics; retain the `/` repository-root convention for `root_directory`. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep]`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `configuredBuildRoot`)
- [ ] Extend `.claude/hooks/tests/test-input-manifest-vocabulary.ts` with a complete prep handoff fixture using `root_directory: "/"` and `output_dir: "dist"`. (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`, `createFixture`)
- [ ] Assert the canonical prep handoff passes with `verified_inputs` containing only `project_root` and `project_config_path`. (`.claude/hooks/validation/validate-handoff-schema.ts` `validateVerifiedInputs`)
- [ ] Assert a non-existent `project_root` still fails with the local existence diagnostic. (`.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`)
- [ ] Assert empty `output_dir` and empty `root_directory` each fail the non-empty string rule. (`.claude/hooks/validation/validate-handoff-schema.ts` `validateStringInput`)
- [ ] Run the focused test, then `bun run hooks:typecheck` and `bun run hooks:verify`. (`package.json` `hooks:typecheck`, `hooks:verify`)
- [ ] Spot-check the deploy and typed-input test rows in `reference-index.md`; leave them unchanged unless implementation changes their described ownership. (`.claude/docs/reference-index.md` rows `.claude/skills/dev-cf-workers-deploy/`, `.claude/hooks/tests/test-input-manifest-vocabulary.ts`)

## Rebuttal Addendum

Claude confirms the substantive production decision: this is a manifest type mismatch, the two `prep` descriptors should become non-empty strings, the generic path validator should remain unchanged, and deploy-core preflight is the accepted local guard for `root_directory`. I accept that agreement and the proposed four regression boundaries. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep]`; `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`, `validateStringInput`, `requiresVerification`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `configuredBuildRoot`, `assertArtifactAuthority`)

I disagree only with creating a dedicated test file. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` already owns blocking live-manifest typed-input semantics, already constructs and validates `dev-cf-workers-deploy` handoffs through `validateHandoffSchema`, and is already registered in `hooks:selftest`; a prep-specific helper and cases there exercise the shipped `SKILL.md` declaration without introducing another test entry. (`.claude/docs/reference-index.md` row `.claude/hooks/tests/test-input-manifest-vocabulary.ts`; `.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`, `createFixture`, live deploy validation cases; `package.json` `hooks:selftest`)

The invariant test is a useful fixture-pattern example but not the correct ownership signal: its indexed responsibility is operator-invariant propagation, and the package runner enumerates test files explicitly rather than discovering every new file. Claude's dedicated-file proposal therefore adds a new file, `hooks:selftest` wiring, and a new reference-index row for no additional behavioral coverage. (`.claude/docs/reference-index.md` row `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`; `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` temp-project setup; `package.json` `hooks:selftest`)

One fixture-detail correction should carry into synthesis: the live `prep` variant currently has seventeen required entries, not fifteen, so the test should derive its completeness from the live manifest contract and fill every named entry rather than encoding the peer's count in prose or assertions. (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required`)

The smallest grounded resolution is therefore to keep Claude's production direction and assertions, but place them in the existing typed-input vocabulary test as Codex recommended. This preserves focused ownership while avoiding a parallel harness and registration work. (`.claude/docs/reference-index.md` row `.claude/hooks/tests/test-input-manifest-vocabulary.ts`; `.claude/hooks/tests/test-input-manifest-vocabulary.ts` `createFixture`; `package.json` `hooks:selftest`)

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
- Added Codex's independent planning position from the planning brief and live framework surfaces.
- Added Codex's planning rebuttal: accepted the peer's production direction and regression boundaries, retained the existing typed-input test as the lowest-complexity placement, and corrected the prep-required-input count.
