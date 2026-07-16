# Position

The planning brief has identified the right ownership boundary, and the remaining mechanism should be resolved in favor of **permissive envelope / strict skill-owned inputs**, backed by one cross-skill conformance gate. Do not introduce a shared envelope `$ref` fragment.

The published handoff definition already names the Core Fields and the `outputs` XOR contract, while `skill-shape-contract.md` explicitly leaves handoff definition ownership with that surface. A second machine-readable envelope fragment would become another definition that must remain synchronized with the published owner, recreating the dual-ownership problem in a more centralized form rather than removing it. (`.claude/workflow/orchestrator/handoff-schema.md` — `Core Fields` and `Outputs`; `.claude/workflow/skill-shape-contract.md` — `What This Contract Does Not Govern`)

A shared external `$ref` also clashes with the current parse boundaries. The deploy and anonymizer helpers pass an imported standalone schema directly to a preconfigured Ajv instance, and the changelog parser compiles its standalone schema directly; none of those paths registers or resolves an external envelope schema. Adopting a shared reference would therefore require loader changes across unrelated skill runtimes merely to let local schemas validate fields they do not own. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` — `validateWithSchema`; `.claude/skills/dev-anonymize-dom/libraries/json-schema.ts` — `validateWithSchema`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts` — `validateHandoffSchema` initialization)

The smallest contract-correct shape is for every skill-local schema to require and validate `inputs`, remain open at the handoff root, and stop declaring or requiring `$schema`, `objective`, `mode`, `subroutines`, or `outputs` as envelope properties. A local conditional may inspect an envelope discriminator such as Lens `subroutines` solely to select a stricter `inputs` branch, but the schema must not constrain the discriminator itself. This preserves Lens's route-specific input requirements without letting Lens redefine the envelope. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — root `properties`, `allOf`, and `additionalProperties`; `.claude/skills/dev-lens-connector/SKILL.md` — `Startup`)

The manifest vocabulary fix belongs in the existing handoff/input-manifest validator plus a live authoring-time scan in the hook self-test lane. The runtime validator already owns manifest structure, presence semantics, and value-type checks; adding `integer` there avoids a second validation implementation. The repository's `hooks:selftest` is already the blocking fixture and live-contract lane consumed by `hooks:verify` and `framework:verify`. (`.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestEntry`, `isPresentValue`, and `validateInputsAgainstManifest`; `package.json` — `hooks:selftest`, `hooks:verify`, and `framework:verify`)

# Recommended Direction

## 1. Make local schemas input-only

Apply the ownership rule to all four schemas, not only the three currently failing:

- Preserve JSON Schema dialect metadata (`$schema`) and schema identity metadata (`$id`) because those describe the schema document, not a handoff envelope property.
- At the handoff root, require only `inputs`; keep only the `inputs` property plus input-selecting conditionals that do not validate the carrier field itself.
- Remove envelope-property declarations and requirements for handoff `$schema`, `objective`, `mode`, `subroutines`, and `outputs`.
- Omit root `additionalProperties` or set it to `true`; never use root `additionalProperties: false` or `unevaluatedProperties: false`.
- Preserve each schema's current `inputs` behavior exactly. Keep deploy action branches and changelog proof-source unions strict; keep Lens input-key and route-specific requirements; do not opportunistically tighten anonymizer inputs, which are currently open. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — `inputs.allOf`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — `inputs`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `inputs` and `allOf`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — `inputs`)

This resolves the "single-place permitted field definition" requirement by subtraction: local schemas contain no envelope allowlist at all. The definition surface and its existing hook remain the envelope authority; local schemas cannot drift because they no longer enumerate that vocabulary. The live hook's unconditional required-field set is not identical to the published Core Fields list, so this issue should not claim they are identical or expand into harmonizing them. Conformance fixtures must deliberately satisfy both current surfaces. (`.claude/workflow/orchestrator/handoff-schema.md` — `Core Fields`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema` required-field checks)

## 2. Add one cross-skill envelope conformance gate

Create `.claude/hooks/tests/test-handoff-envelope-conformance.ts` and wire it into `hooks:selftest`.

The test should:

