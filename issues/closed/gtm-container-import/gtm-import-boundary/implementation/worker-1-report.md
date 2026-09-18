Brief 1 report: GTM export-dialect boundary, scripts and fixtures

Done-when: gate green, every fixture behaves as named, determinism passes, real-export validates, warnings print without failing.

Changed files and reasons

Scripts, 3 files:

- .claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js
  Added INTRINSIC_VARIABLE_NAMES with _event, BUILTIN_VARIABLE_TYPES catalog of 16 Google built-ins, NESTED_TYPE_ENUMS with 18 entries, TRIGGER_TYPE_ENUMS with 18 entries, ENUM_FIELD_VALUES for tagFiringOption and consentStatus, CONTAINER_PUBLIC_ID regex for GTM dash alphanumerics. Added normalizeResourceEnums kind aware, root type enum only for trigger, idempotent canonicalizers throwing on unknown. Added nonCanonicalEnums read-only walk returning path and value per offender. Added builtinVariableEntries mapping names to type and name, throwing on unknown. Changed REQUIRED_CLARITY_CONSENT_STATUS to NEEDED for canonical import values. Changed CLARITY_VARIABLE_NAME to const - Clarity Project ID for convention. Reason: criteria 3 and 4, single source for export dialect.

- .claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js
  Imports new tables and helpers. requiredImportValues adds public_id validated against CONTAINER_PUBLIC_ID, joins MISSING_IMPORT_INPUT when absent or empty or invalid. sortedResources maps through normalizeResourceEnums with wrap to UNSUPPORTED_ENUM_VALUE on unknown. transformTag substitutes measurementId on type gaawc by role, not literal name. Added containerDescriptor with placeholder 0 ids, path accounts slash 0 slash containers slash 0 slash versions slash 0, name equals public id, usageContext WEB, fingerprint 0. Added builtinNamesFromReferences deriving from emitted resources minus user names minus intrinsics, throwing UNRESOLVED_VARIABLE_REFERENCE naming the reference when not in catalog, sorted for determinism. buildGtmImport emits exportFormatVersion 2, exportTime from desiredState generated, full containerVersion with descriptor and builtInVariable omitted when empty, capital I. assertVariableReferences resolves against user plus intrinsics plus built-ins. Reason: criteria 1 to 4.

- .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js
  Imports INTRINSIC_VARIABLE_NAMES, CONTAINER_PUBLIC_ID, nonCanonicalEnums. validateDesiredState adds public_id to missing list. Added containerDescriptorFindings checking container object present and publicId equals desired-state value, else GTM_IMPORT_CONTAINER_MISSING, plus format check when no desired-state for real-export path. validateEnvelope takes desiredState, calls descriptor findings, checks builtInVariable array when present. validateReferences resolves against user plus builtInVariable names plus intrinsics, plus tagReference values must name an emitted tag else GTM_IMPORT_TAG_UNRESOLVED. validateMeasurement finds gaawc by type. Added validateEnumFields via nonCanonicalEnums to GTM_IMPORT_NONCANONICAL_TYPE. Added malformedConditions over filter and customEventFilter and autoEventFilter checking arg0 double-brace variable and arg1 present, to GTM_IMPORT_CONDITION_INVALID via validateConditions. Added triggerNamePrefixes Title-Case with CE accepted for CUSTOM_EVENT, NAME_SHAPE for Type dash Subject, warnOnNames to stderr only, run after failing gates. Added verifyExportFile running envelope and resources and internal fields and enums and conditions and references without desired-state, with warnings. Updated verifySerializerMutationFailures with missing-public-id deletion. Updated verifyGateFidelityMutations measurement lookup by type gaawc. Registered noncanonical-type-fail and literal-filter-arg-fail and missing-container-fail in selfTest, plus real-export direct check. Reason: criteria 5 and 6 and 7.

Fixtures and docs:

- scripts/fixtures/gtm-import/SCHEMA.md, new. Documents envelope, three enum families with tables, condition shape arg0 variable and arg1 literal, builtInVariable entries, descriptor, intrinsic _event, plus note that real exports may carry fingerprint and accountId on resources and monitoringMetadata and tagManagerUrl as optional. Reason: criterion 7 and D10.

- scripts/fixtures/gtm-import/real-export/gtm-container-import.json, already placed, left byte unchanged. Validated directly via verifyExportFile, no desired-state pair. Reason: criterion 7.

- Every existing gtm-desired-state.json: added public_id GTM-TEST123 inside import_requirements, except missing-import-input-fail stays absent to prove requirement, and missing-import-intent-fail has no import_requirements. Renamed All Pages - Tamdoma to Pageview - All Pages, Contact Form - Form Submit to Form Submission - Contact Form, GA4 Configuration to GA4 - Config, tagReference value to GA4 - Config, clarity html reference to const - Clarity Project ID, tagFiringOption oncePerPage to oncePerLoad, consentStatus required to needed. duplicate-resource-name-fail keeps duplicate under new names. Reason: criteria 2 and 7 and convention.

- structural-pass desired-state: added Link Click - Phone Call linkClick trigger with cssSelector filter arg0 Click Element in double braces and arg1 tel selector, plus CE - form_submit customEvent trigger with equals customEventFilter arg0 _event in double braces and arg1 form_submit, plus dlv - form_name dataLayer variable type v. Reason: exercise built-ins and intrinsics and conditions.

