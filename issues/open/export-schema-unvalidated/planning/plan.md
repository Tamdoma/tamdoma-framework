# Planning Brief - export-schema-unvalidated

## User Intent Snapshot

- **Requested change:** Make the framework stop presenting a generated artifact as delivered when that artifact cannot be consumed by the single external product it was generated for.
- **Outcome sought:** An artifact addressed to a named external consumer is checked against that consumer's requirements before it is reported as complete, and any value a human is expected to fill carries an explicit, checked statement of *when* filling it is possible.
- **Why this matters now:** A generated GTM container import was rejected twice by the live GTM UI on two independent, credential-free, seconds-to-detect defects. Each rejection cost an operator round trip and was discovered by the person least able to debug a schema mismatch.
- **Constraints and exclusions:** No credentials, network access, or privileged state may be required to run the check. Do not silently redefine what the affected skill claims to deliver. Do not import the three sibling seeds (`render-behavior-unverified`, `output-declaration-unrepresentable`, `detector-rendition-blindness`) into this issue's scope without an explicit decision.
- **Decision trigger:** Settled. Blast radius is local to `.claude/skills/arch-create-analytics-config/` (operator lock, G1), and the declined branch gains a real declared, validated output (operator lock, G2). The remaining planning work was to decide *how* that output is represented, generated, and gated without disturbing the credentialed apply path; `## Decision` records that.

## Scope

1. The GTM consent-settings shape carried by `.claude/skills/arch-create-analytics-config/kit/gtm-templates/`, including the regression test that currently pins the rejected shape.
2. The status of a GTM-importable export as a deliverable of `arch-create-analytics-config`: declared as a conditional output of the declined / no-credential branch, with a blocking validator.
3. How an intentionally incomplete value in an outbound artifact is handled: the narrow enforced rule is that no empty consumer-required value may be emitted, and a missing required public value HALTs instead of degrading the artifact.
4. Whether a reusable consumer-schema validation primitive is introduced: settled as no. The repair is a skill-local rules module, serializer, and gate.

## Non-Goals

- Repairing the already-delivered client file for `GTM-TRZ8NQND`; that is operator work outside this repository.
- Changing the credentialed apply path's API sequencing, container resolution, or publish behavior beyond what D4 explicitly authorizes.
- Redesigning the `analytics-apply-output` verification gate's declined/plan-only branch semantics. This non-goal is load-bearing on D10.
- Absorbing the sibling "check reported success over a scope narrower than the claim" seeds.
- Introducing a framework-wide external-consumer validation abstraction.

## Inputs Reviewed

- Imported seed report: `issues/open/generated-export-schema-unvalidated.md`.
- Both consultant positions and both round-1 rebuttal addendums in `planning/a.md` and `planning/b.md`.
- `.claude/skills/arch-create-analytics-config/SKILL.md` declared outputs and phase flow.
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` output-artifacts, apply-branch, Clarity, and consent-mode contracts.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/{clarity-tag.json,ga4-config-tag.json,consent-mode-tag.json}`.
- `.claude/skills/arch-create-analytics-config/subroutines/output/{clarity-config.md,write-deliverables.md}` and `kit/templates/gtm-desired-state.json.j2`.
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` and its fixture corpus, executed via `--self-test`.
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md`.
- `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` as the host-codebase rules-module pattern.
- `.claude/hooks/tests/test-analytics-config-contracts.ts`, `package.json`, `.claude/docs/analytics-tracking.md`, `.claude/docs/reference-index.md`.

## Findings

**F1 - The rejected consent shape is the framework's canonical template, not a runtime slip.**
`kit/gtm-templates/clarity-tag.json` emits `"consentType": ["analytics_storage"]` — the exact literal GTM's importer rejected. The same literal is restated as prose in `subroutines/output/clarity-config.md`, in a file whose own Step 2 instructs "Do NOT duplicate the tag payload here. Load from the canonical source to prevent drift." Any run that loads the canonical template reproduces the defect on the import path.

**F2 - A regression test pins the defect in place.**
`.claude/hooks/tests/test-analytics-config-contracts.ts:173` asserts that `clarity-tag.json` contains the literal substring `"consentType": ["analytics_storage"]`. The test protects an encoding rather than the consent intent it was written to protect, and any correction to that template fails it.

