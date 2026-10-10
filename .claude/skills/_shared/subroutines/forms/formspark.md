---
name: forms/formspark
type: shared
version: "3.0.0"
description: |
  Wire a landing-page form to Formspark via static POST and hand the
  resulting forms-config-v1 entry to the caller's single-writer finalize
  step. Normative provider rules live in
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
| `form_key` | string | Yes | Provision receipt key identifying this form (e.g., `site/contact`). Carried verbatim into the entry's `form_key` and the `_redirect` `?form=` value. |
| `form_id` | string | Yes | Formspark form ID, already resolved on the unit's `form_keys` entry (see Notes on receipt provenance) |
| `form_name` | string | Yes | Human-readable form name (e.g., "Lead capture") |
| `owner` | string | Yes | Business/client identifier the form belongs to |
| `source_ref` | path | Yes | Provision receipt the `form_id` was provisioned under (canonical `/.spec/shared/business/integrations/formspark.yaml`); resolved on the unit's `form_keys` entry |
| `site_url` | string | Yes | Site origin (e.g., `https://example.com`). Used to build `_redirect`/`_error` URLs per library rule `control-fields`. |
| `field_mapping` | path | No | `field-mapping.md` deliverable for field names and labels |
| `botpoison_public_key` | string | No | Public key for library rule `botpoison`, already resolved on the unit's `form_keys` entry. Provision always enables Botpoison, so an absent key halts (Step 2). |
| `thank_you_path` | string | No | Route path for a per-form thank-you page (e.g., `/thank-you/contact/`). `_redirect` uses it instead of `/thank-you/` when supplied. |
| `variant` | string | No | Offer page variant id (e.g., `a`, `main`). When supplied, `_redirect` gains `&variant=<variant>`; when absent, the `_redirect` output is unchanged. |

## Process

### Step 1: Resolve the Action URL

Build the action URL per library rule `endpoint-shape`. Do not inline or
reinterpret provider endpoint details in this subroutine.

### Step 2: Resolve Spam Protection

Botpoison is always on: provision enables it for every form, so there is no
dashboard-state question. Apply library rule `botpoison` with the supplied
`botpoison_public_key` and declare `spam_protection: botpoison`. When
`botpoison_public_key` is absent, `HALT: MISSING_INPUT` — a missing key
means the wiring would silently submit unprotected.

### Step 3: Emit the Form Wiring

Apply library rule `named-inputs` and emit markup satisfying library rules
`endpoint-shape`, `static-post`, and `control-fields`. Apply library rule
`botpoison`, emitting the static binding (`data-botpoison-public-key` on
the form). The SDK is the sole submitter; emit no submission JavaScript. Emit
the static hidden inputs below.

Static hidden inputs (both declared and undeclared): `site_url` is required —
`HALT: MISSING_INPUT` when absent. Emit hidden inputs `_redirect` =
`<site_url>/thank-you/?form=<encodeURIComponent(form_key)>` (or
`<site_url><thank_you_path>?form=<encodeURIComponent(form_key)>` when
`thank_you_path` is supplied), `_error` = `<site_url>/form-error/`,
`_append` = `"false"`. When `variant` is supplied, append
`&variant=<variant>` to the `_redirect` value (e.g.,
`<site_url>/<slug>/thank-you?form=<encodeURIComponent(form_key)>&variant=<variant>`
for an offer page); when `variant` is absent, emit the value above unchanged.

### Step 4: Hand Off the Declaration Entry

Build the form's `forms-config-v1` entry (see
`_shared/schemas/forms-config.md`):

```yaml
provider: formspark
form_id: "<form_id>"
form_key: "<form_key>"
name: "<form_name>"
owner: "<owner>"
action: "<resolved action URL from endpoint-shape>"
source: "<caller page/route identifier>"
source_ref: "<source_ref>"
thank_you_path: "<thank_you_path>" # Include only when `thank_you_path` was supplied.
spam_protection: botpoison
```

**Single-writer contract:** this subroutine returns the entry to its caller;
it never writes `forms.yaml` itself. Callers that run page wiring in bounded
parallel batches (e.g., `dev-build-astro` page assembly) must collect entries
per batch and merge them into
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`
from their single-writer finalize pass only.

## Output

- Form markup wired per the library rules, emitted into the caller's
  page/component context.
- One `forms-config-v1` entry returned to the caller for finalize-owned
  `forms.yaml` emission.

## Return Values

- **DONE** — wiring emitted and the declaration entry returned to the caller
- **HALT: MISSING_INPUT** — a required base input is absent or empty, or
  `botpoison_public_key` is absent

## Usage from Skills

```markdown
Invoke subroutine: forms/formspark
- form_key: site/contact
- form_id: [from the unit's form_keys entry]
- form_name: Lead capture
- owner: [client identifier]
- site_url: https://example.com
- source_ref: /.spec/shared/business/integrations/formspark.yaml
- botpoison_public_key: [from the unit's form_keys entry]
- field_mapping: /.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md
```

## Notes

- **Receipt provenance:** `form_id`, `source_ref`, and
  `botpoison_public_key` arrive already resolved on the unit's `form_keys`
  entry — a `form-keys.yaml` map entry of shape `{key, form_id,
  botpoison_public_key, owner, routes[]}` written by `prep/forms-provision`
  from the provision receipt `/.spec/shared/business/integrations/formspark.yaml`.
  This subroutine never reads the receipt itself.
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
