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

| Tier | Rule |
|------|------|
| **Must-have** (consensus) | Include in the list unless explicitly waived with documented rationale |
| **Recommended** (IA gap) | Should be added to the list |
| **Opportunity** (domain-driven) | Optional but encouraged when domain knowledge supports it |
| **Anti-pattern** | Exclude from the list, or justify inclusion with rationale |

**Section ordering:** Use `recommended_order` from research when available (buyer journey alignment). Fall back to IA-specified order when research is degraded.

## Output

Returns an ordered section list for the template type.

## Validation

- [ ] Every section has a valid kebab-case ID
- [ ] Section IDs are consistent with other template types in the same project
- [ ] Consensus sections from research are present (or waived with rationale)
- [ ] Anti-pattern sections excluded or justified
- [ ] Section ordering reflects research `recommended_order` when available