1. Discover skill-local JSON Schema files by basename matching `*handoff*.schema.json` under `.claude/skills/`, and assert that each discovered path has a fixture entry. This prevents a newly added local schema from silently escaping the gate.
2. Construct one full direct-mode `handoff-v1` fixture per skill with every published Core Field, a valid `outputs` object, `user_confirmation.proceed: true`, and skill-valid `inputs`.
3. Validate each fixture through the live `validateHandoffSchema` boundary first, then through its local Ajv 2020 schema. The first assertion proves the orchestrator accepts the handoff; the second proves the receiver accepts the same object.
4. Mutate each fixture's `inputs` into a representative invalid state and assert that the local schema still rejects it. This is the preservation proof that envelope permissiveness did not weaken skill-owned validation.
5. Include a minimal legacy strict-root schema fixture reproducing the old `additionalProperties: false` rejection and assert that the canonical fixture fails against it. That is the durable pre-fix regression proof without copying entire historical schemas into the test corpus.
6. Assert the inventory is exactly the four current schema paths until another local schema is intentionally added with a fixture. The targeted repository inventory currently finds deploy, changelog, Lens, and anonymizer handoff schemas. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`)

The cross-skill gate belongs under `.claude/hooks/tests/` rather than inside any one skill because it verifies an orchestrator-to-receiver intersection. The repository already treats that directory as the hook regression suite run by `hooks:selftest`. (`.claude/docs/reference-index.md` — `.claude/hooks/tests/`; `package.json` — `hooks:selftest`)

## 3. Admit `integer` once, with integer semantics

In `.claude/hooks/types/contracts.ts`, replace the unconstrained `ManifestEntry.type: string` with a shared literal vocabulary that includes `integer`. In `.claude/hooks/validation/validate-handoff-schema.ts`, consume that vocabulary instead of maintaining a separate free-standing string list, then add `integer` to both presence and required-value validation:

- present only when `typeof value === "number"`, finite, and `Number.isInteger(value)`;
- reject fractional, infinite, `NaN`, string, and boolean values;
- report an invalid value as "expected integer" with the actual value/type;
- for an unknown manifest type, name the manifest input key and list the complete permitted vocabulary.

This matches the existing deploy schema, which already declares `build_poll_budget_seconds` as JSON Schema `integer` with a minimum, and the skill manifest, which declares the same key as `type: integer`. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — `build_poll_budget_seconds`; `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `inputs.optional`)

Add `.claude/hooks/tests/test-input-manifest-vocabulary.ts`, also wired into `hooks:selftest`. It should unit-test accepted and rejected integer values, assert the diagnostic contains the offending key and full vocabulary, and scan live `SKILL.md` plus subroutine frontmatter under `.claude/skills/` through the existing `validateManifestStructure` function. That makes vocabulary drift fail during framework verification rather than on the first dispatch. The current CLI manifest command only serializes registry data and does not run structural vocabulary validation, so documentation must stop presenting that query alone as a validation gate. (`.claude/hooks/infrastructure/skill-registry.ts` — `manifest` CLI branch; `.claude/docs/input-manifests.md` — `Testing Your Manifest`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure`)

## 4. Align authoring surfaces

Update the vocabulary and ownership wording in:

- `.claude/workflow/orchestrator/handoff-schema.md` — state that the definition surface owns envelope fields and skill-local schemas validate `inputs` only.
- `.claude/workflow/skill-shape-contract.md` — state the same boundary where it delegates handoff definition ownership.
- `.claude/workflow/orchestrator/input-manifest.md` and `.claude/docs/input-manifests.md` — add `integer`, its exact validation semantics, and the real framework-verification command.
- `.claude/skills/meta-create-skill/kit/skill-template.md` and `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — include `integer` in the inline manifest vocabulary so new skills are not authored from stale templates.
- `.claude/docs/reference-index.md` — update the four schema row purposes to say they validate skill-owned inputs, and index the two new contract tests.

The two current input-manifest references and both skill templates list `string|path|boolean|number|array|enum|object`, so admitting `integer` in code without these edits would leave the authoring vocabulary internally contradictory. (`.claude/workflow/orchestrator/input-manifest.md` — `Schema` and `Type Reference`; `.claude/docs/input-manifests.md` — `Schema Reference`; `.claude/skills/meta-create-skill/kit/skill-template.md` — input manifest example; `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — input manifest example)

# Risks

1. **A standalone skill runner no longer rejects envelope defects through its local schema.** That is the intended ownership result, not an accidental loss: the canonical spawn lane validates the envelope before the skill runs. Tests must call the live hook boundary before the local schema so this trust boundary stays visible. (`.claude/docs/framework-overview.md` — `Level 4: Skills`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema`)
2. **Lens can accidentally lose route-specific input enforcement.** Remove its root envelope enum/allowlist, but retain the existing conditional selection of `inputs` requirements or prove equivalent enforcement through its startup validator and fixtures. Do not simply delete the entire root `allOf`. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `allOf`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — `validateHandoff`)
3. **A discovery test can silently under-match.** Assert both directions: every discovered basename has a fixture, and every fixture path exists and matches the discovery rule. The four current files do not share one directory or one exact filename, so directory-specific discovery is insufficient. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`)
4. **`integer` can be admitted structurally but still behave like `number`.** Separate tests for `7`, `7.5`, `NaN`, infinity, and string `"7"` are necessary at both `isPresentValue` and required-input validation call sites. (`.claude/hooks/validation/validate-handoff-schema.ts` — `isPresentValue` and `validateInputsAgainstManifest`)
5. **The existing definition/hook required-field mismatch can distract implementation.** Record it, build fixtures valid under both, and leave any validator harmonization for a separate issue because the operator explicitly excluded changes to the orchestrator validator's requirements. (`.claude/workflow/orchestrator/handoff-schema.md` — `Core Fields`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema`)

