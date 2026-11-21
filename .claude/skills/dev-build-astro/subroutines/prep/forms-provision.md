---
name: prep/forms-provision
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Derives provision keys for every Formspark-bound form the build renders,
  runs bun run integration formspark provision once, and publishes
  form-keys.yaml (form-keys-v1) joining provision receipt IDs to rendered
  routes, so batch workers wire every form from its key-resolved entry.
  When the build renders no forms the run writes the same file as an
  empty `form-keys-v1` map (`forms: []`) without a network call.
inputs:
  required:
    - key: workspace
      type: string
      description: "Active workspace name anchoring the form-keys output lane"
    - key: project_name
      type: string
      description: "Project identifier anchoring the form-keys output lane"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root anchoring the running build"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory scanned for form-bearing sections"
    - key: business_data_path
      type: path
      description: "Path to the shared business lane; reads goals/conversion.md, campaigns/brief.md, and business/info.md under it"
    - key: offer_slug
      type: string
      description: "Bound offer slug; when present only offer/<slug>/<purpose> keys are provisioned, when absent site/<purpose> keys"
outputs_written:
  - path: "/.spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml"
    description: "Provision key map (form-keys-v1) joining each rendered form's key, owner, form_id, and botpoison_public_key to its routes"
outputs:
  - key: form_keys_path
    type: path
    description: "Resolved path to form-keys.yaml in the unit-specs lane"
  - key: provision_result
    type: object
    description: "Parsed provision stdout result (status, entries, actions, problems, info); `null` on the no-forms branch — no provision run happened"
---

# Subroutine: prep/forms-provision

## Purpose

Provision every Formspark-bound form the build renders before page batches
run. The subroutine derives each form's `<purpose>` key from the composition
maps and the business briefs, runs the Formspark integration's provision
command once, and publishes `form-keys.yaml` (`form-keys-v1`) in the
unit-specs lane. `prep/compute-batch-assignments` later joins the map onto
manifest units so batch workers receive the ready `form_keys` rows in
`work.items` and resolve provider fields before wiring.

## When to Use

Invoke on the `page-assembly-prep` route after `analytics/apply-config` and
before `phases/pre-page-gate`. Compositions and components exist by then, so
the rendered-form inventory is complete. Publish the map before batch
assignment stamps its rows onto the page units.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `workspace` | string | Yes | Active workspace name |
| `project_name` | string | Yes | Project identifier |
| `output_path` | path | Yes | Astro project root anchoring the running build |
| `composition_maps_path` | path | No | Composition maps directory; the source of the rendered-form inventory |
| `business_data_path` | path | No | Shared business lane root supplying `goals/conversion.md`, `campaigns/brief.md`, `business/info.md` |
| `offer_slug` | string | No | Bound offer slug; scopes keys to `offer/<offer_slug>/<purpose>` |

## Process

### Step 1: Form Inventory and Input Validation

Enumerate the forms the build renders from the composition maps under
`composition_maps_path` (`custom/*.json` and `templates/*.json`).

- **Form-bearing marker:** a section is form-bearing when its `binding.props`
  (or declared component props) carries a bound `action` prop — a submission
  endpoint — with its paired submit prop, per the composition contract's "form
  CTA needs a submit-label prop and an action" rule. A deferred composition
  binds the literal provider marker `action: { literal: "formspark" }` before
  a form ID exists, and that marker counts as the bound `action` prop here —
  the same token Gate 12 admits and wiring replaces with the provisioned
  endpoint. Record the form's
  rendered route: the composition's `page` route for custom maps, and each
  `pages[]` member's projected route for template maps. An offer form also
  renders on every `/<slug>/v/<variant>` route the offer reserves in
  `offers.yaml`; record those too. `routes` is the source of every per-route
  `forms.yaml` entry (`scripts/declare-forms.ts`).
- **Alternate provider:** a form section explicitly marked for a provider
  other than Formspark is skipped — Formspark is the default. Such a form is
  not provisioned here and does not halt.

Derive each form's fields:

- **`<purpose>` slug** — lowercase-hyphenated (`contact`, `lead`,
  `quote`), resolved by joining the form's rendered purpose against
  `goals/conversion.md` under `business_data_path`, which lists the
  conversion intents that are real website forms (booking tools, PDFs, and
  phone CTAs are not forms). Only confirmed Formspark purposes are created.
- **`client`** — the business name from `business/info.md`.
- **`where`** — `Website` for site scope; the offer's name from
  `campaigns/brief.md` for offer scope.
- **`what`** — the purpose label (e.g., `Lead Form`).
- **`recipients`** — lead notification addresses only when the briefs state
  them explicitly; never inferred from field lists or sender addresses.
- **`key`** — `site/<purpose>` for site scope, or
  `offer/<offer_slug>/<purpose>` when `offer_slug` is bound; every segment
  lowercase hyphenated. `owner` is `site` or `offer/<offer_slug>`,
  matching the key's scope exactly (the receipt's owner rule).
- **Attachment field** — the form's `goals/conversion.md` intent line may
  carry an `attachment field: <name>` token, which declares that form's
  file-upload field name. Exactly one unambiguous declaration records
  `file_upload_field: <name>` for the form's Step 3 row; the name is
  carried verbatim. A token with no name, several names, or several
  declarations for one form, and a declaration joining to no rendered form
  or to two forms, are unclear input collected with the other problems
  below.

