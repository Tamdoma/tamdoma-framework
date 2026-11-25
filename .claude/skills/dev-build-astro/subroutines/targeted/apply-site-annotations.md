---
name: targeted/apply-site-annotations
parent_skill: dev-build-astro
version: "1.0.0"
description: Apply a built-site Lens annotation snapshot and produce closure proof after verification.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Existing Astro project root. Under batch dispatch output_path is the output_dir-relative round artifact (site-review/_applied-annotations.json) and the project root comes from the unit's project_path key; both resolve against the handoff's inputs.output_path directory."
    - key: project_name
      type: string
      description: "Project identifier."
    - key: annotations_path
      type: path
      description: "Durable byte-identical Lens annotation snapshot. Under batch dispatch this is output_dir-relative, per the envelope contract."
  optional:
    - key: writer_content_path
      type: path
      description: "Path to the writer deliverables directory. Required when the round targets a derived page-data file; the round edits the writer page, never the derived file."
    - key: composition_maps_path
      type: path
      description: "Path to the composition maps directory. Required when the round targets a derived page-data file; the round edits the composition, never the derived file."
    - key: component_library_path
      type: path
      description: "Path to the design component library directory (contains _component-map.json). Required when the round targets a derived page-data file; composition-driven derivation halts without it."
    - key: bundle_path
      type: path
      description: "Reviewed mockup bundle root used by the site's media producer, when bound"
    - key: site_media_map_path
      type: path
      description: "Media map destination used by the site's media producer, when bound"
    - key: design_system_path
      type: path
      description: "Design system used by the site's media producer, when bound"
outputs:
  - key: applied_annotations_path
    type: path
    description: "Producer-owned applied-annotations-v1 manifest."
  - key: affected_files
    type: array
    description: "Exact modified paths relative to output_path for review_deploy."
  - key: edit_evidence
    type: array
    description: "One evidence entry per applied annotation: paths, present and absent literals, and source_files naming the input source files (writer pages, composition files) the edits derive from as repo-relative forward-slash paths."
---

# Subroutine: targeted/apply-site-annotations

## Purpose

Turn one built-site Lens snapshot into bounded Astro source changes and round-scoped closure proof. This leaf owns the Astro project as `base_file`/`page_scope` authority and never edits served output or injects Lens scripts.

## Process

### Step 1: Normalize Once

Read `annotations_path` once, require an object with an `annotations` array, and normalize that in-memory snapshot once for the whole run. Do not re-pull Lens and do not re-read a mutable `.latest` artifact. For every annotation, compute the shared canonical fingerprint with `shared/annotation-fingerprint/index.ts` over `{comment, targetType, target}`.

### Step 2: Map Route And Source Owner

Map each annotation target to one rendered route and the smallest authoritative source owner under `output_path`: route data, Astro component/page, or Svelte island. `base_file`, `page_scope`, and `touched_files` are round-scoped fields, not per-entry ones: the round records one route as `page_scope`, one project-relative owner as `base_file`, and every changed project-relative file of the round in `touched_files`. Ambiguous ownership is `needs_operator`; never guess across routes or edit `dist/`. Derived page-data files under `src/data/` are never owners: the derivation rewrites them at the build entry from writer pages and compositions, so an annotation whose change lives in a derived file requires `writer_content_path` and `composition_maps_path`, edits the writer page or composition, and the round verifies through `bun .claude/skills/dev-build-astro/scripts/build-entry.ts --project <output_path> --writer-content <writer_content_path> --compositions <composition_maps_path> --component-map <component_library_path>/_component-map.json [--bundle-root <bundle_path>] [--map-path <site_media_map_path>] [--design-system <design_system_path>]`. The rewritten derived files join `affected_files` and `touched_files`. Under batch dispatch `--project` takes the unit's `project_path` resolved against the handoff's `inputs.output_path` directory, since the lane overwrites the unit's `output_path` with the round artifact.

For a derived-target build, use the same bound bundle, map destination, and design system as the site's media map and publish phases. Leave a flag out only when its producer input was unbound.

### Step 3: Apply And Classify

Before each edit lands, capture the pre-edit literal the edit will replace. It cannot be reconstructed afterward, and a round with an empty or missing `absent` array is refused at parse.

Apply bounded source edits while preserving component-first architecture and data separation. Record exactly one established disposition per annotation: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, or `already_applied`. Only the first two authorize Lens closure. Keep `affected_files` as the sorted unique union of files actually modified by this round.

An applied annotation for which no literal anchor is derivable — nothing the round can assert as introduced, nothing it can assert as replaced — is not resolvable. Its disposition is `needs_operator`. Such an edit stops auto-resolving; that is intended, not a regression.

