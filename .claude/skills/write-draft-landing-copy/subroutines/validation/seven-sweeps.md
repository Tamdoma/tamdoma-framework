# Subroutine: validation/seven-sweeps

## Purpose

Apply 7 Sweeps editing process to all page copy.

## When to Use

Invoke during Step 5 of write-draft-landing-copy.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_copy` | string | Yes | All written copy sections |
| `brand_voice` | string | No | Brand voice guidelines |

## Process

### Run Each Sweep Separately

Do NOT combine sweeps. Run one at a time through entire copy.

### Sweep 1: Clarity

**Question:** Can this be misunderstood?

**Action:** Simplify until impossible to misread
- Remove jargon
- Shorten sentences
- Use common words
- One idea per sentence

**Test:** Would a 13-year-old understand this?

### Sweep 2: Voice

**Question:** Does it sound like the brand?

**Action:** Adjust tone markers
- Check contractions (use them)
- Verify sentence rhythm
- Match energy level to brand
- Remove corporate-speak

**Test:** Read aloud - does it sound natural?

### Sweep 3: "So What?"

**Question:** For every claim - so what?

**Action:** Rewrite to show benefit
- Every feature needs a "which means..."
- Every claim needs reader impact
- Delete if no answer to "so what?"

**Test:** Can reader see themselves in this?

### Sweep 4: Prove It

**Question:** Any claim without proof?

**Action:** Add support
- Testimonial quote
- Specific data/number
- Screenshot reference
- Third-party validation

**Test:** Would a skeptic believe this?

### Sweep 5: Specificity

**Question:** Any vague words?

**Action:** Replace with concrete details

| Vague | Specific |
|-------|----------|
| Fast | Under 2 minutes |
| Many | 347 |
| Soon | By Friday |
| Affordable | $9/month |
| Easy | 3 steps |

**Test:** Could a competitor say the same thing?

### Sweep 6: Emotion

**Question:** Using sensory/emotional words?

**Action:** Add feeling language
- Visceral verbs
- Sensory details
- Before/after contrast
- Emotional stakes

**Test:** Does reader feel something?

### Sweep 7: Zero Risk

**Question:** Words implying work/risk near CTAs?

**Action:** Remove friction words

| Risk Words | Zero-Risk Alternatives |
|------------|----------------------|
| Sign up | Get access |
| Submit | Show me |
| Buy now | Start my trial |
| Register | Join free |
| Commit | Try |

**Test:** Does button feel easy to click?

### Output Format

```markdown
## 7 Sweeps Completed

### Changes Made

**Sweep 1 (Clarity):**
- [change 1]
- [change 2]

**Sweep 2 (Voice):**
- [change 1]

... (continue for all 7)

### Final Copy
[Updated copy with all changes applied]
```

## Output

Returns edited copy with all sweeps applied.

## Validation

- [ ] Sweep 1 (Clarity) completed
- [ ] Sweep 2 (Voice) completed
- [ ] Sweep 3 (So What?) completed
- [ ] Sweep 4 (Prove It) completed
- [ ] Sweep 5 (Specificity) completed
- [ ] Sweep 6 (Emotion) completed
- [ ] Sweep 7 (Zero Risk) completed
- [ ] Each sweep run separately
- [ ] Changes documented per sweep
