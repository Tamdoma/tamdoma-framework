---
version: "2.0.0"
skill: arch-create-wireframe
purpose: Scope-agnostic wireframing process (local, national, e-commerce)
---

# Wireframing Process

Scope-agnostic wireframe creation process. Works for any template type and any project scope (local, national, e-commerce). This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md.

---

## Step 2: Read IA Deliverable

Extract from the IA deliverable (`architecture.md`):

1. **Template types** — full list (CUSTOM, LOCATION, SERVICE, SOLUTION, PRODUCT, CATEGORY, etc.)
2. **Sections assigned** — which sections are defined for each page/template type, including normalized `section_key` values
3. **Target keywords** — keyword patterns assigned per template or per page
4. **Site scope** — determine whether the project is local, national, or e-commerce

### Extraction Checklist

- [ ] All template types enumerated
- [ ] Section-to-page assignments captured with normalized `section_key` values
- [ ] Keyword patterns noted per template
- [ ] Scope determined (local / national / e-commerce)

### Output

A structured summary of template types, their sections, normalized `section_key` values, and associated keywords. Persist normalized sections to `context/architecture/[project]/unit-specs/ia-sections.yaml` in the shape `templates.<TYPE>.sections[].{name,section_key}`.

---

## Step 2.5: Research Section Intelligence

Run the `research/page-section-intelligence` subroutine to enrich section decisions with three intelligence sources.

### Input (from Step 2 + handoff)

- `business_type` — from handoff
- `template_types` — extracted in Step 2
- `ia_sections` — sections per template type from Step 2
- `business_data_path` — from Step 0.5 Business Data Discovery (if available)
- `industry` / `niche` — from handoff optional inputs (if provided)
- `max_competitors_per_template` — from handoff optional inputs (default: 3)
- `max_total_research_pages` — from handoff optional inputs (default: 15)

### Process

Invoke subroutine: `research/page-section-intelligence`

The subroutine performs:
1. **Competitive page analysis** — WebSearch + browser automation to extract section structure from top-ranking competitor pages
2. **Domain knowledge integration** — Read `/.spec/shared/business/` files for USPs, audience profiles, conversion goals
3. **Expert methodology application** — Covert, NN/g, Krug, Baymard, CXL frameworks
4. **Gap analysis** — Identify consensus sections, IA gaps, domain opportunities, and anti-patterns

### Degraded-Mode Behavior

If external sources fail:
- Proceed with domain knowledge + expert methodology
- `_section-research.yaml` is **always** produced, even in degraded mode
- The `research_status` field (`complete` | `degraded` | `domain_only`) communicates actual coverage

### Output

`_section-research.yaml` written to the wireframe output directory.

### Checklist

- [ ] Research subroutine invoked with all available inputs
- [ ] `_section-research.yaml` produced
- [ ] `research_status` accurately reflects actual coverage
- [ ] Browser research session closed (teardown complete)

---

## Step 3: Identify Wireframes Needed

Create **one wireframe per manifest row (one per emitted stem)**. Reference `kit/contracts.md` for the authoritative template-to-wireframe mapping for the detected scope; `manifest.yaml` is the authoritative stem list once written.

### Process

1. List every template type found in the IA deliverable
2. Look up the corresponding wireframe filename from `kit/contracts.md`
3. If a template type has no mapping, create a reasonable filename and document it in `_wireframe-notes.md`
4. Record each manifest row with `template_type` for IA/research lookup and `wireframe_stem` for public markdown and sidecar paths. A template type the IA splits into several stems produces one manifest row per stem (`unit_id` `<template_type>/<wireframe_stem>` on split rows).

---

## Step 4: Define Section Lists

For each wireframe, define the section list: an ordered sequence of section identifiers (kebab-case IDs). **Consume `_section-research.yaml`** from Step 2.5.

### Research Tier Integration

When `_section-research.yaml` is available:
- **Must-have** (consensus) — Include unless explicitly waived with rationale.
- **Recommended** (IA gap) — Should be added.
- **Opportunity** (domain-driven) — Optional but encouraged.
- **Anti-pattern** — Exclude or justify.

If research ran in degraded mode, apply available tiers and note reduced confidence in `_wireframe-notes.md`.

### Section ID Rules

- **Kebab-case** — lowercase, hyphen-separated (e.g., `hero`, `service-intro`, `faq`)
- **Consistent** — same ID for same concept across template types
- **Match library names** — prefer IDs from the section pattern libraries

### Section Ordering

Use `recommended_order` from research when available (buyer journey alignment). Fall back to IA-specified order when research is degraded.

---

## Step 5: Reference Section Pattern Libraries

Load the appropriate section patterns library based on the project scope.

### Process

1. Load the correct library for the detected scope
2. For each section in each wireframe, check if a matching name exists in the library
3. Use library names as canonical IDs where applicable
4. If a section has no matching library name, create a descriptive kebab-case ID and note it in `_wireframe-notes.md`

---

## Step 6: Write Wireframe Files

Write one wireframe file per manifest row (one per emitted stem) using `kit/wireframe-template.md`. For each manifest row, use `template_type` for the markdown frontmatter and upstream lookups, and use `wireframe_stem` for `output_path/wireframes/<wireframe_stem>.md` plus `output_path/_section-source-map/<wireframe_stem>.yaml`.

### Format

