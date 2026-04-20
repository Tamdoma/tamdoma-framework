# Subroutine: patterns/section-referencing

## Purpose

Reference standard section patterns from pattern library for consistency.

## When to Use

Invoke during Step 6 of arch-create-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sections` | array | Yes | Sections needing patterns |

## Process

### Load Section Patterns

Read `libraries/section-patterns.md` for standard patterns.

### Available Patterns

**Hero Variations:**
| Pattern | Use Case |
|---------|----------|
| Split Hero | Image on one side, text on other |
| Centered Hero | Text centered, image background |
| Minimal Hero | Text only, no image |

**Services Sections:**
| Pattern | Use Case |
|---------|----------|
| Services Grid | Multiple services in grid layout |
| Feature List | Services with descriptions |
| Icon Grid | Services with icons |

**Trust & Social Proof:**
| Pattern | Use Case |
|---------|----------|
| Testimonial Cards | 2-3 testimonials with photos |
| Badge Row | Certification/trust badges |
| Review Aggregate | Star rating summary |

**Location Information:**
| Pattern | Use Case |
|---------|----------|
| Full Location | Address, hours, map, contact |
| Hours Table | Business hours grid |
| Location Card | Compact location summary |

**CTA Sections:**
| Pattern | Use Case |
|---------|----------|
| CTA Banner | Full-width call to action |
| Contact Form | Lead capture form |
| Phone CTA | Click-to-call emphasis |

**About & Team:**
| Pattern | Use Case |
|---------|----------|
| Story Section | Business history narrative |
| Team Grid | Team member cards |
| Values List | Company values |

**FAQ:**
| Pattern | Use Case |
|---------|----------|
| Accordion FAQ | Expandable questions |
| Grid FAQ | Questions in grid layout |

### Pattern Selection

For each section in wireframe:
1. Identify section purpose
2. Match to pattern category
3. Select most appropriate pattern
4. Note any deviations

### Document Deviations

If using non-standard pattern:
1. Document in `_wireframe-notes.md`
2. Explain why deviation needed
3. Describe custom pattern

## Output

Returns:
- Pattern assignments per section
- Deviations documented
- Reference notes for writer

## Validation

- [ ] Section patterns loaded from reference
- [ ] Pattern selected for each section
- [ ] Pattern fits section purpose
- [ ] Deviations documented with reasoning
- [ ] Notes updated for non-standard patterns
