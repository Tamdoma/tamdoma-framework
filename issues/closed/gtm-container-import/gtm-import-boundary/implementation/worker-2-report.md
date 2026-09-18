# Brief 2 report: Source templates, mapping docs and contract corrections

Done-when: emitted names/conditions/values match convention and contract; gates green.

Changed files and reasons

- .claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-config-tag.json
  Name GA4 Configuration to GA4 - Config, tagFiringOption oncePerPage to oncePerLoad. Criteria 1 and 4.

- .claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json
  tagFiringOption to oncePerLoad, consentStatus required to needed, html ref to {{const - Clarity Project ID}}, variable_requirement text to new name, consent note to needed. Criteria 1 and 4.

- .claude/skills/arch-create-analytics-config/kit/gtm-templates/ga4-event-tag.json
  Both tagReference values to GA4 - Config, four ecommerce refs to {{dlv - ecommerce.*}}, notes reference to new name. Criterion 4.

- .claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json
  Verified only, name already fits convention. No change.

- .claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md
  Rule stated once above specs. Three cssSelector specs to arg0 built-in plus arg1 selector. Trigger names to convention, custom filter placeholder aligned to {dataLayer_event}. Both tagReference to GA4 - Config, four ecommerce refs to dlv -. Criteria 2 and 4.

- .claude/skills/_shared/subroutines/mapping/goal-to-gtm.md
  Baseline to Pageview - All Pages, config tag to GA4 - Config, rule stated once, same condition and name changes, both tagReference to GA4 - Config, ecommerce refs to dlv -, variable display name to dlv - ecommerce.items (dataLayer param stays), Similar-for line and trailing example updated. Criteria 2 and 4.

- .claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2
  All Pages - Tamdoma to Pageview - All Pages, GA4 Configuration to GA4 - Config. Criterion 5.

- .claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md
  Input table gains gtm_container_public_id from integrations.gtm_container_public_id. Step 5 import_requirements gains public_id. Step 3 trigger check and example block names to convention. Criteria 3 and 4.

- .claude/skills/arch-create-analytics-config/kit/contracts.md
  Clarity contract to needed and oncePerLoad, variable to const - Clarity Project ID. Declined branch requires public_id from integrations.gtm_container_public_id. Consent Note to needed. Criteria 1 and 4.

- .claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md
  Serializer prose and variable table to const - Clarity Project ID. Criterion 4.

- .claude/skills/arch-create-analytics-config/kit/quickref.md
  Both {{Clarity Project ID}} refs to {{const - Clarity Project ID}}. Criterion 4.

- .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2
  Comment variable name to const - Clarity Project ID. Criterion 4.

- .claude/skills/arch-create-analytics-config/kit/templates/client-side-tracking.md.j2
  Checked, no literal resource names present. No change.

- .claude/skills/arch-create-analytics-config/subroutines/planning/plan-summary.md
  Heading ### GA4 Configuration to ### GA4 - Config. Criterion 4.

- .claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/outputs.json
  Sample names to Pageview - All Pages, GA4 - Config, const - Clarity Project ID. Criterion 4, gate does not assert names.

Tests run

- bun run test:gtm-import-gate
  Result: PASS, ends with [PASS] GTM import structural and fidelity fixtures verified.

- AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity
  Result: 14 pass, 0 fail.

- AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run contracts:verify
  Result: contracts ok, with pre-existing warns in unrelated backlink portfolio skill.

- bun run test:analytics-apply-gate
  Result: PASS, ends with [PASS] analytics apply output fixtures verified. Extra check for configured-pass edit.

Evidence excerpts

- gtm-import gate still lists MISSING_IMPORT_INPUT with measurement_id, clarity_project_id, public_id and DUPLICATE_RESOURCE_NAME with Form Submission - Contact Form.
- analytics-apply gate passes, confirming sample rename did not affect assertions.
- Grep confirms no All Pages - Tamdoma, GA4 Configuration name, {{Clarity Project ID}}, or {{ecommerce. remains in edited kit, libraries, subroutines, or mapping paths, except the two design-excluded API files and goals-schema.yaml noted below.

Known limitations

- kit/goals-schema.yaml still defaults ecommerce variable refs to {{ecommerce.*}} without dlv - prefix. Not in change list, left untouched per scope. If those defaults flow into generation they would reference renamed variables.

Unverified criteria

- None. All criteria 1 to 6 verified via file checks plus gate green.
