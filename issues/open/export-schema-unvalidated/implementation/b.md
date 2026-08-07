# Position

The implementation brief is still its imported placeholder, so the synthesis pass must rewrite it from the active planning decisions rather than treating any pending sentence as an execution contract.

The lowest-risk execution shape is one explicit pipeline:

`validated analytics requirements -> declined-branch import prerequisites -> desired-state intent -> deterministic serializer -> gtm-container-import.json -> separate blocking fidelity/schema gate`

Two current ordering facts constrain that pipeline. Credential resolution runs before desired-state generation, but target resolution skips when API mode is disabled; therefore a declined run cannot obtain a GA4 measurement ID from the API and must use the non-secret `integrations.ga4.measurement_id` already returned by credential checking. (`.claude/skills/arch-create-analytics-config/SKILL.md` `### Phase 3: Check API Access`, `### Phase 4: Plan (Both Modes)`, and `### Phase 5: Apply (Apply Mode Only)`; `.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` `## Skip Conditions`; `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` `## Output`)

The other missing value has no current carrier. `analytics_requirements.providers.clarity` records only enablement, `prep/load-handoff` extracts no Clarity project ID, and `decisions/clarity-decision` returns only the boolean/source decision. The implementation must add a non-secret input without disturbing the existing provider boolean. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Analytics Requirements Contract`; `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` `### Step 4: Extract Required Inputs` and `### Step 5: Extract Optional Inputs`; `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` `## Output`)

Use `analytics_requirements.clarity.project_id` as that carrier. It reuses the existing validated handoff object instead of adding a new top-level handoff key or editing four blueprint phase inputs. `prep/analyze-requirements.md` should normalize it to `clarity.project_id`; on a declined GTM branch, desired-state generation requires it only when `clarity_enabled` is true. (`.claude/skills/arch-create-analytics-config/SKILL.md` `inputs`; `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` `### Step 5: Determine Provider Configuration`; `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` `### Step 1: Check Explicit Configuration`)

The gate cannot validate only the final JSON. It must join the export back to the internal desired state by stable resource names and fail on duplicate names before comparing sets. Otherwise a valid-looking export could silently omit an enabled Clarity tag, a trigger, or a variable and still pass. `gtm-desired-state.json` already carries the expected tags, triggers, variables, measurement ID, and framework references needed for this join. (`.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`)

# Recommended Direction

## 1. Resolve the evidence lane before coding the representation

Treat planning D4/D12 as the first implementation checkpoint, not as a late fixture task:

1. Obtain the successfully imported export through an explicit operator-provided path and sanitize client identifiers.
2. If credentials are available, fetch the same Clarity tag through the existing GTM API connector and record the API-versus-export representation comparison.
3. If either evidence source is unavailable, follow the planning default: do not edit `clarity-tag.json`; keep the import conversion isolated; and narrow documentation from "proven importable" to the exact checked structural invariants.

Do not fabricate an "accepted" golden fixture. The repository currently has no GTM import serializer or export-format fixture in the indexed analytics surfaces; the indexed fixtures cover only `analytics-apply-output`. (`.claude/docs/reference-index.md` analytics rows 62-66; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `selfTest`)

The synthesized implementation plan should make the evidence disposition a named gate with one durable result: `api-template-edit-authorized`, `api-template-edit-not-authorized`, or `api-template-evidence-unavailable`. Only the first permits a diff to `kit/gtm-templates/clarity-tag.json`.

## 2. Add the missing public-value carrier and fail before output writing

Extend the analytics-requirements contract with:

```yaml
analytics_requirements:
  providers:
    clarity: true
  clarity:
    project_id: "<non-secret Clarity project ID>"
```

Thread it through `prep/load-handoff.md`, `prep/analyze-requirements.md`, and the whole-skill process into `planning/generate-desired-state.md`. Do not log a placeholder or synthesize an empty value.

For `mode=apply`, `decision=declined`, and `container.type=gtm`, validate both public prerequisites before the writer runs:

- `integrations.ga4_measurement_id` must match the supported GA4 public-ID form;
- if Clarity is enabled, `clarity.project_id` must be non-empty;
- one failure produces one `MISSING_IMPORT_INPUT` HALT listing every missing field;
- no `gtm-container-import.json` is created before this validation succeeds.

