# W1-U3 verdicts: arch-create-analytics-config + arch-create-wireframe + cast-draft-changelog

Unit: W1-U3. Owned scripts: test:gtm-import-gate, test:analytics-apply-gate, test:consent-jurisdiction, test:section-traceability, test:cast-draft-changelog. Unwired owned runners judged: verify-offer-import.js --self-test, prepare-offer-import.js --self-test (indirect, runs inside test:gtm-import-gate), verify-offer-tracking.ts --self-test.

## Baseline (D12)

All five owned scripts exit 0 at base commit 23fe38631. Unwired self-tests also exit 0 at base.

- `bun run test:gtm-import-gate` -> exit 0, ends "[PASS] GTM import structural and fidelity fixtures verified"
- `bun run test:analytics-apply-gate` -> exit 0, "[PASS] analytics apply output fixtures verified"
- `bun run test:consent-jurisdiction` -> exit 0, "[PASS] consent jurisdiction fixtures verified"
- `bun run test:section-traceability` -> exit 0, "[PASS] section traceability fixtures verified"
- `bun run test:cast-draft-changelog` -> exit 0
- `node scripts/verify-offer-import.js --self-test` -> exit 0, "[PASS] offer import diff fixtures verified"
- `bun scripts/verify-offer-tracking.ts --self-test` -> exit 0, 11/11 fixtures pass

## Runner aggregation (D7)

- arch-create-analytics-config/test/run-fixtures.ts: already collect-all (loops CASES + doc-markers, exits 1 on count>0). Brief's "one throw, no collect loop" claim is stale; no conversion, no criterion-3 test needed.
- arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts: already collect-all (flatMap all scenarios, prints every FAIL, exits non-zero). No change.
- cast-draft-changelog/test/run-fixtures.ts: already collect-all (the cited exemplar). No change.
- Converted (criterion-3 test = test/selftest-aggregation.test.ts, 4 tests, red-then-green):
  - scripts/verify-gtm-import.js selfTest: fixture loop, real-export check, and the six sub-suite calls now accumulate; sub-suite inner loops (serializer failures, serializer mutations, gate mutations, inapplicable imports, offer serialize-*, offer gate-*) converted to accumulate-and-continue.
  - scripts/verify-analytics-apply.js selfTest: case loop accumulates.
  - scripts/verify-offer-import.js selfTest: case loop + direct-CLI + fixture-paths + parity checks accumulate.
  - scripts/prepare-offer-import.js selfTest: fixture loop + flag-precedence accumulate; verifyFlagPrecedence gained a missing-fixture guard so it no longer throws before reporting earlier failures.

## Verdict table (D4)

### arch-create-analytics-config: test/run-fixtures.ts (test:consent-jurisdiction)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| C1 supplied-absent-regions-eu-signals | test/run-fixtures.ts | keep | required-behavior | absent regions resolved to eu via non-US signals, consent required |  | n/a | expected.json hand-written |
| C2 supplied-absent-regions-us-only | test/run-fixtures.ts | keep | required-behavior | US-only signals => regions [us], required false |  | n/a | "us" word-boundary case covered |
| C3 supplied-empty-regions | test/run-fixtures.ts | keep | required-behavior | empty regions applies to all => required true |  | n/a | |
| C4 supplied-us-clarity | test/run-fixtures.ts | keep | required-behavior | clarity provider forces consent required |  | n/a | |
| C5 supplied-absent-regions-attended-optin | test/run-fixtures.ts | keep | required-behavior | attended prompt Opt-in => eu required |  | n/a | |
| C6 supplied-absent-regions-us-only-required-true | test/run-fixtures.ts | keep | required-behavior | explicit required true survives US-only resolution |  | n/a | |
| C7 derived-california-only | test/run-fixtures.ts | keep | required-behavior | Step 0d derived path: California only => us_ca, required false |  | n/a | |
| C8 derived-no-answer | test/run-fixtures.ts | keep | required-behavior | unanswered prompt fails closed: required true |  | n/a | |
| C9 doc-markers | test/run-fixtures.ts | keep | required-behavior | analyze-requirements.md still documents the jurisdiction check (MISSING_INPUT, [us], signal files); consumer: the skill's agent runtime reads this doc as the spec |  | n/a | only guard catching removal of the documented Step 2 check |
| C10 runner collect-all | test/run-fixtures.ts | keep | required-behavior | loops all cases, counts failures, exits 1 |  | n/a | already I2; see D7 note |

