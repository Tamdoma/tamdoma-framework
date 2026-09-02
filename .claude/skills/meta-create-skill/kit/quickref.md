---
version: "1.0.0"
skill: meta-create-skill
bindings:
  - path: libraries/semantic-description-guide.md
  - path: libraries/skill-quickref.md
---

# Create Skill Quick Reference

Default-loaded context for `meta-create-skill`. Use this 80/20 list to create consistent, discoverable skills that match the flat skills architecture.

- Cross-skill directives follow `/.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation` and copy its canonical lane sentence verbatim.

## Output Target

Create a new skill folder at:

`/.claude/skills/[prefix]-[name]/`

 Minimum: `SKILL.md` + `kit/quickref.md` + `scripts/.gitkeep`

## 80/20 Checklist

1. **Choose the prefix:** skill name prefix must match frontmatter `workspace:` (arch->architecture, dev->development, etc.).
2. **Use the right template:** start from `kit/skill-template.md` (single deliverable) or `kit/partitioned-skill-template.md` (unit execution / parallel).
3. **Frontmatter completeness:** name, description, version, model, tools, output-type, workspace.
4. **Input validation (blocking):** first section inside Process must end with HALT if required inputs missing.
5. **No placeholder text:** remove all `[bracketed]` template tokens before finishing.
6. **Scripts folder exists:** always create `scripts/` even if empty (`scripts/.gitkeep`).
7. **References use flat paths:** example paths use `/.claude/skills/[prefix]-[name]/...` (not nested `/.claude/skills/[category]/...`).
8. **Metadata boundary:** If skill produces markdown deliverables, output template must include `<!-- METADATA -->` delimiter before internal metadata sections (per `_shared/subroutines/conventions/deliverable-metadata-boundary.md`).
9. **Focused-change slot:** Artifact-producing `arch-`, `design-`, `dev-`, and `write-` skills include `targeted/apply-change` as a thin wrapper over `_shared/subroutines/targeted/apply-change.md`.

## When to Load Full Libraries

- Load `libraries/semantic-description-guide.md` when writing or revising the YAML `description:` for clear skill discoverability.
- Load `libraries/skill-quickref.md` when sanity-checking section order, size targets, and validation checklist quality.

## Related Skills

- For adding subroutines to existing skills -> `meta-update-skill-subroutines`
