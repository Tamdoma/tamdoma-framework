# Subroutine: conversion/cta-vectorization

## Purpose

Transform generic CTAs into SEO-optimized, vectorized versions that include service and location keywords.

## When to Use

Invoke during Step 4 (Apply Draft-Time Writing Contracts) of write-content, for every CTA in the content.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `cta_text` | string | Yes | Original CTA text to transform |
| `service` | string | Yes | Primary service for this page/section |
| `location` | string | Yes | Primary location for this page |
| `business_name` | string | Yes | Brand name for inclusion |

## Process

### Step 1: Identify CTA Type

Common generic CTAs to transform:
- "Contact us"
- "Learn more"
- "Get started"
- "Call now"
- "Request quote"
- "Book now"
- "Schedule appointment"

### Step 2: Apply Vectorization Formula

**Formula:** [Action] + [Service] + [Location/Brand]

| Generic | Vectorized |
|---------|------------|
| "Contact us" | "Schedule your [service] consultation in [location]" |
| "Learn more" | "Explore our [service] options for [area] homes" |
| "Get started" | "Book your free [service] estimate in [location]" |
| "Call now" | "Call [Brand] for emergency [service] in [location]" |
| "Request quote" | "Get your [service] quote for [location]" |
| "Book now" | "Book [service] service in [location] today" |

### Step 3: Entity-Based Headers

Transform section headers to include entities:

| Generic Header | Entity-Based Header |
|----------------|---------------------|
| "Our Services" | "[Service Category] Services in [Location]" |
| "About Us" | "About [Business Name] - [Location] [Industry]" |
| "Contact" | "Contact [Business Name] in [Location]" |
| "Benefits" | "Benefits of Professional [Service] in [Location]" |

### Step 4: Validate Token Proximity

Check that vectorized CTA has:
- Brand/service within 5-7 words of action verb
- Location reference present
- Clear value proposition

## Output

Returns transformed CTA:

```yaml
original: "Contact us today"
vectorized: "Schedule your electrical panel upgrade consultation in West Chester"
entities_included:
  - service: "electrical panel upgrade"
  - location: "West Chester"
  - action: "Schedule consultation"
token_proximity_check: PASS
```

## Validation

- [ ] All CTAs include service keyword
- [ ] All CTAs include location reference
- [ ] Token proximity within 5-7 words
- [ ] Clear action verb present
- [ ] No generic CTAs remain ("Contact us", "Learn more", etc.)

## Anti-Patterns

**Avoid:**
- "Contact us today" (generic, no vectors)
- "Learn more about our services" (vague)
- "Get started now" (no specificity)
- "Call now for help" (missing context)

**Correct:**
- "Schedule your drain cleaning consultation in [City]"
- "Explore residential electrical services for [Area] homes"
- "Book your free HVAC estimate in [Location]"
- "Call [Brand] for 24/7 emergency plumbing in [City]"
