# Position

Interview scan:

- Scope: `no material fuzz` - the operator locked this to `arch-create-analytics-config`, with the sibling seeds excluded.
- Decision triggers: `no material fuzz` - the declined / no-credential branch must either emit a declared, validated GTM import or stop before claiming delivery.
- Acceptance criteria: `no material fuzz` - the check is credential-free and network-free, rejects the two reproduced defect classes, and is version-bounded to the GTM import contract represented in repository fixtures.
- Non-goals: `no material fuzz` - the API apply sequence, review-gate semantics, already-delivered client file, and sibling systemic issues remain outside this issue.
- Risk/rollout posture: `no material fuzz` - the changed behavior is confined to one skill and its existing blocking apply-output gate; fixtures and the framework verification graph are the rollout gate.

The repair needs to preserve a boundary the current brief partly blurs: **the framework's GTM API payload is not the same representation as a GTM container-import file**. The current desired-state artifact identifies itself as `gtm-desired-state-v1`, retains framework trigger references, and is consumed by an API executor that resolves those references before posting each tag to the GTM API. It is an internal execution plan, not a container-export envelope. (`.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`; `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` `## Trigger Reference System`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 4: Resolve Trigger References in Tags`)

That distinction matters for the consent defect. `clarity-tag.json` is loaded into desired state and then posted as a GTM API tag payload; its `consentType` array expresses the required consent meaning in that API-facing representation. The reproduced import rejection says the container-import representation instead requires a typed `LIST` parameter. Replacing the API-facing array with the import-only object would risk repairing manual import by breaking the credentialed API path. (`.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json`; `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` `### Step 2: Add Clarity Tag (If Enabled)`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 5: Create Tags`)

The actual local contract hole is at delivery. The skill declares no `gtm-container-import.json`, its single output writer never writes one, and its blocking `analytics-apply-output` verifier returns success immediately for `decision === "declined"`. The skill therefore has neither a serializer nor a delivery gate for the artifact the declined branch needs. (`.claude/skills/arch-create-analytics-config/SKILL.md` `produces` and `## Output`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `## Process`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `verifyApplyOutput`)

The empty Clarity constant is one instance of a wider prerequisite fact: a manual GTM import cannot be complete while a consumer-required public value is absent. The current contracts require a Clarity project ID when Clarity is enabled but defer creation of the Constant variable until after deployment; the declined branch can also lack a GA4 measurement ID. Both are non-secret values, so requiring them before generating the external artifact does not violate the no-credentials constraint. (`.claude/docs/analytics-tracking.md` `## Microsoft Clarity (Optional)`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Variable Requirement`; `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` `### Step 2: Check Integrations Config`)

# Recommended Direction

## 1. Keep the internal/API representation intact

Do not rewrite `clarity-tag.json` into GTM's container-import serialization. Keep it as the canonical semantic source for the API desired-state path: Clarity requires `analytics_storage`. Make the new export serializer read that semantic value and translate it into the external import representation required by the reproduced GTM error.

The regression test should parse the source JSON and assert the consent meaning rather than search for one exact source string. A separate serializer fixture should assert that the same meaning becomes the typed `LIST` / `TEMPLATE` structure in `gtm-container-import.json`. The current test uses a literal substring assertion and therefore cannot distinguish semantic preservation from representation choice. (`.claude/hooks/tests/test-analytics-config-contracts.ts` lines 171-175; `.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json`)

## 2. Declare one conditional external-consumer output

Add `gtm_container_import_path` to `SKILL.md` with an explicit condition: GTM container + apply-mode branch + `decision: declined`. Add it to the skill's `## Output`, `kit/contracts.md` artifact table and apply-branch matrix, `output/write-deliverables.md`, and the operator-facing output documentation. This uses the skill's existing declared-output and single-writer surfaces rather than inventing another delivery mechanism. (`.claude/skills/arch-create-analytics-config/SKILL.md` `produces` and `## Output`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `## Output Artifacts Contract`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` `## Process`; `.claude/docs/analytics-tracking.md` `### Output Files`)

Keep the branch matrix explicit:

- `mode=plan`: unchanged; emit internal desired state, not an import claim.
- `mode=apply`, `apply-elected`: unchanged; the API executor configures and publishes GTM, so no manual-import file is required.
- `mode=apply`, `declined`, GTM, all required public values present: emit and validate `gtm-container-import.json`.
- `mode=apply`, `declined`, GTM, a required public value missing: HALT with the missing field names before `DONE`; do not emit a partial file and do not report the output as delivered.
- `ga4-direct`: no GTM import output because the existing contract already excludes Clarity and GTM resources for that container type. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Clarity Decision Rules`; `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` `### Step 3: Validate GTM Requirement`)

## 3. Make export generation deterministic

Add a skill-local serializer under `scripts/` that reads the already-built desired state plus the required non-secret IDs and writes GTM's container-import envelope. It should perform the representation conversion rather than copying the internal desired-state JSON:

- assign deterministic import-local IDs and resolve every `__TRIGGER_REF__*__` reference;
- strip framework-only fields such as `$schema`, `_metadata`, `_notes`, and `_trigger_ref`;
- translate API-facing Clarity consent semantics into the import-format typed list;
- create the Clarity Constant only when Clarity is enabled and a non-empty project ID is present;
- reject any missing consumer-required `parameter.value` instead of substituting an empty string or placeholder.

No existing import serializer primitive appears in the bounded skill surfaces: desired-state generation produces the internal schema, output writing only emits the existing artifacts, and the only skill script verifies API-apply completion. A skill-local serializer is therefore justified, while a framework-wide external-consumer abstraction is not. (`.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`)

## 4. Extend the existing blocking gate instead of adding a parallel gate

`analytics-apply-output` already owns the apply/decline decision boundary and is registered as blocking on `analytics-apply-execute`. Change its declined branch from unconditional success to: require `gtm-container-import.json` when the conditional output applies, parse it once, validate the supported export version and envelope, enforce the consent conversion, check tag/trigger/variable reference integrity, reject unresolved framework tokens, and reject empty consumer-required values. Keep the apply-elected checks unchanged. (`.claude/skills/arch-create-analytics-config/verification-gates.json`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `verifyApplyOutput`)

This is smaller and safer than registering a second gate that would reread the same branch artifact and reconstruct the same applicability rules. Update the existing gate description so its declared contract matches both outcomes.

## 5. Version the consumer claim and prove it with fixtures

The validator should claim conformance only to the checked-in supported GTM import format version, not timeless compatibility with every future GTM UI change. Seed the fixture corpus with a sanitized export that has successfully imported, then cover at least:

- declined + valid import: pass;
- declined + missing import: fail;
- declined + bare-array consent shape: fail;
- declined + empty Clarity Constant value: fail;
- declined + unresolved trigger/variable reference: fail;
- declined + malformed or unsupported export envelope/version: fail;
- apply-elected + valid published `outputs.json`: preserve pass;
- apply-elected + incomplete output: preserve fail;
- plan-only and existing non-applicable cases: preserve their documented behavior.

The existing verifier already has a `--self-test` fixture lane, but no package script invokes that lane in `framework:verify:core`. Register the expanded self-test so the new consumer contract is exercised by routine framework verification, not only when someone remembers a direct command. (`.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `selfTest`; `package.json` `framework:verify:core`)

## 6. Reconcile operator guidance around completion time

Documentation should state that GA4 measurement ID and, when Clarity is enabled, Clarity project ID are **pre-generation requirements for the manual-import artifact**. Remove the instruction pattern that leaves the Clarity Constant to be created after deployment when this declared import route is selected. The API route may retain its existing behavior because it is a different execution path; the docs must label the distinction instead of presenting one representation as both. (`.claude/docs/analytics-tracking.md` `### Plan vs Apply Modes Explained`, `### Output Files`, and `## Microsoft Clarity (Optional)`; `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` `### Step 3: Generate Implementation Guide Section`)

# Risks

1. **Representation conflation.** Mutating the API tag template to satisfy import serialization can regress credentialed apply. The serializer boundary and paired fixtures are the mitigation.
2. **New legitimate blocking behavior.** A declined run that lacks a measurement ID or enabled-Clarity project ID can no longer finish with a supposed import file. That is intentional: the issue's contract prefers a visible HALT over a success-shaped unusable artifact.
3. **Overclaiming validation.** A local validator cannot promise compatibility with an unversioned future GTM product. Bind the claim to the checked-in export format version and successfully imported fixture.
4. **Reference conversion errors.** Desired state intentionally retains framework trigger references outside API execution. The serializer must prove every one resolves to an import-local resource before writing the external artifact. (`.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` `## Trigger Reference System`)
5. **Documentation drift.** The current guide says the Constant is manually created after deployment, while the new import route requires a complete non-empty variable before import. Both the skill subroutine and public analytics guide must change in the same patch. (`.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md`; `.claude/docs/analytics-tracking.md` `## Microsoft Clarity (Optional)`)

# Simpler Alternative

The simplest adequate repair is **not** a reusable external-consumer framework and **not** a second verification gate. It is one conditional declared output, one deterministic skill-local serializer, and one expanded branch-aware verifier on the existing `analytics-apply-output` gate. That directly repairs the reproduced path while preserving the credentialed apply flow and all sibling issue boundaries.

# Checklist

## Contract and representation

- [ ] Record that `gtm-desired-state-v1` is internal/API-facing and `gtm-container-import.json` is a separate external representation.
- [ ] Define the conditional output matrix for plan, apply-elected, declined-GTM, and ga4-direct paths.
- [ ] Define required non-secret values and exact HALT diagnostics for missing GA4 measurement ID or enabled-Clarity project ID.
- [ ] Preserve `analytics_storage` as the semantic Clarity consent source while defining its GTM import-format serialization.

## Generation

- [ ] Declare `gtm_container_import_path` in `SKILL.md` and the skill contracts.
- [ ] Add deterministic skill-local serialization from desired state into the supported GTM container-import envelope.
- [ ] Resolve all trigger and variable references and remove all framework-only metadata/tokens.
- [ ] Wire conditional generation through `output/write-deliverables.md`; never write a partial output on failure.

## Blocking validation

- [ ] Extend `verify-analytics-apply.js` so declined-GTM requires and validates the import artifact.
- [ ] Keep the existing apply-elected published-output checks unchanged.
- [ ] Update `verification-gates.json` to describe the widened branch contract without adding a duplicate gate.
- [ ] Validate schema/version, consent representation, non-empty required values, and reference integrity.

## Regression evidence

- [ ] Replace the raw consent substring assertion with parsed semantic assertions.
- [ ] Add a sanitized successfully imported golden fixture and focused negative fixtures for both reproduced failures.
- [ ] Register the existing gate self-test in `package.json` and `framework:verify:core`.
- [ ] Run the focused contract test, gate self-test, skill scan, hook verification, and full framework verification required by the eventual implementation plan.

## Documentation

- [ ] Add the conditional import artifact to the declared and public output lists.
- [ ] Explain that manual-import required IDs are supplied before generation, not as empty post-import values.
- [ ] Preserve the API apply route and explicitly distinguish it from the manual-import representation.
- [ ] Remove or rewrite duplicated JSON prose that implies the API and import consent representations are identical.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A correctly identifies the undeclared-output defect, the need for an offline blocking validator, the raw-string test smell, the duplicated Clarity prose, and the missing `framework:verify` registration for any new gate self-test. I also accept one correction to my own initial recommendation: the import validator should be a **separate `gtm-container-import` gate**, not an expansion of `analytics-apply-output`. The planning brief explicitly excludes redesigning that gate's declined/plan-only semantics, while the gate registry already supports multiple blocking scripts on the same phase. Keeping the existing apply-completion gate stable and adding a consumer-artifact gate honors that boundary. (`.claude/skills/arch-create-analytics-config/verification-gates.json`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` `verifyApplyOutput`)

Four parts of Slot A's recommendation need correction before synthesis.

**1. The two existing consent shapes are not evidence that one of the two files is malformed.**

`clarity-tag.json` puts `consentType` under the tag resource's top-level `consentSettings`. `consent-mode-tag.json` instead puts a parameter named `consentSettings` inside a `gcmDefaults` tag's `parameter[]` array. These are different fields on different tag types; matching words do not make their serialization contracts interchangeable. (`.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json`; `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json`)

The live executor resolves trigger references, strips framework metadata, and posts the remaining Clarity tag object directly to the GTM API. The reproduced UI error establishes what the **container importer** rejected; it does not establish that the GTM API's tag resource rejects the same API-facing array. Therefore Slot A's item 2 — replacing `clarity-tag.json` with the import-format typed object — risks changing the credentialed path on evidence from a different consumer surface. That conflicts with the brief's API-path non-goal. Preserve the semantic requirement in the API template unless API-specific evidence proves it wrong, and perform the typed `LIST` conversion only in the import serializer. (`.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` `### Step 4: Resolve Trigger References in Tags` and `### Step 5: Create Tags`; `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`)

Slot A's proposed `gtm-import-rules.js` remains useful, but it should encode the import contract and semantic parity, not force one literal representation onto both the API payload and container import. The existing `analytics-id-rules.js` pattern is a small machine-readable rules module consumed by a verifier; it does not imply that unrelated consumer representations must share one JSON shape. (`.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`)

**2. Omitting requested Clarity is not a legal substitute for a missing ID.**

The public contract says Clarity requires a project ID, and explicit `providers.clarity: true` means the skill is expected to include Clarity. If that non-secret value is absent, silently dropping the tag and variable would turn a requested configuration into a smaller artifact while still presenting the import as complete. (`.claude/docs/analytics-tracking.md` `## Microsoft Clarity (Optional)`; `.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Variable Requirement`)

The valid matrix is stricter:

- Clarity explicitly disabled: omission is correct.
- Clarity enabled and project ID present: include the populated Constant and tag.
- Clarity enabled and project ID absent: HALT with the missing field name before writing or reporting the import.

The same rule applies to any required GA4 measurement ID. This is not credential-dependent: the branch artifact already treats public GTM/GA4 IDs as non-secret data. (`.claude/skills/arch-create-analytics-config/kit/contracts.md` `### Branch Artifact (analytics-apply-branch.json)`)

The new gate must compare `gtm-container-import.json` with `gtm-desired-state.json` or another declared intent artifact, not validate the export in isolation. Otherwise Slot A's proposed "Clarity-omitted pass" fixture could pass after generation silently discarded an enabled provider. The desired-state template is the current artifact that carries expected tags, triggers, variables, and measurement ID. (`.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`)

**3. Negative fixtures alone do not justify the word "importable."**

The two reproduced rejections are necessary fail fixtures, but a validator that only rejects those exact forms can still accept a third invalid container envelope. The contract should include a sanitized fixture derived from the file that successfully imported on the third attempt, lock the supported GTM export-format version, and compare generated output with that versioned envelope. If that fixture cannot be obtained, the plan must narrow the claim to the checked structural invariants rather than say the artifact is proven importable.

**4. Two proposed extras should not survive synthesis.**

Registering the **new** import gate's self-test in `framework:verify:core` is required because otherwise its fixture corpus is not routine verification. Registering the untouched existing apply gate's self-test is opportunistic scope expansion; Slot A acknowledges this itself, and it should be omitted from this issue. The current package graph contains `test:analytics-id-gate` but no analytics-apply self-test command. (`package.json` `test:analytics-id-gate` and `framework:verify:core`)

Slot A's simpler alternative also cannot be a fallback: the operator already locked G2 to a real declared `gtm-container-import.json` on the declined branch. Synthesis should not reopen that decision unless implementation uncovers a genuine blocker and returns through the issue's blocked-work protocol.

With those corrections, the merged direction is straightforward: keep API and import representations distinct; add a declared import output and deterministic serializer; require all consumer-needed public values before generation; add a separate blocking gate that validates both GTM schema and fidelity to desired state; prove the supported version with one successful golden fixture plus the two rejected cases; and keep the existing apply gate and sibling issues unchanged.

## Fidelity Audit

Pending; applies to the implementation phase only.

## Addendum Log

- 2026-08-07 - Slot B wrote the initial independent planning position after the operator locks resolved G1-G4.