# Simpler Alternative

The tempting patch is to change `additionalProperties` to `true` in the three failing schemas, add `integer` to `ALLOWED_TYPES`, and stop. That would unblock the observed dispatch, but it would leave every local schema still restating selected envelope fields, leave the anonymizer on a different conceptual model, omit a cross-skill intersection invariant, and allow the next manifest vocabulary typo to survive until dispatch. It fixes this incident but not the ownership failure that caused it. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`; `.claude/hooks/validation/validate-handoff-schema.ts` — `ALLOWED_TYPES`)

# Checklist

## Contract and schema shape

- [ ] Amend `handoff-schema.md` and `skill-shape-contract.md` with the locked envelope/input ownership rule.
- [ ] Convert all four local schemas to open handoff roots that require and validate only `inputs`.
- [ ] Remove local declarations of handoff `$schema`, `objective`, `mode`, `subroutines`, and `outputs`, except non-validating discriminator inspection used solely to select an input branch.
- [ ] Preserve deploy action-branch strictness, changelog proof-source strictness, Lens route-specific input requirements, and anonymizer's current input behavior.
- [ ] Add structural assertions that no discovered local schema closes the handoff root or defines `outputs` as a locally owned property.

## Cross-skill conformance

- [ ] Add `test-handoff-envelope-conformance.ts` with one full canonical direct-mode handoff per local schema.
- [ ] Validate every fixture through the live hook and then its local schema.
- [ ] Add one invalid-input mutation per skill and assert rejection.
- [ ] Add the legacy strict-root rejection proof.
- [ ] Assert discovery-to-fixture and fixture-to-discovery completeness.
- [ ] Wire the test into `hooks:selftest` and therefore `hooks:verify` / `framework:verify`.

## Manifest vocabulary

- [ ] Define one typed manifest vocabulary including `integer` and reuse it in structural validation.
- [ ] Implement finite-integer presence and value validation.
- [ ] Include the offending key and full permitted vocabulary in unknown-type diagnostics.
- [ ] Add unit cases for valid integer, fraction, string, boolean, `NaN`, and infinity.
- [ ] Add a blocking live scan of skill and subroutine input manifests using `validateManifestStructure`.
- [ ] Confirm the live scan passes with `dev-cf-workers-deploy` unchanged at `type: integer`.

## Documentation and verification

- [ ] Update both input-manifest docs and both skill-authoring templates with `integer` semantics.
- [ ] Correct the CLI documentation so registry output is described as inspection, while the new self-test/framework verification is the authoring gate.
- [ ] Update reference-index purposes for the four local schemas and add rows for both new tests.
- [ ] Run the two new tests directly; `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `bun run test:cast-draft-changelog`; `bun run test:lens-connector`; `bun test .claude/skills/dev-anonymize-dom/test`; `bun run hooks:verify`; and `bun run framework:verify`.
- [ ] Confirm no orchestrator validator requirement changed and no consumer configuration was touched.