- Regenerated every gtm-container-import.json by running new serializer, then re-applied mutations: unsupported-version-fail exportFormatVersion 1, internal-field-fail _metadata injection, bare-array-consent-fail consentType bare array, dropped-resource-fail removed GA4 generate_lead and added Unexpected Tag, duplicate-import-id-fail duplicated tagId, unresolved-trigger-fail firingTriggerId placeholder, unresolved-variable-fail Missing Variable reference, missing-consent-key-fail deleted consentType key, empty-clarity-constant-fail empty value. missing-import-file-fail import deleted. missing-import-input-fail and duplicate-resource-name-fail have no import. missing-import-intent-fail import copied from valid base output since desired invalid. Reason: criterion 7, keep verifyDeterministicSerialization honest.

- New fail fixtures, each with branch and config copied from structural-pass and desired copied from structural-pass: noncanonical-type-fail regressing nested TAG_REFERENCE to camelCase and trigger PAGEVIEW to camelCase and ONCE_PER_LOAD to camelCase, literal-filter-arg-fail with literal arg0 and missing arg1, missing-container-fail with container descriptor deleted. Registered in selfTest. Reason: criterion 7.

Tests run

- bun run test:gtm-import-gate
  Result: PASS, output ends with [PASS] GTM import structural and fidelity fixtures verified. Includes structural-pass ok, clarity-disabled-pass ok, all fail fixtures exit 1 as named with original codes plus new codes NONCANONICAL_TYPE and CONDITION_INVALID and CONTAINER_MISSING, determinism and reorder check pass, clarity-disabled serialization pass, serializer failures and mutations pass including missing-public-id, inapplicable imports rejected, fidelity mutations fail with expected codes, rules-source parity pass. Real-export validates ok with name warnings only.

- Manual tagReference gate check, temp copy of structural-pass with measurementId value changed to No Such Tag:
  Output: GTM_IMPORT_TAG_UNRESOLVED: tag GA4 - generate_lead references missing tag No Such Tag
  Result: gate works, temp deleted.

- Manual unknown enum halt check, temp desired with Clarity tagFiringOption oncePerPage:
  Output: UNSUPPORTED_ENUM_VALUE: tagFiringOption oncePerPage is not a supported enum value, no output file written
  Result: serializer halts with named error, temp deleted.

- AKROGON_BASE equals 0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity
  Result: 14 pass, 0 fail.

- AKROGON_BASE equals 0bde7fe637326d74c36e718787f5623dc61b7549 bun run contracts:verify
  Result: contracts ok, with existing warns in unrelated backlink portfolio skill.

Evidence excerpts:

- structural-pass import envelope: exportFormatVersion 2, exportTime 2026-08-07T00:00:00Z from generated, containerVersion path accounts slash 0 slash containers slash 0 slash versions slash 0, accountId 0, containerId 0, containerVersionId 0, container name GTM-TEST123 publicId GTM-TEST123 usageContext WEB. Tags Clarity and GA4 - Config and GA4 - generate_lead with UPPER parameter types and ONCE_PER_LOAD and NEEDED and NOT_SET, tag and variable root types lowercase. Triggers CE - form_submit CUSTOM_EVENT and Form Submission FORM_SUBMISSION and Link Click LINK_CLICK and Pageview PAGEVIEW with EQUALS and CSS_SELECTOR conditions, arg0 double-brace variables. Variables const - Clarity Project ID and dlv - form_name. builtInVariable with CLICK_ELEMENT Click Element. Clarity-disabled import omits builtInVariable key.

- real-export: gtm-container-import ok as export file, plus 20 name warnings to stderr, exit 0. Warnings do not fail. Example warnings: trigger Event - Ecommerce Events should start with CE or Custom Event, variable New Customer should be Type dash Subject.

- fail fixtures behave as named: bare-array CLARITY_CONSENT_INVALID, empty-clarity CLARITY_VALUE_INVALID, missing-input MISSING_IMPORT_INPUT listing measurement_id and clarity_project_id and public_id, missing-intent INTENT_INVALID, missing-file FILE_MISSING, missing-consent-key CLARITY_CONSENT_INVALID, internal-field INTERNAL_FIELD, duplicate-id RESOURCE_DUPLICATE, unresolved-trigger TRIGGER_UNRESOLVED, unresolved-variable VARIABLE_UNRESOLVED, unsupported-version VERSION_UNSUPPORTED, dropped-resource FIDELITY_MISMATCH, duplicate-name DUPLICATE_RESOURCE_NAME, noncanonical NONCANONICAL_TYPE times 3, literal-filter CONDITION_INVALID times 2, missing-container CONTAINER_MISSING.

Known limitations

- None known for owned scope. Schema covers tag and trigger and variable and builtInVariable as generated. Other export features like folders and zones and templates are unvalidated by design per plan. Placeholder envelope ids and exportTime from generated satisfy GTM today, evidenced by real-export fixture, but are not contractual.

Unverified criteria

- None. All criteria 1 to 7 verified via gate green plus manual tagReference and unknown-enum checks. Release acceptance by operator Merge import into disposable workspace remains owner operator per leaf design, outside agent scripted checks.
