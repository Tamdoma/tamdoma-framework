# Brief 1: GTM export-dialect boundary — scripts and fixtures

## 1. Goal

Make `serialize-gtm-import.js` emit a GTM-importable file (export-dialect enums,
container descriptor, derived `builtInVariable`, `{{_event}}` intrinsic) and make
`verify-gtm-import.js` validate the same contract, with fixtures proving both.
Plan decisions D1–D6, D8, D10. Leaf: `gtm-import-boundary`.

## 2. Acceptance criteria

1. Serializer emits `{exportFormatVersion: 2, exportTime, containerVersion: {path,
   accountId, containerId, containerVersionId, container: {accountId, containerId,
   name, publicId, usageContext: ["WEB"], fingerprint}, tag[], trigger[],
   variable[], builtInVariable?}}`. Placeholder ids `"0"`;
   `path = "accounts/0/containers/0/versions/0"`; `container.name` = the public id;
   `exportTime` = `desiredState.generated` (never a wall clock — determinism).
2. `publicId` comes from `_metadata.import_requirements.public_id`, validated
   `^GTM-[A-Z0-9]+$`; absent/empty joins `MISSING_IMPORT_INPUT` naming the field.
3. Every enum-valued field is UPPER_SNAKE in output: nested `type` on
   parameter/condition/map/list entries, trigger root `type`, `tagFiringOption`,
   `consentStatus`. Tag/variable root `type` stays lowercase (template id). A
   parameter whose `key` is `consentStatus` is a value, untouched. Unknown enum
   values halt the serializer with a named error. Template ids and parameter
   values are byte-unchanged.
4. `builtInVariable` is derived: `{{name}}` references across emitted resources,
   minus user variable names, minus intrinsics (`_event`), must each be a key of
   `BUILTIN_VARIABLE_TYPES` → emit `{type, name}`; else
   `UNRESOLVED_VARIABLE_REFERENCE` naming the reference. Omitted when empty.
5. Verifier gates: descriptor present + `publicId` matches desired state
   (`GTM_IMPORT_CONTAINER_MISSING`); no camelCase enum anywhere
   (`GTM_IMPORT_NONCANONICAL_TYPE`); every condition in `filter`,
   `customEventFilter`, `autoEventFilter` has `arg0` matching `^{{…}}$` and an
   `arg1` (`GTM_IMPORT_CONDITION_INVALID`); references resolve against user
   variables + `builtInVariable` names + intrinsics; `tagReference` parameter
   values name an emitted tag (`GTM_IMPORT_TAG_UNRESOLVED`); GA4 config tag found
   by `type === 'gaawc'` for the measurement check.
6. Verifier `warnOnNames`: names not matching `<Type> - <Subject>` shape, and
   triggers whose prefix doesn't match their canonical type (Title-Case words of
   the enum; `CUSTOM_EVENT` also accepts `CE`), print warnings to stderr — exit
   code unaffected.
7. `bun run test:gtm-import-gate` passes end to end: all fixtures, serializer
   determinism, rules-source parity.

## 3. Read-first

- `scripts/gtm-import-rules.js`, `scripts/serialize-gtm-import.js`,
  `scripts/verify-gtm-import.js` (all under
  `.claude/skills/arch-create-analytics-config/`)
- `scripts/fixtures/gtm-import/` — every directory
- `/tmp/gtm4wp-real-export.json` — real GTM UI export, already downloaded
- `issues/seeds/20-*.md` in the registered checkout — enum tables, descriptor
  shape, condition evidence (the consumer fix is evidence; the plan's shape wins
  where they differ: `public_id` key, warn-not-fail names, derived built-ins)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**`gtm-import-rules.js`** — add and export:

