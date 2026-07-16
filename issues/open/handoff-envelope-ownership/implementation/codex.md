# Position

The approved planning decision is implementable with the repository's existing schema, registry, validator, and hooks-selftest primitives. It does not need a shared envelope schema, a new runtime validator, or an extension to the static skill-shape scanner. The smallest safe implementation is a sequenced contract repair: establish the shared manifest-type vocabulary first, convert the four local schemas second, add one cross-skill ownership gate third, then align the narrow authoring surfaces and index rows. The existing validator already exports `validateManifestStructure`, `validateOneOfGroups`, and `validateHandoffSchema`; the skill registry exposes the live skill inventory; the subroutine registry exposes the existing input-manifest loader; and `hooks:selftest` is already the blocking family for handoff-schema invariants. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `package.json`)

The order matters. `dev-cf-workers-deploy/SKILL.md` already declares `build_poll_budget_seconds` as `type: integer`, while `validateManifestStructure` checks every required, optional, and variant entry against the current seven-value `ALLOWED_TYPES` list. A canonical deploy fixture sent through `validateHandoffSchema` therefore cannot become green until the vocabulary repair lands, even when the fixture omits that optional value. (`.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/hooks/validation/validate-handoff-schema.ts`)

The implementation brief is still its seed-time pending scaffold even though the issue is now in `I-draft`. This position therefore treats the approved `planning/plan.md` as the binding decision contract and recommends that implementation synthesis turn the scaffold into the ordered execution contract before the issue advances to `I-ready`. (`issues/open/handoff-envelope-ownership/implementation/plan.md`; `issues/open/handoff-envelope-ownership/planning/plan.md`)

# Recommended Direction

## 1. Establish one typed manifest vocabulary before adding dependent tests

Define `MANIFEST_INPUT_TYPES` as one exported readonly literal tuple in `.claude/hooks/types/contracts.ts`, derive `ManifestInputType` from that tuple, and change `ManifestEntry.type` from `string` to `ManifestInputType`. Import the tuple and type into `validate-handoff-schema.ts`; remove the local `ALLOWED_TYPES` array; use the shared tuple for membership checks and for the complete allowed-values diagnostic. This keeps runtime validation, compile-time typing, and error text sourced from one value without adding a second abstraction. `ManifestEntry.type` is currently an unconstrained string and `ALLOWED_TYPES` currently has one validation consumer, so this is a direct reshape of existing code. (`.claude/hooks/types/contracts.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`)

Add the `integer` branch at both existing semantic sites:

- `isPresentValue`: present only when the value is a number, finite, and an integer.
- `validateInputsAgainstManifest`: reject non-numbers as the wrong type and reject non-finite or fractional numbers as invalid integer values.

Keep the `number` branch unchanged. Do not coerce numeric strings, round fractions, or accept `NaN`/infinity. Those two functions are the existing presence and typed-value boundaries, so no third integer helper is needed unless synthesis finds that a tiny pure predicate materially removes duplication. (`.claude/hooks/validation/validate-handoff-schema.ts`)

Put all integer behavior coverage in the new `.claude/hooks/tests/test-input-manifest-vocabulary.ts`; do not also add integer cases to `test-validate-handoff-schema-invariants.ts`, whose live responsibility is operator-invariant propagation, workspace boundaries, supersession, delta behavior, and validator caching. The dedicated test can exercise both public paths without exporting new internals: use `validateOneOfGroups` with a synthetic integer one-of manifest to hit presence semantics, and use `validateHandoffSchema` with the live deploy manifest to hit typed-input semantics. Use the same case table for `7`, `7.5`, `"7"`, `NaN`, infinity, and boolean so the two sites cannot drift. (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`)

For the live vocabulary scan, iterate `getSkillRegistry().skills` and validate each non-null `inputs` object with `validateManifestStructure`. Discover subroutine markdown paths only to derive `<skill>/<partition/name>` identities, then load their manifests through `loadSubroutineInputs` and validate each non-null result through the same function. Do not copy YAML parsing or manifest validation into the test, and do not call or extend `scan-skill-shape.ts`; the registry and subroutine loader already centralize frontmatter parsing through `frontmatter-utils`. (`.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/hooks/infrastructure/frontmatter-utils.ts`; `.claude/hooks/scripts/scan-skill-shape.ts`)

## 2. Convert the four schemas with root-only edits

For deploy, changelog, and anonymizer, preserve the schema-document `$schema`, optional `$id`, root `type`, and the complete existing `properties.inputs` subtree. Set root `required` to exactly `["inputs"]`, reduce root `properties` to only `inputs`, and remove or set root `additionalProperties` to `true`. Do not touch strictness inside `inputs`: deploy's branch `unevaluatedProperties: false`, changelog's closed proof-source unions, and anonymizer's current open input payload are each skill-owned behavior. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`)

