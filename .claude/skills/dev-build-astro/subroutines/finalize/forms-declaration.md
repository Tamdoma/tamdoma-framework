---
name: finalize/forms-declaration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer declaration of forms.yaml. Runs scripts/declare-forms.ts, which
  builds one forms-config-v1 entry per (form key, route) of prep's form-keys.yaml
  and the provision receipt. Always writes forms.yaml: a form-keys.yaml with
  forms: [] writes forms: [], and a missing form-keys.yaml fails.
inputs:
  required:
    - key: workspace
      type: string
      description: "Workspace name resolving [workspace] in the forms.yaml and form-keys.yaml paths"
    - key: project_name
      type: string
      description: "Project identifier resolving [project_name] in the form-keys.yaml path"
  optional:
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Every entry owned by offer/<slug> is replaced, and the offer's form_entries in offers.yaml become its form_key values."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml"
    description: "Per-project form declaration file built from form-keys.yaml; always written, forms: [] when no form is provisioned"
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Forms Declaration

## Purpose

Writes the shared `forms.yaml` in a single-writer context. This subroutine owns the forms declaration file. Its entries come from a script, never from entry lists an agent copied into a log: one template page renders a form on many routes, and hand-copied per-route lists get shortened.

## When to Use

Invoke after `finalize/page-assembly-finalize` has built the site. `prep/forms-provision` published the form key map this step reads.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `workspace` | string | Yes | Workspace name resolving [workspace] in the forms.yaml and form-keys.yaml paths |
| `project_name` | string | Yes | Project identifier resolving [project_name] in the form-keys.yaml path |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes the offer's entries and the offers.yaml update to this offer |

## Process

### Step 1: Run the Declaration Script

```bash
bun .claude/skills/dev-build-astro/scripts/declare-forms.ts \
  --workspace-root .spec/workspaces/[workspace] \
  --form-keys .spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml \
  --repo-root . \
  [--offer-slug <offer_slug>]
```

The script:

1. Reads `form-keys.yaml` (`form-keys-v1`). A missing or malformed file fails and writes nothing: prep always publishes it, so its absence is an upstream defect.
2. Requires each key's receipt entry in `/.spec/shared/business/integrations/formspark.yaml` to be `protection: ready` with the row's `form_id`, `owner` and a `workspace_id`, else fails `RECEIPT_ENTRY_NOT_READY` and writes nothing. With `--offer-slug`, an offer missing from `offers.yaml` fails `OFFER_NOT_RESERVED` and writes nothing.
3. Builds one `forms-config-v1` entry per distinct route of each key (`/x` and `/x/` are one route) (per `.claude/skills/_shared/schemas/forms-config.md`): `action` is `https://submit-form.com/<form_id>`, `name` comes from the receipt, `source_ref` names the receipt path. A row owned by `offer/<slug>` also gets `key_env` from `formsKeyEnvFor(slug)` in `scripts/reserve-offer.ts` and `thank_you_path: /<slug>/thank-you`. A row's `file_upload_field` is carried verbatim.
4. Replaces every existing entry of the run's owner (`site`, or `offer/<slug>` with `--offer-slug`) and every entry whose `form_key` this run declares, so a removed or renamed form leaves no entry behind. All other entries stay. It updates `generated` and writes the file once. A `form-keys.yaml` with `forms: []` and no existing file writes `forms: []`.
5. With `--offer-slug`, replaces that offer's `form_entries` in `offers.yaml` with the offer's `form_key` values (slashes preserved), leaving every other offer and field untouched.

Record the printed JSON (`formsPath`, `entries`) in the log. A non-zero exit is a FAILED result naming the printed error.

`key_env` is a declared name only: no code reads an env value at build or request time. When `offer_slug` is absent, `offers.yaml` is untouched.

### Step 2: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Output

`forms.yaml` declares every provisioned form on every route its key lists (`forms: []` when none), with other runs' keys preserved. The `form-declarations` build-verify gate then compares it with the forms the built pages render, both ways.

## Validation Checklist

- [ ] `declare-forms.ts` ran once and exited 0; its JSON is in the log.
- [ ] No entry was copied from a log or a batch result.
- [ ] When `offer_slug` is bound, it was passed as `--offer-slug`.
- [ ] Log written, return is `DONE\nLog: [path]`
