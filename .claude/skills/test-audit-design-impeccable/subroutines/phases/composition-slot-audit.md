---
name: phases/composition-slot-audit
parent_skill: test-audit-design-impeccable
version: "1.0.0"
description: |
  Composition slot checklist for the `composition-maps-impeccable-audit` phase on
  the `composition-slots` route. Applies the mechanical slot rules from
  design-create-compositions/kit/contracts.md over every composition JSON,
  records findings, and writes repairs.json to the minted run directory through
  the shared gate-repairs adapter.
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Phase handoff JSON for composition-maps-finalize whose inputs identify the composition deliverables directory."
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff JSON; unused on this route."
outputs:
  - key: composition_slot_audit
    type: path
    description: "<run_dir>/findings.json and <run_dir>/repairs.json in the minted run directory"
  - key: execution_log
    type: path
    description: "Execution log written to handoff.outputs.log_path"
---

# Subroutine: phases/composition-slot-audit

## Purpose

Verify that every composition JSON the composition-maps phase produced carries its required slots. The checklist is mechanical and comes from `.claude/skills/design-create-compositions/kit/contracts.md`; unfilled slots are repairable as `missing_slots` units for `design-compose-batch`, while safety and shape findings block the phase without a repairs file. This subroutine replaces the rule-contract audit for this phase only; it loads no pass-1 rules, captures no browser evidence, and applies no waivers or sanctions.

