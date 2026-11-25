---
name: targeted/apply-change
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Focused modification to an existing Astro project without running the
  full build pipeline. Reads the handoff objective for change description.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root directory"
    - key: project_name
      type: string
      description: "Project identifier"
  optional:
    - key: repair
      type: object
      description: "Component-check repair {kind, path, identifier, missing_behavior, facts} copied from the component run's repairs.json entry. When present, kind must be owned by this route; prose-only dispatches omit it."
    - key: writer_content_path
      type: path
      description: "Path to the writer deliverables directory. Required when the round targets a derived page-data file; the round edits the writer page, never the derived file"
    - key: composition_maps_path
      type: path
      description: "Path to the composition maps directory. Required when the round targets a derived page-data file; the round edits the composition, never the derived file"
    - key: component_library_path
      type: path
      description: "Path to the design component library directory (contains _component-map.json). Required when the round targets a derived page-data file; composition-driven derivation halts without it"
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
  - key: affected_files
    type: array
    description: "List of modified file paths relative to the project root"
  - key: matched_template_classes
    type: array
    description: "Literal .astro/.svelte class tokens matching the plugin catalogue"
  - key: edit_evidence
    type: array
    description: "One evidence entry per edit: paths, present and absent literals, and source_files naming the input source files (writer pages, composition files) the edits derive from as repo-relative forward-slash paths"
---

# Subroutine: targeted/apply-change

## Purpose

Execute a focused modification within an existing Astro project without running the full build pipeline DAG.

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Use `output_path` as the Astro project root.
- Use `project_name` as the project identifier for logs and reporting.
- When handoff inputs carry `repair`, it is the authoritative finding: `repair.path` (relative to `output_path`) is the file to change, `repair.missing_behavior` plus `repair.facts` scope the edit. Change only that.
- Load the parent `dev-build-astro` libraries and `_principles/principles-dev.md`.
- Preserve component-first architecture, data separation, Svelte-only islands, and the parent project's style.

## Astro Plugin Dependency Signal

If the targeted change adds or modifies a value under `contentArea.proseClasses` in the component map, or introduces a literal class string matching any catalogue prefix in a `.astro` or `.svelte` template, record `plugin_dependency_setup_needed: true` in the execution log Handoff Notes.

When the trigger is literal template classes, record those matched class tokens as `matched_template_classes` so the parent skill can pass them to `phases/plugin-dependency-setup` even when the component map is unchanged.

Do not dispatch a sibling subroutine from this subroutine. The parent skill owns any ordered local plan that runs `targeted/apply-change` followed by `phases/plugin-dependency-setup`, and the parent combines both subroutines' `affected_files`.

## Derived Page-Data Targets

Derived page-data files under `src/data/` are never edited: the derivation rewrites them at the build entry from writer pages and compositions. When the objective targets a change that lives in a derived page-data file, the round instead:

1. Requires `writer_content_path` and `composition_maps_path` in the handoff inputs; halt `MISSING_INPUT` naming the missing one when absent.
2. Edits the source - the writer page for copy, the composition for structure or image slots - never the derived file.
3. Ends through the build entry (`bun .claude/skills/dev-build-astro/scripts/build-entry.ts --project <project-path> --writer-content <writer_content_path> --compositions <composition_maps_path> --component-map <component_library_path>/_component-map.json [--bundle-root <bundle_path>] [--map-path <site_media_map_path>] [--design-system <design_system_path>] [--meta-mapping <meta_mapping_path>] [--page-plan <page_plan_path>]`), which republishes media, rederives the page data, compiles the CSP policy and runs the build. A derivation failure fails the round; never edit the derived file to compensate.
4. Lists the rewritten derived files in `affected_files` and `touched_files`, and names the edited source paths in `source_files` of each `edit_evidence` entry as repo-relative forward-slash paths.

For a derived-target build, use the same bound bundle, map destination, and design system as the site's media map and publish phases, and pass `--meta-mapping` when `meta_mapping_path` is bound. Leave a flag out only when its producer input was unbound.

## Constraints

- Do not run the full pipeline DAG. The build entry of a derived page-data round runs publish, derivation, CSP compile and build only; it is not the pipeline DAG.
- Do not require `mockup_path` or `design_system_path`.
- Do not run `phases/mockup-analysis`.
- Do not run `phases/content-extraction`.
- Do not require mockup-analysis or content-extraction outputs unless the handoff already provides them and the requested change genuinely needs them.

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.