For Lens, make the same root change but retain its five root `allOf` entries in the exact approved shape: each `if` may inspect only top-level `subroutines`, each matching `then` may constrain only `inputs`, and no `else` is permitted. Remove the root `subroutines` property declaration and enum; the conditional predicates may still inspect an undeclared envelope property under JSON Schema 2020-12 while the open root allows the orchestrator-owned envelope through. The current five branches already have the desired predicate/consequence split, so the safe change is subtraction from `required`, `properties`, and `additionalProperties`, not a rewrite of the route conditions. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`)

Do not edit the local parsers or their returned domain types merely because the schemas become input-only. The changelog parser still normalizes its skill-owned inputs and chooses its local log-path default, while the anonymizer parser still returns the complete canonical handoff supplied by the orchestrator; neither consumer needs a parallel envelope model for this change. (`.claude/skills/cast-draft-changelog/scripts/lib/types.ts`; `.claude/skills/dev-anonymize-dom/libraries/parse-handoff.ts`)

One existing changelog regression must be deliberately rewritten rather than deleted: `OUTPUT_PATH_REJECTED_BY_SCHEMA` currently proves that the local schema rejects an envelope-owned `outputs.output_path`. After the ownership repair that rejection is intentionally removed. Move the unexpected field into `inputs` and rename the case to prove the still-owned closed-input boundary instead; keep `SCHEMA_REJECTS_UNKNOWN_PROOF_TYPE` unchanged. (`.claude/skills/cast-draft-changelog/test/run-fixtures.ts`)

The Lens startup prose currently says `$schema` is required by `data/lens-connector-handoff.schema.json`. If that parenthetical remains after conversion it will be false. Rewrite only that pointer so canonical envelope validation owns `$schema` and the local file is described as the input schema; do not remove the skill's expectation that it receives a canonical handoff. (`.claude/skills/dev-lens-connector/SKILL.md`; `.claude/workflow/orchestrator/handoff-schema.md`)

## 3. Add one executable ownership gate

Create `.claude/hooks/tests/test-handoff-schema-conformance.ts` using the existing standalone Bun harness style. Discover normalized repo-relative paths matching `.claude/skills/**/*handoff*.schema.json`. Keep a typed fixture map keyed by schema path, then compare sorted discovered keys and fixture-map keys in both directions. Report the discovered paths, missing fixture keys, and stale fixture keys in failures. Do not assert that the inventory contains exactly four paths; set equality already makes any new schema require an explicit fixture. (`.claude/hooks/tests/test-handoff-schema-ownership.ts`; `.claude/skills/`; `package.json`)

For every discovered schema, assert:

- root `required` is exactly `["inputs"]`;
- root `properties` has exactly the `inputs` key;
- root `additionalProperties` is not `false` and root `unevaluatedProperties` is not `false`;
- non-Lens schemas have no root applicator that can reintroduce envelope constraints;
- Lens `allOf` has only `if`/`then` branches, every `if` selects through `subroutines`, every `then` constrains only `inputs`, and no branch has `else`.

Then run one canonical fixture per schema through `validateHandoffSchema` first and the compiled local Ajv 2020 schema second. Build every fixture from one shared canonical envelope factory carrying the published Core Fields (`$schema`, `id`, `mode`, `skill`, `inputs`, `outputs`, `user_confirmation`) plus `objective`; specialize only `skill`, `inputs`, `subroutines`, and paths. Create any required repo-local test files under one temporary `.spec` directory and clean them with the existing hook-test setup/cleanup pattern so deploy and anonymizer path verification passes the live hook. (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/tests/test-handoff-schema-ownership.ts`)