```markdown
---
created: [date]
skill: arch-create-wireframe
project: [project]
template-type: [TYPE]
status: draft
---

# [Page Type] Wireframe

## Sections

1. hero
2. service-intro
3. process-steps
4. benefits
5. testimonials
6. faq
7. cta-banner

## Notes

- [Section order rationale]
- [Research-based decisions]
```

### Naming Conventions

- Use consistent section IDs across all wireframes in a project
- Section IDs should be descriptive and specific (e.g., `service-benefits` not `content-area`)

### File Output Location

Write wireframes to the deliverable directory specified in the handoff:
- Default: `/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/`

---

## Step 7: Run Section Traceability Gate

Run the cross-reference traceability gate (`finalize/section-traceability`). On HALT, the run aborts before any further finalize writes.

### Gate Inputs

- Completed template manifest
- `output_path/wireframes/<wireframe_stem>.md`
- `output_path/_section-source-map/<wireframe_stem>.yaml`
- `_section-research.yaml`
- `ia_sections_path` (`context/architecture/[project]/unit-specs/ia-sections.yaml`): normalized IA extraction sections with `section_key` values

### Gate Outcome

- PASS: continue to `_wireframe-notes.md`
- `HALT: SOURCE_MAP_MISSING`
- `HALT: UNBACKED_SECTION`
- `HALT: INVALID_SOURCE_TIER`
- `HALT: UNADDRESSED_CONSENSUS_SECTION`

---

## Step 8: Create Wireframe Notes

Write `_wireframe-notes.md` in the same output directory.

### Required Content

1. **Research Evidence** — What intelligence informed section decisions
2. **Section Selection Decisions** — Why certain sections were included/excluded
3. **Deviations** — Sections that deviate from research recommendations
4. **Cross-Template Consistency** — How section naming was kept consistent
5. **Omission Waivers** — Validated consensus omission waivers promoted from `_section-source-map/<wireframe_stem>.yaml`

### Format

```markdown
# Wireframe Notes

## Research Evidence

Research status: [complete | degraded | domain_only]
Competitors analyzed: [N URLs across M template types]

### Gap Analysis Summary
- Consensus sections: [list]
- IA gaps identified: [list]
- Domain opportunities applied: [list]
- Anti-patterns avoided: [list]

## Section Selection Decisions

- [template-type] > [section-id]: [why included/excluded]
- ...

## Deviations from Research

- [template-type] > [section-id]: [deviation and rationale]
- ...

## Cross-Template Consistency

- Shared section IDs: [list of IDs used across multiple templates]
- Template-specific sections: [list of IDs unique to one template]

## Omission Waivers

- [template_type] > [section_id]: [reason]
- ...
```

---

## Step 9: Validate Against Checklist

### Structure Validation

- [ ] Each wireframe uses section-list format (ordered list of kebab-case IDs)
- [ ] Section list exists and is numbered in every wireframe
- [ ] No Required/Optional element lists in wireframes
- [ ] No character/word count limits specified anywhere
- [ ] No paragraph count mandates specified anywhere

### Content Validation

- [ ] One wireframe exists for each non-homepage template type in the IA
- [ ] All wireframes use consistent section IDs
- [ ] Section IDs are valid kebab-case
- [ ] No placeholder text remains (all `[brackets]` resolved)

### Scope-Specific Validation

#### Local

- [ ] Homepage excluded — no wireframe
- [ ] Location template includes location-relevant sections (e.g., `location-details`, `hours-table`)
- [ ] Service template includes service-relevant sections (e.g., `service-intro`, `cta-banner`)

#### National

- [ ] Homepage excluded — no wireframe
- [ ] Solution template includes capability/benefit sections
- [ ] Resource templates include content body sections

#### E-commerce

- [ ] Homepage excluded — no wireframe
- [ ] Product template includes product-relevant sections (e.g., `product-detail`, `product-reviews`)
- [ ] Category template includes browsing sections (e.g., `product-card-grid`, `category-sidebar`)

### Research Validation

- [ ] `_section-research.yaml` exists in output directory
- [ ] `research_status` field is accurate
- [ ] Consensus sections present in wireframes (or waived with rationale)
- [ ] Anti-pattern sections excluded or justified
- [ ] Browser research session closed

### Traceability Validation

- [ ] Manifest entries carry both `template_type` and `wireframe_stem`
- [ ] `_section-source-map/<wireframe_stem>.yaml` exists for every completed template
- [ ] Public `wireframes/<wireframe_stem>.md` shape remains a numbered `## Sections` list with no embedded traceability metadata
- [ ] Every public section ID has a matching sidecar record
- [ ] Every sidecar section ID appears in the public markdown
- [ ] Every sidecar `source_tier` is in the closed enum
- [ ] Every sidecar `source_name` resolves to upstream `section_key`

### Notes Validation

- [ ] `_wireframe-notes.md` created
- [ ] Research evidence documented
- [ ] Section selection decisions documented

---

## Execution Progress Tracking

```
PROGRESS: Step [N] of 10 - [Step Name]
[✓] Step 1: Input Validation
[✓] Step 2: Read IA Deliverable
[→] Step 2.5: Research Section Intelligence (IN PROGRESS)
[ ] Step 3: Identify Wireframes Needed
[ ] Step 4: Define Section Lists
[ ] Step 5: Reference Section Patterns
[ ] Step 6: Write Wireframe Files
[ ] Step 7: Run Section Traceability Gate
[ ] Step 8: Create Wireframe Notes
[ ] Step 9: Validate Against Checklist
[ ] Step 10: Write Execution Log
```