### arch-create-analytics-config: verify-analytics-apply.js (test:analytics-apply-gate)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| AA1 configured-pass | scripts/verify-analytics-apply.js | keep | required-behavior | apply-elected + published version + non-empty created lists => exit 0 |  | n/a | |
| AA2 empty-fail | scripts/verify-analytics-apply.js | keep | required-behavior | apply-elected with empty created lists => exit 1 |  | n/a | spend-adjacent: a published-but-empty container is silent misconfig |
| AA3 plan-only-pass | scripts/verify-analytics-apply.js | keep | required-behavior | declined => pass without outputs.json |  | n/a | |
| AA4 declined-pass | scripts/verify-analytics-apply.js | keep | required-behavior | declined => pass |  | n/a | |
| AA5 offer-import-pass | scripts/verify-analytics-apply.js | keep | required-behavior | offer-import branch defers to offer-import-verify |  | n/a | |
| AA6 existing-incomplete-pass | scripts/verify-analytics-apply.js | keep | required-behavior | declined with pre-existing partial state => pass |  | n/a | |
| AA7 selftest aggregation | scripts/verify-analytics-apply.js | keep | required-behavior | converted to collect-all; criterion-3 test names two failing fixtures |  | n/a | D7 |

### arch-create-analytics-config: verify-gtm-import.js (test:gtm-import-gate)

Gate fixtures (exit-code expectation per fixture directory):

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| G1 structural-pass | scripts/verify-gtm-import.js | keep | required-behavior | declined GTM branch: envelope+resources+fidelity pass |  | n/a | |
| G2 bare-array-consent-fail | scripts/verify-gtm-import.js | keep | required-behavior | bare-array consentSettings rejected (GTM_IMPORT_CLARITY_CONSENT_INVALID) |  | n/a | |
| G3 empty-clarity-constant-fail | scripts/verify-gtm-import.js | keep | required-behavior | empty Clarity constant rejected |  | n/a | |
| G4 missing-import-input-fail | scripts/verify-gtm-import.js | keep | required-behavior | MISSING_IMPORT_INPUT on empty measurement_id/public_id |  | n/a | |
| G5 missing-import-intent-fail | scripts/verify-gtm-import.js | keep | required-behavior | GTM_IMPORT_INTENT_INVALID on non-object import_requirements |  | n/a | |
| G6 missing-import-file-fail | scripts/verify-gtm-import.js | keep | required-behavior | GTM_IMPORT_FILE_MISSING when declined GTM has no import |  | n/a | |
| G7 missing-consent-key-fail | scripts/verify-gtm-import.js | keep | required-behavior | missing consent key rejected |  | n/a | |
| G8 internal-field-fail | scripts/verify-gtm-import.js | keep | security | GTM_IMPORT_INTERNAL_FIELD: internal API fields must not escape into import |  | n/a | prevents import of $-prefixed/internal keys |
| G9 duplicate-import-id-fail | scripts/verify-gtm-import.js | keep | data | duplicate resource ids rejected |  | n/a | corrupt GTM import risk |
| G10 unresolved-trigger-fail | scripts/verify-gtm-import.js | keep | required-behavior | dangling trigger reference rejected |  | n/a | |
| G11 unresolved-variable-fail | scripts/verify-gtm-import.js | keep | required-behavior | dangling variable reference rejected |  | n/a | |
| G12 unsupported-version-fail | scripts/verify-gtm-import.js | keep | required-behavior | exportFormatVersion != 2 rejected |  | n/a | |
| G13 dropped-resource-fail | scripts/verify-gtm-import.js | keep | required-behavior | fidelity: resource in desired state missing from import rejected |  | n/a | |
| G14 duplicate-resource-name-fail | scripts/verify-gtm-import.js | keep | data | duplicate names rejected in desired state and import |  | n/a | |
| G15 noncanonical-type-fail | scripts/verify-gtm-import.js | keep | required-behavior | non-UPPER_SNAKE enum rejected (import would fail server-side) |  | n/a | |
| G16 literal-filter-arg-fail | scripts/verify-gtm-import.js | keep | required-behavior | condition arg0 must be a {{variable}} reference |  | n/a | |
| G17 missing-container-fail | scripts/verify-gtm-import.js | keep | required-behavior | containerVersion.container.publicId must equal desired public_id |  | n/a | |
| G18 clarity-disabled-pass | scripts/verify-gtm-import.js | keep | required-behavior | clarity_enabled=false => no Clarity tag/variable required |  | n/a | |
| G19 declined-ga4-direct-pass | scripts/verify-gtm-import.js | keep | required-behavior | ga4-direct branch passes with no import |  | n/a | |
| G20 apply-elected-gtm-pass | scripts/verify-gtm-import.js | keep | required-behavior | apply-elected branch passes; API path owns config |  | n/a | |
| G21 real-export | scripts/verify-gtm-import.js | keep | required-behavior | a real GTM export file passes schema gates (shape, enums, conditions, references) |  | n/a | |