**F3 - Superseded. The framework does not disagree with itself about the consent shape.**
The pre-synthesis brief claimed `clarity-tag.json` and `consent-mode-tag.json` carry two competing shapes for one field. They do not. `clarity-tag.json` sets the tag resource's top-level `consentSettings` object; `consent-mode-tag.json` carries a `parameter[]` entry whose `key` happens to be `consentSettings`, on a `gcmDefaults` tag. Different fields on different tag types; the matching word is not a shared contract. See `## Addendum Log` for the superseded finding.

**F4 - The failing deliverable is not a declared output of the skill.**
`SKILL.md` `## Output` declares five files; `kit/contracts.md` `## Output Artifacts Contract` declares six required plus two conditional. `gtm-container-import.json` appears in neither, and no subroutine in the skill tree emits a GTM import payload. `kit/templates/gtm-desired-state.json.j2` carries `"$schema": "gtm-desired-state-v1"` and retains `__TRIGGER_REF__*__` placeholders — a Tamdoma-internal execution plan, not a GTM import envelope. The rejected file was improvised at runtime to fill a real operator need on a branch with no declared artifact.

**F5 - The empty-valued constant also has no template origin.**
`clarity-tag.json` `_notes.variable_requirement`, `kit/contracts.md` `### Variable Requirement`, and `.claude/docs/analytics-tracking.md` all describe the `Clarity Project ID` Constant as created *manually in the GTM UI*. None describes emitting an empty-valued Constant into an import payload. The "client fills this in after import" claim was invented during the run.

**F6 - Existing gates cannot see either defect.**
`scripts/verify-analytics-apply.js` `verifyApplyOutput` returns success for `decision === "declined"` before reading any artifact content — the exact branch the operator was on. `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` `PLACEHOLDER_PATTERN` matches `<FILL:...>`, bracketed all-caps tokens, `[TBD]`, `[TODO]`, `[FIXME]`; an empty string and a bare array match none of them.

**F7 - The repo states the consent requirement, and it is not a payload file.**
`kit/contracts.md` `### GTM Tag Requirements` item 3 and `### Clarity Consent Note` state the requirement representation-neutrally: `consentStatus: "required"` for `analytics_storage`. That is the semantic source. `clarity-tag.json` is one serialization of it.

**F8 - Nothing in the repo states GTM's accepted API consent shape.**
`.claude/skills/_shared/subroutines/connectors/gtm-api.md` contains no `consentSettings` mention at any endpoint. The reproduced rejection establishes what the *container importer* refuses; no in-repo surface establishes whether the GTM API's tag resource accepts the same bare array. Both consultant positions initially assumed opposite answers. This is the single unresolved empirical fact in the issue, and D4 governs it.

**F9 - The skill's own HALT precedent already covers unmet Clarity preconditions.**
`kit/contracts.md` `### Clarity Decision Rules` reads `providers.clarity: true` as "Enable Clarity without asking", and the same section already HALTs (`INVALID_CONFIG`) when Clarity is enabled but the container type cannot carry it. The established response to "Clarity was requested but a precondition is unmet" is a hard stop, not a silently smaller artifact.

**F10 - An existing gate ships a fixture corpus that routine verification never runs.**
`scripts/verify-analytics-apply.js` supports `--self-test` over five fixtures and exits 0 today, but no `package.json` script invokes it, so `framework:verify:core` never reaches it. Its sibling `dev-build-astro/scripts/verify-analytics-id.js` *is* registered, as `test:analytics-id-gate`. Both consultants found this independently.

Taken together: the seed's framing ("the manual-export path has no validation") understates the finding. The manual-export path has no *definition*. There is no declared artifact, no schema, and no gate — so the two defects are the predictable output of an undeclared path.

## Decision

Repair the delivery contract, not just the payload: declare the export, generate it deterministically through a representation boundary, and gate it separately — while treating the API-side consent shape as an open fact to be established rather than assumed.

