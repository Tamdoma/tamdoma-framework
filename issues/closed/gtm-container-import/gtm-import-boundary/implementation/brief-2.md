# Brief 2: Source templates, mapping docs and contract corrections

## 1. Goal

Fix the source-of-truth surfaces so generated desired states carry valid API
values, correct condition operands, the `public_id` input, and convention names.
Plan decisions D4, D6, D7, D9. Leaf: `gtm-import-boundary`.

## 2. Acceptance criteria

1. `kit/gtm-templates/ga4-config-tag.json` and `clarity-tag.json` carry
   `tagFiringOption: "oncePerLoad"`; `clarity-tag.json` carries
   `consentStatus: "needed"`. `kit/contracts.md` Clarity contract text matches
   (`"needed"`, `oncePerLoad`).
2. Every cssSelector condition in `libraries/goal-event-mapping.md` and
   `_shared/subroutines/mapping/goal-to-gtm.md` emits `arg0` as the matching
   built-in (`{{Click Element}}` for click/linkClick, `{{Form Element}}` for
   formSubmission) and `arg1` as the selector literal; the rule is stated once
   above the specs.
3. `subroutines/planning/generate-desired-state.md` produces
   `import_requirements.public_id` from `integrations.gtm_container_public_id`
   (operator-supplied container id) on the declined GTM branch, alongside the
   existing fields; its input table gains the source line.
4. Generated names follow `<Type> - <Subject>` in every emitter and doc
   example: triggers `Pageview - All Pages`, `Form Submission - {goal}`,
   `Link Click - {goal}`, `Click - {goal}`, `Scroll Depth - {goal}`,
   `YouTube Video - {goal}`, `CE - {dataLayer_event}`; tags `GA4 - Config`,
   `GA4 - {event_name}`, `Clarity - Session Recording`,
   `Consent Mode - Default Settings`; variables `dlv - {name}` (dataLayer),
   `const - Clarity Project ID`. Every `{{Clarity Project ID}}` reference
   becomes `{{const - Clarity Project ID}}` and every `{{ecommerce.*}}`
   reference becomes `{{dlv - ecommerce.*}}` in the same edits — a renamed
   variable with a stale reference is an unresolved reference downstream.
5. `kit/templates/gtm-desired-state.json.j2` example names match the convention.
6. `bun run test:gtm-import-gate` still passes (fixtures already use these
   names from brief 1) and `test_changed` passes.

## 3. Read-first

- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/*.json`
- `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md`
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`
- `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` (Clarity
  contract ~:331-348, import table ~:310-320)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/gtm-templates/ga4-config-tag.json`: `oncePerPage` → `oncePerLoad`;
  `name` → `GA4 - Config`.
- `kit/gtm-templates/clarity-tag.json`: `oncePerPage` → `oncePerLoad`;
  `consentStatus` `required` → `needed`; the html parameter's
  `{{Clarity Project ID}}` → `{{const - Clarity Project ID}}`; `_notes`
  variable_requirement text updated to the new name.
- `kit/gtm-templates/ga4-event-tag.json`: `tagReference` value
  `GA4 Configuration` → `GA4 - Config` (both variants); `{{ecommerce.*}}`
  references → `{{dlv - ecommerce.*}}` in the ecommerce variant.
- `kit/gtm-templates/consent-mode-tag.json`: name already fits convention;
  verify only.
- `libraries/goal-event-mapping.md`: arg0/arg1 in the three cssSelector specs
  (Form Submission, Click - All Elements, Click - Just Links) with the rule
  stated once; trigger names to convention (`Form Submission - {goal_name}`,
  `Click - {goal_name}`, `Link Click - {goal_name}`, `Scroll Depth - {goal_name}`,
  `YouTube Video - {goal_name}`, `CE - {dataLayer_event}`); `{{ecommerce.*}}`
  references → `{{dlv - ecommerce.*}}`; GA4 tag examples `GA4 - {event_name}`
  and tagReference `GA4 - Config`.
- `_shared/subroutines/mapping/goal-to-gtm.md`: same condition and name changes
  in every emitted JSON block (baseline trigger `Pageview - All Pages`, config
  tag `GA4 - Config`, trigger names, `CE - {dataLayer_event}`); the
  `tagReference` value in event-tag payloads → `GA4 - Config`; the variables
  example `ecommerce.items` → `dlv - ecommerce.items` (dataLayer `name`
  parameter stays `ecommerce.items` — only the display name is prefixed);
  the trailing example output block updated to match.
- `kit/templates/gtm-desired-state.json.j2`: `All Pages - Tamdoma` →
  `Pageview - All Pages`; `GA4 Configuration` → `GA4 - Config`.
- `subroutines/planning/generate-desired-state.md`: input table gains
  `gtm_container_public_id` (from `integrations.gtm_container_public_id`,
  operator-supplied container id); Step 5 `import_requirements` gains
  `"public_id": gtm_container_public_id`; the desired-state example block's
  names updated to convention.
- `kit/contracts.md`: Clarity contract `consentStatus: "required"` → `"needed"`,
  `oncePerPage` → `oncePerLoad`, variable name `Clarity Project ID` →
  `const - Clarity Project ID`; the declined-branch import table (~:310-320)
  gains `public_id` as a required value; the Clarity Consent Note
  `consentStatus: "required"` → `"needed"`.
- `subroutines/output/clarity-config.md`: `Clarity Project ID` →
  `const - Clarity Project ID` in the variable-name table and prose.
- `kit/quickref.md`: `{{Clarity Project ID}}` → `{{const - Clarity Project ID}}`
  (lines ~176-177).
- `kit/templates/analytics-config.yaml.j2`: comment naming the variable updated.
- `kit/templates/client-side-tracking.md.j2`: check for literal resource names;
  update only if present.
- `subroutines/planning/plan-summary.md`: `### GA4 Configuration` heading →
  `### GA4 - Config` (and any other literal emitted names).
- `scripts/fixtures/analytics-apply/configured-pass/outputs.json`: sample names
  `All Pages - Tamdoma` → `Pageview - All Pages`, `GA4 Configuration` →
  `GA4 - Config`, `Clarity Project ID` → `const - Clarity Project ID` (sample
  data only; the apply gate does not assert names).

## 5. Do-not, reasons and exceptions

- Do not touch `subroutines/apply/execute-api-sequence.md` or
  `_shared/subroutines/connectors/gtm-api.md` — the API push path is a design
  exclusion; its examples stay.
- Do not change enum spellings to UPPER_SNAKE in templates — sources keep API
  dialect; the serializer normalizes (D1).
- Do not add `_metadata.builtin_variables_required` anywhere — foreclosed.
- Do not rename the dataLayer `name` parameter inside variables — only the
  variable's display name gets the `dlv - ` prefix.
- Do not edit fixture files — brief 1 owns them; this brief's names must match
  what brief 1 already generated.
- Return a mismatch with evidence instead of changing scope; the exception is a
  revised brief from B.

## 6. Ordered steps

1. `kit/gtm-templates/*.json` (criteria 1, 4).
2. `libraries/goal-event-mapping.md` + `_shared/subroutines/mapping/goal-to-gtm.md`
   (criteria 2, 4).
3. `kit/templates/gtm-desired-state.json.j2` +
   `subroutines/planning/generate-desired-state.md` (criteria 3, 5).
4. `kit/contracts.md`, `clarity-config.md`, `quickref.md`,
   `analytics-config.yaml.j2`, `client-side-tracking.md.j2`, `plan-summary.md`,
   `configured-pass/outputs.json` (criteria 1, 4).
5. `bun run test:gtm-import-gate` then `test_changed` (criterion 6).

Advisory size: ~12 files, under 50 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

Plus the leaf's targeted check:

```
bun run test:gtm-import-gate
```

## 8. Done-when, evidence and report

All emitted names/conditions/values match the convention and contract; gates
green. Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
