# Planning Brief - export-schema-unvalidated

## User Intent Snapshot

- **Requested change:** Make the framework stop presenting a generated artifact as delivered when that artifact cannot be consumed by the single external product it was generated for.
- **Outcome sought:** An artifact addressed to a named external consumer is checked against that consumer's requirements before it is reported as complete, and any value a human is expected to fill carries an explicit, checked statement of *when* filling it is possible.
- **Why this matters now:** A generated GTM container import was rejected twice by the live GTM UI on two independent, credential-free, seconds-to-detect defects. Each rejection cost an operator round trip and was discovered by the person least able to debug a schema mismatch.
- **Constraints and exclusions:** No credentials, network access, or privileged state may be required to run the check. Do not silently redefine what the affected skill claims to deliver. Do not import the three sibling seeds (`render-behavior-unverified`, `output-declaration-unrepresentable`, `detector-rendition-blindness`) into this issue's scope without an explicit decision.
- **Decision trigger:** Blast radius is unresolved: the seed's suggested direction is framework-wide ("any generator emitting an artifact for a named external consumer"), while the only reproduced failure is inside `.claude/skills/arch-create-analytics-config/`. Planning must settle blast radius before an implementation contract can be written.

## Scope

1. The GTM consent-settings shape carried by `.claude/skills/arch-create-analytics-config/kit/gtm-templates/`, including the regression test that currently pins the rejected shape.
2. The status of a GTM-importable export as a deliverable of `arch-create-analytics-config`: whether it is a declared output with a validator, or an artifact the skill must stop implying.
3. How an intentionally incomplete value in an outbound artifact records its completion point (before generation / before import / after import), and how that claim is checked.
4. Whether a reusable consumer-schema validation primitive is introduced, or the repair stays local to the analytics skill.

## Non-Goals

- Repairing the already-delivered client file for `GTM-TRZ8NQND`; that is operator work outside this repository.
- Changing the credentialed apply path's API sequencing, container resolution, or publish behavior beyond what a corrected consent-settings shape requires.
- Redesigning the `analytics-apply-output` verification gate's declined/plan-only branch semantics.
- Absorbing the sibling "check reported success over a scope narrower than the claim" seeds.

## Inputs Reviewed