Serializer/determinism checks (same file, selfTest sub-suites):

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| G22 serializer determinism | scripts/verify-gtm-import.js | keep | required-behavior | two serializations byte-identical; desired-state key reorder does not change output |  | n/a | |
| G23 checked-in import freshness | scripts/verify-gtm-import.js | keep | required-behavior | structural-pass import equals serializer output; consumer: fixture fidelity + deliverable byte-fidelity contract |  | n/a | D6 exact check with named consumer |
| G24 clarity-disabled serialization | scripts/verify-gtm-import.js | keep | required-behavior | clarity-disabled output omits Clarity tag and Constant |  | n/a | |
| G25-G27 serializer failure cases | scripts/verify-gtm-import.js | keep | required-behavior | missing-import-input/missing-intent/duplicate-name serialize must fail and remove stale output |  | n/a | |
| G28-G31 serializer mutation cases | scripts/verify-gtm-import.js | keep | required-behavior | unresolved trigger/variable, invalid intent, missing public_id serialize must fail |  | n/a | |
| G32-G33 inapplicable retained import | scripts/verify-gtm-import.js | keep | required-behavior | apply-elected and ga4-direct dirs with a retained import file must be rejected |  | n/a | |
| G34-G36 gate fidelity mutations | scripts/verify-gtm-import.js | keep | required-behavior | added-resource=>FIDELITY_MISMATCH, measurement=>MEASUREMENT_MISMATCH, clarity=>CLARITY_VALUE_INVALID |  | n/a | |

Offer-import sub-suites inside verify-gtm-import.js:

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| G37 serialize-first-offer-empty | scripts/verify-gtm-import.js | keep | required-behavior | offer serializer emits named import for empty before-export |  | n/a | byte-compare against fixture (serializer contract) |
| G38 serialize-second-offer | scripts/verify-gtm-import.js | keep | required-behavior | second offer import drops unchanged shared resources |  | n/a | |
| G39 serialize-shared-ref-reuse | scripts/verify-gtm-import.js | keep | required-behavior | shared trigger refs resolved to live ids |  | n/a | |
| G40 serialize-drifted-shared-fail | scripts/verify-gtm-import.js | keep | required-behavior | drifted shared base vs before-export rejected |  | n/a | |
| G41 serialize-name-missing-fail | scripts/verify-gtm-import.js | keep | required-behavior | offer resource missing slug suffix rejected |  | n/a | |
| G42 serialize-path-missing-fail | scripts/verify-gtm-import.js | keep | required-behavior | offer trigger missing page-path condition rejected |  | n/a | |
| G43 gate-clean-pass | scripts/verify-gtm-import.js | keep | required-behavior | offer-import branch gate passes clean fixture |  | n/a | |
| G44 gate-name-missing-fail | scripts/verify-gtm-import.js | keep | required-behavior | OFFER_NAME_MISSING |  | n/a | |
| G45 gate-params-missing-fail | scripts/verify-gtm-import.js | keep | required-behavior | OFFER_PARAMS_MISSING (offer_slug/variant event params) |  | n/a | |
| G46 gate-path-missing-fail | scripts/verify-gtm-import.js | keep | required-behavior | OFFER_PATH_MISSING |  | n/a | |
| G47 gate-shared-drift-fail | scripts/verify-gtm-import.js | keep | required-behavior | SHARED_BASE_DRIFT |  | n/a | |
| G48 prepare self-test delegation | scripts/verify-gtm-import.js | keep | required-behavior | runs prepare-offer-import.js --self-test |  | n/a | |
| G49 rules source parity | scripts/verify-gtm-import.js | keep | required-behavior | verifier and serializer must share gtm-import-rules.js |  | n/a | prevents rule duplication drift |
| G50 warnOnNames | scripts/verify-gtm-import.js | advisory | none | name-convention warnings print to stderr and never affect exit code; consumer: operator reading gate output |  | I4-SB1 | already non-blocking by design |

