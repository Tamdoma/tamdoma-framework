# Subroutine: framework/rule-of-one

## Purpose

Define the four elements of the Rule of One before writing copy.

## When to Use

Invoke during Step 3 of write-draft-landing-copy.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_audience` | string | Yes | Who this is for |
| `offer_description` | string | Yes | What is being offered |
| `primary_pain` | string | Yes | Main problem/frustration |
| `cta_goal` | string | Yes | Primary action |

## Process

### Define Four Elements

Complete all four before writing any copy:

| Element | Question | Definition |
|---------|----------|------------|
| **One Reader** | Who exactly am I writing to? | Single person, not demographic |
| **One Idea** | What is the controlling idea? | Theme that runs through entire page |
| **One Promise** | What transformation am I promising? | Specific change they'll experience |
| **One Offer** | What is the single action? | One CTA, no competing actions |

### One Reader

Write as if to ONE specific person:
- Give them a name (internal reference)
- Know their specific situation
- Understand their specific frustration
- Know why they're on this page right now

**Bad:** "Small business owners who need marketing help"
**Good:** "Sarah, who runs a local bakery and spends 3 hours every week trying to figure out Facebook ads when she'd rather be baking"

### One Idea

The controlling idea that unifies the page:
- Every section should support this idea
- If content doesn't support it, cut it
- Readers should be able to summarize in one sentence

### One Promise

The singular transformation:
- Specific, measurable if possible
- Emotionally resonant
- Believable (not hyperbolic)
- Connected to their desire language

### One Offer

The single CTA:
- One action throughout the page
- Same CTA button repeated (not variations)
- No competing secondary offers
- Clear next step

### Output Format

```markdown
## Rule of One Definition

**One Reader:** [Name and specific situation]

**One Idea:** [The controlling theme]

**One Promise:** [The singular transformation]

**One Offer:** [The single CTA]
```

## Output

Returns Rule of One framework for the page.

## Validation

- [ ] One Reader is a specific person, not a demographic
- [ ] One Idea is a single controlling theme
- [ ] One Promise is specific and believable
- [ ] One Offer is a single clear action
- [ ] All four elements defined before writing