This belongs after the apply/decline decision and before output writing. The current writer is the final phase and already treats write failure as a HALT, so moving prerequisite validation earlier prevents a partial external artifact. (`.claude/skills/arch-create-analytics-config/SKILL.md` `### Phase 6: Generate Output`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `## Error Handling`)

Record import-only intent under `desired_state._metadata.import_requirements` on the declined branch: branch applicability, Clarity enablement, and the non-secret Clarity project ID. The API executor reads `desired_state.tags` and strips tag metadata; it does not consume top-level `_metadata`, so this gives the serializer and gate a durable fidelity source without changing the apply payload. (`.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 4: Resolve Trigger References in Tags` and `### Step 5: Create Tags`)

## 3. Implement one rules module and one deterministic serializer

Add:

- `scripts/gtm-import-rules.js` — CommonJS constants and pure predicates;
- `scripts/serialize-gtm-import.js` — pure desired-state-to-export transformation plus a thin CLI writer.

The rules module should export the supported export-format version, the exact import-format consent parameter object, supported parameter-type conversions, public-ID predicates, and the consumer-required-value predicate. Keep API representation data out unless the evidence checkpoint explicitly authorizes and records it. This matches the repository's small CommonJS rules-module pattern without coupling analytics generation to a development-skill module. (`.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`)

The serializer should:

- parse the internal desired state once;
- build a fresh return object without mutating input;
- assign deterministic import-local IDs from stable sorted resource names;
- reject duplicate resource names before assigning IDs;
- resolve every `__TRIGGER_REF__*__` and variable reference;
- convert every representation-sensitive parameter type required by the accepted export, not only the reproduced consent field;
- remove `$`-prefixed keys, `_metadata`, `_notes`, and `_trigger_ref` recursively;
- emit the Clarity Constant only when desired-state intent says Clarity is enabled and provides a non-empty project ID;
- serialize with stable formatting and write once after all transformations succeed.

Do not add a parallel Jinja template. A template plus a serializer plus a validator would create three representations of the same external schema; D5 already establishes the rules module and serializer as the executable source.

Wire the serializer through a new conditional step in `subroutines/output/write-deliverables.md`, immediately after `gtm-desired-state.json` is written. Add the conditional `gtm_container_import_path` to `SKILL.md` `produces`/`## Output` and `kit/contracts.md` `### Conditional Files`. The current declared-output and writer surfaces are the existing primitives for this work. (`.claude/skills/arch-create-analytics-config/SKILL.md` `produces` and `## Output`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `## Process`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Output Artifacts Contract`)

## 4. Add a separate gate that validates applicability, schema, and fidelity

Add `scripts/verify-gtm-import.js` and register it as a second blocking gate on `analytics-apply-execute`; leave `analytics-apply-output` and its fixture corpus byte-unchanged. The registry's existing `gates` array is the extension point. (`.claude/skills/arch-create-analytics-config/verification-gates.json`)

Runtime validation should read the boundary artifacts exactly once:

1. `analytics-apply-branch.json` — apply only when `decision=declined`;
2. `analytics-config.yaml` — apply only when `container.type=gtm`;
3. `gtm-desired-state.json` — source intent;
4. `gtm-container-import.json` — external artifact.

Use the existing local `js-yaml` dependency for `analytics-config.yaml`; do not add a dependency. (`package.json` `dependencies.js-yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` `container`)

Validate in one pass after parsing:

- supported envelope and export-format version;
- no empty consumer-required values;
- exact import consent representation from `gtm-import-rules.js`;
- no unresolved framework tokens or stripped metadata keys;
- unique resource names and valid local-ID references;
- desired-state tag/trigger/variable name-set equality;
- measurement-ID equality;
- Clarity Constant presence/value equality when enabled and absence when disabled.

Diagnostics should follow the existing `CODE: path: reason` style and include the artifact path plus the smallest failing resource/field. (`.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`)

## 5. Build fixtures as complete deliverable directories

Each fixture directory should contain the applicability and fidelity inputs the gate actually reads, not only one export JSON. Minimum cases:

- accepted/supported export + matching desired state: pass when the real accepted fixture is available;
- structurally conformant synthetic export + matching desired state: pass only under the explicitly narrowed D12 claim;
- reproduced bare-array import consent: fail;
- reproduced empty Clarity Constant: fail;
- unresolved trigger or variable reference: fail;
- unsupported envelope version: fail;
- dropped desired-state tag: fail;
- duplicate resource name: fail;
- Clarity disabled and absent: pass;
- declined `ga4-direct`: not applicable/pass;
- apply-elected GTM: not applicable/pass.

The self-test should enumerate every case and expected exit code, mirroring `verify-analytics-apply.js`. Register `test:gtm-import-gate` and the planning-mandated `test:analytics-apply-gate` in `package.json`, then add both to `framework:verify:core`. The package currently registers `test:analytics-id-gate` but neither of these analytics-skill self-tests. (`.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `selfTest`; `package.json` `test:analytics-id-gate` and `framework:verify:core`)

