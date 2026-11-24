---
name: prep/derive-page-data
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Derives every resolved page set's data files by running
  extract-template-family.ts once per set (template families, custom
  pages, secondary units, status units). Last step of the website
  data-extraction-prep route; skips entirely when offer_slug is bound.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root; derived files write to src/data/<family>/<unit>.json under it"
    - key: writer_content_path
      type: path
      description: "Path to writer deliverables folder; manifest.yaml inside it is the writer census"
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (custom/, templates/, _secondary-units.txt)"
  optional:
    - key: component_map
      type: path
      description: "Path to _component-map.json; passed as --component-map on family and custom derivations"
    - key: meta_mapping_path
      type: path
      description: "Path to seo-planning meta-mapping.md. When bound, shared-data-prepass wrote src/data/shared/meta-lookup.json; required for status units"
outputs_written:
  - path: "[output_path]/src/data/"
    description: "Derived page data tree the writing phase's close commits"
outputs:
  - key: data_directory
    type: path
    description: "<output_path>/src/data/ populated with one derived JSON file per resolved page unit"
---

# Derive Page Data

## Purpose

Writes every resolved website page's data file by invoking
`.claude/skills/dev-build-astro/scripts/extract-template-family.ts` per
resolved unit set: once per template family, once per custom page, once
for the secondary set, once for the status set. Runs last on the
`data-extraction-prep` route so the prep phase leaves a fully derived
`src/data/` tree and the extraction phase's manifest can carry
`units: []` with `output_dir: /[output_path]`.

**Skip rule:** when `offer_slug` is bound, do nothing and return — the
offer lane keeps its batch-extraction flow.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root; the script's `--out` |
| `writer_content_path` | path | Yes | Writer deliverables folder; `--writer-manifest` names `<writer_content_path>/manifest.yaml`, `--writer` names the folder |
| `composition_maps_path` | path | Yes | Composition maps dir; `custom/` and `templates/` JSON plus `_secondary-units.txt` |
| `component_map` | path | No | Path to _component-map.json for `--component-map` |
| `meta_mapping_path` | path | No | Binds the meta lookup: pass `--meta-lookup <output_path>/src/data/shared/meta-lookup.json` when that file exists; `--kind status` requires it |

## Process

### Step 1: Resolve Membership

Run `family-membership.ts check` exactly as
`prep/compute-content-batch-assignments` Step 1 does:

```
bun .claude/skills/_shared/scripts/family-membership.ts check \
  --compositions <composition_maps_path> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --secondary <composition_maps_path>/_secondary-units.txt
```

Exit 1: halt and report the named errors to their producers — the
derivation does not proceed on a partial assignment. Exit 0: parse
`{families, custom, secondary, status}` and derive each set below.

### Step 2: Derive the Resolved Sets

For every set the resolver returned, stage a members file —
`/.spec/workspaces/[workspace]/context/development/[project]/_derive-members-<key>.json`,
a JSON array of unit_id strings — and invoke the script. Write mode
emits `<output_path>/src/data/<family>/<unit_id>.json` per member;
misfits print `PAGE_DATA_MISFIT` lines and exit non-zero (halt and
report). `--family` names the `src/data/` subfolder every mode writes
under.

**Template families** — one invocation per family key with its member list:

```
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts \
  --family <key> \
  --composition <composition_maps_path>/templates/<key>.json \
  --members <members JSON file: the family's member unit_ids> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --writer <writer_content_path> \
  --site-media-map <output_path>/public/site-media-map.json \
  --component-map <component_map> \
  --assignment-manifest <composition_maps_path>/assignment-manifest.json \
  --meta-lookup <output_path>/src/data/shared/meta-lookup.json \
  --out <output_path>
```

Use the composition root's assignment manifest for both families and
custom pages. Omit `--assignment-manifest` or `--meta-lookup` when its file
is absent. `--site-media-map` and `--component-map` are required on
composition runs, so an absent map halts naming it.

**Custom pages** — one invocation per slug, `--family pages` so output
lands in `src/data/pages/`:

```
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts \
  --family pages \
  --composition <composition_maps_path>/custom/<slug>.json \
  --members <members JSON file: [slug]> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --writer <writer_content_path> \
  --site-media-map <output_path>/public/site-media-map.json \
  --component-map <component_map> \
  --assignment-manifest <composition_maps_path>/assignment-manifest.json \
  --meta-lookup <output_path>/src/data/shared/meta-lookup.json \
  --out <output_path>
```

**Secondary units** — one invocation for the whole set;
`--kind secondary` replaces `--composition` and the map flags:

```
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts \
  --kind secondary \
  --family pages \
  --members <members JSON file: the secondary unit_ids> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --writer <writer_content_path> \
  --meta-lookup <output_path>/src/data/shared/meta-lookup.json \
  --out <output_path>
```

**Status units** — one invocation for the resolver's `status` bucket;
`--kind status` requires `--meta-lookup`, so
`<output_path>/src/data/shared/meta-lookup.json` must exist
(`meta_mapping_path` bound and the prepass run). Halt naming the
missing file when status units exist and it does not:

```
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts \
  --kind status \
  --family pages \
  --members <members JSON file: the status unit_ids> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --writer <writer_content_path> \
  --meta-lookup <output_path>/src/data/shared/meta-lookup.json \
  --out <output_path>
```

A set the resolver returned empty (no custom pages, no secondary units,
no status units) gets no invocation.

### Step 3: Return Summary

```
PAGE DATA DERIVED
=================
Families: <key=count, ...>
Custom: <count>
Secondary: <count>
Status: <count>
```

## Validation Checklist

- [ ] No invocation ran when `offer_slug` is bound
- [ ] Membership resolved through `family-membership.ts check`; its exit-1 errors halted before any derivation
- [ ] One `--composition templates/<key>.json` run per family with that family's members
- [ ] One `--composition custom/<slug>.json` run per custom unit (`--family pages`)
- [ ] `--kind secondary` run once over the secondary set (`--family pages`)
- [ ] `--kind status` run once over the status set with `--meta-lookup`
- [ ] Derived files landed at `<output_path>/src/data/<family>/<unit_id>.json`
- [ ] `PAGE_DATA_MISFIT`/exit-1 output halted the run naming the member
