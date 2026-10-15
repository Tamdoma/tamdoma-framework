---
name: validation/form-integration
type: shared
version: "2.2.0"
description: |
  Validates landing-page form structure in all cases, adds browser-based
  client-side behavior checks when the blepsis CLI is available,
  and on provider-backed forms verifies wiring provenance against forms.yaml
  plus — with per-run operator consent — live delivery evidence.
---

# Form Integration

## Purpose

Verify that the landing-page form is structurally valid, uses the right
fields, exposes client-side validation, is wired to its form provider through
the declared configuration, and — with per-run operator consent — actually
records submissions at the provider. A PASS from this subroutine means
delivery evidence was recorded, not just that the form looks right.

## Process

### Step 1: Run Structure Checks

Identify each `<form>` and confirm:
- `action` is present and not a placeholder
- required fields use the `required` attribute
- labels are associated correctly
- input types fit the field purpose

If no form exists on the target page, report **SKIP** and stop.

### Step 2: Detect the Form Provider

For each form, classify the `action` URL against known provider rules:

- An action URL satisfying Formspark library rule `endpoint-shape` maps to
  **Formspark**. Load `.claude/skills/_shared/libraries/formspark/INDEX.md`
  and run Steps 3-5 (the provider branch) in addition to the mode-based
  checks in Step 6.
- Any other action URL -> no provider branch; run Steps 6-7 only, as before.

### Step 3: Static Delivery Gate (always-on, both modes)

Per library rule `no-raw-formdata`: inspect only hand-written submission JavaScript
posting to a Formspark action and **FAIL** when the POST body expression
violates that rule.

- Match the POST **body expression**, not setup or constructor code.
- Do not flag transformations that rule `no-raw-formdata` explicitly allows.
- Scope the gate to code paths posting to a Formspark action; unrelated form
  data handling is out of scope.

Per library rule `botpoison`: `MIXED_SUBMISSION_OWNER` is an always-on static
inspection — no browser, no consent. **FAIL** when one form carries
`data-botpoison-public-key` while a submit handler posts to its Formspark
action; report the file and line of both the attribute and the handler.

Per library rule `source-fields`: `SOURCE_FIELDS_MISSING` is an always-on
static inspection — no browser, no consent. **FAIL** when a rendered
Formspark form (action satisfying library rule `endpoint-shape`) lacks the
`data-source-fields` marker or any of the seven hidden inputs `page_url`,
`landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`,
`utm_content`, or when its rendered page lacks the load-time fill script;
report the file and form. The fill script also rewrites the origin of any
present `_redirect`/`_error` inputs to `location.origin` at load.

Per library rule `upload-field`: the checks below are always-on static
inspections of the rendered form markup — no browser, no consent. Match the
rendered form to its forms.yaml entry (Step 4) and **FAIL** reporting the
reason label:

- `unnamed-input` — any `input`, `select`, or `textarea` without a
  `name`, other than the one unnamed `input[type=file]` paired with a
  declared `file_upload_field`; also a file-picker count other than
  one on a declared form, or any file picker when the matched entry
  declares no `file_upload_field`.
- `named-file-input` — any `input[type=file]` carrying a `name`.
- `field-name` — the declared `file_upload_field` starts with `_`,
  equals another input name on the same form (source fields included),
  or has no hidden input carrying its name.
- `template-title` — not exactly one `_email.template.title` input on a
  form declaring `file_upload_field`, or any `_email.template.title`
  input on a form without it.

This gate needs no browser and no consent; it runs identically in browser and
fallback modes.

### Step 4: Provenance Check (both modes)

Parse each entry, including the `form_key` and optional `spam_protection`
fields, from
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`
against `forms-config-v1` (`.claude/skills/_shared/schemas/forms-config.md`)
and verify the two-link chain:

1. **Rendered → declared:** every rendered Formspark action URL + page route
   matches exactly one `forms.yaml` entry on (`action`, normalized
   `source`). An undeclared rendered form is a **FAIL**.
2. **Declared → receipt:** each matched entry's `source_ref` resolves to the
   provision receipt (canonical
   `/.spec/shared/business/integrations/formspark.yaml`) containing the
   entry's `form_key` with `protection: ready`. Require the receipt entry's
   `form_id` to equal the declaration's `form_id` and its resolved action
   ID. Require its `owner` and the declaration's `owner` to equal the page
   scope (`site` for site pages, `offer/<offer_slug>` for the bound offer's
   pages). Require a non-empty recorded `workspace_id`. A missing key,
   mismatched ID or owner, unrecorded workspace, or unready entry is a
   **FAIL**. Report the key and failing field, including expected and
   actual values, without attempting delivery.

A Formspark-form-bearing project with no `forms.yaml` at the canonical path is
a **FAIL**.

### Step 5: Consent-Gated Delivery Probe (both modes)

After provenance succeeds, branch on the matched entry's parsed
`spam_protection` value before asking for consent:

- **`botpoison` declared:** do not ask the consent question and do not send a
  request. Record `delivery-unverified` with reason
  `not asked — Botpoison declared`, cap the verdict at **WARN**, and skip the
  remainder of Step 5.
- **Field absent:** continue with the consent gate below.

Immediately before probing, ask the operator one blocking Y/N question:

> Send one labeled test submission to `<action URL>` to verify delivery?
> This creates one provider notification email and consumes one plan-quota
> submission.

- **Consent granted:** send exactly one direct HTTP POST to the action URL
  using the probe transport required by library rules `ajax-json-headers` and
  `ajax-json-body`. Every submitted test value and any probe subject/control
  label carry the literal label `TAMDOMA VALIDATION TEST — ignore`. The probe
  is a direct POST, never a browser-driven page submission. Interpret the
  response through library rule `status-header`. Any received response that
  carries `formspark-status` is a completed response regardless of its HTTP
  status code; classify that header before generic HTTP-error handling. Only a
  request with no usable completed response is probe-unavailable.
  - recorded-delivery value -> delivery evidence recorded.
  - dropped-empty value on a completed response -> **FAIL** in both modes.
  - spam-rejection value on a completed response -> **FAIL** in both modes.
  - request errored or no usable completed response -> record `delivery-unverified` and
    treat as probe-unavailable (**WARN**, not FAIL).
- **Consent declined:** record `delivery-unverified`; verdict is at most
  **WARN**. The probe never fires.
- **Prompt unanswerable** (non-interactive run): resolve as declined - record
  `delivery-unverified` and cap at **WARN**. Never assume consent, never hang.
  This mirrors the `blocked_pending_operator_approval` posture in
  `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`.

In fallback mode a consented probe still runs as a delivery diagnostic: a
completed response with the library-defined dropped-empty or spam-rejection
value is a **FAIL**; the library-defined recorded-delivery value is recorded as
evidence, but the fallback verdict stays capped at **WARN** because client-side
behavior was not verified.

### Step 6: Check Browser Automation Availability

See `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.

