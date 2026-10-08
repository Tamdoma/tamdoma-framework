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
outputs:
  - key: affected_files
    type: array
    description: "List of modified file paths relative to the project root"
  - key: matched_template_classes
    type: array
    description: "Literal .astro/.svelte class tokens matching the plugin catalogue"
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

## Constraints

- Do not run the full pipeline DAG.
- Do not require `mockup_path`, `design_system_path`, or `writer_content_path`.
- Do not run `phases/mockup-analysis`.
- Do not run `phases/content-extraction`.
- Do not require mockup-analysis or content-extraction outputs unless the handoff already provides them and the requested change genuinely needs them.

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.
