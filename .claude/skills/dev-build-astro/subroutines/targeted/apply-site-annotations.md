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
      description: "Existing Astro project root in a direct handoff. For a batch unit, work.items[].output_path names the emitted round manifest and the project root comes from the unit's project_path relative to handoff inputs.output_path."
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
    - key: meta_mapping_path
      type: path
      description: "SEO plan meta-mapping.md bound by the site's blueprint; forwarded as --meta-mapping"
    - key: page_plan_path
      type: path
      description: "Stamped page-plan.yaml bound by the site's blueprint; forwarded as --page-plan verbatim when bound. The marker-rooted /.spec/... form is not a native OS path and is never pre-resolved: extract-template-family.ts resolves it against the repository root at the plan read"
outputs:
  - key: applied_annotations_path
    type: path
    description: "Producer-owned applied-annotations-v1 manifest."
  - key: affected_files
    type: array
    description: "Exact modified paths relative to the Astro project root for review_deploy."
  - key: edit_evidence
    type: array
    description: "One evidence entry per applied annotation: paths, present and absent literals, and source_files naming the input source files (writer pages, composition files) the edits derive from as repo-relative forward-slash paths."
---

# Subroutine: targeted/apply-site-annotations

## Purpose

Turn one built-site Lens snapshot into bounded Astro source changes and round-scoped closure proof. This leaf owns the Astro project as `base_file`/`page_scope` authority and never edits served output or injects Lens scripts.

## Process

### Step 1: Normalize Once

For a batch unit, resolve `annotations_path` and `project_path` against the handoff's `inputs.output_path` directory. The resolved `project_path` is the Astro project root. Read `annotations_path` once, require an object with an `annotations` array, and normalize that in-memory snapshot once for the whole run. Select the annotations with `status: open`; in batch mode, those of them listed in `repair.items`. Do not re-pull Lens and do not re-read a mutable `.latest` artifact. For every selected open annotation, compute the shared canonical fingerprint with `shared/annotation-fingerprint/index.ts` over `{comment, targetType, target}`. The normalized record names each annotation's `id`, page URL, `targetType`, `comment`, and client images from `target.replacement_images` / `target.replacement_image` (hosted URLs, in source order). A comment with client images is applied with those images: copy each image into the Astro project's media files and reference it from there, never link it from the hosted URL. Where each image goes is the model's choice; record it with its reason in the round's existing record (the Step 5 manifest entry for that annotation).

### Step 2: Map Route And Source Owner

Map each annotation to one rendered route and the smallest file that owns the value. Read the relevant route and data files under the Astro project root. For a value rendered from derived page data, use `writer_content_path/manifest.yaml` and the route's composition under `composition_maps_path` to locate and read the owning writer page or composition before editing. Derived data is a build output. Edit its owner and let the build entry rewrite the data. Ambiguous ownership is `needs_operator`. Never guess across routes or edit `dist/`.

In the durable round, `page_scope` names the route and `base_file` is its project-relative evidence file. Use the rewritten page-data file for a derived edit and the edited project source for other edits. `touched_files` and `affected_files` list changed project-relative files, including the rewritten page data. Record writer and composition paths in `edit_evidence.source_files`.

### Step 3: Apply And Classify

Before each edit lands, capture the pre-edit literal the edit will replace. It cannot be reconstructed afterward, and a round with an empty or missing `absent` array is refused at parse.

Apply bounded source edits while preserving component-first architecture and data separation. Record exactly one established disposition per open annotation: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, or `already_applied`. Only the first two authorize Lens closure. Keep `affected_files` as the sorted unique union of project files changed by this round.

An applied annotation for which no literal anchor is derivable — nothing the round can assert as introduced, nothing it can assert as replaced — is not resolvable. Its disposition is `needs_operator`. Such an edit stops auto-resolving; that is intended, not a regression.

### Step 4: Verify Before Proof

For a derived edit, run `bun .claude/skills/dev-build-astro/scripts/build-entry.ts --project <project-root> --writer-content <writer_content_path> --compositions <composition_maps_path> --component-map <component_library_path>/_component-map.json [--bundle-root <bundle_path>] [--map-path <site_media_map_path>] [--design-system <design_system_path>] [--meta-mapping <meta_mapping_path>] [--page-plan <page_plan_path>]`. Use the site's bound media producer inputs and omit an optional flag only when its input was unbound. For a round with other targets only, run the project's declared Astro production build. Then run the focused regression gates implicated by `affected_files`. Confirm source and `dist` contain no Lens widget injection. Any build or regression failure halts without appending proof.

Do not record a prose confirmation that the built routes contain the intended change: an unenforceable confirmation is exactly the failure this contract removes. `edit_evidence` in Step 5 is its machine-checked residue — the runner refuses the closure unless the named literals are actually present in, and the replaced literals actually gone from, the named files.

### Step 5: Atomic Manifest Append Last

Only after Step 4 succeeds, atomically append one round to the `applied-annotations-v1` manifest, creating it when absent. In a batch use the emitted unit's `output_path`. The round carries `base_file`, `page_scope`, and `touched_files`; each entry carries the annotation id, shared fingerprint, disposition, and — for `applied_design` and `applied_content` — `edit_evidence`:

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

`edit_evidence.paths` lists the project-relative files that carry the change. For derived edits, list the rewritten page-data files. For direct project edits, list the changed source files. Each path must appear in both `touched_files` and `affected_files`. Never list `dist/` paths. `source_files` lists edited writer pages or compositions as repo-relative forward-slash paths without a leading slash, parent traversal or backslashes. Use `source_files: []` when the change only edits project sources. Write the literals in the raw form they take in the source you edited. The checker matches every literal against both the raw and the entity-decoded views of the listed files. When `source_files` is non-empty, each `present` literal must also occur in at least one of those files. For `applied_content`, one member of `present` must equal `applied_text` verbatim, and `absent` must be non-empty for both applied dispositions.

No `absent` literal may be a substring of any `present` literal of the same entry, and no member of `paths`, `present`, or `absent` may be empty or whitespace-only. Both are refused at parse. The substring rule matters when the replacement extends the replaced text — `Ship faster` becoming `Ship faster and further` — because the bare replaced text survives inside the correct edit and would refuse it on every re-run. Widen the `absent` literal with enough surrounding source that it cannot survive the edit, or route the entry to `needs_operator` under the no-derivable-anchor rule in Step 3.

Write via temp file plus rename. Report that path as `applied_annotations_path` and the exact sorted project-relative `affected_files` for `review_deploy`. Never stage, commit, push, or resolve Lens here; those operations belong to the deploy and connector skills.

### Scripted rounds

A script may produce the round when the producer appends it atomically via temp file plus rename. The script captures every `absent` literal before mutation, the build gate passes before append, and any build or regression failure halts without appending proof. Use the same project-relative evidence and repo-relative source paths defined in Step 5.

Verifier semantics: each `present` literal must occur in at least one listed path, each `absent` literal in none. List every changed project file that carries that change so the verifier checks for remaining copies of the replaced literal.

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
    "absent": ["Founded in 2012"],
    "source_files": []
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
    "absent": ["src=\"/media/photos/hero-v1.jpg\""],
    "source_files": []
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
