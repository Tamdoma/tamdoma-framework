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
| `botpoison_public_key` | string | No | Input for library rule `botpoison`, used only when the operator confirms Botpoison is enabled for the dashboard form |

## Process

### Step 1: Resolve the Action URL

Build the action URL per library rule `endpoint-shape`. Do not inline or
reinterpret provider endpoint details in this subroutine.

### Step 2: Resolve Spam Protection

Ask the operator one blocking question: is Botpoison enabled for this form in
the Formspark dashboard? Never infer dashboard state from whether
`botpoison_public_key` is present.

| Dashboard answer | Public key | Result |
|---|---|---|
| Unanswerable | Either | `HALT: MISSING_INPUT`; never guess dashboard state |
| Enabled | Missing | `HALT: MISSING_INPUT` |
| Enabled | Present | Apply library rule `botpoison` and declare `spam_protection: botpoison` |
| Disabled | Missing | Emit no spam-protection wiring and omit `spam_protection` |
| Disabled | Present | `HALT: CONFLICTING_INPUT`; never silently ignore a supplied key |

### Step 3: Emit the Form Wiring

Both modes: apply library rule `named-inputs`. Apply library rule `botpoison`
only when Step 2 resolved Botpoison as enabled, and only the branch matching
`mode`:

- Static + declared: emit markup satisfying library rules `endpoint-shape`,
  `static-post`, and `control-fields`, plus the `botpoison` static binding
  (`data-botpoison-public-key` on the form). The SDK is the sole submitter;
  emit no submission JavaScript.
- AJAX + declared: emit a submission handler satisfying library rules
  `endpoint-shape`, `ajax-json-headers`, `ajax-json-body`, `control-fields`,
  and `no-raw-formdata`, plus the `botpoison` AJAX branch (explicit
  challenge, `_botpoison` in the JSON body). Never emit
  `data-botpoison-public-key` on an AJAX form.
- Either mode + undeclared: emit that mode's plain wiring above with no
  Botpoison artifacts.

### Step 4: Hand Off the Declaration Entry

Build the form's `forms-config-v1` entry (see
`_shared/schemas/forms-config.md`):

```yaml
provider: formspark
form_id: "<form_id>"
name: "<form_name>"
owner: "<owner>"
action: "<resolved action URL from endpoint-shape>"
mode: <static|ajax>
source: "<caller page/route identifier>"
source_ref: "<source_ref>"
spam_protection: botpoison # Include only when Step 2 resolved Botpoison as enabled.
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
- **HALT: MISSING_INPUT** — a required base input is absent or empty, the
  dashboard-state question is unanswerable, or Botpoison is enabled without
  `botpoison_public_key`
- **HALT: INVALID_MODE** — `mode` is not `static` or `ajax`
- **HALT: CONFLICTING_INPUT** — Botpoison is disabled for the dashboard form
  but `botpoison_public_key` was supplied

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
  sanctioned test submission for forms without declared spam protection. A
  form declaring `spam_protection: botpoison` skips that probe by design and
  remains delivery-unverified with a WARN cap. For undeclared forms, the
  consent prompt is per-run and blocking; unattended runs degrade to a
  declined probe and a delivery-unverified WARN by design — do not read that
  as a wiring failure.
- No normative Formspark rule may be restated here; cite
  `_shared/libraries/formspark/INDEX.md` rule IDs.

## Reference

See: `.claude/skills/_shared/libraries/formspark/INDEX.md`
See: `.claude/skills/_shared/schemas/forms-config.md`
See: `.claude/skills/_shared/subroutines/validation/form-integration.md`