**D1 - Two representations, one boundary.** `gtm-desired-state-v1` is the internal, API-facing execution plan; `gtm-container-import.json` is a separate external-consumer representation. Neither is produced by copying the other. Every conversion between them happens in one named place (D9).

**D2 - `kit/contracts.md` is the semantic source of the consent requirement.** `### GTM Tag Requirements` item 3 and `### Clarity Consent Note` state it representation-neutrally. No payload file is promoted to arbiter of meaning; each representation is measured against the contract, not against the other representation.

**D3 - The "two competing consent shapes" finding is retired.** `clarity-tag.json`'s top-level `consentSettings` and `consent-mode-tag.json`'s `parameter[]` entry named `consentSettings` are different fields on different tag types. No reconciliation between them is in scope. `ga4-config-tag.json` carries `consentSettings: {consentStatus: "notSet"}` and is unaffected.

**D4 - The API consent representation is established from evidence before any template edit; the default is non-mutation.** Implementation first determines GTM's accepted tag-resource consent shape from two artifacts — the operator's successfully imported container export, and the same Clarity tag fetched from that container through the GTM API. Until that evidence exists, `kit/gtm-templates/clarity-tag.json` is not edited and the import-format conversion happens only in the serializer. If the evidence shows the API also refuses the bare array, correcting the template is authorized under this decision and is not a new issue; the correction then carries a paired apply-path regression check. If the evidence cannot be obtained, the template stays unchanged and the residual risk is recorded in the implementation plan rather than silently assumed away.

**D5 - One rules module, mirroring the host pattern.** Add `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` following `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`: a plain CommonJS module exporting literals, consumed by both the serializer and the gate, with source parity asserted by the gate's self-test. It exports the supported export-format version, the import-representation consent shape keyed by consumer, and the non-empty consumer-required-value predicate. Rules are written once; the serializer and the validator both import them.

**D6 - `gtm-container-import.json` becomes a declared conditional output.** Declare it in `SKILL.md` `## Output` and in `kit/contracts.md` `## Output Artifacts Contract` `### Conditional Files` — the existing conditional table that already carries `outputs.json` and `analytics-apply-branch.json` with their conditions. Wire the write through `subroutines/output/write-deliverables.md`, the skill's single output writer. No new delivery mechanism.

**D7 - Explicit branch matrix.**

| Branch | Import output |
|---|---|
| `mode=plan` | none; the internal desired state is not an import claim |
| `mode=apply`, `apply-elected` | none; the API executor configures and publishes GTM |
| `mode=apply`, `declined`, GTM, all required public values present | emit and validate `gtm-container-import.json` |
| `mode=apply`, `declined`, GTM, a required public value missing | HALT naming the missing fields; write nothing, claim nothing |
| `ga4-direct` | none; the container type already excludes Clarity and GTM resources |

**D8 - A missing required public value HALTs; silent omission is not a legal outcome.** Required public values are the GA4 measurement ID and, when Clarity is enabled, the Clarity project ID. Both are non-secret, so requiring them before generation does not violate the no-credentials constraint. Clarity explicitly disabled → omitting the tag and Constant is correct. Clarity enabled with a present ID → emit the populated Constant and tag. Clarity enabled with the ID absent → HALT. This follows the skill's existing precedent in `kit/contracts.md` `### Clarity Decision Rules`, which already HALTs on an unmet Clarity precondition rather than degrading the configuration.

**D9 - One deterministic skill-local serializer.** Add a serializer under `.claude/skills/arch-create-analytics-config/scripts/` that reads the built desired state plus the required public IDs and writes the import envelope. It assigns deterministic import-local IDs; resolves every `__TRIGGER_REF__*__` reference; strips `$`-prefixed keys, `_metadata`, `_notes`, and `_trigger_ref`; converts the consent representation through D5; creates the Clarity Constant only when Clarity is enabled with a non-empty ID; and never substitutes an empty string or placeholder for a missing consumer-required value. Grounded absence of an existing primitive: `subroutines/planning/generate-desired-state.md` emits only the internal schema, `subroutines/output/write-deliverables.md` writes only the existing artifacts, and the skill's only script verifies apply completion.