## 6. Update contract tests, guidance, and index in the same patch

Rewrite the hook assertion to parse `clarity-tag.json` and test `consentStatus=required` plus semantic inclusion of `analytics_storage`; condition any representation-specific assertion on the D4 evidence result. The current test is a raw substring check. (`.claude/hooks/tests/test-analytics-config-contracts.ts` Clarity assertion)

Update these surfaces together:

- `kit/contracts.md` — input carrier, branch matrix, HALT, conditional output, semantic consent source;
- `SKILL.md` — process wiring, conditional output, validation checklist;
- `subroutines/output/clarity-config.md` — remove duplicated JSON and distinguish import pre-generation input from API/manual setup;
- `.claude/docs/analytics-tracking.md` and `kit/quickref.md` — same two-path operator instructions;
- `.claude/docs/reference-index.md` — rows for the templates directory, rules, serializer, gate, and fixtures.

The current quick reference says the Clarity Constant must exist but provides no declared import route, while the public guide describes manual creation only after deployment. Both must describe the implemented branch matrix. (`.claude/skills/arch-create-analytics-config/kit/quickref.md` `## Microsoft Clarity (Optional)`; `.claude/docs/analytics-tracking.md` `## Microsoft Clarity (Optional)`)

# Risks

1. **Evidence availability.** The accepted export and API-fetched tag are not repository fixtures today. The implementation must not label a synthetic file as consumer-accepted; use the planning-authorized narrowed claim when evidence is unavailable.
2. **Desired-state timing.** A declined run skips target resolution, so failing to thread `integrations.ga4_measurement_id` from credential checking will leave the serializer with an unresolved value even when the operator configured one. (`.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` `## Skip Conditions`; `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` `## Output`)
3. **Silent provider loss.** Structural validation alone cannot detect omitted requested resources. Name-set and Clarity-ID fidelity against desired-state metadata are mandatory.
4. **Overbroad template mutation.** Importer evidence does not prove API representation. Keep `clarity-tag.json` unchanged unless D4's evidence checkpoint authorizes the edit.
5. **Serializer determinism.** Resource IDs and array ordering must not depend on object insertion order or filesystem traversal; fixtures should compare two serializations byte-for-byte.
6. **Fixture leakage.** The accepted export originated from a client container. Sanitization must replace account, container, measurement, Clarity, and client-name values while preserving schema shape, and a fixture scan must prove the original identifiers are absent.
7. **Package-script fragility.** `framework:verify:core` is one long command chain. Add only the two named self-tests and verify they actually appear in command output.

# Simpler Alternative

Keep the same contracts but collapse generation into `scripts/serialize-gtm-import.js` plus `scripts/gtm-import-rules.js`; do not add a Jinja template or a new output subroutine. The existing single writer invokes the serializer conditionally, and the separate gate independently validates its result. This is the fewest new execution surfaces that still satisfy D5, D6, D9, D10, and D11.

# Checklist

## Evidence and scope

- [ ] Record the D4 evidence disposition before editing any GTM template.
- [ ] Sanitize the accepted export or explicitly activate D12's narrowed structural claim.
- [ ] Keep `clarity-tag.json` unchanged unless API-specific evidence authorizes it.
- [ ] Preserve `consent-mode-tag.json`, `ga4-config-tag.json`, `analytics-apply-output`, and its fixtures.

## Input and intent wiring

- [ ] Add `analytics_requirements.clarity.project_id` to `kit/contracts.md`.
- [ ] Normalize it through `prep/load-handoff.md` and `prep/analyze-requirements.md`.
- [ ] Thread declined-branch `integrations.ga4_measurement_id` into desired-state generation.
- [ ] Add one aggregated `MISSING_IMPORT_INPUT` HALT before output writing.
- [ ] Record declined-branch import requirements under desired-state metadata for fidelity checking.

## Rules and serialization