## Rebuttal Addendum

Claude and Codex agree on the main architecture: reject an external envelope `$ref`, enforce the ownership boundary through a hooks self-test, and admit `integer` with true integer semantics. Claude also correctly identifies the existing `test-handoff-schema-*` naming family and the otherwise easy-to-miss `dev-cf-workers-setup/test/setup-core.test.ts` importer of the deploy schema; both should be carried into synthesis. (`package.json` — `hooks:selftest`; `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — deploy schema import)

Two material corrections remain.

1. **Opening the root is not enough to make a schema input-only.** Claude says local schemas should not restate the envelope, but its execution direction only relaxes `additionalProperties` in the three strict schemas and explicitly leaves `dev-anonymize-dom` unchanged. All four live schemas would therefore continue to declare or require handoff `$schema`; three would continue to declare `outputs`; deploy, changelog, and Lens would continue to declare other envelope properties. That removes the immediate rejection but preserves four parallel envelope descriptions and fails the brief's acceptance criterion that local schemas not restate the envelope. The smallest contract-correct fix is still to convert all four schemas to require and validate `inputs` only, preserving schema-document `$schema`/`$id` metadata and Lens's non-rejecting conditional inspection of `subroutines`, while removing envelope properties from the local `properties` maps. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — root `required` and `properties`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — root `required` and `properties`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — root `required`, `properties`, and `allOf`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — root `required` and `properties`)

   Verification should statically assert the stronger ownership rule: every discovered skill-local handoff schema has an open root, requires `inputs`, does not define envelope `outputs`, and does not require handoff `$schema`. The canonical fixture plus an invalid-input mutation then proves both halves of the boundary. Keep a minimal legacy strict-root fixture in the test so the pre-fix rejection remains an executable regression proof; a one-time verification note is not durable coverage.

2. **Do not turn `skills:scan` into a second manifest-validation path.** Claude is right that `skills:scan` is an authoring-time command, but the scanner's own file contract says it reads markdown/filesystem shape only and does not duplicate runtime validation; its report vocabulary, exit codes, and tests are specialized around size, catalog, subroutine, and migration-shape findings. `skill-shape-contract.md` names the same bounded ownership. Importing the runtime handoff validator into that scanner would violate an existing separation to avoid adding a new test file. (`.claude/hooks/scripts/scan-skill-shape.ts` — file header, `FindingKind`, and `scanRepo`; `.claude/workflow/skill-shape-contract.md` — `What This Contract Does Not Govern`)

   Put the live authoring gate in a dedicated `.claude/hooks/tests/test-input-manifest-vocabulary.ts`, which is still authoring-time because `hooks:selftest` blocks `hooks:verify` and `framework:verify`. Reuse the existing frontmatter extraction and manifest loaders, then call the already-exported `validateManifestStructure` for every skill and subroutine manifest; do not reimplement YAML parsing or vocabulary checks. (`.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`; `.claude/hooks/infrastructure/skill-registry.ts` — `findSkillFiles` and loaded `inputs`; `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure` export; `package.json` — `hooks:selftest`, `hooks:verify`, and `framework:verify`)

For the shared vocabulary, prefer one literal tuple/type in `.claude/hooks/types/contracts.ts` consumed by `validate-handoff-schema.ts` and the manifest-vocabulary test, instead of exporting the validator's current mutable `string[]`. `ManifestEntry.type` is presently an unconstrained `string`; making it the shared union removes the code-level vocabulary split while the boundary validator still rejects external YAML values with a key-plus-vocabulary diagnostic. (`.claude/hooks/types/contracts.ts` — `ManifestEntry`; `.claude/hooks/validation/validate-handoff-schema.ts` — `ALLOWED_TYPES`, `validateManifestEntry`, `isPresentValue`, and `validateInputsAgainstManifest`)

With those corrections, Claude's remaining recommendations should merge: use the existing hook-test lane and naming convention, discover rather than merely hardcode schema coverage, update all schema-importing regression tests (including the setup test), keep the orchestrator validator unchanged, and add integer cases at both presence and required-value validation sites.

### Round 2 — Response to Claude's Rebuttal

Claude's rebuttal adopts both material corrections from round 1: all local schemas become input-only, and live manifest vocabulary validation reuses `validateManifestStructure` instead of extending `scan-skill-shape.ts`. That closes the two architectural disputes. I accept two of Claude's remaining refinements, narrow the third, and add the two grounded coverage corrections found in this pass.

1. **Drop the frozen four-path inventory assertion.** Claude is right. Bidirectional discovery-to-fixture completeness already proves set equality when the test requires every discovered schema to have a fixture and every fixture path to exist and match the discovery rule. A separate assertion naming the exact four current paths adds maintenance work but no additional escape prevention. Keep the discovered paths in failure diagnostics, but do not freeze their present names as an independent invariant. The current bounded inventory is still the same four schemas. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`)