## Startup Contract

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema: handoff-v1`.
3. Resolve `handoff.inputs.phase_handoff_path` and optional `handoff.inputs.previous_phase_handoff_path`.
4. Resolve `handoff.outputs.deliverable_dir`, `handoff.outputs.log_path`, and top-level `handoff.phase`; on this route `handoff.phase` is `composition-maps-impeccable-audit`.
5. HALT `MISSING_INPUT: <key>` when a required input is absent (a null/absent top-level `phase` halts `MISSING_INPUT: phase`).
6. Run `bun .claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts <deliverable_dir> <phase>` to mint the run directory before writing audit artifacts.

## Inputs Resolved From the Phase Handoff

The phase handoff is the `composition-maps-finalize` handoff, which carries the design-create-compositions inputs.

| Input | Resolution |
|---|---|
| `compositions_dir` | The phase handoff's `inputs.output_path`: the composition deliverables directory holding `custom/<slug>.json`, `templates/<type>.json`, and the planner files. |
| `manifest_path` | `<compositions_dir>/manifest.yaml`, the planner-written unit manifest. |
| `batch_assignments_path` | `<compositions_dir>/_batch-assignments.yaml`. |
| `assignment_manifest_path` | `<compositions_dir>/assignment-manifest.json`, written by the assign step (Step 0) and attached to every mapped `missing_slots` unit. |
| `writer_manifest_path` | `<content_path>/manifest.yaml` where `content_path` is the phase handoff's `inputs.content_path`; resolves only when `content_path` is declared and the file exists. |
| `secondary_path` | `<compositions_dir>/_secondary-units.txt` when the file exists. |
| `pool_map_path` | `<repo root>/.spec/shared/business/media/web/photo-map.json`; `compositions_dir` sits under `.spec/`, so the repo root is the `.spec` parent reached by walking up from `compositions_dir`. |
| `component_map_path` | The phase handoff's `inputs.component_map` when declared, else `<inputs.component_library_path>/_component-map.json`. |
| `unit_specs_path` | The phase handoff's optional `inputs.unit_specs_path`: writer unit specs at `<unit_specs_path>/<unit_id>.yaml`. |

HALT `MISSING_INPUT: compositions_dir` when the phase handoff does not identify the composition directory, and `MISSING_INPUT: component_map` when neither component-map source resolves. A missing `manifest.yaml` is not a HALT: every checklist finding becomes unmappable instead.

## Checklist

Apply the slot rules from `kit/contracts.md` to every `custom/*.json` and `templates/*.json` under `compositions_dir`:

| check | section kind | unfilled slot |
|---|---|---|
| Content authority | `composition-v1` section | none of `content_source` (single ID, ordered ID list, or the `"props"` marker) or `dataSource` present — the `"props"` marker is a filled authority slot |
| Content authority | `template-composition-v1` content-area section | neither `content_mapping` (same three forms) nor `dataSource` present — the `"props"` marker is a filled authority slot |
| Content authority conflict | any content-area section | not a slot — two authority branches declared on one section (`content_source`/`content_mapping` plus `dataSource`, or both keys) is a `conflicting` source finding, distinct from `missing`, and unmappable (shape finding) |
| Image slots | every composition file | each `SlotGap` the shared `check` reports for an instantiated page |
| Sections | whole composition | `sections` (custom) or `contentArea.sections` (template) absent or empty |

Each unfilled slot is one `missing_slots` finding for the owning composition file. The `items` entries name the missing slot with its section, for example `section 3 (comp-hero): content authority`.

Image slot findings come from the shared stage, not the table rules:

```bash
bun .claude/skills/_shared/scripts/image-slot-assignment.ts check --compositions <compositions_dir> --pool-map <pool_map_path>
```

`check` prints the `SlotGap` list (`{page, section, slot, code}`) and exits 0 on empty, 1 when gaps exist. Every printed gap is one `missing_slots` item on the file that owns the section — the `custom/<page>.json` file, or the `templates/<type>.json` file whose `pages` lists the page — naming `page`, `section` and `slot` verbatim as `page <page> section <section> slot <slot>: <code>`; each gap is its own item. A `check` exit 1 that prints no gap list is a blocked input: HALT `VALIDATION_BLOCKED: anti-ai-design-smell: <stderr>`.

Unmappable findings (`kind: unmappable`, fail verdict, no repairs file):

- Path-safety findings: any `media_path` — including a `by_page` member `media_path` — or `mediaSource.manifest_path` matching the contracts' unsafe patterns (`../`, external URLs, `data:`, `javascript:`, control characters, roots outside `/.spec/` or `public/`).
- Shape findings: a composition file that does not parse, a section declaring two content authorities, a missing `component`, a non-sequential `order`, or a `by_page` key that is not a member of the template's `pages[]`.
- A mappable checklist finding whose file derives no batch unit (manifest absent or carrying no matching unit, or no resolvable `spec_path`): record it unmappable.

## Unit Derivation

Each composition file is one batch unit. `unit_id` is the file stem: the page slug for `custom/<slug>.json`, the lowercase template type for `templates/<type>.json`. Match the unit on `manifest.yaml` `units[].unit_id` (or the stem of the unit's `path`), preferring the unit whose `path` equals the file's `compositions_dir`-relative path when both match.

A mapped `missing_slots` finding carries the design-compose-batch repair reads: `unit_id`, `kind`, `items`, `unit_type` and `path` from the manifest unit (with `path` relative to `compositions_dir`), plus `content_files`, `component_map_path`, `tokens_path`, and `wireframe_path` copied verbatim from the manifest unit (null `wireframe_path` is preserved as null), plus `photo_map_path` / `photo_notes_path` / `source_paths` which the audit derives itself (pool map exists → path else `null`; README exists → path else `null`; `source_paths` = the existing photo paths) — batch-lane repair joins only `schema_facts`/`source_paths` for `missing_slots` findings, so the photo keys must ride the finding. `spec_path` resolves first to the writer unit spec `<unit_specs_path>/<unit_id>.yaml` when `unit_specs_path` is declared and the file exists, else to the unit's non-null `wireframe_path`; a unit with neither is unmappable.

## Process

### Step 0: Resolve Assignments

Run the startup contract, mint the run directory, and resolve the inputs table. The composition files are the audit targets; the manifest supplies the repair unit fields. Then resolve every declared image slot through the shared stage:

```bash
bun .claude/skills/_shared/scripts/image-slot-assignment.ts assign --compositions <compositions_dir>
```

Append `--writer-manifest <writer_manifest_path>` and `--secondary <secondary_path>` only when the input resolves. On success, `assign` writes the manifest to `assignment_manifest_path`, prints `{manifest_path, assigned, gaps}`, and exits 0 even when gaps exist. Any other `assign` exit 1 halts `VALIDATION_BLOCKED: anti-ai-design-smell: <stderr>` with that error output: it covers a membership failure (`UNASSIGNED_PAGE` and the other resolver errors), a missing `--writer-manifest`/`--secondary` input while a template composition exists, and unreadable input. Missing reviewed CUSTOM fill bytes exit 1 with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<source_path>` on stderr; HALT with that named failure, preserving page, section, slot and source path. After a successful assignment, `check` (the checklist's Image slots row) reads the written manifest.

### Step 1: Run the Checklist

Read each composition JSON and apply the checklist table. Collect every finding with its unit derivation; unmappable findings carry `kind: unmappable` with `unit_id` and `path` filled from the file stem and relative path.

### Step 2: Verdict and Findings Record

- No findings: verdict `pass`.
- Any finding (mappable or unmappable): verdict `fail`.

At either verdict write `<run_dir>/findings.json`:

```json
{
  "gate_handoff_id": "<handoff.id of this gate run>",
  "blueprint": "<handoff.blueprint>",
  "route": "<handoff.phase>",
  "output_dir": "/<repo-absolute compositions_dir>",
  "units_per_batch": 8,
  "verdict": "pass | fail",
  "findings": []
}
```

On `pass` `findings` is `[]`; on `fail` it lists every finding in file order. Then run the adapter:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts emit <run_dir>/findings.json <run_dir>/repairs.json
```

Exit 0 prints `WRITTEN <path> <unit-count>` and writes the repairs envelope (`repairs: []` on pass). Exit 1 prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` or a `gate-repairs:` schema error: the FAIL verdict stands, no `repairs.json` is written, and the emit error is recorded in the log. Exit 2 is usage. A `halt` verdict never reaches this step: HALT paths write neither file and leave any prior `repairs.json` untouched.

### Step 3: Verdict and Log

- `VALIDATION_OK: anti-ai-design-smell` when the checklist found nothing (emit wrote `repairs: []`).
- `VALIDATION_FAIL: anti-ai-design-smell` when any finding exists, including when emit exits 1 on an unmappable finding. A completed audit with findings is a fail verdict, not a HALT: the log records done execution status and complete coverage beside the findings and repairs paths, and the repairs lane runs against the emitted `repairs.json`.

Write the execution log at `handoff.outputs.log_path` with frontmatter facts per `/.claude/skills/_shared/log-facts-contract.md`; the body records a `Run directory: <path>` line, the per-file checklist results, and the paths of `findings.json` and `repairs.json`.

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
Run directory: [run_dir]
```

## HALT Conditions

- `HALT: SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<source_path>`
- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: <reason>`
- `VALIDATION_FAIL: anti-ai-design-smell`
- `VALIDATION_OK: anti-ai-design-smell`
