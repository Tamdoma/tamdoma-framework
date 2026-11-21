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

Resolve wiring for one page's Formspark form using the patterns from
`_shared/libraries/formspark/INDEX.md`, and produce its `forms-config-v1`
declaration entry for the caller's single-writer finalize pass.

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

The key's scope is `site` for `site/<purpose>` or `offer/<slug>` for
`offer/<slug>/<purpose>`. Select the entry for `form_key` using the caller's
access:

- **Restricted batch worker:** Use the unit's stamped `form_keys` row. Prep
  stamps the row from `form-keys.yaml` after provision reports the key
  `ready`. A missing row halts with `FORMSPARK_KEY_MISSING:<route>`.
- **Caller with business-folder access:** Read
  `/.spec/shared/business/integrations/formspark.yaml` and use the current
  receipt entry, even when a manifest carries older values. Require
  `protection: ready` and a recorded `workspace_id`.

Require the selected entry's `owner` and the caller's independently bound
page `owner` to equal the key's scope, and require a non-empty `form_id`.
A missing receipt or receipt entry, scope mismatch, invalid ID or workspace,
or unready receipt entry returns
`HALT: FORMSPARK_FORM_NOT_READY:<form_key>:<protection-or-missing>` before
wiring. Report the mismatched field when scope, ID, or workspace fails.
Resolve `form_id` and `botpoison_public_key` from the selected entry. Set
`source_ref` to the fixed path
`/.spec/shared/business/integrations/formspark.yaml` for either caller.

Build the action URL per library rule `endpoint-shape`. Do not inline or
reinterpret provider endpoint details in this subroutine.

### Step 2: Resolve Spam Protection

Botpoison is always on: provision enables it for every form, so there is no
dashboard-state question. Apply library rule `botpoison` with the resolved
`botpoison_public_key` and declare `spam_protection: botpoison`. When
`botpoison_public_key` is absent, `HALT: MISSING_INPUT` — a missing key
means the wiring would silently submit unprotected.

### Step 3: Prepare and Render the Form Wiring

For a page batch, return one `formspark` object with the Step 1 `action`, the
Step 2 `botpoisonPublicKey`, the `redirect` and `error` calculated below, and
`pageUrl` set to `<site_url><route>` for the page being assembled. Include
`fileUploadField` only when the selected unit row declares it. The page worker
passes the object through the section to the built form component. The component
renders the in-form markup below. `finalize/page-assembly-finalize` mounts the
page-scoped scripts once per page.

For a direct markup caller, the caller renders the form and the page-scoped
scripts in its own context.

**In-form markup** (rendered by the component or direct markup caller):

Apply library rule `named-inputs` and emit markup satisfying library rules
`endpoint-shape`, `static-post`, and `control-fields`. Apply library rule
`botpoison`, emitting the static binding (`data-botpoison-public-key` on
the form). The SDK is the sole submitter; emit no submission JavaScript. Apply
library rule `source-fields` on every Formspark form this subroutine wires,
including offer pages and Botpoison-declared forms: emit the rule's seven
hidden inputs `page_url`, `landing_url`, `utm_source`, `utm_medium`,
`utm_campaign`, `utm_term`, `utm_content` inside the marked form,
substituting the build-time `%%PAGE_URL%%` value per the snippet.
Emit the static hidden inputs below. When `file_upload_field` is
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

**Page scripts:** Apply library rules `botpoison` and `source-fields`. Render
the Botpoison loader once and the load-time fill script from
`_shared/libraries/formspark/source-fields.html` once, after the form markup.
The fill script also runs on pages without a form to capture the first URL.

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

- The `formspark` object for a page batch, or wired form markup for a direct
  markup caller.
- One `forms-config-v1` entry returned to the caller for finalize-owned
  `forms.yaml` emission.

## Return Values

- **DONE** — wiring prepared for the caller and the declaration entry returned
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