**D10 - A separate blocking `gtm-container-import` gate, not a widened `analytics-apply-output`.** Both consultants argued both sides of this; the brief settles it. `## Non-Goals` excludes redesigning `analytics-apply-output`'s declined/plan-only branch semantics, and changing its declined branch from unconditional pass to a conditional artifact requirement is exactly that redesign. `verification-gates.json` holds `gates` as an array keyed by `phases`, so a second blocking entry on `analytics-apply-execute` is the registry's native shape, not a parallel path. `analytics-apply-output` and its five fixtures stay byte-unchanged.

**D11 - The gate validates fidelity to declared intent, not the export in isolation.** It compares `gtm-container-import.json` against `gtm-desired-state.json`: every tag, trigger, and variable in the intent artifact must be present in the export, and the measurement ID must match. Without this, a run that silently dropped an enabled provider would produce a structurally valid export that passes.

**D12 - The conformance claim is version-bounded and anchored to a real accepted export.** The validator claims conformance only to the checked-in supported export-format version recorded in D5's module, never timeless GTM compatibility. A sanitized copy of the export that successfully imported is a prerequisite fixture. If it cannot be obtained, the plan narrows its claim to the checked structural invariants in writing rather than describing the artifact as proven importable.

**D13 - Fixture corpus for the new gate**, under `scripts/fixtures/gtm-import/`, covering at minimum: the sanitized accepted export (pass); the reproduced bare-array consent payload (fail); the reproduced empty Clarity Constant payload (fail); an unresolved `__TRIGGER_REF__*__` or variable reference (fail); a malformed or unsupported envelope version (fail); an export missing a tag present in desired state (fail, D11); Clarity explicitly disabled (pass). The two reproduced defects are permanent failing cases so neither can regress.

**D14 - Unpin the regression assertion.** Rewrite `.claude/hooks/tests/test-analytics-config-contracts.ts:173` to parse `clarity-tag.json` and assert the consent requirement through D2 and D5, not through a substring. The intent the test protects survives; the encoding it froze does not. This must land whether or not D4 authorizes the template edit.

**D15 - Remove the prose duplicates.** Delete the duplicated `consentSettings` JSON blocks from `subroutines/output/clarity-config.md` and reference the canonical template, honoring the instruction that file already gives at its own Step 2.

**D16 - Reconcile operator guidance on completion time.** `.claude/docs/analytics-tracking.md` and `subroutines/output/clarity-config.md` must state that for the declared import route the required public IDs are supplied *before generation*. The API apply route keeps its existing manual post-deployment Constant behavior, explicitly labeled as the other path. Both surfaces change in the same patch as D8.

**D17 - Register both gate self-tests.** Register the new gate's `--self-test` as a `package.json` script and add it to `framework:verify:core`, matching `test:analytics-id-gate`. Register `verify-analytics-apply.js --self-test` the same way in the same edit. The second registration is a deliberate, labeled scope call, not drift: it is one line in a file this issue already edits at the same place, the self-test exits 0 today so it cannot break the suite, and an unexercised fixture corpus is the same defect class as the issue itself. If it proves noisy in execution, drop it and record that; do not let it grow.

**D18 - Close the index gap.** Add `.claude/docs/reference-index.md` rows for `kit/gtm-templates/`, the new rules module, the serializer, the gate script, and the fixture corpus, following the existing analytics rows' description-plus-related-files shape. `docs:audit-drift` runs in `framework:verify:core` and is the check.

**Not adopted, and why.** A framework-wide external-consumer validation primitive: excluded by the operator's G1 lock. Modeling completion points as a new framework concept: excluded by the G3 lock; D8's narrow rule replaces it. Omitting the Clarity tag when its ID is missing: contradicted by D8's grounding in the skill's own HALT precedent. Widening `analytics-apply-output`: contradicted by `## Non-Goals`. Retreating to "the declined branch produces a plan, not an importable artifact": foreclosed by the G2 lock; it returns only through the blocked-work protocol if implementation finds a genuine blocker.

## Dependencies

