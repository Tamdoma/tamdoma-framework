# Brief: underscore-deliverable-names

## What

The workspace deliverable pattern in `.claude/hooks/validation/validate-spec-path.ts` accepts an optional leading underscore in the name segment, exactly the #735 decision's diff (`(_?[a-z0-9-]+)`). Category and shared patterns are unchanged.

## Why

mockups-finalize ended PARTIAL because the spec-path hook refused `_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml` under `deliverables/design/mockups/` (Tamdoma/tamdoma-framework#735).

## Done-criteria

1. Lock #735, "a design-create-mockup finalize run writes its underscore-named notes files under `deliverables/design/mockups/` with no spec-path refusal": the finalize write names recorded from the reported run (`_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`, plus `_variant-review/summary.json`) pass the real validate-spec-path hook under `.spec/workspaces/<ws>/deliverables/design/mockups/` and under `mockups/<project>/`, where today the flat-directory names are refused "Malformed structured deliverables path". Proof: the leaf's own hook test, red first.
2. A `..` segment in such a path stays refused "Path traversal". Proof: the same test.
