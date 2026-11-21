---
name: forms/formspark
type: shared
version: "3.1.0"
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
| `form_name` | string | Yes | Human-readable form name (e.g., "Lead capture") |
| `owner` | string | Yes | Page scope: `site` or `offer/<slug>`, matching the form key |
| `site_url` | string | Yes | Site origin (e.g., `https://example.com`). Used to build `_redirect`/`_error` URLs per library rule `control-fields`. |
| `field_mapping` | path | No | `field-mapping.md` deliverable for field names and labels |
| `thank_you_path` | string | No | Route path for a per-form thank-you page (e.g., `/thank-you/contact/`). `_redirect` uses it instead of `/thank-you/` when supplied. |
| `variant` | string | No | Offer page variant id (e.g., `a`, `main`). When supplied, `_redirect` gains `&variant=<variant>`; when absent, the `_redirect` output is unchanged. |
| `file_upload_field` | string | No | Name for the uploaded-links carrier input on this form. When supplied, the Step 3 upload markup is emitted and the returned entry carries `file_upload_field`. |

## Process

### Step 1: Resolve the Receipt Entry and Action URL

Read `/.spec/shared/business/integrations/formspark.yaml` and select the
entry whose `key` equals `form_key`. The key's scope is `site` for
`site/<purpose>` or `offer/<slug>` for `offer/<slug>/<purpose>`.
Require the entry's `owner` and the caller's page `owner` to equal that
scope, `protection: ready`, a non-empty `form_id`, and a recorded
`workspace_id`. A missing receipt or entry, a scope mismatch, or an
unready entry returns `HALT: FORMSPARK_FORM_NOT_READY:<form_key>:<protection-or-missing>`
before emitting markup. Report the mismatched field when scope, ID, or
workspace fails. Resolve `form_id` and `botpoison_public_key` from this
entry and set `source_ref` to the canonical receipt path. The receipt is
authoritative even when a manifest carries older resolved values.

A batch worker that may not read the business folder resolves `form_id` and
`botpoison_public_key` from its unit's `form_keys` row instead. Page-assembly
prep stamps that row from `form-keys.yaml` after provision reported the key
`ready`, so the receipt checks above already passed for it.

Build the action URL per library rule `endpoint-shape`. Do not inline or
reinterpret provider endpoint details in this subroutine.

### Step 2: Resolve Spam Protection

Botpoison is always on: provision enables it for every form, so there is no
dashboard-state question. Apply library rule `botpoison` with the receipt entry’s
`botpoison_public_key` and declare `spam_protection: botpoison`. When
`botpoison_public_key` is absent, `HALT: MISSING_INPUT` — a missing key
means the wiring would silently submit unprotected.

### Step 3: Emit the Form Wiring

Apply library rule `named-inputs` and emit markup satisfying library rules
`endpoint-shape`, `static-post`, and `control-fields`. Apply library rule
`botpoison`, emitting the static binding (`data-botpoison-public-key` on
the form). The SDK is the sole submitter; emit no submission JavaScript. Apply
library rule `source-fields` on every Formspark form this subroutine wires,
including offer pages and Botpoison-declared forms: emit the rule's seven
hidden inputs `page_url`, `landing_url`, `utm_source`, `utm_medium`,
`utm_campaign`, `utm_term`, `utm_content` inside the marked form,
substituting the build-time `%%PAGE_URL%%` value per the snippet, and emit
the snippet's load-time fill script once on every page (the shared layout
in Astro, end of `<body>`; offer pages and other fixtures emit it with the
form markup on that page) so first-URL capture also runs on pages without a
Formspark form. Emit the static hidden inputs below. When `file_upload_field` is
supplied, apply library rule `upload-field`: emit the canonical
`upload-field.html` snippet inside the form, substituting
`%%UPLOAD_FIELD%%` with the declared name and `%%UPLOAD_PATH%%`,
`%%UPLOAD_ACCEPT%%`, `%%UPLOAD_MAX_BYTES%%`, `%%UPLOAD_MAX_FILES%%`, and
`%%UPLOAD_RETENTION_DAYS%%` from
`dev-cf-workers-deploy/kit/upload-settings.json` (`uploadPath`,
`types` keys joined as `.ext` accept values, `maxFileBytes`,
`maxFiles`, `retentionDays`). The snippet carries the unnamed file
picker, the named hidden carrier, one `_email.template.title` input, and
the upload script; emit no other upload markup.

Static hidden inputs (both declared and undeclared): `site_url` is required —
`HALT: MISSING_INPUT` when absent. Emit hidden inputs `_redirect` =
`<site_url>/thank-you/?form=<encodeURIComponent(form_key)>` (or
`<site_url><thank_you_path>?form=<encodeURIComponent(form_key)>` when
`thank_you_path` is supplied), `_error` = `<site_url>/form-error/`,
`_append` = `"false"`. When `variant` is supplied, append
`&variant=<variant>` to the `_redirect` value (e.g.,
`<site_url>/<slug>/thank-you?form=<encodeURIComponent(form_key)>&variant=<variant>`
for an offer page); when `variant` is absent, emit the value above unchanged.
The emitted `_redirect`/`_error` values stay absolute `<site_url>` URLs;
the `source-fields` fill script rewrites their origin to `location.origin`
at load so one build works on every host.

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
file_upload_field: "<file_upload_field>" # Include only when `file_upload_field` was supplied.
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
- **HALT: FORMSPARK_FORM_NOT_READY:<form_key>:<protection-or-missing>** — the receipt entry is missing, unready, or does not match the page scope
- **HALT: MISSING_INPUT** — a required base input is absent or empty, or
  `botpoison_public_key` is absent

## Usage from Skills

```markdown
Invoke subroutine: forms/formspark
- form_key: site/contact
- form_name: Lead capture
- owner: site
- site_url: https://example.com
- field_mapping: /.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/field-mapping.md
```

## Notes

- **Receipt provenance:** the unit's `form_keys` supplies `form_key`.
  The caller supplies page scope independently from its site/offer handoff. Step 1 resolves provider fields from the current receipt;
  the routine never trusts a transported ID or public key as proof of
  readiness.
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