- Imported seed report: `issues/open/generated-export-schema-unvalidated.md`.
- `.claude/skills/arch-create-analytics-config/SKILL.md` declared outputs and phase flow.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/{clarity-tag.json,ga4-config-tag.json,consent-mode-tag.json}`.
- `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md`, `subroutines/output/write-deliverables.md`, `kit/templates/gtm-desired-state.json.j2`.
- `.claude/hooks/tests/test-analytics-config-contracts.ts`.
- `.claude/docs/analytics-tracking.md` Clarity setup section.
- `.claude/docs/reference-index.md` rows for `arch-create-analytics-config`.

## Findings

**F1 - The rejected consent shape is the framework's canonical template, not a runtime slip.**
`kit/gtm-templates/clarity-tag.json` emits `"consentType": ["analytics_storage"]` — the exact literal GTM rejected. The same literal is duplicated as prose in `subroutines/output/clarity-config.md` twice. Any run that loads the canonical template reproduces the defect.

**F2 - A regression test pins the defect in place.**
`.claude/hooks/tests/test-analytics-config-contracts.ts` asserts the literal string `"consentType": ["analytics_storage"]` must be present in `clarity-tag.json`. Correcting the template fails that assertion. The test protects the malformed shape rather than the consent intent it was written to protect.

**F3 - The framework disagrees with itself about the shape.**
`kit/gtm-templates/consent-mode-tag.json` expresses consent types as typed parameter list-items (`{"type": "template", "key": "consentType", "value": ...}`), while `clarity-tag.json` uses a bare array. Two shapes, one product, no source of truth in the repo.

**F4 - The failing deliverable is not a declared output of the skill.**
`SKILL.md` declares five deliverables (`analytics-config.yaml`, `gtm-desired-state.json`, `client-side-tracking.md`, `implementation-guide.md`, `outputs.json`, `inputs-derived.json`). `gtm-container-import.json` appears nowhere in the skill tree. `gtm-desired-state.json` carries `"$schema": "gtm-desired-state-v1"` — a Tamdoma-internal shape, not GTM's import format. The rejected file was therefore improvised at runtime to fill a gap in the declined/no-credential branch.

**F5 - The empty-valued constant also has no template origin.**
`clarity-tag.json` and `.claude/docs/analytics-tracking.md` both instruct the operator to create the `Clarity Project ID` Constant *manually in the GTM UI*. Neither instructs emitting an empty-valued constant into an import payload. The "client fills this in after import" claim was invented during the run, not inherited from a documented contract.

**F6 - Existing gates cannot see either defect.**
`scripts/verify-analytics-apply.js` reads `analytics-apply-branch.json` and `outputs.json` and passes declined and plan-only runs unconditionally — the exact branch the operator was on. `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` detects `<FILL: ...>`, bracket placeholders, and TBD/TODO/FIXME tokens; an empty string and a bare array are invisible to it.

Taken together: the seed's framing ("the manual-export path has no validation") understates the finding. The manual-export path has no *definition*. There is no declared artifact, no schema, and no gate — so the two defects are the predictable output of an undeclared path, and the framework's own canonical template would have reproduced defect 1 even on a validated path.

## Decision Gates / Open Questions

- **G1 - Blast radius.** Local repair inside `arch-create-analytics-config` versus a reusable external-consumer validation primitive available to any generator. Unresolved; see `## Addendum Log` for operator locks.
- **G2 - Manual export status.** Declare and validate a real `gtm-container-import.json` output for the declined/no-credential branch, or remove the implication that the skill produces an importable file and route operators to the apply path.
- **G3 - Completion-point modeling.** Whether intentional placeholders gain an explicit, machine-checkable completion-point field, or whether the narrower rule "never emit an empty value into an outbound artifact" is sufficient.
- **G4 - Sibling consolidation.** Whether this issue absorbs the shared "verified narrower than claimed" pattern behind the sibling seeds, or stays scoped to the reproduced GTM failure.

## Deliverables

Deferred until G1-G4 are settled; the shape of the deliverable set depends directly on blast radius. Fixed regardless of those answers:

- A corrected canonical GTM consent-settings shape with a single in-repo source of truth.
- A regression test that asserts consent intent without pinning a shape GTM rejects.
- Doc reconciliation wherever the corrected shape is duplicated as prose.

## Acceptance Criteria

- A generated artifact addressed to GTM is rejected by an in-repo check before delivery when it carries either defect class: a container shape GTM refuses, or an empty value in a field GTM requires non-empty.
- The check runs with no credentials and no network access.
- The consent shape has exactly one authoritative in-repo definition; every other occurrence references it rather than restating it.
- The framework's regression suite passes with the corrected shape, and its assertion tests the consent requirement, not a string literal.
- Whatever the skill claims to deliver for the declined/no-credential branch, an operator following the shipped documentation can complete the workflow end to end without an unrecoverable step.

## Done Means

A run of `arch-create-analytics-config` on the declined/no-credential branch either produces no GTM-importable file at all, or produces one that a check has proven importable, and the operator is never handed an artifact whose only purpose is import into a product that will refuse it.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map; rows for `arch-create-analytics-config` located the verification gate, fixtures, and gate script before any direct read.
- `.claude/skills/arch-create-analytics-config/SKILL.md` - authoritative declared-output list; source for F4.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json` - carries the rejected consent shape and the manual-variable instruction; source for F1 and F5.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json` - competing consent shape; source for F3.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-config-tag.json` - third consent-settings occurrence.
- `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2` - confirms the emitted desired-state schema is Tamdoma-internal, not GTM import format.
- `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` - duplicates the rejected shape as prose and owns the operator-facing Clarity setup instructions.
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` - the only place in the skill mentioning manual steps; confirms no manual-export path exists.
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` - existing gate; source for F6's declined-branch pass-through.
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` - existing placeholder primitive; source for F6's blind-spot claim.
- `.claude/hooks/tests/test-analytics-config-contracts.ts` - pins the rejected literal; source for F2.
- `.claude/docs/analytics-tracking.md` - operator-facing Clarity setup narrative; vocabulary source and second half of F5.

