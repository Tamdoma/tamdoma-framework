---
name: forms/formspark
type: shared
version: "1.0.0"
description: |
  Wire a landing-page form to Formspark in static-POST or JS/AJAX mode and
  hand the resulting forms-config-v1 entry to the caller's single-writer
  finalize step. Normative provider rules live in
  _shared/libraries/formspark/INDEX.md and are cited by rule ID only.
---

# Formspark Form Wiring

## Purpose

Wire one page's form to Formspark using the sanctioned patterns from
`_shared/libraries/formspark/INDEX.md`, and produce the form's
`forms-config-v1` declaration entry for the caller to merge into
`forms.yaml`. This subroutine is the only sanctioned way framework builds
emit Formspark form wiring.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `form_id` | string | Yes | Formspark form ID from the operator intake artifact (see Notes on intake provenance) |
| `mode` | enum | Yes | `static` or `ajax` |
| `form_name` | string | Yes | Human-readable form name (e.g., "Lead capture") |
| `owner` | string | Yes | Business/client identifier the form belongs to |
| `source_ref` | path | Yes | Operator intake artifact the `form_id` was taken from (e.g., `/.spec/shared/business/integrations/form-access-key.txt`) |
| `field_mapping` | path | No | `field-mapping.md` deliverable for field names and labels |

## Process

### Step 1: Resolve the Action URL

Build the action URL per library rule `endpoint-shape`:
`https://submit-form.com/<form_id>`. Never emit the provider echo endpoint.

### Step 2: Emit the Form Wiring

Both modes: every `input`, `select`, and `textarea` carries a `name`
attribute (rule `named-inputs`); include the honeypot field per rule
`honeypot`.

**Static mode** (rule `static-post`): set the form `action` to the resolved
URL with a `type="submit"` button; add control fields such as `_redirect` as
hidden inputs (rule `control-fields`). No submission JavaScript is emitted.

**AJAX mode** (rules `ajax-json-headers`, `ajax-json-body`): the submission
handler sends one POST to the resolved URL with both JSON headers and a
`JSON.stringify` body; control fields travel as JSON keys. Never pass a raw
`FormData` object as the request body (rule `no-raw-formdata`) — collect
field values into a plain object before serializing.

### Step 3: Hand Off the Declaration Entry

Build the form's `forms-config-v1` entry (see
`_shared/schemas/forms-config.md`):

```yaml
provider: formspark
form_id: "<form_id>"
name: "<form_name>"
owner: "<owner>"
action: "https://submit-form.com/<form_id>"
mode: <static|ajax>
source: "<caller page/route identifier>"
source_ref: "<source_ref>"
```

**Single-writer contract:** this subroutine returns the entry to its caller;
it never writes `forms.yaml` itself. Callers that run page wiring in bounded
parallel batches (e.g., `dev-build-astro` page assembly) must collect entries
per batch and merge them into
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`
from their single-writer finalize pass only.

## Output

- Form markup and (in AJAX mode) submission handler wired per the library
  rules, emitted into the caller's page/component context.
- One `forms-config-v1` entry returned to the caller for finalize-owned
  `forms.yaml` emission.

## Return Values

- **DONE** — wiring emitted and the declaration entry returned to the caller
- **HALT: MISSING_INPUT** — `form_id`, `mode`, `owner`, or `source_ref`
  absent or empty
- **HALT: INVALID_MODE** — `mode` is not `static` or `ajax`

## Usage from Skills

```markdown
Invoke subroutine: forms/formspark
- form_id: [from /.spec/shared/business/integrations/form-access-key.txt]
- mode: ajax
- form_name: Lead capture
- owner: [client identifier]
- source_ref: /.spec/shared/business/integrations/form-access-key.txt
- field_mapping: /.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md
```

## Notes

- **Intake provenance:** the blueprint requires the intake artifact (e.g.,
  `form-access-key.txt`) to exist but does not pin its parseable shape. The
  caller extracts `form_id` from that artifact and passes both the value and
  the artifact path (`source_ref`); validation later verifies the rendered ID
  matches `forms.yaml` and that `source_ref` resolves to the intake artifact.
- **Delivery verification:** `validation/form-integration` consumes the same
  library rules plus `forms.yaml`; a consented validation probe is the only
  sanctioned test submission. Its consent prompt is per-run and blocking;
  unattended runs degrade to a declined probe and a delivery-unverified WARN
  by design — do not read that as a wiring failure.
- No normative Formspark rule may be restated here; cite
  `_shared/libraries/formspark/INDEX.md` rule IDs.

## Reference

See: `.claude/skills/_shared/libraries/formspark/INDEX.md`
See: `.claude/skills/_shared/schemas/forms-config.md`
See: `.claude/skills/_shared/subroutines/validation/form-integration.md`