### arch-create-analytics-config: prepare-offer-import.js (unwired alone; runs inside test:gtm-import-gate)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| P1 prepare-first-offer | scripts/prepare-offer-import.js | keep | required-behavior | prepares desired state, writes byte-identical plan backup, emits shared resources, passes gate |  | n/a | |
| P2 prepare-second-offer | scripts/prepare-offer-import.js | keep | required-behavior | second offer drops unchanged shared resources |  | n/a | |
| P3 prepare-clarity-enabled | scripts/prepare-offer-import.js | keep | required-behavior | clarity_project_id taken from before-export fallback |  | n/a | |
| P4 prepare-missing-measurement | scripts/prepare-offer-import.js | keep | required-behavior | halts OFFER_IMPORT_MISSING_MEASUREMENT naming measurement |  | n/a | spend: blocks unconfigured import |
| P5 prepare-missing-clarity | scripts/prepare-offer-import.js | keep | required-behavior | halts naming --clarity-project-id operator action |  | n/a | |
| P6 prepare-missing-public-id | scripts/prepare-offer-import.js | keep | required-behavior | halts on missing public_id |  | n/a | |
| P7 prepare-rerun-idempotence | scripts/prepare-offer-import.js | keep | required-behavior | rerun keeps original backup byte-identical |  | n/a | |
| P8 flag precedence | scripts/prepare-offer-import.js | keep | required-behavior | --measurement-id/--public-id/--clarity-project-id flags win; gate passes overridden ID |  | n/a | |
| P9 selftest aggregation | scripts/prepare-offer-import.js | keep | required-behavior | converted to collect-all; criterion-3 test names two failing fixtures |  | n/a | D7 |

### arch-create-analytics-config: verify-offer-import.js (unwired; I3 proposal to wire)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| O1 diff-clean-add-pass | scripts/verify-offer-import.js | keep | required-behavior | after = before + planned import => pass, writes offer-import-verify.json |  | n/a | verification-gates.json blocking gate |
| O2 diff-shared-ref-reuse-pass | scripts/verify-offer-import.js | keep | required-behavior | shared trigger id remap resolved by name before compare |  | n/a | |
| O3 diff-other-offer-changed-fail | scripts/verify-offer-import.js | keep | required-behavior | modified resource outside import rejected, names offer-a tag |  | n/a | spend: live GTM drift |
| O4 diff-resource-deleted-fail | scripts/verify-offer-import.js | keep | required-behavior | before resource missing after rejected |  | n/a | data |
| O5 diff-undeclared-add-fail | scripts/verify-offer-import.js | keep | required-behavior | after resource in neither before nor import rejected |  | n/a | |
| O6 diff-planned-missing-fail | scripts/verify-offer-import.js | keep | required-behavior | import-file resource missing after rejected |  | n/a | |
| O7 diff-wrong-trigger-fail | scripts/verify-offer-import.js | keep | required-behavior | planned-vs-after mismatch rejected naming tag |  | n/a | |
| O8 diff-wrong-measurement-fail | scripts/verify-offer-import.js | keep | required-behavior | measurement mismatch rejected |  | n/a | |
| O9-O12 diff-missing-{before,import,after,preview}-fail | scripts/verify-offer-import.js | keep | required-behavior | evidence files required; preview screenshot is the named operator attestation |  | n/a | |
| O13 direct CLI pass/fail | scripts/verify-offer-import.js | keep | required-behavior | --before/--after/--import/--slug mode exits 0/1 correctly |  | n/a | |
| O14 assertFixturePaths | scripts/verify-offer-import.js | keep | required-behavior | diff-clean-add-pass fixture trigger carries the offer page-path regex; fixture data integrity |  | n/a | |
| O15 assertRulesSourceParity | scripts/verify-offer-import.js | keep | required-behavior | verifier shares gtm-import-rules.js, must not redefine offer rules |  | n/a | |
| O16 selftest aggregation | scripts/verify-offer-import.js | keep | required-behavior | converted to collect-all; criterion-3 test names two failing fixtures |  | n/a | D7 |

