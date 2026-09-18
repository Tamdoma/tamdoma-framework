# Plan: gtm-import-boundary

Synthesis, slot B. `debate: no` — built directly from brief, locked design, and the two
forks. GitHub #18/#20 consumer fixes are evidence, not the locked shape: built-ins are
derived from references (no `builtin_variables_required`), names warn-not-fail, and the
metadata key is `public_id` per the brief.

## Decisions

- **D1 — Single schema-directed boundary.** All export-dialect translation lives in
  `serialize-gtm-import.js` + `gtm-import-rules.js`. Source templates keep API spelling;
  `write-deliverables.md` Step 4 stays the only call site. No post-processor, no second
  serializer. (Fork Q5, forecloses string post-processing.)
- **D2 — Enum normalization tables in `gtm-import-rules.js`.**
  `NESTED_TYPE_ENUMS` (parameter/condition `type`: template, list, map, tagReference,
  triggerReference, boolean, integer, equals, contains, startsWith, endsWith,
  matchRegex, cssSelector, urlMatches, less, lessOrEquals, greater, greaterOrEquals),
  `TRIGGER_TYPE_ENUMS` (root `type` on triggers only: pageview, domReady,
  windowLoaded, click, linkClick, formSubmission, customEvent, scrollDepth,
  youTubeVideo, historyChange, jsError, timer, elementVisibility, init, consentInit,
  always, triggerGroup, serverPageview), `ENUM_FIELD_VALUES` keyed by field name
  (`tagFiringOption`: unlimited/oncePerEvent/oncePerLoad; `consentStatus`:
  notSet/notNeeded/needed). `normalizeResourceEnums(kind, resource)` recurses; root
  `type` is an enum only for `kind === 'trigger'` — tag/variable root `type` is a
  lowercase template id left byte-unchanged. A parameter whose `key` is
  `consentStatus` is a value, untouched (consent-mode-tag.json case). Canonicalizers
  are idempotent and throw `GtmImportSerializationError` on a value absent from its
  table — the serializer halts rather than emit a guess. `nonCanonicalEnums` is the
  read-only counterpart for the verifier (`GTM_IMPORT_NONCANONICAL_TYPE`). Applied in
  `sortedResources` so all three kinds are covered by construction.
- **D3 — Envelope + container descriptor.** Emit
  `{exportFormatVersion: 2, exportTime, containerVersion: {path, accountId,
  containerId, containerVersionId, container: {accountId, containerId, name,
  publicId, usageContext: ['WEB'], fingerprint}, tag[], trigger[], variable[],
  builtInVariable?}}`. Placeholder ids `'0'`; `path` =
  `accounts/0/containers/0/versions/0`; `container.name` = the public id.
  `exportTime` = `desiredState.generated` (schema-required field) so re-serializing
  an unchanged desired state stays byte-identical — a wall clock would break the
  determinism fixture. `publicId` = `_metadata.import_requirements.public_id`,
  validated `^GTM-[A-Z0-9]+$`, joining `MISSING_IMPORT_INPUT` when absent or empty.
  Verifier: `containerDescriptorFindings` inside `validateEnvelope`
  (`GTM_IMPORT_CONTAINER_MISSING`) and `publicId` must equal the desired-state value.
- **D4 — `public_id` plumbing.** `generate-desired-state.md` Step 5 adds
  `import_requirements.public_id` sourced from `integrations.gtm_container_public_id`
  (operator-supplied container id), produced on the declined GTM branch with the
  existing fields; its input table gains the source line. This covers the declined
  and API-disabled paths where `resolve-target.md` skip conditions return
  `container_path = null`. `requiredImportValues` requires it, so a declined
  greenfield run (no container id) halts before writing — correct, there is nothing
  to import into.
- **D5 — Built-ins derived from references.** `INTRINSIC_VARIABLE_NAMES = {'_event'}`
  resolves without declaration and is never emitted. `BUILTIN_VARIABLE_TYPES` is
  Google's catalog (Click Classes/Element/ID/Target/Text/URL, Event, Form
  Classes/Element/ID/Target/Text/URL, Page Hostname/Path/URL, Referrer). Derivation:
  `referencedVariableNames` over emitted resources, minus user variable names, minus
  intrinsics; each remainder must be a catalog key → emit `{type, name}` in
  `builtInVariable`, else `UNRESOLVED_VARIABLE_REFERENCE` naming the reference. Omit
  `builtInVariable` when empty. Verifier resolves references against user variables +
  `containerVersion.builtinVariable` names + intrinsics. No
  `_metadata.builtin_variables_required` — foreclosed by fork Q4.