- **D4 gates D5's consent literals and any edit to `clarity-tag.json`.** The rules module can be created first with the import representation; the API representation is filled in only after the evidence exists.
- **D12's accepted-export fixture gates D13's golden-pass case and bounds D12's claim.** Obtaining it is an implementation prerequisite, not a nicety.
- **D5 precedes D9 and D10** — both import it; neither may inline the rules.
- **D9 precedes D11 and D13** — the gate needs a real generated artifact to validate.
- **D8 precedes D16** — the docs describe the behavior the branch matrix actually implements.

## Detailed Checklist

**Workstream 1 - Establish the facts (blocking)**

- [ ] Obtain the operator's successfully imported container export and store a sanitized copy as the golden fixture. Basis: D12. Verify: the file exists under `scripts/fixtures/gtm-import/`, contains no client-identifying values, and its export-format version is recorded in the rules module.
- [ ] Determine GTM's accepted tag-resource consent shape by comparing that export's Clarity tag against the same tag fetched via the GTM API. Basis: D4. Verify: the finding is written into `implementation/plan.md` with both observed shapes quoted, and it states explicitly whether `clarity-tag.json` is to be edited.
- [ ] If the evidence is unobtainable, record the residual risk and proceed with non-mutation. Basis: D4. Verify: `implementation/plan.md` carries the unresolved-fact statement and no template edit appears in its checklist.

**Workstream 2 - Rules module**

- [ ] Add `scripts/gtm-import-rules.js` exporting the supported export-format version, the consumer-keyed consent representation, and the non-empty required-value predicate, following `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`. Basis: D5. Verify: `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0 and its parity case asserts the module's literals against the shipped templates.
- [ ] Edit `kit/gtm-templates/clarity-tag.json` only if Workstream 1 authorized it. Basis: D4, D5. Verify: the file parses as JSON, its `consentSettings` matches the rules module's API-consumer entry, and the apply-path regression check named in the implementation plan passes.
- [ ] Leave `consent-mode-tag.json` and `ga4-config-tag.json` unchanged. Basis: D3. Verify: `git --no-pager diff --stat` shows no change to either file.

**Workstream 3 - Declare the export**

- [ ] Declare `gtm_container_import_path` in `SKILL.md` `## Output`. Basis: D6. Verify: the declared path matches what `write-deliverables` writes.
- [ ] Add the row and its condition to `kit/contracts.md` `## Output Artifacts Contract` `### Conditional Files`. Basis: D6, D7. Verify: the condition text matches the D7 matrix branch for branch, container type, and required-value presence.
- [ ] Record the D7 branch matrix in `kit/contracts.md` `## Apply Branch Contract` alongside the existing decision matrix. Basis: D7. Verify: all five branches appear and each names its output or its absence.
- [ ] Define the HALT diagnostics for a missing GA4 measurement ID and a missing enabled-Clarity project ID, following the existing `INVALID_CONFIG` HALT shape in `### Clarity Decision Rules`. Basis: D8. Verify: each diagnostic names the missing field and the branch, and no partial file is written before the HALT.
- [ ] Wire conditional generation into `subroutines/output/write-deliverables.md` as a new step in its existing numbered `## Process` shape. Basis: D6, D7. Verify: a declined-branch fixture run writes the file at the declared path, and a plan-mode run writes nothing.

**Workstream 4 - Serializer**

- [ ] Add the deterministic serializer under `scripts/`. Basis: D9. Verify: two runs over identical input produce byte-identical output.
- [ ] Resolve every `__TRIGGER_REF__*__` to an import-local resource. Basis: D9. Verify: the emitted file contains no `__TRIGGER_REF__` substring; the unresolved-reference fixture fails the gate.
- [ ] Strip `$`-prefixed keys, `_metadata`, `_notes`, and `_trigger_ref`. Basis: D9. Verify: the emitted file contains none of those keys at any depth.
- [ ] Convert consent through the rules module rather than inlining literals. Basis: D5, D9. Verify: `grep -n 'analytics_storage' scripts/<serializer>` returns no literal outside an import of the rules module.
- [ ] Create the Clarity Constant only when Clarity is enabled with a non-empty project ID; never emit an empty `value`. Basis: D8, D9. Verify: no fixture run emits a Constant with an empty value; the empty-Constant fixture fails the gate.

**Workstream 5 - Gate and register**