### arch-create-analytics-config: verify-offer-tracking.ts (unwired; I3 proposal to wire)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| T1 correct | scripts/verify-offer-tracking.ts | keep | required-behavior | planned GA4 events appear on own routes with tid/offer_slug/variant |  | n/a | browser-backed, local fixture server |
| T2 cross-path | scripts/verify-offer-tracking.ts | keep | required-behavior | offer event on another offer path rejected |  | n/a | spend: cross-offer attribution |
| T3 missing-variant | scripts/verify-offer-tracking.ts | keep | required-behavior | missing page_view on variant route rejected |  | n/a | |
| T4 batched | scripts/verify-offer-tracking.ts | keep | required-behavior | batched POST collect body parsed per line |  | n/a | |
| T5 no-en | scripts/verify-offer-tracking.ts | keep | required-behavior | collect requests without en ignored |  | n/a | |
| T6 missing-event | scripts/verify-offer-tracking.ts | keep | required-behavior | missing generate_lead rejected |  | n/a | |
| T7 wrong-tid | scripts/verify-offer-tracking.ts | keep | required-behavior | wrong measurement id rejected |  | n/a | |
| T8 thankyou-variant | scripts/verify-offer-tracking.ts | keep | required-behavior | thank-you-only expectation works |  | n/a | |
| T9 one-offer | scripts/verify-offer-tracking.ts | keep | required-behavior | single offer runs standalone |  | n/a | |
| T10 consent-banner | scripts/verify-offer-tracking.ts | keep | required-behavior | simple_banner clicks data-consent-accept before collecting |  | n/a | |
| T11 external-cmp | scripts/verify-offer-tracking.ts | keep | required-behavior | external_cmp halts CONSENT_CMP_UNSUPPORTED |  | n/a | |
| T12 selftest aggregation | scripts/verify-offer-tracking.ts | keep | required-behavior | self-test loops all 11 cases, prints [FAIL] per case, exits non-zero |  | n/a | already collect-all |

### arch-create-wireframe: verify-section-traceability-fixtures.ts (test:section-traceability)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| S1 fixture-pass/pass | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | complete unit with full sidecar traceability => PASS + assert_hook_parse |  | n/a | |
| S2 fixture-pass assert_hook_parse | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | wireframe md "## Sections" numbering/slug shape is the parse contract the gate itself depends on |  | n/a | consumer: verify-section-traceability.ts sectionIdsFromMarkdown |
| S3 invalid-source-tier | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | INVALID_SOURCE_TIER |  | n/a | |
| S4 multi-stem pass | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | multiple wireframe stems per template trace independently |  | n/a | |
| S5 multi-stem unbacked-section | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | nested unbacked-section scenario FAILs with code |  | n/a | |
| S6 seed-failure initial/repaired | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | same fixture FAILs broken then PASSes after documented repair |  | n/a | regression pair |
| S7 source-map-missing | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | SOURCE_MAP_MISSING |  | n/a | |
| S8 template-type-file-stem-bridge | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | template_type maps to wireframe_stem correctly |  | n/a | |
| S9 unaddressed-consensus | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | UNADDRESSED_CONSENSUS_SECTION |  | n/a | |
| S10 unaddressed-consensus-waived | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | omission_waiver satisfies consensus coverage |  | n/a | |
| S11 unbacked-section | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | UNBACKED_SECTION |  | n/a | |
| S12 runner collect-all | scripts/verify-section-traceability-fixtures.ts | keep | required-behavior | flatMap all scenarios, prints each FAIL, exits non-zero |  | n/a | already I2 |