Use these minimal owned-input fixtures and mutations:

- deploy: a valid `go_live` branch with existing `project_root`, `project_config_path`, and `registry_path`; mutate `deploy_action` to an unsupported value;
- changelog: `workspace_root` plus a valid `git-workspace` proof source; mutate the proof-source discriminator;
- Lens: `connectors/provision` with `project_name` and `mockup_host`; remove `mockup_host`;
- anonymizer: existing `dist_path` and `network_config_path` plus `site_seed`; remove `site_seed`.

Assert the valid fixture passes both layers and the mutation fails the local layer. Keep a small inline `LEGACY_STRICT_ROOT_SCHEMA` that allows only the former local envelope subset with `additionalProperties: false`, and assert a canonical fixture fails it. An inline named constant is durable regression evidence without creating an otherwise unused fixture directory. (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json`)

Append both new test commands to `hooks:selftest` adjacent to the existing handoff-schema tests. Because `hooks:verify` invokes `hooks:selftest` and `framework:verify` invokes `hooks:verify`, no additional script lane is required. (`package.json`)

## 4. Align authoring vocabulary and index descriptions last

Add `integer` with the exact finite-whole-number semantics to both input-manifest references and to the vocabulary comments in `_template/SKILL.md` plus the two meta-create-skill templates. Correct the input-manifest guide so the CLI `manifest` command is described as registry inspection; the new hooks self-test is the authoring-time vocabulary gate. The CLI branch currently serializes the selected registry entry and does not call structural validation. (`.claude/docs/input-manifests.md`; `.claude/workflow/orchestrator/input-manifest.md`; `.claude/skills/_template/SKILL.md`; `.claude/skills/meta-create-skill/kit/skill-template.md`; `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`; `.claude/hooks/infrastructure/skill-registry.ts`)

Update the three existing direct schema rows in `.claude/docs/reference-index.md` so they describe skill-owned input validation, add the missing direct anonymizer schema row, and add rows for both new hook tests. Do not manufacture a validator row as part of this issue: the current index has no direct `validate-handoff-schema.ts` row, and the approved plan only requires the three corrections, one schema-row addition, and two test rows. (`.claude/docs/reference-index.md`)

# Risks

1. **Test dependency inversion.** If the conformance test lands before `integer` is admitted, the deploy fixture fails in the live hook for the manifest vocabulary defect rather than the envelope defect. Keep the vocabulary change first and make the failure message show which layer rejected the fixture. (`.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/hooks/validation/validate-handoff-schema.ts`)
2. **Accidental input weakening.** Large JSON rewrites could alter nested strictness while removing root fields. Review diffs at `properties.inputs` granularity and retain the existing skill suites plus one invalid mutation per schema. (all four skill-local schema files)
3. **Lens conditional escape.** A future branch could constrain an envelope field through `then`, `else`, or another root applicator while root `properties` still looks input-only. The structural Lens walker must inspect the applicator tree, not only root keys. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`)
4. **False-complete manifest scan.** Subroutine discovery and manifest loading are separate responsibilities; the test must report every discovered subroutine manifest identity it attempted, so a loader returning null for a file that visibly declares `inputs` cannot silently disappear from coverage. (`.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/hooks/infrastructure/frontmatter-utils.ts`)
5. **Stale skill prose.** Lens explicitly attributes `$schema` enforcement to its local schema today. Leaving that attribution unchanged would reintroduce two-owner documentation immediately after the schema repair. (`.claude/skills/dev-lens-connector/SKILL.md`)
6. **Unrelated invariant-test churn.** Adding integer tables to the operator-invariant regression file would duplicate the dedicated vocabulary test and blur ownership. Keep operator-invariant cases where they are and vocabulary cases in the new file. (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`)

# Simpler Alternative

The simplest acceptable implementation is the same architecture with fewer moving parts inside the new tests: keep canonical fixtures, invalid mutations, and the legacy strict schema as typed constants in the two new test files rather than creating fixture directories or shared test utilities. Use the existing test harness and current registry/validator exports directly. This stays DRY at the contract level without adding a test framework abstraction used by only two files. (`.claude/hooks/tests/harness/test-harness.ts`; `.claude/hooks/tests/harness/asserts.ts`)

# Checklist

## Manifest vocabulary foundation

- [ ] Add exported `MANIFEST_INPUT_TYPES` and derived `ManifestInputType` in `.claude/hooks/types/contracts.ts`; retype `ManifestEntry.type`.
- [ ] Replace validator-local `ALLOWED_TYPES` with the shared tuple and retain a complete offending-key diagnostic.
- [ ] Add finite integer semantics to `isPresentValue` and `validateInputsAgainstManifest`; preserve every existing type branch.
- [ ] Add `test-input-manifest-vocabulary.ts` with the shared value-case table, synthetic one-of presence coverage, live deploy typed-value coverage, unknown-vocabulary diagnostic coverage, and live skill/subroutine manifest scan.

## Input-only schema conversion

- [ ] Convert deploy, changelog, Lens, and anonymizer root `required`/`properties`/openness exactly as approved; preserve document metadata and owned input trees.
- [ ] Retain Lens's five discriminator branches with only `if.subroutines -> then.inputs` behavior.
- [ ] Rewrite the changelog envelope-output rejection fixture into an owned-input rejection fixture.
- [ ] Correct the Lens startup schema attribution without changing its canonical-handoff expectation.

## Cross-skill conformance

- [ ] Add dynamic schema discovery plus bidirectional fixture completeness with normalized paths and useful diagnostics.
- [ ] Add root ownership assertions, root-applicator exclusions, and the exact Lens branch-shape assertions.
- [ ] Add canonical envelope factory, one fixture per discovered schema, live-hook-first validation, local Ajv validation, and invalid-input mutation rejection.
- [ ] Add the inline legacy strict-root regression schema and prove canonical rejection.
- [ ] Wire both new tests into `hooks:selftest` next to the existing handoff-schema family.

## Documentation and index

- [ ] Add the ownership rule to `handoff-schema.md` and the delegated boundary to `skill-shape-contract.md`.
- [ ] Add `integer` semantics to both manifest docs and all three authoring templates; correct CLI inspection wording.
- [ ] Update three direct schema index rows, add the anonymizer schema row, and add the two test rows.

## Verification

- [ ] Run both new tests directly before the aggregate lanes.
- [ ] Run deploy and setup schema-importing tests, changelog fixtures, Lens fixtures, and anonymizer tests.
- [ ] Run `bun run hooks:verify`, then `bun run framework:verify`.
- [ ] Inspect the final non-interactive diff to confirm no orchestrator envelope requirement, consumer configuration, unrelated parser behavior, or nested input strictness changed.

## Rebuttal Addendum

Claude's independent position and mine agree on the architecture, the vocabulary-first dependency, the final schema shape, the two new hook tests, and the documentation/index sweep. I adopt its explicit pre-change `hooks:verify` baseline and its proposal to author the conformance test before schema conversion, with one qualification: the deliberate red run is useful execution evidence, but it does not itself become durable regression evidence. The source-controlled `LEGACY_STRICT_ROOT_SCHEMA` assertion is what keeps proving the historical failure after the live schemas change. Synthesis should therefore require both: observe the completed conformance test fail against the unconverted live schemas once, then retain the minimal inline legacy schema as the permanent proof. (`package.json`; `.claude/hooks/tests/test-handoff-schema-ownership.ts`)

The red/green order must be stated literally. Claude's Stage 1 lists the production vocabulary edits before creation of the vocabulary test, while the same step asks for the test to be run before those edits land. If implementation synthesis keeps test-first evidence, the executable order is: baseline; author and run the vocabulary test red; implement the tuple and integer branches; run it green; author and run the conformance test red; convert all four schemas; run it green; then wire both tests into `hooks:selftest`. This also preserves the real dependency Claude accepts: deploy's live manifest already contains `type: integer`, and `validateHandoffSchema` runs `validateManifestStructure` before typed input validation. (`.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/hooks/validation/validate-handoff-schema.ts`; `package.json`)

Four implementation details still need correction or sharpening in synthesis:

1. **Do not retarget the Lens branches.** Claude correctly observes that all five branches already select with `if.required/properties.subroutines` and constrain only `then.properties.inputs`; its later Stage 3 instruction to retarget those `then` blocks is therefore unnecessary and would create avoidable nested-schema churn. Preserve the five `allOf` entries byte-for-byte and subtract only the root envelope declarations, root requirements, and root closure. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`)

