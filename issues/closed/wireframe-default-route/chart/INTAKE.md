# Intake: wireframe-default-route

## Scope
Destination: a default-route wireframing handoff validates without pre-existing files the same run produces. Standalone issue, one leaf.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#5
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#5
# arch-create-wireframe default-route handoff is blocked: finalize inputs have no in-phase producer

Source: Tamdoma/tamdoma-framework#5
URL: https://github.com/Tamdoma/tamdoma-framework/issues/5

Unverified intake.

## Observation
Dispatching arch-create-wireframe for blueprint phase `wireframing` (default route) is blocked by pretool-skill `handoff-schema-invalid`: "Missing required input: manifest_path / section_research_path / ia_sections_path" and "not listed in verified_inputs". Supplying their future paths then fails "references non-existent file".

The default route ends with finalize/wireframe-merge and finalize/section-traceability, which require manifest.yaml, _section-research.yaml and ia-sections.yaml. extraction/ia-deliverable and research/page-section-intelligence write two of these but declare no outputs_written. manifest.yaml is written only by prep/compute-template-batches, which is not on the default route. ia-sections.yaml and manifest.yaml live under context/architecture/<project>/unit-specs/, outside deliverable_dir, so declaring them in outputs_written fails output-parity-mismatch (validate-handoff-schema.ts:297-309).

## Location
Consumer project north-fork-radiance at d500d823, local-business-website phase `wireframing`, `.claude/skills/arch-create-wireframe/SKILL.md` routes.default, `.claude/hooks/validation/validate-handoff-schema.ts`.

## Reproduction
Write a blueprint-mode handoff for arch-create-wireframe (phase wireframing) with ia_path, navigation_path, business_type and output_path, then invoke the Skill tool. Blocked on every attempt.

## Expected behavior
A default-route wireframing handoff validates without pre-existing files that the same run produces.

## Urgency
Blocks the wireframing phase, and every later website blueprint phase depends on it. Workaround: local patch on consumer branch wireframe-default-route-producers (not upstream).

## Agent findings
Inspected at HEAD d6e72a030. `arch-create-wireframe/SKILL.md:140-146` default route runs extraction and research then `finalize/wireframe-merge` and `finalize/section-traceability`, which require manifest_path, section_research_path, ia_sections_path (SKILL.md:186-187). The manifest is written only by `prep/compute-template-batches` (SKILL.md:189; write at `subroutines/prep/compute-template-batches.md:85`), which is not on the default route. `extraction/ia-deliverable.md:130` writes `unit-specs/ia-sections.yaml` outside deliverable_dir; `validate-handoff-schema.ts:297` requires declared outputs inside deliverable_dir. The validator already models ordered in-phase provenance at `:338` and requires concrete input values at `:353`, so a producer added to the route satisfies it. Route table at SKILL.md:186 says traceability precedes merge while routes list merge first at :145 (slot B). Report is from consumer north-fork-radiance @ d500d823; route and parity mechanism match at HEAD.
