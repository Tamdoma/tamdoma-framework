# Subroutine: sections/benefits

## Purpose

Write benefits section focusing on transformations, not features.

## When to Use

Invoke during Step 4 of write-draft-landing-copy (Benefits Section).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_phrases` | object | Yes | Extracted VOC phrases |
| `rule_of_one` | object | Yes | Defined Rule of One elements |
| `wireframe_spec` | object | Yes | Benefits section from wireframe |
| `offer_description` | string | Yes | What is being offered |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions from campaign evidence. |

## Process

### Benefits vs Features

**Feature:** What the product/service does
**Benefit:** What the customer gets from it
**Transformation:** How their life changes

Write transformations, not features:

| Feature | Benefit | Transformation |
|---------|---------|----------------|
| "24/7 support" | "Get help anytime" | "Never feel stuck at 2am again" |
| "100+ templates" | "Save time designing" | "Launch your site this weekend" |
| "AI-powered" | "Work faster" | "Finish in 20 min what used to take 3 hours" |

### The "Even If" Technique

Structure benefits to address objections:

**Format:** "Get [Benefit] even if [Big Objection]"

**Examples:**
- "Get fit in 20 minutes a day, even if you have zero equipment"
- "Write copy that converts, even if you've never written an ad"
- "Build a website this weekend, even if you can't code"

### Benefit Hierarchy

Front-load the most important benefit:
1. Primary benefit (tied to One Promise)
2. Supporting benefit
3. Tertiary benefit

Don't bury the lead.

### Specificity Rules

Replace vague words:
- "Fast" → "Under 2 minutes"
- "Easy" → "3 simple steps"
- "Affordable" → "Less than a coffee per day"
- "Better" → "47% more clicks"

Use named people, credentials, affiliations, and proof attributions only when they appear in `proper_noun_allowlist`; otherwise write the benefit without the name.

### Output Format

```markdown
## Benefits Section

### Primary Benefit
**Headline:** [Benefit headline using Even If]
**Supporting copy:** [1-2 sentences expanding on transformation]

### Benefit 2
**Headline:** [Benefit headline]
**Supporting copy:** [1-2 sentences]

### Benefit 3
**Headline:** [Benefit headline]
**Supporting copy:** [1-2 sentences]
```

## Output

Returns complete benefits section copy.

## Validation

- [ ] Benefits describe transformations, not features
- [ ] "Even If" technique applied to primary benefit
- [ ] Benefits ordered by importance
- [ ] Specific numbers/timeframes used
- [ ] No vague words (fast, easy, affordable)
- [ ] Each benefit ties to customer desire language