- [ ] Add `scripts/gtm-import-rules.js` with version, representation, type-conversion, and required-value rules.
- [ ] Add deterministic `scripts/serialize-gtm-import.js` with pure transformation and a thin writer CLI.
- [ ] Reject duplicate names and unresolved references before writing.
- [ ] Strip all internal metadata recursively.
- [ ] Prove two runs over the same input are byte-identical.

## Output contract

- [ ] Declare conditional `gtm_container_import_path` in `SKILL.md` and `kit/contracts.md`.
- [ ] Invoke the serializer from `output/write-deliverables.md` only for the D7 declined-GTM branch.
- [ ] Keep plan, apply-elected, and ga4-direct output behavior unchanged.
- [ ] Ensure failure leaves no `gtm-container-import.json`.

## Gate and fixtures

- [ ] Add `scripts/verify-gtm-import.js` with runtime and `--self-test` entry points.
- [ ] Register a separate blocking gate without changing the existing gate entry.
- [ ] Parse branch JSON, analytics YAML, desired-state JSON, and import JSON once each.
- [ ] Validate version, values, consent, references, unique names, and desired-state fidelity.
- [ ] Add complete fixture directories for applicable, non-applicable, positive, and negative paths.
- [ ] Include deterministic-serialization and sanitized-identifier checks.

## Tests, docs, and verification

- [ ] Rewrite the Clarity contract test as parsed semantic assertions.
- [ ] Remove duplicated consent JSON from `clarity-config.md`.
- [ ] Reconcile `analytics-tracking.md` and `kit/quickref.md` with the branch matrix.
- [ ] Add reference-index rows for all new analytics surfaces.
- [ ] Register `test:gtm-import-gate` and `test:analytics-apply-gate` in `package.json` and `framework:verify:core`.
- [ ] Run `bun run hooks:analytics-contracts`.
- [ ] Run `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test`.
- [ ] Run `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`.
- [ ] Run `bun .claude/hooks/tests/test-verification-gates.ts`.
- [ ] Run `bun run skills:scan` and `bun run docs:audit-drift`.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A's live-surface corrections materially improve the execution plan, and I accept most of them. In particular:

- I withdraw my recommendation to add the import path to SKILL.md frontmatter `produces:`. That registry feeds generated downstream dependency bindings, while `analytics-apply-branch.json` is the exact precedent for a real conditional output declared in the contracts and writer but absent from `produces:`. The new import belongs in SKILL.md `## Output`, `kit/contracts.md` `### Conditional Files`, and the writer only. (`.claude/skills/arch-create-analytics-config/SKILL.md` `produces` and `## Output`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Conditional Files`; `.claude/workflow/scripts/generate-skill-deps.ts` `generateYaml`)
- I accept the non-mutation path as the executable default. `resolve-target` cannot fetch the API-side tag when API mode is disabled, and the current planning decision already authorizes leaving `clarity-tag.json` untouched when the operator evidence is unavailable. (`.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` `## Skip Conditions`; `.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json`)
- I accept the explicit Bash invocation from `write-deliverables.md`; otherwise the new script would exist without being the actual serializer. The writer currently consists of model-executed prose steps, while the skill already permits Bash. (`.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `## Process`; `.claude/skills/arch-create-analytics-config/SKILL.md` `allowed-tools`)
- I accept Slot A's CommonJS/runtime, existing-hook-registration, and pre-existing-output-list preservation points. The gate runner uses the current Bun executable, the established fixture scripts use Node/CommonJS, and the Clarity hook test is already in `hooks:selftest`. (`.claude/hooks/tests/test-verification-gates.ts` `posttool-skill.ts uses process.execPath for bun binary`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`; `package.json` `hooks:selftest` and `test:analytics-id-gate`)

Four corrections still need to survive implementation synthesis.

**1. The rules module must not label the unverified template shape as an API contract.**

Slot A proposes an `api` entry that mirrors `clarity-tag.json` and then makes source parity against that entry a self-test. That would turn D4's explicitly unresolved empirical fact into an executable API-named rule without API evidence. The live connector contract still states no `consentSettings` representation, and the executor merely strips framework metadata before posting the remaining tag payload. (`.claude/skills/_shared/subroutines/connectors/gtm-api.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 4: Resolve Trigger References in Tags` and `### Step 5: Create Tags`)

Under the accepted non-mutation posture, keep the shipped template unchanged but do not promote its representation to `rules.api`. The rules module should carry the supported import version, the import-consumer representation, public-ID predicates, and required-value predicate. The existing hook test can parse `clarity-tag.json` and assert the representation-neutral requirement — `consentStatus: required` and semantic inclusion of `analytics_storage` — without claiming API acceptance. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `### GTM Tag Requirements`; `.claude/hooks/tests/test-analytics-config-contracts.ts` Clarity consent assertion; `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`)

Only operator-supplied API evidence may add an API representation and authorize a template edit. Until then, parity should mean that the serializer and gate consume the same **import** rule, not that an unverified API label mirrors the current file.

**2. The plan still needs a real carrier for the Clarity project ID and a fidelity source for its value.**

Slot A's serializer accepts "required public IDs," but its stages never define where the Clarity project ID enters the skill or how the gate knows the emitted Constant has the requested value. The current requirements contract carries only `providers.clarity`; `load-handoff` extracts the requirements object unchanged; `analyze-requirements` normalizes only the provider boolean; and `clarity-decision` returns only enablement and source. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Analytics Requirements Contract`; `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` `### Step 4: Extract Required Inputs`; `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` `### Step 5: Determine Provider Configuration`; `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` `## Output`)

The synthesized plan should add the narrow non-secret carrier from my position: `analytics_requirements.clarity.project_id`, normalized to `clarity.project_id`. For a declined GTM branch, record the applicable import requirements in the desired-state metadata before serialization so the validator can compare Clarity enablement and the exact project ID rather than merely checking that some non-empty Constant exists. The current desired-state metadata contains `clarity_enabled` but no expected Clarity value, so Slot A's proposed desired-state fidelity comparison cannot prove value equality as written. (`.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` `### Step 5: Build Desired State Object`)

This addition stays on the declined import path. It does not require changing `subroutines/api/` or the credentialed apply sequence.

**3. Gate applicability needs fixtures; not every fixture should contain an import file.**

Slot A's checklist requires every fixture directory to carry an import envelope plus desired state and limits the executed corpus to the six evidence-independent D13 cases. That proves checks inside the applicable branch, but it does not prove the new blocking gate applies only to `mode=apply`, `decision=declined`, `container.type=gtm`. The existing gate demonstrates why branch-first behavior matters: it reads `analytics-apply-branch.json` and returns immediately for a declined decision. (`.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `verifyApplyOutput`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Branch Artifact`)

The new corpus should include at least an apply-elected GTM pass-through and a declined `ga4-direct` pass-through. Those non-applicable fixture directories should intentionally omit `gtm-container-import.json`; requiring a paired export in every directory would prevent the tests from proving absence is legal on those branches. Applicable declined-GTM cases should carry the complete boundary set the gate reads: branch artifact, analytics config, desired state, and import envelope. This preserves D7's matrix and catches both failure modes: a gate that wrongly requires an import after API apply, and a gate that passes every declined run without checking container type.

**4. Slot A's reference-index verification fix uses the wrong CLI flag.**

The premise is correct: `bun run docs:audit-drift` runs only the classifier's `--self-test` and cannot prove the new index rows cover the worktree diff. But the live CLI accepts `--worktree <slug>`, not `--worktree-slug <slug>`. The implementation checklist must use `bun issues/.scripts/audit-reference-index-drift.ts --worktree export-schema-unvalidated`; otherwise the supposedly stronger verification command fails argument parsing. (`issues/.scripts/audit-reference-index-drift.ts` `parseArgs`, `runSelfTest`, and CLI usage diagnostic; `package.json` `docs:audit-drift`)

With those corrections, the positions are close enough for synthesis without a second-round fork. The merged execution plan should adopt Slot A's declaration-boundary, non-mutation, explicit-script-wiring, runtime, and preservation findings; retain my explicit Clarity-ID carrier and desired-state fidelity source; keep unverified API representation out of the rules module; and test both applicable and non-applicable gate branches.

### Rebuttal Round 2

**F1 - Choose the desired-state metadata carrier (Choice 2), with the live builder as the only surface changed.**

The value exists to prove that the external import faithfully represents the internal GTM resource intent. `generate-desired-state.md` already places the GA4 `measurement_id`, the requested tag/trigger/variable sets, and `clarity_enabled` in that intent object, and `write-deliverables.md` writes that returned object directly as `gtm-desired-state.json`. Adding declined-branch `_metadata.import_requirements` there keeps the expected Clarity ID beside every other fidelity input the serializer and gate join. (`.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` `### Step 5: Build Desired State Object`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `### Step 3: Write gtm-desired-state.json`)

By contrast, `analytics-config.yaml` is a broader machine-readable artifact consumed by build skills, and its contract routes public analytics IDs to `src/data/analytics.public.json` rather than adding them to that config. Choice 1 would expand `analytics-config-v1`, its template, examples, downstream fixtures, and operator guidance only to provide an import-local comparison value. That is wider than the fidelity need and weakens the existing separation between build configuration and GTM resource intent. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Output Artifacts Contract` and `### Config File Rules` items 6-7; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` `analytics.clarity`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` `analytics.clarity`)

The existing builder/template divergence does not require a second implementation path. Repository search finds `kit/templates/gtm-desired-state.json.j2` referenced only by `kit/templates/README.md`; the active writer consumes the builder's returned object instead. The smallest safe disposition is to add `import_requirements` to the builder, preserve the inert Jinja template, and retain the divergence in `## Doc/Code Tensions` rather than expanding this issue into cleanup of an unused alternate representation. (`.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `### Step 3: Write gtm-desired-state.json`; `.claude/skills/arch-create-analytics-config/kit/templates/README.md` template table)

Choice 2 still needs three explicit constraints in synthesis: keep `analytics_requirements.clarity.project_id` as the validated operator input; HALT before writing when the declined GTM branch enables Clarity without a non-empty value; and recursively strip `_metadata` from the external envelope. The API executor reads only the desired-state resource arrays and already removes tag-local internal fields before POST, so top-level import metadata does not alter the credentialed apply payload. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Analytics Requirements Contract` and `### Clarity Decision Rules`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 2: Create Variables` through `### Step 5: Create Tags`)

**F2 - Keep the rules module import-only until API evidence exists (Choice 2).**

An `api` entry that merely mirrors `clarity-tag.json` would prove file parity, not GTM API acceptance. The live API executor strips framework metadata and posts the remaining tag payload, while the connector contract supplies no `consentSettings` schema. Naming the mirrored value `api` would therefore convert D4's unresolved fact into an executable-looking contract without new evidence. (`.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 5: Create Tags`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`)

`gtm-import-rules.js` should carry only the supported import version, the accepted import-consumer consent representation, conversion rules, and shared value predicates. The serializer and gate both importing those values is the parity that matters for this issue. The existing host pattern likewise centralizes literals actually consumed by its validator and uses a self-test to confirm that implementation prose cites the module; it does not assign authority to an unverified external representation. (`.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`; `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` `assertRulesSourceParity`)

Leave `clarity-tag.json` unchanged under the non-mutation default, and rewrite the existing hook test to parse it and assert only the representation-neutral requirement: consent is required and includes `analytics_storage`. If D4 evidence later proves an API representation, that evidence may authorize the template edit and an API-specific rule in the same implementation pass; until then, Choice 2 keeps the conformance claim honest. (`.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json`; `.claude/hooks/tests/test-analytics-config-contracts.ts` `run` Clarity consent assertion; `issues/open/export-schema-unvalidated/planning/plan.md` D2, D4, and D14)

## Fidelity Audit

Pending; owned by slot A after implementation synthesis.

## Addendum Log

- 2026-08-07 - Slot B rebuttal round 2. Chose F1 Choice 2: carry the declined-branch expected Clarity ID in the active desired-state builder's `_metadata.import_requirements`, preserve the broader `analytics-config-v1` contract and the inert divergent Jinja template, require the explicit input/HALT/strip constraints, and use that metadata only for serializer/gate fidelity. Chose F2 Choice 2: keep `gtm-import-rules.js` import-consumer-only until D4 supplies API evidence, preserve the API-facing template under the non-mutation default, and test its representation-neutral consent requirement separately.
- 2026-08-07 - Slot B rebuttal round 1. Accepted Slot A's `produces:` exclusion, non-mutation default, explicit Bash serializer invocation, CommonJS/runtime convention, existing hook registration, and preservation boundaries. Corrected four remaining defects: do not encode the unverified template shape as `rules.api`; add and persist the missing Clarity project-ID carrier for fidelity; include non-applicable gate fixtures that intentionally omit the export; and use the live index-audit flag `--worktree`, not `--worktree-slug`.
- 2026-08-07 - Slot B wrote the initial independent implementation position from planning decisions D1-D18.
