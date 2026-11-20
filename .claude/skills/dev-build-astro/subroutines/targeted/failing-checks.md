---
name: failing-checks
parent_skill: dev-build-astro
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  - key: path
    type: path
    description: Target path under validation.
  - key: spec_path
    type: path
    description: Spec file path for the targeted check.
  optional:
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config)
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components.
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'require' halts; 'skip' (default) allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by image variant selection in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: component_library_path
      type: path
      description: Path to component library from design-create-components
    - key: composition_maps_path
      type: path
      description: Path to composition maps from design-create-compositions
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
    - key: analytics_config_path
      type: path
      description: Path to analytics-config.yaml from arch-create-analytics-config
---

# Targeted Repair: Failing Checks

A repair unit whose `repair.kind` is `failing_checks`. `repair.items` lists the checks the assembled page fails; `path` is the existing page file; `spec_path` is the unit spec; `output_path` is where the corrected page goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the rules each flagged check cites.
2. Fix only the checks named in `repair.items`, editing the flagged locations so they satisfy the contract.
3. Change nothing else: no rewrites of unflagged markup, no reflow, no manifest updates.
   When a flagged finding's cause sits outside the unit's page file (a shared component, util or layout under `src/`, approved data or extraction output, or the checker), change nothing for that finding and report the unit `failed`, naming which of those three categories applies, the file, the missing behavior, and the line when the supplied evidence shows it (otherwise the import, or the supplied finding or data citation). A route- or unit-specific branch, prop override or layout swap is not a repair.
4. Write the result to `output_path`.