### cast-draft-changelog: test/run-fixtures.ts (test:cast-draft-changelog)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CL1 TERSE_HONEST_BULLETS_PASS | test/run-fixtures.ts | keep | required-behavior | narrative bullet lands in bodyMarkdown |  | n/a | |
| CL2 HUMANIZER_ENVELOPE_BODY_ONLY | test/run-fixtures.ts | keep | required-behavior | humanizer receives body only, not the deliverable envelope |  | n/a | |
| CL3 DRY_RUN_NO_DELIVERABLE_DIR_WRITE | test/run-fixtures.ts | keep | required-behavior | dry-run writes no deliverable dir |  | n/a | |
| CL4 HUMANIZER_TEMP_FILE_CLEANUP | test/run-fixtures.ts | keep | data | no .md temp files leak under .temp/cast-draft-changelog |  | n/a | |
| CL5 UNSOURCED_CLAIM_FAIL | test/run-fixtures.ts | keep | required-behavior | claim without [source:] halts UNSOURCED_CLAIM |  | n/a | |
| CL6 UNSOURCED_CLAIM_ASSERT_FAIL | test/run-fixtures.ts | keep | required-behavior | claim sourced to an unchanged file halts |  | n/a | |
| CL7 NON_CANONICAL_LINK_FAIL | test/run-fixtures.ts | keep | required-behavior | foreign-domain url halts NON_CANONICAL_LINK |  | n/a | |
| CL8 MALFORMED_LINK_FAIL | test/run-fixtures.ts | keep | required-behavior | bare path url halts MALFORMED_LINK |  | n/a | |
| CL9 LINK_UNMAPPED_NON_PAGE_FILE_FAIL | test/run-fixtures.ts | keep | required-behavior | url for non-page changed file halts LINK_UNMAPPED_TO_CHANGED_PAGE |  | n/a | |
| CL10 LINK_DATA_ONLY_POVRAT_PASS | test/run-fixtures.ts | keep | required-behavior | data-only change links to rendered route canonical URL |  | n/a | |
| CL11 LINK_DYNAMIC_ROUTE_PASS | test/run-fixtures.ts | keep | required-behavior | dynamic route resolves canonical URL |  | n/a | |
| CL12 LINK_UNCHANGED_PAGE_FAIL | test/run-fixtures.ts | keep | required-behavior | url for unchanged page halts |  | n/a | |
| CL13 LINK_MISSING_MAP_FAIL | test/run-fixtures.ts | keep | required-behavior | url without .page-map.json halts MISSING_PAGE_MAP |  | n/a | |
| CL14 NO_LINK_NON_SITE_PASS | test/run-fixtures.ts | keep | required-behavior | no url, no deploy config => no canonical domain |  | n/a | |
| CL15 NON_ROOT_CWD_DATA_PATHS | test/run-fixtures.ts | keep | required-behavior | runs correctly from non-repo cwd |  | n/a | |
| CL16 AMBIGUOUS_CANONICAL_DOMAIN_FAIL | test/run-fixtures.ts | keep | required-behavior | two deploy hosts + url halts CANONICAL_DOMAIN_AMBIGUOUS |  | n/a | |
| CL17 AMBIGUOUS_DOMAIN_NO_LINK_PASS | test/run-fixtures.ts | keep | required-behavior | ambiguity ignored without a url claim |  | n/a | |
| CL18 UNPUBLISHED_DEPLOY_GATE_OUTPUT | test/run-fixtures.ts | keep | required-behavior | write mode emits deploy-gated status once, second write no-ops |  | n/a | |
| CL19 CANONICAL_EXPLICIT_SINGLE_HOST_PASS | test/run-fixtures.ts | keep | required-behavior | explicit canonical_domain accepted |  | n/a | |
| CL20 CANONICAL_EXPLICIT_URL_FORM_PASS | test/run-fixtures.ts | keep | required-behavior | URL-form canonical_domain normalized to host |  | n/a | |
| CL21 HUMANIZER_FAIL | test/run-fixtures.ts | keep | required-behavior | AI-slop text halts HUMANIZER_BLOCKED |  | n/a | |
| CL22 PROVIDED_FILE_LIST_UNCHANGED_FAIL | test/run-fixtures.ts | keep | required-behavior | provided file not actually changed halts CLAIMED_FILE_UNCHANGED |  | n/a | |
| CL23 RUNNER_MISSING_NARRATIVE_PRECEDENCE | test/run-fixtures.ts | keep | required-behavior | missing narrative halts MISSING_NARRATIVE |  | n/a | |
| CL24 OUTPUT_PATH_REJECTED_BY_SCHEMA | test/run-fixtures.ts | keep | security | handoff output_path outside allowed root rejected INVALID_HANDOFF |  | n/a | path escape guard |
| CL25 COMMITTED_RANGE_PASS | test/run-fixtures.ts | keep | required-behavior | committed-range proof tier logged, run.json written |  | n/a | |
| CL26 NO_TIER_TEXT_IN_DELIVERABLE | test/run-fixtures.ts | keep | required-behavior | evidence tier not leaked into client text |  | n/a | |
| CL27 COMMITTED_RANGE_WRITE_LOG | test/run-fixtures.ts | keep | required-behavior | write mode logs hash + written |  | n/a | |
| CL28 COMMITTED_RANGE_BAD_REF_FAIL | test/run-fixtures.ts | keep | required-behavior | GIT_REF_INVALID |  | n/a | |
| CL29 COMMITTED_RANGE_EMPTY_FAIL | test/run-fixtures.ts | keep | required-behavior | COMMITTED_RANGE_EMPTY |  | n/a | |
| CL30 COMMITTED_RANGE_MIXED_STATE_IGNORED | test/run-fixtures.ts | keep | required-behavior | uncommitted dirt not attributed to range |  | n/a | |
| CL31 COMMITTED_RANGE_DELETED_FILE_PASS | test/run-fixtures.ts | keep | required-behavior | deleted file in range accepted |  | n/a | |
| CL32 COMMITTED_RANGE_RENAME_PASS | test/run-fixtures.ts | keep | required-behavior | renamed file resolved in range |  | n/a | |
| CL33 ATTESTED_PASS | test/run-fixtures.ts | keep | required-behavior | attested-list tier works |  | n/a | |
| CL34 ATTESTED_MISSING_FILE_FAIL | test/run-fixtures.ts | keep | required-behavior | CLAIMED_FILE_MISSING |  | n/a | |
| CL35 ATTESTED_LOOKBACK_MISS_FAIL | test/run-fixtures.ts | keep | required-behavior | file outside lookback halts ATTESTED_FILE_NOT_IN_LOOKBACK |  | n/a | |
| CL36 ATTESTED_NON_GIT_FAIL | test/run-fixtures.ts | keep | required-behavior | non-git workspace halts NOT_GIT_WORKSPACE |  | n/a | |
| CL37 TRUSTED_CLAIM_SET_PASS | test/run-fixtures.ts | keep | required-behavior | trusted-claim-set tier works |  | n/a | |
| CL38 TRUSTED_CLAIM_SET_PHANTOM_FAIL | test/run-fixtures.ts | keep | required-behavior | phantom file in claim set rejected |  | n/a | |
| CL39 SCHEMA_DEFAULTS_NORMALIZED | test/run-fixtures.ts | keep | required-behavior | post_ref/lookback/log_path defaults + backslash normalization |  | n/a | |
| CL40 SCHEMA_REJECTS_UNKNOWN_PROOF_TYPE | test/run-fixtures.ts | keep | required-behavior | unknown proof_source type rejected |  | n/a | |
| CL41 WORKING_TREE_TIER_LOG | test/run-fixtures.ts | keep | required-behavior | working-tree tier for git-workspace and provided-file-list |  | n/a | |
| CL42 runner collect-all | test/run-fixtures.ts | keep | required-behavior | collects all CaseResults, exits non-zero on any fail |  | n/a | already I2 (exemplar) |

