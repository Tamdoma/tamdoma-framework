# Subroutine: definition/section-skeleton

## Purpose

Define the section list (names and order) for each wireframe template type.

## When to Use

Invoke during Steps 4-5 of arch-create-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `template_type` | string | Yes | Template being defined |
| `sections` | array | Yes | Sections from IA |
| `section_research` | object | Yes | Research artifact from `_section-research.yaml` for this template type |

## Process

### Define Section List

For each template type, produce an ordered list of section identifiers (kebab-case IDs):

```markdown
## Sections

1. hero
2. service-intro
3. process-steps
4. benefits
5. testimonials
6. faq
7. cta
```

### Section ID Rules

- **Kebab-case only** — lowercase, hyphen-separated (e.g., `service-intro`, `trust-signals`)
- **Descriptive** — the ID should convey what the section is about
- **Consistent** — use the same ID for the same concept across template types (e.g., `hero` is always `hero`, `faq` is always `faq`)
- **Match library names** — prefer names from the section pattern libraries when applicable

### Research Tier Application

When `section_research` is provided, apply tier assignments:

| Tier | Rule | Source binding |
|------|------|----------------|
| **Must-have** (consensus) | Include in the list unless explicitly waived with documented rationale | `source_tier: consensus`, `source_name: <consensus_sections[].section_key>` |
| **Recommended** (IA gap) | Should be added to the list | `source_tier: ia_gap`, `source_name: <ia_gaps[].section_key>` |
| **Opportunity** (research-only) | Optional but encouraged when domain knowledge supports it | `source_tier: opportunity`, `source_name: <opportunity_sections[].section_key>` |
| **IA extraction** | Include when the section is present in the IA deliverable but not represented in research tiers | `source_tier: ia_extraction`, `source_name: <ia_sections[].section_key>` |
| **Anti-pattern** | Exclude from the list, or justify inclusion with rationale | Not valid as an emitted section source |

Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented from domain reasoning at definition time without a corresponding research entry are not permitted.

**Section ordering:** Use `recommended_order` from research when available (buyer journey alignment). Fall back to IA-specified order when research is degraded.

## Source Traceability Contract

The subroutine returns both the ordered section list and a per-section source record for the batch caller to persist:

```yaml
sections:
  - id: [section-id]
    source_tier: consensus | ia_gap | opportunity | ia_extraction
    source_name: [upstream section_key]
```

The subroutine does not write this traceability record to disk. The batch caller persists it in the template-local sidecar after the public wireframe markdown is written.

When a consensus section is deliberately omitted, return an omission waiver record for the batch caller to persist beside the source records:

```yaml
omission_waivers:
  - section_id: [omitted public section id]
    source_tier: consensus
    source_name: [consensus section_key]
    reason: [specific rationale]
    template: [template_type]
```

## Output

Returns an ordered section list for the template type.

## Validation

- [ ] Every section has a valid kebab-case ID
- [ ] Section IDs are consistent with other template types in the same project
- [ ] Every emitted section has `source_tier` and `source_name`
- [ ] No emitted section declares `source_tier` outside `consensus | ia_gap | opportunity | ia_extraction`
- [ ] Consensus sections from research are present (or waived with rationale)
- [ ] Anti-pattern sections excluded or justified
- [ ] Section ordering reflects research `recommended_order` when available
