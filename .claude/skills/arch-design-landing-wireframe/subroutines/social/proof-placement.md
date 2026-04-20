# Subroutine: social/proof-placement

## Purpose

Strategically place social proof elements by conversion stage for maximum impact.

## When to Use

Invoke during Step 4 of arch-design-landing-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `available_proof` | array | Yes | Available social proof elements |
| `primary_cta` | string | Yes | Primary conversion goal |

## Process

### Placement by Conversion Stage

**Immediate Trust (Above Fold):**
- Star rating + review count (e.g., "4.9/5 stars - 500+ reviews")
- Certification badge (BBB, Google Guaranteed, industry cert)
- Single powerful stat or endorsement

**Consideration Stage (Mid-Page):**
- 2-3 testimonials with photos and names
- Specific results (e.g., "Saved $1,200 on AC replacement")
- Video testimonial embed (if available)
- Case study snippets

**Pre-Conversion (Near Form/CTA):**
- Trust badges (secure payment, money-back guarantee, privacy)
- "As seen in" media logos (if available)
- Recent customer count or activity

### Social Proof Types by Priority

| Type | Impact | Placement |
|------|--------|-----------|
| Star ratings | High | Above fold |
| Named testimonials | High | Mid-page |
| Specific results | High | Near CTA |
| Certification badges | Medium | Above fold |
| Logo walls | Medium | Pre-conversion |
| Generic testimonials | Low | Avoid |

### Distribution Rules

**DO:**
- Distribute strategically across page
- Use specific numbers and names
- Place near decision points

**DON'T:**
- Cluster all proof in one section
- Use anonymous testimonials
- Overwhelm with quantity over quality

## Output

Returns social proof placement map for wireframe sections.

## Validation

- [ ] Proof distributed across conversion stages
- [ ] Above-fold trust signal included
- [ ] Testimonials have names/photos
- [ ] Results are specific (numbers)
- [ ] Trust badges near conversion points
- [ ] No clustering in single section