2. **Keep integer behavior in the dedicated vocabulary test.** Claude follows the planning checklist's stray instruction to extend `test-validate-handoff-schema-invariants.ts`, but that conflicts with the decision's assignment of the complete integer case table to `test-input-manifest-vocabulary.ts`. The existing invariant file exclusively tests operator-invariant propagation, workspace isolation, supersession, delta behavior, and validation-context caching, and the reference index describes it that way. The new vocabulary test can reach both public behavior paths through `validateOneOfGroups` and `validateHandoffSchema`, so duplicating dispatch cases in the invariant file adds no distinct boundary proof. Synthesis should resolve this planning-detail tension by keeping the shared case table only in the dedicated test. (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/docs/reference-index.md`)

3. **Make subroutine discovery explicit.** `loadSubroutineInputs(skillName, subroutineId)` loads one already-identified markdown file; it does not enumerate subroutines. The live scan therefore needs a bounded discovery step over each skill's `subroutines/**/*.md`, normalization to `<skill>/<partition/name>`, then loading through `loadSubroutineInputs`. The relevant registry surfaces expose the skill inventory and the per-identity loader but no subroutine-manifest inventory, so synthesis must not imply that calling the loader alone proves complete coverage. (`.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`)

4. **Create isolated path fixtures instead of borrowing unrelated repository files.** The live validator blocks missing `type: path` values and requires `verified_inputs` for manifest path entries; deploy needs three existing paths and anonymizer needs two. The current hook-test convention already creates and removes repo-local `.spec` fixtures with `resolveInRepo`. A single test-owned temporary `.spec` directory is workspace-independent because the test creates all of its own state, avoids coupling conformance to unrelated production artifacts, and gives exact files/directories for every required manifest path. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-anonymize-dom/SKILL.md`; `.claude/hooks/tests/test-handoff-schema-ownership.ts`)

