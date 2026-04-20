---
name: validation/form-integration
type: shared
version: "1.0.0"
description: |
  Validates landing-page form structure in all cases and adds browser-based
  client-side behavior checks when the browser-core connector is available.
---

# Form Integration

## Purpose

Verify that the landing-page form is structurally valid, uses the right fields,
and exposes client-side validation without performing a live submission.

## Process

### Step 1: Run Structure Checks

Identify each `<form>` and confirm:
- `action` is present and not a placeholder
- required fields use the `required` attribute
- labels are associated correctly
- input types fit the field purpose

### Step 2: Check Browser Automation Availability

See `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.

1. Invoke subroutine: `connectors/browser-automation`
   - `operation: list_tabs`
2. If it succeeds and reports at least one attachable tab, continue with
   **Browser Mode** in Step 2a.
3. If it fails with `chrome_not_found`, `connection_refused`, or the global
   `browser-core` install is unavailable, switch to **Fallback Mode** in Step
   2b and record
   `WARNING: Browser automation unavailable. Using fallback mode (static evidence).`

### Step 2a: Browser Mode

Use the shared connector to open or reuse a preview tab, `navigate` to the
Cloudflare Pages preview URL, and drive the form with `click`, `type`,
`snapshot`, or `eval` as needed to submit empty required fields, confirm
client-side validation appears, and inspect focus order. Perform a
non-destructive reachability probe on the action URL when the surface supports
`HEAD` or `OPTIONS`. Do not submit live data, create CRM records, or verify
email delivery.

### Step 2b: Fallback Mode

Inspect the HTML or template for the Step 1 structure checks and report that
client-side validation and reachability could not be tested from static
evidence alone.

### Step 3: Report Results

Report the mode used, the evidence type inspected, structure results,
client-side validation status, focus-order findings, and any action-URL
concerns.

## Output

Write
`/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-form-integration.md`
with the verdict, mode used, evidence type, structure audit, behavior findings,
and repair notes.

## Return Values

- **PASS** - structure checks pass and browser checks confirm healthy
  client-side behavior
- **WARN** - structure passes but only fallback evidence is available or minor
  issues remain
- **FAIL** - structure is broken, validation is missing, or the action path is
  invalid
- **SKIP** - no form exists on the target page

## Usage from Skills

```markdown
Invoke subroutine: validation/form-integration
- preview_url: [Cloudflare Pages preview URL]
- field_mapping: `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md`
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-form-integration.md`
```

## Notes

This subroutine is comprehensive but bounded. It validates structure and
client-side behavior only; it does not perform live submissions.

## Reference

See: `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
