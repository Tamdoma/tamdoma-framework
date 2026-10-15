---
name: forms-config-v1
type: schema
version: "2.2.0"
description: |
  YAML schema for the per-project form declaration file. Declares every
  provider-backed form a built project renders, with provenance back to the
  provision receipt, so validation can trace rendered action URLs to
  provisioned form IDs. Provider-neutral.
---

# Forms Config Schema (v1)

## Purpose

Defines the structure of `forms.yaml` — the build-time declaration of every
provider-backed form in a project. Entries are produced by form-wiring
subroutines (e.g., `forms/formspark`) and merged by the building skill's
single-writer finalize pass. `validation/form-integration` consumes this file
as the middle link of its provenance chain: rendered action URL + route →
`forms.yaml` entry → provision receipt (`source_ref`).

**Canonical path:** `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`

## Top-Level Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | Yes | Must be `"forms-config-v1"` |
| `generated` | string | Yes | ISO 8601 date the file was last merged |
| `forms` | array | Yes | One entry per declared form |

## Per-Form Entry

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `provider` | string | Yes | Form backend identifier (e.g., `formspark`). Not an enum — new providers add values, not schema versions. |
| `form_id` | string | Yes | Provider-issued form identifier |
| `form_key` | string | Yes | Provision receipt key the form was provisioned under (e.g., `site/contact`) |
| `name` | string | Yes | Human-readable form name |
| `owner` | string | Yes | Page scope (`site` or `offer/<slug>`), matching the selected receipt entry |
| `action` | string | Yes | Full rendered action/submission URL |
| `source` | string | Yes | Page or route identifier where the form renders |
| `source_ref` | path | Yes | Provision receipt the `form_id` was provisioned under; must resolve to an existing file (canonical `/.spec/shared/business/integrations/formspark.yaml`). |
| `spam_protection` | string | No | Must be `botpoison` when present. Absence means no declared spam protection. |
| `thank_you_path` | string | No | Route path for a per-form thank-you page; `_redirect` uses it instead of `/thank-you/`. |
| `key_env` | string | No | Declared environment-variable name for the provider key, matching `^[A-Z][A-Z0-9_]*$` (e.g., `FORM_ACCESS_KEY_OFFER_B`). Declared name only — nothing reads the env value at build or request time. |
| `file_upload_field` | string | No | Name of the hidden input carrying space-joined uploaded-file links. Must not start with `_` and must be unique among the form's inputs, source fields included. Its presence contributes `connect-src 'self'` to the generated CSP for the same-origin upload endpoint. |

## Example

```yaml
$schema: forms-config-v1
generated: "2026-07-02"
forms:
  - provider: formspark
    form_id: "AbCdEfGh"
    form_key: "site/contact"
    name: "Lead capture"
    owner: "site"
    action: "https://submit-form.com/AbCdEfGh"
    source: "/"
    source_ref: "/.spec/shared/business/integrations/formspark.yaml"
    spam_protection: botpoison
```

## Validation Rules

Consumed by `validation/form-integration` on provider-form-bearing projects:

1. Every rendered form's action URL + page route must match exactly one
   entry on (`action`, `source`) — route + action match; an undeclared
   rendered form is a FAIL.
2. Every entry's `source_ref` must resolve to an existing provision
   receipt containing its `form_key` with `protection: ready`. Its receipt
   `form_id` must match the declaration and action URL, its `owner` must
   match the declaration and page scope, and its `workspace_id` must be
   recorded. An untraceable, mismatched, or unready declaration is a FAIL.
3. A provider-form-bearing project with no `forms.yaml` at the canonical path
   is a FAIL.
4. When `spam_protection` is present, its value must be `botpoison`; any other
   value is a schema violation.
5. An entry carrying a field not in the declared table is a schema violation
   reported as `UNKNOWN_FIELD: <name>`.
6. When `key_env` is present, it must match `^[A-Z][A-Z0-9_]*$`; any other
   value is a schema violation.
7. When `file_upload_field` is present, it must not start with `_` and
   must not equal another input name on its form, source fields included;
   any violation is a schema violation.

## Single-Writer Rule

`forms.yaml` is written only from a single-writer finalize context (e.g.,
`dev-build-astro` `finalize/forms-declaration`). Per-page or per-batch
contexts hand their entries to finalize; they never create or update this
file directly. This prevents lost updates from bounded parallel batches.
