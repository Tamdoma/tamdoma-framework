---
name: prep/derive-page-data
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Derives every resolved page set's data files through the shared
  derivation runner derive-page-data.ts (template families, custom
  pages, secondary units, status units), which sweeps removed units'
  derivation-owned files after a fully successful run. Last step of the
  website data-extraction-prep route; skips entirely when offer_slug is
  bound.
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
    - key: meta_mapping_path
      type: path
      description: "Path to seo-planning meta-mapping.md; passed to the derivation runner as --meta-mapping verbatim. Required for status units"
    - key: page_plan_path
      type: path
      description: "Path to the stamped page-plan.yaml; passed to the derivation runner as --page-plan verbatim when bound. The blueprint's marker-rooted /.spec/... form is not a native OS path and is never pre-resolved: extract-template-family.ts resolves it against the repository root at the plan read. Required wherever a composition binds a prop projection, since derivation builds projected props from the plan"
  variants:
    - when:
        blueprint:
          - local-business-website
          - national-brand-website
          - ecommerce-website
          - website/local-business-website
          - website/national-brand-website
          - website/ecommerce-website
      required:
        - key: component_library_path
          type: path
          description: "Path to the design component library directory (contains _component-map.json); the derivation runner's --component-map resolves inside it, and composition runs halt without it"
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

Writes every resolved website page's data file by invoking the shared
derivation runner
`.claude/skills/dev-build-astro/scripts/derive-page-data.ts`. The runner
resolves family membership through `family-membership.ts check`, runs
`extract-template-family.ts` once per resolved unit set — one per template
family, one per custom page, one for the secondary set, one for the
status set — and, after every set exits clean, sweeps stale
derivation-owned files out of `src/data/`. Runs last on the
`data-extraction-prep` route so the prep phase leaves a fully derived
`src/data/` tree and the extraction phase's manifest can carry
`units: []` with `output_dir: /[output_path]`.

The build entry command `scripts/build-entry.ts` invokes the same runner
before every website-lane build, so prep-time and build-time derivation
are one code path and page data never goes stale against the writer
pages.

**Skip rule:** when `offer_slug` is bound, do nothing and return — the
offer lane keeps its batch-extraction flow.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root; the runner's `--project` |
| `writer_content_path` | path | Yes | Writer deliverables folder; the runner's `--writer-content` (its `manifest.yaml` is the writer census) |
| `composition_maps_path` | path | Yes | Composition maps dir; the runner's `--compositions` (`custom/` and `templates/` JSON, `_secondary-units.txt`, `assignment-manifest.json`) |
| `component_library_path` | path | Yes | Path to the component library directory; `_component-map.json` inside it passes as `--component-map`. Composition runs halt naming the absent component map without it |
| `meta_mapping_path` | path | No | Binds the meta mapping: pass `--meta-mapping <meta_mapping_path>` verbatim when the input is bound; status units require it |
| `page_plan_path` | path | No | Binds the page plan: pass `--page-plan <page_plan_path>` verbatim when the input is bound; required wherever a composition binds a prop projection, since derivation builds projected props from the plan |

## Process

### Step 1: Run the Derivation Runner

```
bun .claude/skills/dev-build-astro/scripts/derive-page-data.ts \
  --project <output_path> \
  --writer-content <writer_content_path> \
  --compositions <composition_maps_path> \
  --component-map <component_library_path>/_component-map.json \
  [--meta-mapping <meta_mapping_path>] \
  [--page-plan <page_plan_path>]
```

`--component-map` is not optional in practice: every composition-driven run
(template families and custom pages) halts naming the absent component map
without it, and nothing writes a fallback inside the project. Omit
`--meta-mapping` when the `meta_mapping_path` input is not bound, and omit
`--page-plan` when the `page_plan_path` input is not bound; each passes
independently of the other.

The runner's contract, stated here so the caller knows what it owns:

- Membership resolves through `family-membership.ts check`; its exit-1
  errors fail the runner before any derivation. Halt and report the
  named errors to their producers — the derivation does not proceed on a
  partial assignment.
- One extraction invocation runs per template family with its member
  list, one per custom page, one for the secondary set, one for the
  status set. `extract-template-family.ts`'s own input rules apply: a
  composition run with an absent site media map or component map halts
  naming it; status units with no resolved meta mapping halt naming the
  missing input.
- Any `PAGE_DATA_MISFIT` or non-zero extraction exit fails the runner
  naming the member. A partial derivation never sweeps.
- After every set exits clean, the runner deletes every file under
  `src/data/` carrying top-level `"derived": true` that no unit of this
  run wrote — removed units disappear by their own file. Files under a
  `shared/` segment or beneath an underscore-leading path segment carry
  no sweep exposure, hand-authored and generator-seeded files carry no
  marker, and directories are never deleted.

### Step 2: Return Summary

```
PAGE DATA DERIVED
=================
Runner output: DERIVE_PAGE_DATA sets=..., swept=<count>
```

## Validation Checklist

- [ ] No invocation ran when `offer_slug` is bound
- [ ] The derivation ran through `derive-page-data.ts`, never a hand-written per-set loop
- [ ] A membership exit-1 halted the run before any derivation, reported to the named producers
- [ ] `PAGE_DATA_MISFIT`/non-zero extraction output failed the runner naming the member, and no sweep ran after it
- [ ] Derived files landed at `<output_path>/src/data/<family>/<unit_id>.json` carrying top-level `"derived": true`
- [ ] Files outside derivation ownership (`shared/`, offer receipts, hand-authored data, generator-seeded status data) survived the sweep untouched