Claude's proposed fallback for a hypothetical type-only constraint on `contracts.ts` should not enter the execution contract. The approved design deliberately places the runtime tuple and its derived union together in `contracts.ts`; the current hook compiler permits ordinary CommonJS value modules, and the validator is the only consumer that must change from a type-only import to a value import. Implement that design and let `hooks:typecheck` fail with a concrete diagnostic if the live compiler reveals a real constraint; do not pre-author an inverted placement that would split or circularize the single source of truth. (`.claude/hooks/types/contracts.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `tsconfig.hooks.json`)

With those corrections, Claude's staged shape is stronger than a convert-first sequence and should be adopted: one clean baseline, two observed red-to-green contract repairs, root-only schema diffs, focused skill regressions after each affected schema, late `hooks:selftest` wiring, then aggregate verification. The changelog fixture rewrite, Lens startup attribution correction, non-Lens applicator exclusions, Ajv reuse, and single shared Ajv instance are compatible with my independent position and should carry forward unchanged. (`.claude/skills/cast-draft-changelog/test/run-fixtures.ts`; `.claude/skills/dev-lens-connector/SKILL.md`; `package.json`)

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Initial Codex implementation position - sequenced the shared manifest vocabulary before dependent conformance fixtures, specified root-only schema edits and dynamic fixture coverage, consolidated integer tests into the dedicated vocabulary lane, and identified the Lens startup schema-attribution correction.
- 2026-07-16: Codex implementation rebuttal round 1 - adopted baseline plus deliberate red/green execution evidence, corrected the Lens edit to root-only subtraction, required explicit subroutine discovery and isolated path fixtures, and kept integer coverage in the dedicated vocabulary test.