## Seeded-break records (I4)

### I4-SB1 (row G50, advisory warnOnNames)

- check: warnOnNames advisory output (verify-gtm-import.js)
- guard: name-convention warnings reach the operator without blocking
- break: rename trigger "Pageview - All Pages" to "pageview" in both gtm-desired-state.json and gtm-container-import.json of a copied structural-pass fixture
- red-cmd: `node scripts/verify-gtm-import.js --deliverable-dir <copied fixture>`
- red-output: stderr contains `GTM_IMPORT_NAME_WARNING: ... trigger[1] "pageview" should be "<Type> - <Subject>"` (exit 0; advisory evidence is the warning firing, not a failure)
- green-cmd: `node scripts/verify-gtm-import.js --deliverable-dir scripts/fixtures/gtm-import/structural-pass`
- green-output: `gtm-container-import: ok (structural contract version 2)`, zero NAME_WARNING lines
- note: exit code stays 0 on the break because the check is advisory by design; the recorded signal is the warning presence/absence.

## Old->new proof mapping

No merge-or-replace or delete verdicts; nothing removed. D7 conversions changed runner aggregation only (same checks, more reported failures). Unwired self-tests get I3 wiring proposals in pkg-proposals-arch.md rather than verdict changes.

## Unwired file inventory

- scripts/verify-offer-import.js: blocking gate script declared in verification-gates.json with a full self-test; verdict keep, proposed as new script test:offer-import-gate.
- scripts/verify-offer-tracking.ts: live-site tracking checker with a full browser self-test; verdict keep, proposed as new script test:offer-tracking.
- scripts/prepare-offer-import.js: runtime script; its self-test already runs inside test:gtm-import-gate; converted under D7, no wiring needed.
- scripts/serialize-gtm-import.js, gtm-import-rules.js: code under test, not checks.
- scripts/.gitkeep, fixtures/**: inputs, not checks.
