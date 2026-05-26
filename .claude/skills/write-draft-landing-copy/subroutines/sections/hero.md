# Subroutine: sections/hero

## Purpose

Write hero section copy using VOC language and PAS formula.

## When to Use

Invoke during Step 4 of write-draft-landing-copy (Hero Section).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_phrases` | object | Yes | Extracted VOC phrases |
| `rule_of_one` | object | Yes | Defined Rule of One elements |
| `wireframe_spec` | object | Yes | Hero section from wireframe |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions from campaign evidence. |

## Process

### Hero Components

Write in this order:

1. **Headline** (Most important)
2. **Subheadline**
3. **CTA Button**
4. **Click Trigger**

### Headline Writing

**Option A: VOC Language Headline**
Use sticky copy phrase directly:
- "Finally, [exact customer desire]"
- Wrap in their words, not yours

**Option B: PAS Hook Headline**
Problem → Agitation → Solution:
- Lead with pain (in their words)
- Make it visceral
- Present relief

**Headline Rules:**
- Max 10-12 words
- No jargon or buzzwords
- Specific > clever
- Could only apply to this offer
- Named people, credentials, affiliations, and proof attributions must appear in `proper_noun_allowlist`; otherwise use role-only proof or omit the attribution.

### Subheadline Writing

Clarify the promise:
- Expand on headline
- Add specificity (numbers, timeframes)
- Answer "how?" or "for whom?"

Max 25 words.

### CTA Button

Apply "I Want To" test:
- Button text must complete: "I want to..."
- Use first person ("my" not "your")
- Action-oriented, not obligation-oriented

**Bad:** "Submit", "Learn More", "Sign Up"
**Good:** "Get My Free Audit", "Show Me the Results", "Start My Trial"

### Click Trigger

Risk reversal text below button:
- Reduce perceived risk
- Address immediate objection
- Short phrase (under 10 words)

**Examples:**
- "No credit card required"
- "Cancel anytime"
- "Free for 14 days"
- "Takes less than 2 minutes"

### Output Format

```markdown
## Hero Section

**Headline:** [headline text]

**Subheadline:** [subheadline text]

**CTA Button:** [button text]

**Click Trigger:** [risk reversal phrase]
```

## Output

Returns complete hero section copy.

## Validation

- [ ] Headline uses VOC language or PAS hook
- [ ] Headline under 12 words
- [ ] Subheadline clarifies the promise
- [ ] CTA passes "I Want To" test
- [ ] CTA uses first person ("my")
- [ ] Click trigger reduces perceived risk