```js
const INTRINSIC_VARIABLE_NAMES = new Set(['_event']);
const BUILTIN_VARIABLE_TYPES = Object.freeze({
  'Click Classes': 'CLICK_CLASSES', 'Click Element': 'CLICK_ELEMENT',
  'Click ID': 'CLICK_ID', 'Click Target': 'CLICK_TARGET',
  'Click Text': 'CLICK_TEXT', 'Click URL': 'CLICK_URL',
  'Event': 'EVENT',
  'Form Classes': 'FORM_CLASSES', 'Form Element': 'FORM_ELEMENT',
  'Form ID': 'FORM_ID', 'Form Target': 'FORM_TARGET',
  'Form Text': 'FORM_TEXT', 'Form URL': 'FORM_URL',
  'Page Hostname': 'PAGE_HOSTNAME', 'Page Path': 'PAGE_PATH',
  'Page URL': 'PAGE_URL', 'Referrer': 'REFERRER'
});
const NESTED_TYPE_ENUMS = Object.freeze({
  template: 'TEMPLATE', boolean: 'BOOLEAN', integer: 'INTEGER',
  list: 'LIST', map: 'MAP', tagReference: 'TAG_REFERENCE',
  triggerReference: 'TRIGGER_REFERENCE', equals: 'EQUALS', contains: 'CONTAINS',
  startsWith: 'STARTS_WITH', endsWith: 'ENDS_WITH', matchRegex: 'MATCH_REGEX',
  cssSelector: 'CSS_SELECTOR', urlMatches: 'URL_MATCHES', less: 'LESS',
  lessOrEquals: 'LESS_OR_EQUALS', greater: 'GREATER',
  greaterOrEquals: 'GREATER_OR_EQUALS'
});
const TRIGGER_TYPE_ENUMS = Object.freeze({
  always: 'ALWAYS', pageview: 'PAGEVIEW', domReady: 'DOM_READY',
  windowLoaded: 'WINDOW_LOADED', click: 'CLICK', linkClick: 'LINK_CLICK',
  formSubmission: 'FORM_SUBMISSION', customEvent: 'CUSTOM_EVENT',
  historyChange: 'HISTORY_CHANGE', jsError: 'JS_ERROR', timer: 'TIMER',
  scrollDepth: 'SCROLL_DEPTH', youTubeVideo: 'YOU_TUBE_VIDEO',
  elementVisibility: 'ELEMENT_VISIBILITY', init: 'INIT',
  consentInit: 'CONSENT_INIT', serverPageview: 'SERVER_PAGEVIEW',
  triggerGroup: 'TRIGGER_GROUP'
});
const ENUM_FIELD_VALUES = Object.freeze({
  tagFiringOption: Object.freeze({ unlimited: 'UNLIMITED',
    oncePerEvent: 'ONCE_PER_EVENT', oncePerLoad: 'ONCE_PER_LOAD' }),
  consentStatus: Object.freeze({ notSet: 'NOT_SET', notNeeded: 'NOT_NEEDED',
    needed: 'NEEDED' })
});
const CONTAINER_PUBLIC_ID = /^GTM-[A-Z0-9]+$/;
```

- `normalizeResourceEnums(kind, resource)` — recursive; root `type` enum only for
  `kind === 'trigger'`; canonicalizers idempotent (UPPER_SNAKE passes through) and
  throw on absent values.
- `nonCanonicalEnums(kind, resource, location)` — read-only walk returning
  `{path, value}` per offender.
- `builtinVariableEntries(names)` — `[{type, name}]`, throws on unknown name.
- `REQUIRED_CLARITY_CONSENT_STATUS` becomes `'NEEDED'` (it is compared against
  canonical import values; the serializer's injected value passes through the
  idempotent normalizer).

**`serialize-gtm-import.js`** — `requiredImportValues` adds `public_id` to the
missing list (validate against `CONTAINER_PUBLIC_ID`); `sortedResources` maps
through `normalizeResourceEnums`; `transformTag` substitutes `measurementId` on
the tag with `type === 'gaawc'` (role, not literal name); `buildGtmImport`
derives built-ins per criterion 4 and emits the full envelope per criterion 1.
`assertVariableReferences` resolves against user variables + intrinsics +
built-in names.

**`verify-gtm-import.js`** — `validateEnvelope` gains descriptor checks;
`validateDesiredState` adds `public_id` to its missing list; `validateReferences`
resolves against the three sources and checks `tagReference` values;
`validateMeasurement` finds the config tag by `type === 'gaawc'`; new
`validateEnumFields` (uses `nonCanonicalEnums`), `malformedConditions` (all three
condition lists, all operators), `warnOnNames` (stderr warnings only, run after
the failing gates so warnings never mask a failure). `CLARITY_VARIABLE_NAME`
becomes `'const - Clarity Project ID'` and `CLARITY_TAG_NAME` stays
`'Clarity - Session Recording'` — update the constants in `gtm-import-rules.js`
and the clarity tag's `{{Clarity Project ID}}` reference is handled by brief 2;
the serializer's `clarityVariable()` emits the new name.

**Fixtures** (`scripts/fixtures/gtm-import/`):

- `SCHEMA.md` — document the supported export schema: envelope fields, the three
  enum families with their tables, condition shape (arg0 variable, arg1 literal),
  `builtInVariable` entries, descriptor, intrinsic `_event`. Note real exports
  may carry extra fields (`fingerprint`, `accountId` on resources,
  `monitoringMetadata`, `tagManagerUrl`) that are optional.
