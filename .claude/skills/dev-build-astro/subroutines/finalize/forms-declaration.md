---
name: finalize/forms-declaration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer merge of collected form declarations into forms.yaml. Runs
  after page-assembly-finalize collects form entries and writes the shared
  forms declaration file exactly once. Always writes forms.yaml: an explicit
  empty form_entries block writes forms: [], and a missing block fails.
inputs:
  required:
    - key: workspace
      type: string
      description: "Workspace name resolving [workspace] in the forms.yaml path"
    - key: form_entries_log
      type: path
      description: "Path to the page-assembly-finalize execution log containing the form_entries block"
  optional:
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Collected entries are the offer's; key_env is stamped via formsKeyEnvFor(slug) and the offer's form_entries in offers.yaml are replaced with the entries' form_key values."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml"
    description: "Per-project form declaration file merged from collected form entries; always written, forms: [] on an explicit empty block"
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Forms Declaration

## Purpose

Merges collected form declarations into the shared `forms.yaml` in a single-writer context. This subroutine owns the forms declaration file and runs once after form entries have been collected.

## When to Use

Invoke after `finalize/page-assembly-finalize` has collected `forms-config-v1` entries from the page batches and emitted them in its execution log. The log at `form_entries_log` carries the collected entries for this run.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `workspace` | string | Yes | Workspace name resolving [workspace] in the forms.yaml path |
| `form_entries_log` | path | Yes | Path to the page-assembly-finalize execution log containing the form_entries block |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes entry stamping and the offers.yaml update to this offer |

## Process

### Step 1: Read Collected Form Entries

1. Read `form_entries` from the log at `form_entries_log`.
2. When the `form_entries` block is absent, fail `HALT: MISSING_INPUT form_entries` and write nothing: no forms.yaml, no offers.yaml. The collector always emits the block, so its absence is an upstream defect.
3. An explicit empty block (zero entries) is a real result: proceed to Step 2 and write `forms: []`.
4. Log: `Form entries collected: [N] entries` or `No form entries collected: writing empty forms.yaml`.

### Step 2: Merge Into forms.yaml

Per `.claude/skills/_shared/schemas/forms-config.md`:

1. Read the existing `forms.yaml` when present; otherwise start a new `$schema: forms-config-v1` document.
2. Merge each collected entry, keyed by (`action`, `source`): replace an existing entry with the same key, append otherwise. Never drop entries for pages outside this run's batches — entries from other offers' runs stay. Every field the caller put on the entry merges verbatim, including `file_upload_field` when the form's wiring declares it.
3. When `offer_slug` is bound, stamp each merged offer entry with `key_env` from `formsKeyEnvFor(slug)` in `scripts/reserve-offer.ts` (`FORM_ACCESS_KEY_<SLUG>`); the single env-name rule lives in that function. Offer entries arrive with `source` under `/<slug>`, `thank_you_path: /<slug>/thank-you`, and `source_ref` naming the provision receipt path (`/.spec/shared/business/integrations/formspark.yaml`).
4. Update `generated` and write the file once — including the empty document, which is written as `forms: []`.

This finalize pass is the single writer of `forms.yaml`; page batches only hand entries here via the collector.

`key_env` is a declared name only: no code reads an env value at build or request time.

### Step 3: Update offers.yaml form_entries (offer-bound runs only)

When `offer_slug` is bound and entries were merged:

1. Read `/.spec/workspaces/[workspace]/deliverables/development/offers.yaml`.
2. In the bound offer's entry, replace `form_entries` with each written entry's `form_key` verbatim (slashes preserved; the `_redirect` carries `?form=<encodeURIComponent(form_key)>`, e.g., `offer/offer-b/lead`) — this supersedes the empty `[]` reservation wrote.
3. Leave every other offer's entry, `forms_key_env`, `forms_source_ref`, and all other fields untouched; write the file once.

When `offer_slug` is absent, `offers.yaml` is untouched.

### Step 4: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Output

After finalize completes, `forms.yaml` exists and declares every provider-backed form merged from the collected entries (`forms: []` when the block was empty), with prior entries from other runs preserved.

## Validation Checklist

- [ ] Collected entries were read from `form_entries` in the log at `form_entries_log`.
- [ ] Absent `form_entries` failed `HALT: MISSING_INPUT form_entries` and wrote nothing.
- [ ] An explicit empty `form_entries` wrote `forms: []` (or kept existing entries), never skipping the write.
- [ ] Existing `forms.yaml` was read when present; otherwise a new `$schema: forms-config-v1` document was started.
- [ ] Entries merged keyed by (`action`, `source`): replaced on match, appended otherwise.
- [ ] No entries for pages outside this run were dropped.
- [ ] `generated` was updated and the file was written once.
- [ ] When `offer_slug` is bound, each merged offer entry carries `key_env` from `formsKeyEnvFor(slug)`, `source` under `/<slug>`, `thank_you_path: /<slug>/thank-you`, and `source_ref` naming the provision receipt path.
- [ ] When `offer_slug` is bound, the offer's `form_entries` in `offers.yaml` were replaced with the written entries' `form_key` values, and every other offer entry is untouched.
- [ ] No env value was read at build or request time; `key_env` is a declared name only.
- [ ] Finalization ran once in a single-writer context.
- [ ] Log written, return is `DONE\nLog: [path]`