### Step 4: Verify Before Proof

Run the project's declared Astro production build and the focused regression gates implicated by `affected_files`. Confirm source and `dist` contain no Lens widget injection. Any build or regression failure halts without appending proof.

Do not record a prose confirmation that the built routes contain the intended change: an unenforceable confirmation is exactly the failure this contract removes. `edit_evidence` in Step 5 is its machine-checked residue — the runner refuses the closure unless the named literals are actually present in, and the replaced literals actually gone from, the named files.

### Step 5: Atomic Manifest Append Last

Only after Step 4 succeeds, atomically append one round to the existing `applied-annotations-v1` manifest (or create it when absent) beside the site's durable review artifacts. The round carries `base_file`, `page_scope`, and `touched_files`; each entry carries the annotation id, shared fingerprint, disposition, and — for `applied_design` and `applied_content` — `edit_evidence`:

```json
{
  "id": "[annotation id]",
  "fingerprint": "[sha256 hex per the shared recipe]",
  "disposition": "applied_content",
  "applied_text": "[required for applied_content: the accepted replacement string]",
  "edit_evidence": {
    "paths": ["src/pages/index.astro"],
    "present": ["[the literal the edit introduced, in raw source form]"],
    "absent": ["[the literal the edit replaced, captured in Step 3]"],
    "source_files": ["[writer page or composition the edit derives from, or empty]"]
  }
}
```

`edit_evidence.paths` name Astro source owners only, never `dist/`, and every one must be a member of this round's `touched_files`. Every entry also carries `source_files`: the input source files (writer pages, composition files) the entry's edits derive from, as repo-relative forward-slash paths without a leading slash, parent traversal or backslashes. An entry whose edit touched no input source file — a pure `.astro`/`.svelte` source change — carries `source_files: []`; an entry that edited a writer page or composition names those files, and the handoff validator refuses every other shape. Write the literals in the raw form they take in the source you edited; never escape them per surface. The checker matches every literal against both the raw and the entity-decoded view of every listed file. When `source_files` is non-empty the writer or composition files form their own root: each `present` literal must also occur in at least one of them, so a direct edit of the derivation-owned file — reverted silently by the next derivation — cannot close as if it were a source edit. For `applied_content`, one member of `present` must equal `applied_text` verbatim, and `absent` must be non-empty for both applied dispositions; both are refused at parse rather than trusted.

No `absent` literal may be a substring of any `present` literal of the same entry, and no member of `paths`, `present`, or `absent` may be empty or whitespace-only. Both are refused at parse. The substring rule matters when the replacement extends the replaced text — `Ship faster` becoming `Ship faster and further` — because the bare replaced text survives inside the correct edit and would refuse it on every re-run. Widen the `absent` literal with enough surrounding source that it cannot survive the edit, or route the entry to `needs_operator` under the no-derivable-anchor rule in Step 3.

Write via temp file plus rename. Report that path as `applied_annotations_path` and the exact sorted project-relative `affected_files` for `review_deploy`. Never stage, commit, push, or resolve Lens here; those operations belong to the deploy and connector skills.

### Scripted rounds

A script may produce the round when the producer appends it atomically via temp file plus rename. The script captures every `absent` literal before mutation, the build gate passes before append, and any build or regression failure halts without appending proof. `touched_files` stays bounded to the Astro root: every member of `edit_evidence.paths` is a project-relative source owner under `output_path`. Files outside the Astro root — served output, durable review artifacts, connector state — are outside the round and are never listed in `paths`.

Verifier semantics: each `present` literal must occur in at least one listed path, each `absent` literal in none. The consequence is that `paths` enumerates every source file the script rewrote for that literal, not a sample: omitting a rewritten owner lets a surviving `absent` literal pass uncaught or strands a `present` literal with no witness, and listing an untouched file breaks the `touched_files` membership rule above.

A scripted global content correction across three owners:

```json
{
  "id": "[annotation id]",
  "fingerprint": "[sha256 hex per the shared recipe]",
  "disposition": "applied_content",
  "applied_text": "Founded in 2009",
  "edit_evidence": {
    "paths": ["src/components/Footer.astro", "src/pages/about.astro", "src/data/site.ts"],
    "present": ["Founded in 2009"],
    "absent": ["Founded in 2012"]
  }
}
```

A scripted image replacement on its owning file:

```json
{
  "id": "[annotation id]",
  "fingerprint": "[sha256 hex per the shared recipe]",
  "disposition": "applied_design",
  "edit_evidence": {
    "paths": ["src/components/Hero.astro"],
    "present": ["src=\"/media/photos/hero-v2.jpg\""],
    "absent": ["src=\"/media/photos/hero-v1.jpg\""]
  }
}
```

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