- `real-export/` — copy `/tmp/gtm4wp-real-export.json` in as
  `gtm-container-import.json` (it is a real GTM UI export, public recipe
  container, no client data). Add a self-test case that validates it directly
  against the schema gates (envelope, enums, conditions, descriptor, references)
  — it has no desired-state pair; write a small `verifyExportFile(path)` path or
  equivalent that runs the schema gates without the deliverable-dir flow.
- Every existing fixture `gtm-desired-state.json`: add
  `"public_id": "GTM-TEST123"` inside `import_requirements` (except
  `missing-import-input-fail`, which stays absent to prove the requirement, and
  `missing-import-intent-fail`, which has no `import_requirements`).
- Regenerate every fixture `gtm-container-import.json` by running the new
  serializer on its desired state, then re-apply each fail fixture's deliberate
  mutation (read each fixture's current diff vs serializer output to identify
  the mutation; e.g. `unsupported-version-fail` changes `exportFormatVersion`,
  `internal-field-fail` injects a `$`/`_` key, `bare-array-consent-fail` makes
  consentType a bare array, `dropped-resource-fail` removes a resource,
  `duplicate-import-id-fail` duplicates an id, `unresolved-*` break references,
  `missing-consent-key-fail`/`empty-clarity-constant-fail` break the Clarity
  variable). `missing-import-file-fail` deletes the import file.
- Fixture resource names move to the convention (see below) in desired states;
  `duplicate-resource-name-fail` keeps its duplicate.
- `structural-pass` desired state: add a `linkClick` trigger named
  `Link Click - Phone Call` with a `cssSelector` condition
  (`arg0: {{Click Element}}`, `arg1: a[href^="tel:"]`) and a `customEvent`
  trigger named `CE - form_submit` with an `equals` condition
  (`arg0: {{_event}}`, `arg1: form_submit`), plus a `dlv - form_name` dataLayer
  variable — so the positive fixture exercises built-ins, intrinsics and
  conditions. Regenerate its import.
- New fail fixtures, one case per directory, registered in `selfTest`:
  `noncanonical-type-fail` (regress nested type, trigger root type and an enum
  field), `literal-filter-arg-fail` (literal arg0, missing arg1),
  `missing-container-fail` (no `container` descriptor).
- `verifySerializerMutationFailures`: add a `missing-public-id` mutation
  (delete `import_requirements.public_id`) expecting failure.

Naming convention for fixture names (identical table lands in docs via brief 2):
triggers `Pageview - All Pages`, `Form Submission - {goal}`, `Link Click - {goal}`,
`Click - {goal}`, `Scroll Depth - {goal}`, `YouTube Video - {goal}`,
`CE - {dataLayer_event}`; tags `GA4 - Config`, `GA4 - {event_name}`,
`Clarity - Session Recording`; variables `dlv - {name}`, `const - Clarity Project ID`.

## 5. Do-not, reasons and exceptions

- Do not emit `builtInVariable: []` — omit the key when empty; the real export
  shape and the determinism fixture depend on it.
- Do not read `_metadata.builtin_variables_required` — foreclosed; built-ins are
  derived from references only.
- Do not uppercase tag/variable root `type` or any parameter `value` — template
  ids and values are byte-unchanged (criterion 3).
- Do not make name warnings fail the gate — advisory only (fork Q6).
- Do not change `verifyGtmImport`'s deliverable-dir flow for fixtures; the
  real-export check is a separate self-test path.
- Do not hand-write fixture imports — run the serializer, then re-apply
  mutations, so `verifyDeterministicSerialization` stays honest.
- Return a mismatch with evidence instead of changing scope or an interface;
  the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. `gtm-import-rules.js`: tables, normalizers, built-in helpers, constants
   (criteria 3, 4). Run `node scripts/verify-gtm-import.js --self-test` — expect
   red (serializer not yet updated).
2. `serialize-gtm-import.js`: envelope, descriptor, `public_id`, built-ins,
   role-based measurementId, normalization (criteria 1–4).
3. `verify-gtm-import.js`: gates, warnings, self-test registrations
   (criteria 5, 6).
4. Fixtures: SCHEMA.md, real-export, desired-state `public_id` + names,
   regenerate imports, re-apply mutations, new fail fixtures (criterion 7).
5. `bun run test:gtm-import-gate` green; then `test_changed`.

Advisory size: ~25 files (3 scripts + ~22 fixture dirs), under 80 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

Plus the leaf's targeted check as work lands:

```
bun run test:gtm-import-gate
```

## 8. Done-when, evidence and report

Gate green with every fixture behaving as named; determinism check passes;
real-export validates; warnings print without failing. Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
