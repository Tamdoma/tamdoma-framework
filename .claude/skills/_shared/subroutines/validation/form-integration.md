---
name: validation/form-integration
type: shared
version: "2.0.0"
description: |
  Validates landing-page form structure in all cases, adds browser-based
  client-side behavior checks when the browser-core connector is available,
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

For each form, match the `action` URL against known provider endpoints:

- `https://submit-form.com/<id>` → **Formspark**. Load
  `.claude/skills/_shared/libraries/formspark/INDEX.md` and run Steps 3–5
  (the provider branch) in addition to the mode-based checks in Step 6.
- Any other action URL → no provider branch; run Steps 6–7 only, as before.

### Step 3: Static Delivery Gate (always-on, both modes)

Per library rule `no-raw-formdata`: inspect the submission JavaScript for each
Formspark form. **FAIL** when a raw `FormData` object is used as the POST body
sent to a Formspark action.

- Match the POST **body expression**, not the constructor —
  `new URLSearchParams(new FormData(form))` is a legitimate URL-encoded body
  and must not be flagged.
- Check the sanctioned emitted patterns from `forms/formspark` first (JSON
  body with both JSON headers per rules `ajax-json-headers` and
  `ajax-json-body`); fall back to generic heuristics only for hand-written
  submission code.
- Scope the gate to code paths posting to a Formspark action; unrelated
  `FormData` usage (analytics, uploads to other services) is out of scope.

This gate needs no browser and no consent; it runs identically in browser and
fallback modes.

### Step 4: Provenance Check (both modes)

Parse
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`
against `forms-config-v1` (`.claude/skills/_shared/schemas/forms-config.md`)
and verify the two-link chain:

1. **Rendered → declared:** every rendered Formspark action URL matches the
   `action` of exactly one `forms.yaml` entry. An undeclared rendered form ID
   is a **FAIL**.
2. **Declared → intake:** each matched entry's `source_ref` resolves to an
   existing operator intake artifact (e.g.,
   `/.spec/shared/business/integrations/form-access-key.txt`). An
   untraceable declaration is a **FAIL**.

A Formspark-form-bearing project with no `forms.yaml` at the canonical path is
a **FAIL**.

### Step 5: Consent-Gated Delivery Probe (both modes)

Immediately before probing, ask the operator one blocking Y/N question:

> Send one labeled test submission to `<action URL>` to verify delivery?
> This creates one provider notification email and consumes one plan-quota
> submission.

- **Consent granted:** send exactly one direct HTTP POST to the action URL
  with both JSON headers and a `JSON.stringify` body (library rules
  `ajax-json-headers`, `ajax-json-body`). Every field value and
  `_email.subject` carry the literal label
  `TAMDOMA VALIDATION TEST — ignore`. The probe is a direct POST — never a
  browser-driven page submission. Read the `formspark-status` response header
  (rule `status-header`):
  - `ok` — delivery evidence recorded.
  - `empty` on a completed response — the provider dropped the submission:
    **FAIL** in both modes.
  - request errored or response incomplete — record
    `delivery-unverified` and treat as probe-unavailable (**WARN**, not FAIL).
- **Consent declined:** record `delivery-unverified`; verdict is at most
  **WARN**. The probe never fires.
- **Prompt unanswerable** (non-interactive run): resolve as declined — record
  `delivery-unverified` and cap at **WARN**. Never assume consent, never
  hang. This mirrors the `blocked_pending_operator_approval` posture in
  `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`.

In fallback mode a consented probe still runs as a delivery diagnostic: a
completed response proving `empty` is a **FAIL**; `ok` is recorded as evidence
but the fallback verdict stays capped at **WARN** because client-side behavior
was not verified.

### Step 6: Check Browser Automation Availability

See `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.

1. Invoke subroutine: `connectors/browser-automation`
   - `operation: list_tabs`
2. If it succeeds and reports at least one attachable tab, continue with
   **Browser Mode** in Step 6a.
3. If it fails with `chrome_not_found`, `connection_refused`, or the global
   `browser-core` install is unavailable, switch to **Fallback Mode** in Step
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
3–5 still apply in full; the verdict is capped at WARN even when a consented
probe returned `ok`.

### Step 7: Report Results

Report the mode used, the evidence type inspected, structure results,
client-side validation status, focus-order findings, provider detection
outcome, static-gate result, provenance-chain result, the consent decision,
the probe outcome (`ok` / `empty` / errored / not-run), and whether the
`delivery-unverified` marker applies.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-form-integration.md`
with the verdict, mode used, evidence type, structure audit, behavior
findings, provider/provenance findings, consent decision, probe outcome, the
`delivery-unverified` marker when applicable, and repair notes.

## Return Values

- **PASS** - structure checks pass, browser checks confirm healthy
  client-side behavior, the two-link provenance chain holds, and a consented
  probe asserted `formspark-status: ok`
- **WARN** - structure passes but delivery is unverified (probe declined,
  unavailable, or errored), with the explicit `delivery-unverified` marker;
  fallback mode never exceeds WARN
- **FAIL** - structure is broken, client-side validation is missing, the
  static delivery gate is hit, the provenance chain is violated, or a
  consented completed response proved `formspark-status: empty`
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

Provider facts are never restated here; Formspark rules are cited by rule ID
from `_shared/libraries/formspark/INDEX.md`.

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
See: `.claude/skills/_shared/libraries/formspark/INDEX.md`
See: `.claude/skills/_shared/schemas/forms-config.md`
See: `.claude/skills/_shared/subroutines/forms/formspark.md`
