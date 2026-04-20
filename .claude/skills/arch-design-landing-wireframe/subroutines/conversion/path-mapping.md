# Subroutine: conversion/path-mapping

## Purpose

Map the visitor journey from ad click to conversion for landing page optimization.

## When to Use

Invoke during Step 2 of arch-design-landing-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `offer` | string | Yes | What's being promoted |
| `target_audience` | string | Yes | Who the ads are targeting |
| `primary_cta` | string | Yes | Primary conversion goal |
| `campaign_context` | string | Yes | Platform and campaign type |

## Process

### Map Conversion Path

Document the complete visitor journey:

**1. Ad Scent:**
- What promise/offer is in the ad creative?
- What keywords triggered the ad?
- What visual expectations does the ad set?

**2. Landing Expectation:**
- What does visitor expect to see when they land?
- What information gap brought them here?
- What problem are they trying to solve?

**3. Primary Conversion:**
- What action do you want them to take immediately?
- What's the friction level of this action?
- What objections might prevent conversion?

**4. Secondary Conversion:**
- What's the backup if they're not ready for primary?
- How do you capture leads not ready to commit?
- What nurture path do you provide?

**5. Exit Intent:**
- What keeps them engaged if they try to leave?
- What last-chance offer can you provide?
- How do you recover abandonment?

### Message Match Analysis

Ensure wireframe maintains continuity:
- Ad headline → Landing H1 alignment
- Ad promise → Value proposition delivery
- Ad visual style → Page design consistency

## Output

Returns conversion path documentation for wireframe structure.

## Validation

- [ ] All 5 journey stages documented
- [ ] Ad scent captured
- [ ] Primary and secondary conversions defined
- [ ] Message match analyzed
- [ ] Exit intent strategy documented