- [ ] Add `scripts/verify-gtm-import.js` with a `--self-test` flag, mirroring `verify-analytics-apply.js`'s `parseArgs`, exit-code contract, and `CODE: path: reason` diagnostic format. Basis: D10. Verify: `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0.
- [ ] Validate envelope and supported version, the consent representation, non-empty consumer-required values, and reference integrity. Basis: D5, D12. Verify: each corresponding D13 fixture returns its expected exit code.
- [ ] Validate fidelity against `gtm-desired-state.json`. Basis: D11. Verify: the dropped-tag fixture fails with a diagnostic naming the missing resource.
- [ ] Add the `scripts/fixtures/gtm-import/` corpus with all seven D13 cases. Basis: D13. Verify: the self-test enumerates each case with its expected exit code, as `verify-analytics-apply.js` `selfTest` does.
- [ ] Register the blocking `gtm-container-import` gate in `verification-gates.json` on the `analytics-apply-execute` phase, leaving the `analytics-apply-output` entry unchanged. Basis: D10. Verify: `bun run framework:verify` passes and `git --no-pager diff` shows only an added array element.
- [ ] Register the new self-test in `package.json` and add it to `framework:verify:core`, matching `test:analytics-id-gate`. Basis: D17. Verify: `bun run framework:verify` runs it.
- [ ] Register `verify-analytics-apply.js --self-test` the same way. Basis: D17. Verify: `bun run framework:verify` runs it and it exits 0.

**Workstream 6 - Tests and documentation**

- [ ] Rewrite the Clarity consent assertion in `.claude/hooks/tests/test-analytics-config-contracts.ts` to parse the template and assert the requirement through the rules module. Basis: D2, D14. Verify: the test passes both before and after any D4-authorized template edit.
- [ ] Confirm no other test pins a GTM payload literal. Basis: D14. Verify: `grep -rn 'consentType' .claude/hooks/tests/` returns only the rewritten assertion.
- [ ] Remove the duplicated `consentSettings` JSON blocks from `subroutines/output/clarity-config.md` and reference the canonical template. Basis: D15. Verify: `grep -c 'consentType' .claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` returns 0.
- [ ] Reconcile `.claude/docs/analytics-tracking.md` and `subroutines/output/clarity-config.md` on pre-generation ID requirements versus the API route's post-deployment manual Constant. Basis: D16. Verify: both surfaces describe the same two paths and neither implies an empty Constant may ship inside an import file.
- [ ] Add the `.claude/docs/reference-index.md` rows. Basis: D18. Verify: `bun run docs:audit-drift` passes.

**Workstream 7 - Preservation and regression**

- [ ] `analytics-apply-output` and its five fixtures stay unchanged. Basis: D10. Verify: `git --no-pager diff -- .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js .claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/` is empty.
- [ ] The declined branch still passes `analytics-apply-output` without `outputs.json`. Basis: D10. Verify: `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` exits 0.
- [ ] Clarity's consent gating stays `required` for `analytics_storage`; only the encoding may change. Basis: D2. Verify: the rewritten contract assertion states the requirement and passes.
- [ ] The credentialed apply path is unchanged unless D4 authorized the template edit. Basis: D4. Verify: `git --no-pager diff -- .claude/skills/arch-create-analytics-config/subroutines/apply/` is empty.
- [ ] `kit/quickref.md` does not contradict the new export behavior. Basis: D16. Verify: it describes the same Clarity Project ID handling as the implemented path.
- [ ] Full suite. Basis: all. Verify: `bun run framework:verify`.

## Acceptance Criteria

- A generated artifact addressed to GTM is rejected by an in-repo check before delivery when it carries either reproduced defect class, a dropped declared resource, an unresolved framework reference, or an unsupported envelope version.
- The check runs with no credentials and no network access.
- The consent requirement has exactly one authoritative representation-neutral definition in `kit/contracts.md`, and every executable rule referencing it lives in one module that both the serializer and the validator import.
- On the declined GTM branch, a missing required public value produces a HALT naming the field, never a written file and never a delivery claim.
- The framework's regression suite passes, and its Clarity consent assertion tests the requirement rather than a string literal.
- `framework:verify:core` exercises both gate self-tests.
- The conformance claim in the shipped documentation is bounded to the checked-in supported export-format version.