- **D6 — Condition operand shape.** Every condition in `filter`,
  `customEventFilter`, `autoEventFilter` is a binary operator: `arg0` is a
  `{{variable}}` reference, `arg1` the literal. `goal-event-mapping.md` and
  `goal-to-gtm.md` cssSelector conditions emit `arg0: {{Click Element}}`
  (click/linkClick) or `{{Form Element}}` (formSubmission), `arg1: {selector}`.
  Verifier `malformedConditions` → `GTM_IMPORT_CONDITION_INVALID` on a literal arg0
  or missing arg1, across all three lists and all operators.
- **D7 — Kit value corrections (API dialect, valid members).**
  `ga4-config-tag.json` and `clarity-tag.json`: `oncePerPage` → `oncePerLoad`.
  `clarity-tag.json`: `consentStatus` `required` → `needed`.
  `REQUIRED_CLARITY_CONSENT_STATUS` becomes `'NEEDED'` — it is compared against
  canonical import values, and the serializer's own injection passes through the
  idempotent normalizer. `contracts.md` Clarity contract text updated to match.
- **D8 — GA4 config tag resolved by role.** `transformTag` substitutes
  `measurementId` on the tag with `type === 'gaawc'` (the config-tag role), not the
  literal name; `validateMeasurement` finds it the same way. `validateReferences`
  gains: `tagReference` parameter values must name an emitted tag
  (`GTM_IMPORT_TAG_UNRESOLVED`) — a renamed config tag with a stale reference fails
  the gate instead of GTM's UI.
- **D9 — Naming convention, advisory.** Generator emits `<Type> - <Subject>`:
  triggers `Pageview - All Pages`, `Form Submission - {goal}`, `Link Click - {goal}`,
  `Click - {goal}`, `Scroll Depth - {goal}`, `YouTube Video - {goal}`,
  `CE - {dataLayer_event}`; tags `GA4 - Config`, `GA4 - {event_name}`,
  `Clarity - Session Recording`, `Consent Mode - Default Settings`; variables
  `dlv - {name}` (dataLayer), `const - Clarity Project ID`. Every `{{Clarity Project
  ID}}` and `{{ecommerce.*}}` reference is updated to the new names in the same edits
  — a renamed variable with a stale reference is an unresolved reference. Verifier
  `warnOnNames`: shape check plus trigger prefix derived from the resource's own
  canonical `type`; warnings to stderr, exit code unaffected. No regex gate, no
  rename migration (fork Q6). Emitters/doc surfaces: `goal-to-gtm.md`,
  `gtm-desired-state.json.j2`, `goal-event-mapping.md`, `kit/gtm-templates/*.json`,
  `generate-desired-state.md`, `contracts.md`, `clarity-config.md`, `quickref.md`,
  `analytics-config.yaml.j2`, `client-side-tracking.md.j2`, `plan-summary.md`,
  `configured-pass/outputs.json` sample names. Excluded: `execute-api-sequence.md`,
  `gtm-api.md` (API push path, design exclusion).
- **D10 — Fixtures + documented schema.** `scripts/fixtures/gtm-import/SCHEMA.md`
  documents the supported export schema (envelope, enum families, condition shape,
  builtInVariable, descriptor). `real-export/` holds a real GTM UI export with no
  client data (a public recipe-container export such as GTM4WP's GA4 container, or an
  operator-exported anonymized container); a self-test case validates it against the
  schema rules directly — it carries no desired-state pair and proves camelCase
  literal parameter values and lowercase template ids pass. All existing fixture
  `gtm-container-import.json` files are regenerated by the new serializer, every
  fixture desired-state gains `import_requirements.public_id`, each fail fixture's
  deliberate mutation is re-applied, and fixture resource names move to convention.
  New fail fixtures, one case per named directory, registered in `selfTest`:
  `noncanonical-type-fail` (regressions across nested type, trigger root type, and
  enum-field families), `literal-filter-arg-fail` (literal arg0, missing arg1),
  `missing-container-fail` (no descriptor). `missing-import-input-fail` extends to
  cover absent `public_id`.
- **D11 — Operator instruction.** `implementation-guide.md.j2` gains "Loading
  gtm-container-import.json": the file's path, the target container public id,
  Admin → Import Container → choose the existing workspace → Merge → "Overwrite
  conflicting tags, triggers and variables" on the conflict prompt → review the
  preview; a Deleted row means the wrong option; never Overwrite. Any stale
  "enable built-ins manually" instruction is removed wherever it lives.
  `write-deliverables.md` Step 4 note updated: the serializer rewrites enums, emits
  `builtInVariable` and the descriptor; never hand-edit.
- **D12 — Verification.** `bun run test:gtm-import-gate` (self-test: fixtures,
  serializer determinism, rules-source parity) and `bun run hooks:parity && bun run
  contracts:verify`. Release acceptance is operator-owned: import the generated
  artifact into the operator-named disposable GTM workspace with Merge and retain
  the preview in the implementation report; the leaf is not done without it.