A malformed `key` or `owner` problem that prep derives itself
(`invalid-key`, `invalid-owner`, `duplicate-key`) is repaired and
revalidated against `integrations/formspark/input.ts`'s rules under the
repair rule (`common-boilerplate.md#halt-protocol`) before any halt.
Every remaining problem — a malformed key or owner surviving the bound, a
missing or unclear purpose, a missing-recipients case, an unclear
attachment-field declaration — is collected and reported ALL at once in
one halt, before any provision call:

```
HALT: FORMSPARK_INPUT_PROBLEMS
- <problem 1: form at <route>, reason>
- <problem 2>
```

The halt fires before any provision call, and no partial creates ever happen.

### Step 2: Provision

Write the provision input JSON to `.temp/integrations/formspark/provision-input.json`
under the repo root, per `integrations/formspark/input.ts`:

```json
{
  "client": "<business name>",
  "forms": [
    { "key": "site/contact", "owner": "site", "where": "Website",
      "what": "Lead Form", "recipients": ["leads@example.com"] }
  ]
}
```

Then run at the repo root:

```bash
bun run integration formspark provision \
  --input .temp/integrations/formspark/provision-input.json \
  --agent-acknowledged-write true
```

The `prod` profile reads the repo-root `.env` (`FORMSPARK_TOKEN`,
`FORMSPARK_WORKSPACE_ID`, `BOTPOISON_PUBLIC_KEY`); ambient environment
overrides (`integrations/_internal/profiles.ts`). Parse the stdout result
JSON (`ok`/`status`, `entries`, `actions`, `problems`, `info`,
`recipients_confirmation_unknown`, `artifact`).

### Step 3: Publish form-keys.yaml

- `ok: true` → for each result `entries[]` item, join its `form_id` with
  the receipt entry it names (`/.spec/shared/business/integrations/formspark.yaml`,
  `formspark-receipt-v1`) for `botpoison_public_key`, and write:

```yaml
$schema: form-keys-v1
forms:
  - key: site/contact
    owner: site
    form_id: "<result entry's form_id>"
    botpoison_public_key: "<receipt entry's botpoison_public_key>"
    file_upload_field: "<name>"  # only when Step 1 identified an attachment field
    routes: [/contact]        # this key's inventory routes
```

to `/.spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml`
(`[workspace]`/`[project_name]` resolved from the running handoff inputs). The map is
read-only downstream: compute-batch-assignments stamps each row minus
`routes` onto manifest units as `form_keys`, and `forms/formspark` wires
from that entry — a batch worker resolves `form_id` and
`botpoison_public_key` from the stamped `form_keys` row instead of re-reading
the receipt it may not open.
Print each `info` entry's `type` and `detail` in the task output and the
execution log.

- `ok: false` / `status: action-needed` → one halt printing the result's
  `problems[]` and `actions[]` verbatim (dashboard paste steps included):

```
HALT: FORMSPARK_PROVISION_ACTION_NEEDED
problems: [...]
actions: [...]
```

One stop; the operator acts and reruns — provision is resumable.

- Non-JSON stdout or a thrown command → `HALT: FORMSPARK_PROVISION_FAILED`
  naming the run's `artifact` path under `.temp/integrations/formspark/`.
- **No rendered forms** → skip the provision call (zero network), write
  the empty `form-keys-v1` map (`$schema: form-keys-v1`, `forms: []`) at
  the same path — a no-forms rerun replaces any earlier map — and return
  DONE.
- `recipients_confirmation_unknown` entries → log one WARN line per entry
  (`WARN: recipients unconfirmed for <key>`) and continue; they never halt.

## Output

`form-keys.yaml` (`form-keys-v1`) is always written to the unit-specs
lane; when no forms are rendered it is the empty `form-keys-v1` map
(`$schema: form-keys-v1`, `forms: []`). The provision input and the run
artifact stay under `.temp/integrations/formspark/`.

## Validation Checklist

- [ ] Every Formspark-bound rendered form got exactly one key; alternate-provider forms were skipped
- [ ] `<purpose>` resolved against `goals/conversion.md`; unclear or unlisted purposes collected before any call
- [ ] `attachment field` resolved against `goals/conversion.md`; exactly one declaration per form writes `file_upload_field`, unclear cases collected before any call
- [ ] `key`/`owner` scope matched (`site/<purpose>` with `site`, `offer/<slug>/<purpose>` with `offer/<slug>`)
- [ ] All input problems reported in one `FORMSPARK_INPUT_PROBLEMS` halt — zero provision calls
- [ ] Provision ran once with `--agent-acknowledged-write true` at the repo root
- [ ] `form-keys.yaml` carries `$schema: form-keys-v1` and `{key, owner, form_id, botpoison_public_key, file_upload_field?, routes[]}` per form
- [ ] `action-needed` halted once with `problems[]`+`actions[]` verbatim; non-JSON/throw halted with the artifact path
- [ ] No rendered forms → zero network, empty `form-keys-v1` map (`forms: []`) written, DONE
- [ ] `recipients_confirmation_unknown` logged as WARN, never halted
- [ ] No `forms.yaml`, `offers.yaml`, or receipt write — single-writer rules stand

## Return Values

- **DONE** — map written; an empty `form-keys-v1` map (`forms: []`) when no forms are rendered
- **HALT: FORMSPARK_INPUT_PROBLEMS** — all malformed/unclear/missing input cases, including unclear attachment-field declarations, before any provision call
- **HALT: FORMSPARK_PROVISION_ACTION_NEEDED** — result `ok: false`/`action-needed`; prints `problems[]` and `actions[]` verbatim
- **HALT: FORMSPARK_PROVISION_FAILED** — non-JSON or thrown provision run; names the artifact path