## Done Means

A run of `arch-create-analytics-config` on the declined / no-credential branch either produces no GTM-importable file at all, halts with a named missing field, or produces a file a blocking check has proven conformant to the supported export format and faithful to the declared desired state. The operator is never handed an artifact whose only purpose is import into a product that will refuse it.

## Vocabulary

- **Consumer contract** — the external policy or schema that must accept the produced artifact or runtime behavior.
- **Producer-side behavioural assertion** — a check performed by the producing workflow before it writes or publishes the consumer-facing input.
- **Runtime probe** — the final observation of behavior after the external consumer has accepted and executed the produced input.

These terms are naming-only coupling with `render-behavior-unverified`; they require no shared code between the issues.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map; the `arch-create-analytics-config` and `dev-build-astro` rows located the gate script, its fixtures, the gate registry, and the `analytics-id-rules.js` pattern before any direct read.
- `.claude/skills/arch-create-analytics-config/SKILL.md` - `## Output` declared-file list; source for F4.
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` - `## Output Artifacts Contract`, `## Apply Branch Contract`, `### Clarity Decision Rules`, `### Variable Requirement`, `### GTM Tag Requirements`, `### Clarity Consent Note`; source for F7, F9, D6, D7, D8.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json` - carries the rejected consent shape and the manual-variable note; source for F1, F5, D3.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json` - `parameter[]` entry keyed `consentSettings` on a `gcmDefaults` tag; source for D3's retraction of F3.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-config-tag.json` - third `consentSettings` occurrence, `consentStatus: "notSet"`; unaffected by D3.
- `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2` - `"$schema": "gtm-desired-state-v1"` plus retained `__TRIGGER_REF__all_pages__`; source for D1 and the F4 representation claim.
- `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` - duplicates the consent shape as prose against its own Step 2 instruction; source for F1 and D15.
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` - the skill's single output writer and its numbered `## Process`; the placement surface for D6.
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` - `verifyApplyOutput` declined pass-through, `parseArgs`, `selfTest`; source for F6, F10, and the shape D10 mirrors.
- `.claude/skills/arch-create-analytics-config/verification-gates.json` - `gates` as an array keyed by `phases`; source for D10's registry-fit claim.
- `.claude/skills/_shared/subroutines/connectors/gtm-api.md` - the framework's only GTM API contract surface; carries no `consentSettings` mention, which is F8.
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` - `PLACEHOLDER_PATTERN`; source for F6's blind-spot claim.
- `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` - the host-codebase shared-literals-module pattern D5 mirrors.
- `.claude/hooks/tests/test-analytics-config-contracts.ts` - line 173 pins the rejected literal; source for F2 and D14.
- `package.json` - `test:analytics-id-gate` and `framework:verify:core`; source for F10 and the registration shape in D17.
- `.claude/docs/analytics-tracking.md` - operator-facing Clarity setup narrative; vocabulary source and second half of F5.

## Doc/Code Tensions

- **T1 - Test protects the defect.** `test-analytics-config-contracts.ts:173` requires `clarity-tag.json` to contain the substring `"consentType": ["analytics_storage"]`. GTM's importer refuses that value. Resolved by D14: the assertion moves to the requirement, not the encoding.
- **T2 - Superseded.** The pre-synthesis brief recorded `clarity-tag.json` and `consent-mode-tag.json` as two competing shapes for one field. Direct reads show different fields on different tag types. Retired by D3.
- **T3 - Seed asserts a path that does not exist.** The seed describes "the manual-export path" as a real credential-free route through the skill. No such path is defined. Resolved in favor of the live surface; the brief treats the export as undeclared rather than unvalidated, and D6 declares it.
- **T4 - Seed attributes the empty constant to sibling documentation.** `analytics-tracking.md`, `clarity-config.md`, and `kit/contracts.md` `### Variable Requirement` all describe manual creation of the Constant in the GTM UI; none describes emitting an empty one. Resolved in favor of the live surface; the empty value originated at runtime.
- **T5 - Index coverage gap.** `.claude/docs/reference-index.md` carries rows for the skill root, its fixtures, its gate script, `resolve-target`, and `verification-gates.json`, but none for `kit/gtm-templates/` — the directory holding the defect. Closed by D18. The rows for `verify-analytics-apply.js` and `verification-gates.json` were spot-checked against the live files this pass and match.
- **T6 - `SKILL.md` and `kit/contracts.md` disagree on the required output list.** `SKILL.md` `## Output` lists five files; `kit/contracts.md` `### Required Files (All Modes)` lists six, adding `api-log.md` and `notes.md`. Both are declared-output surfaces, and D6 must update both so the new conditional output does not inherit the same split.
- **T7 - No in-repo surface states GTM's API consent contract.** `gtm-api.md` documents the connector without mentioning `consentSettings` at any endpoint, so the repo cannot arbitrate between the two candidate tag-resource shapes. Recorded as F8 and governed by D4; it is the issue's one unresolved empirical fact.