## Doc/Code Tensions

- **T1 - Test protects the defect.** `test-analytics-config-contracts.ts` requires `clarity-tag.json` to contain `"consentType": ["analytics_storage"]`. GTM refuses that value. The assertion and the product contradict each other; the assertion currently wins.
- **T2 - Two consent shapes, one product.** `clarity-tag.json` uses a bare array; `consent-mode-tag.json` uses typed parameter list-items. No in-repo surface arbitrates. Neither matches the shape GTM's error message named.
- **T3 - Seed asserts a path that does not exist.** The seed describes "the manual-export path" as a real, credential-free route through the skill. No such path is defined: `gtm-container-import.json` appears nowhere in the skill tree, and no subroutine emits a GTM import payload. Resolved in favor of the live surface; the brief treats the export as undeclared rather than unvalidated.
- **T4 - Seed attributes the empty constant to sibling documentation.** Live documentation (`analytics-tracking.md`, `clarity-config.md`) instructs manual creation of the Constant in the GTM UI and never describes emitting an empty-valued constant. Resolved in favor of the live surface; the empty value originated at runtime.
- **T5 - Index coverage gap.** `.claude/docs/reference-index.md` carries rows for the skill root, its fixtures, its gate script, `resolve-target`, and `verification-gates.json`, but no row for `kit/gtm-templates/` — the directory holding the defect. The index pointed at the skill correctly; it does not surface the templates that carry the external product's contract.

## Addendum Log

- 2026-08-07 - Round-2 classification (slot A, `auto`): `not-required`. Both round-1 responses converge on one architecture — keep the API tag template's consent representation untouched and perform the import-format conversion in a deterministic skill-local serializer, declare `gtm-container-import.json` as a conditional output through the skill's existing declared-output and single-writer surfaces, refuse empty consumer-required values, centralize the import rules in one module, and prove the claim with a successfully imported golden fixture plus the two reproduced rejections as failing cases. The remaining differences are resolvable on brief evidence, not behavior or policy forks: gate placement is a crossed concession where each slot has already authored the strongest case for both options and `## Non-Goals` excludes redesigning the `analytics-apply-output` declined branch; the Clarity missing-ID outcome was pre-conceded by slot A; the unverified GTM API consent shape is residual implementation risk both slots now route around; and the existing apply-gate self-test registration is a one-line scope preference.
- 2026-08-07 - Imported from `issues/open/generated-export-schema-unvalidated.md` via consult-issue portable seed import; slug shortened from `generated-export-schema-unvalidated` to `export-schema-unvalidated` for the three-word limit.
- 2026-08-07 - Operator lock (G1): blast radius is local to `.claude/skills/arch-create-analytics-config/`. No general external-consumer validation primitive in this issue.
- 2026-08-07 - Operator lock (G2): the declined / no-credential branch gains a real declared `gtm-container-import.json` output with a blocking validator; the skill stops implying an unsupported improvised export.
- 2026-08-07 - Operator lock (G3): completion points are not modeled as a new framework concept. The enforced rule is narrow: never emit an empty value into an artifact addressed to an external consumer.
- 2026-08-07 - Operator lock (G4): sibling seeds (`render-behavior-unverified`, `output-declaration-unrepresentable`, `detector-rendition-blindness`) stay out of scope.