1. Invoke subroutine: `connectors/browser-automation`
   - `operation: list_tabs`
2. If it succeeds and reports at least one attachable tab, continue with
   **Browser Mode** in Step 6a.
3. If it fails with `chrome_not_found`, `connection_refused`, or the
   `blepsis` CLI is unavailable, switch to **Fallback Mode** in Step
   6b and record
   `WARNING: Browser automation unavailable. Using fallback mode (static evidence).`

### Step 6a: Browser Mode

Use the shared connector to open or reuse a preview tab, `navigate` to the
Cloudflare Pages preview URL, and drive the form with `click`, `type`,
`snapshot`, or `eval` as needed to submit empty required fields, confirm
client-side validation appears, and inspect focus order. Do not submit live
data through the page, create CRM records, or verify email delivery — the
Step 5 direct POST is the only sanctioned test submission.

### Step 6b: Fallback Mode

Inspect the HTML or template for the Step 1 structure checks and report that
client-side validation could not be tested from static evidence alone. Steps
3-5 still apply in full; the verdict is capped at WARN even when a consented
probe returned the library-defined recorded-delivery value.

### Step 7: Report Results

Report the mode used, the evidence type inspected, structure results,
client-side validation status, focus-order findings, provider detection
outcome, static-gate result, provenance-chain result, the consent decision,
the declared spam-protection state, the probe outcome from library rule
`status-header` (or errored / not-run), the no-probe reason when applicable,
and whether the `delivery-unverified` marker applies. Distinguish
`not asked — Botpoison declared` from consent declined.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-form-integration.md`
with the verdict, mode used, evidence type, structure audit, behavior
findings, provider/provenance findings, consent decision, probe outcome, the
declared spam-protection state, no-probe reason when applicable, the
`delivery-unverified` marker when applicable, and repair notes.

## Return Values

- **PASS** - UI flow verified (structure checks pass, browser checks confirm
  healthy client-side behavior, the two-link provenance chain holds) plus
  delivery verified: a consented probe asserted the library-defined
  recorded-delivery value from `status-header`
- **WARN** - UI flow verified plus `delivery-unverified` with an explicit
  reason: probe declined, unavailable, or errored, or
  `not asked — Botpoison declared`; fallback mode caps only otherwise
  successful or unverified outcomes at WARN
- **FAIL** - structure is broken, client-side validation is missing, the
  static delivery gate is hit, the provenance chain is violated, or a
  consented completed response asserted the library-defined dropped-empty or
  spam-rejection value from `status-header`
- **SKIP** - no form exists on the target page

## Usage from Skills

```markdown
Invoke subroutine: validation/form-integration
- preview_url: [Cloudflare Pages preview URL]
- field_mapping: `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md`
- forms_config: `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-form-integration.md`
```

## Notes

This subroutine is comprehensive but bounded. The only live traffic it may
generate is the Step 5 probe: one loudly-labeled test submission per consented
run, costing one provider notification email and one plan-quota submission.
Consent is per-run only — never stored, never assumed. Unattended runs degrade
to declined-consent WARN by design; CI-style invocations reporting
`delivery-unverified` are behaving correctly, not failing.

Forms declaring `spam_protection: botpoison` generate zero validation-probe
traffic: their Step 5 result is a declaration-specific `delivery-unverified`
WARN, not a consent decision.

Provider facts are never restated here; Formspark rules are cited by rule ID
from `_shared/libraries/formspark/INDEX.md`.

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
See: `.claude/skills/_shared/libraries/formspark/INDEX.md`
See: `.claude/skills/_shared/schemas/forms-config.md`
See: `.claude/skills/_shared/subroutines/forms/formspark.md`