## Addendum Log

- 2026-08-07 - Planning synthesis, slot A. D1-D18 assigned. Slot B's representation boundary, conditional-output declaration through the existing `### Conditional Files` table, deterministic skill-local serializer, HALT-on-missing-required-value matrix, desired-state fidelity comparison, version-bounded conformance claim, and accepted-export golden fixture adopted over slot A's direct template correction, Clarity-omission fallback, and isolated-export validation. Slot A's shared rules module, representation-neutral semantic anchor in `kit/contracts.md`, and both gate-self-test registrations adopted over slot B's inlined rules, `clarity-tag.json`-as-semantic-source framing, and scope objection to the second registration. The gate-placement crossed concession — each slot having adopted the other's original position — is resolved to a separate `gtm-container-import` gate by `## Non-Goals`, which excludes redesigning `analytics-apply-output`'s declined branch, and by the registry's array shape. New in synthesis: D4 makes the GTM API consent shape an evidence-gated precondition rather than an assumption either side had established, and D3 retires the superseded "two competing consent shapes" finding after direct reads showed the two files carry different fields on different tag types.
- 2026-08-07 - Superseded finding F3. Original text: "The framework disagrees with itself about the shape. `kit/gtm-templates/consent-mode-tag.json` expresses consent types as typed parameter list-items, while `clarity-tag.json` uses a bare array. Two shapes, one product, no source of truth in the repo." Retired by D3 on direct evidence.
- 2026-08-07 - Round-2 classification (slot A, `auto`): `not-required`. Both round-1 responses converge on one architecture — keep the API tag template's consent representation untouched and perform the import-format conversion in a deterministic skill-local serializer, declare `gtm-container-import.json` as a conditional output through the skill's existing declared-output and single-writer surfaces, refuse empty consumer-required values, centralize the import rules in one module, and prove the claim with a successfully imported golden fixture plus the two reproduced rejections as failing cases. The remaining differences are resolvable on brief evidence, not behavior or policy forks: gate placement is a crossed concession where each slot has already authored the strongest case for both options and `## Non-Goals` excludes redesigning the `analytics-apply-output` declined branch; the Clarity missing-ID outcome was pre-conceded by slot A; the unverified GTM API consent shape is residual implementation risk both slots now route around; and the existing apply-gate self-test registration is a one-line scope preference.
- 2026-08-07 - Imported from `issues/open/generated-export-schema-unvalidated.md` via consult-issue portable seed import; slug shortened from `generated-export-schema-unvalidated` to `export-schema-unvalidated` for the three-word limit.
- 2026-08-07 - Operator lock (G1): blast radius is local to `.claude/skills/arch-create-analytics-config/`. No general external-consumer validation primitive in this issue.
- 2026-08-07 - Operator lock (G2): the declined / no-credential branch gains a real declared `gtm-container-import.json` output with a blocking validator; the skill stops implying an unsupported improvised export.
- 2026-08-07 - Operator lock (G3): completion points are not modeled as a new framework concept. The enforced rule is narrow: never emit an empty value into an artifact addressed to an external consumer.
- 2026-08-07 - Operator lock (G4): sibling seeds (`render-behavior-unverified`, `output-declaration-unrepresentable`, `detector-rendition-blindness`) stay out of scope.