## Read-first

- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`
- `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js`
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/` (all)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
- `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md`
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/*.json`
- `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `issues/seeds/18-*.md`, `issues/seeds/20-*.md` (enum tables, descriptor shape, condition evidence)
- `issues/chart/gtm-container-import/forks/{export-boundary,naming-convention}.md`

## Interfaces

- `buildGtmImport(desiredState, desiredStatePath) -> importJson` (unchanged signature)
- `normalizeResourceEnums(kind, resource) -> resource` (rules)
- `nonCanonicalEnums(kind, resource, location) -> [{path, value}]` (rules)
- `builtinVariableEntries(names) -> [{type, name}]` (rules)
- Rules exports: `INTRINSIC_VARIABLE_NAMES`, `BUILTIN_VARIABLE_TYPES`,
  `NESTED_TYPE_ENUMS`, `TRIGGER_TYPE_ENUMS`, `ENUM_FIELD_VALUES`,
  `CONTAINER_PUBLIC_ID`, `REQUIRED_CLARITY_CONSENT_STATUS = 'NEEDED'`
- `containerDescriptor(publicId) -> object` (serializer)
- `malformedConditions(resource, location) -> [{path, reason}]` (verifier)
- `warnOnNames(containerVersion, importPath) -> string[]` (verifier, stderr only)
- Desired-state contract: `_metadata.import_requirements.public_id: string`

## Ordered checklist (file → criteria)

1. `scripts/gtm-import-rules.js` — tables, normalizers, intrinsic/built-in sets,
   descriptor regex, consent constant (D2, D5, D7) → 1, 2, 4
2. `scripts/serialize-gtm-import.js` — envelope, descriptor, `public_id`
   requirement, `builtInVariable` derivation, role-based measurementId, normalize in
   `sortedResources` (D2–D5, D8) → 1, 2, 3, 5
3. `scripts/verify-gtm-import.js` — descriptor gate, enum gate, condition gate,
   built-in reference resolution, role-based measurement, tagReference resolution,
   name warnings, self-test registrations (D3, D5, D6, D8–D10) → 2, 5, 6
4. `_shared/subroutines/mapping/goal-to-gtm.md` +
   `libraries/goal-event-mapping.md` — arg0/arg1 conditions, convention names, dlv
   references (D6, D9) → 4, 5
5. `kit/gtm-templates/*.json` + `kit/templates/gtm-desired-state.json.j2` —
   oncePerLoad/needed, names, tagReference value, dlv refs (D7, D9) → 4, 5
6. `subroutines/planning/generate-desired-state.md` — `public_id` in
   `import_requirements`, convention names in the example (D4, D9) → 3, 5
7. `kit/contracts.md`, `subroutines/output/clarity-config.md`, `kit/quickref.md`,
   `kit/templates/analytics-config.yaml.j2`, `kit/templates/client-side-tracking.md.j2`,
   `subroutines/planning/plan-summary.md`, `scripts/fixtures/analytics-apply/configured-pass/outputs.json`
   — doc/sample consistency (D7, D9) → 4, 5
8. `kit/templates/implementation-guide.md.j2` +
   `subroutines/output/write-deliverables.md` — Merge instruction, boundary note
   (D11) → 7
9. `scripts/fixtures/gtm-import/` — SCHEMA.md, real-export, regenerated + new
   fixtures (D10) → 6
10. Gates: `bun run test:gtm-import-gate`, `bun run hooks:parity && bun run
    contracts:verify` (D12) → 8; operator Merge import + retained preview → 9

## Notes for review

- Brief criterion 5 cites `generate-desired-state.md:198-218` as the name emitter;
  the actual emitters are `goal-to-gtm.md` and `gtm-desired-state.json.j2`. Both are
  scoped — the fork requires the generator to emit convention names, which the
  design's owned-surfaces list cannot satisfy alone.
- Design lists `kit/schemas/desired-state` conditionally; no such schema exists
  (`config-schema.yaml`, `goals-schema.yaml` only, neither validates `_metadata`).
  No schema file changes.
- `REQUIRED_CLARITY_CONSENT_STATUS` moves to export dialect `'NEEDED'`; desired-state
  templates carry API `'needed'`, normalized at the boundary (D7).

## Open limitation

The documented schema covers the resource kinds the generator emits (tag, trigger,
variable, builtInVariable); other export features (folders, zones, templates) are
unvalidated. Placeholder envelope ids and `exportTime` from `generated` satisfy GTM
today — evidenced by the real-export fixture — but are not contractual; a future GTM
change surfaces as a fixture or acceptance failure, not silent drift.

## Dependencies

None.
