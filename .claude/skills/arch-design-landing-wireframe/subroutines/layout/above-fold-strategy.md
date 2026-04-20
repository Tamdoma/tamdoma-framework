# Subroutine: layout/above-fold-strategy

## Purpose

Define the critical top 600-800 pixels for maximum conversion impact.

## When to Use

Invoke during Step 3 of arch-design-landing-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `offer` | string | Yes | What's being promoted |
| `primary_cta` | string | Yes | Primary conversion goal |
| `trust_signals` | array | No | Available trust elements |

## Process

### Hero Section Requirements

The above-fold area MUST include:

**1. H1 (Message Match):**
- Matches ad promise exactly
- Primary keyword included
- Benefit-focused, not feature-focused

**2. Value Proposition:**
- Clear benefit statement
- Answers "what's in it for me?"
- 10-15 words maximum

**3. Primary CTA Button:**
- Above the fold, highly visible
- Action-oriented text ("Get My Quote", not "Submit")
- Contrasting color from background

**4. Trust Signal:**
- Star rating + review count OR
- Certification badge OR
- "As seen in" mention

**5. Supporting Visual:**
- Relevant to offer (not generic stock)
- Reinforces value proposition
- Professional quality

### Space Allocation

| Element | Percentage |
|---------|------------|
| Headline + Value Prop | 40% |
| CTA | 30% |
| Trust Signal | 20% |
| Supporting Visual | 10% |

### Critical Rules

- No navigation menu
- No distractions
- Pure conversion focus
- Mobile: stack vertically, CTA visible without scroll

## Output

Returns above-fold layout specification for wireframe.

## Validation

- [ ] H1 matches ad promise
- [ ] Value prop is benefit-focused
- [ ] CTA is above the fold
- [ ] Trust signal included
- [ ] No navigation menu
- [ ] Mobile layout considered