2. **Adopt a mechanical Lens discriminator rule.** The carve-out should not remain judgment-shaped. For the Lens schema, the handoff root must require only `inputs` and expose only `inputs` in root `properties`; `subroutines` may appear only inside an `allOf[*].if` predicate used to select an input branch; the corresponding `then` may constrain only `inputs`; and no `else`, root declaration, or branch consequence may constrain an envelope field. This preserves the live schema's route-to-required-input mapping without retaining its current root enum or envelope allowlist, and it gives the conformance test a finite tree shape to inspect. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — root `properties`, `allOf[*].if`, and `allOf[*].then`; `.claude/skills/dev-lens-connector/SKILL.md` — `Dispatch` and `Startup`)

3. **Normalize anonymizer, but preserve the correct behavior boundary.** Claude is right that anonymizer changes should be normalization-only and must carry explicit preservation coverage. The preserved behavior is its current `inputs` contract plus acceptance of a canonical handoff. Its entire local-schema acceptance set cannot remain unchanged: removing the handoff `$schema` requirement and local `outputs` declaration intentionally broadens acceptance of envelope shapes, because envelope rejection is the behavior this issue removes from every local schema. Test canonical acceptance and representative invalid `inputs`; do not preserve rejection of malformed envelope fields at this downstream boundary. (`.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — root `required`, root `properties`, and `inputs`; `.claude/workflow/orchestrator/handoff-schema.md` — `Core Fields`)

4. **Carry Claude's missing authoring-template finding.** `.claude/skills/_template/SKILL.md` duplicates the same seven-type manifest vocabulary as both input-manifest references and both meta-create-skill templates, so all five authoring surfaces must add `integer` in the same implementation sweep. (`.claude/skills/_template/SKILL.md` — input manifest example; `.claude/skills/meta-create-skill/kit/skill-template.md` — input manifest example; `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — input manifest example; `.claude/workflow/orchestrator/input-manifest.md` — manifest schema examples; `.claude/docs/input-manifests.md` — `Schema Reference`)

5. **Correct the reference-index work item.** The index has direct rows for the deploy, changelog, and Lens schema files, but only a parent-skill row for anonymizer. Synthesis should therefore require three existing schema-row updates plus one new direct anonymizer-schema row, then add rows for the two new hook tests. (`.claude/docs/reference-index.md` — Skills rows for `cast-draft-changelog`, `dev-anonymize-dom`, `dev-cf-workers-deploy`, and `dev-lens-connector`; Hooks row for `.claude/hooks/tests/`)

No planning fork remains after these refinements. Synthesis can merge the input-only schema rule, the structurally bounded Lens predicate, discovery/fixture set equality without a frozen inventory, canonical-plus-invalid-input preservation coverage, the dedicated manifest-vocabulary self-test, the shared typed vocabulary with integer semantics, and the complete authoring/index update surface.

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Added Codex's independent planning position; recommended input-only local schemas, cross-skill hook conformance, and authoring-time integer vocabulary enforcement.
- 2026-07-16: Planning rebuttal round 1 — accepted Claude's hooks-test placement and importer coverage, while correcting permissive-root-only ownership and preserving the static scanner/runtime-validator boundary.
- 2026-07-16: Planning rebuttal round 2 — accepted Claude's dynamic inventory and structural Lens refinements, narrowed anonymizer preservation to the owned input boundary, and added the missing `_template/SKILL.md` and anonymizer index-row work.
