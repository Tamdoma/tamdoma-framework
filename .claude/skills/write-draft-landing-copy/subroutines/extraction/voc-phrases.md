# Subroutine: extraction/voc-phrases

## Purpose

Extract Voice of Customer phrases from provided data or infer from context.

## When to Use

Invoke during Step 2 of write-draft-landing-copy.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_data` | string | No | Voice of Customer data (reviews, testimonials) |
| `offer_description` | string | Yes | What is being offered |
| `target_audience` | string | Yes | Who this is for |
| `primary_pain` | string | Yes | Main problem/frustration |

## Process

### If VOC Data Provided

Extract three categories of phrases:

**Sticky Copy (Raw Customer Language):**
- Exact phrases customers use
- Unpolished, authentic language
- Direct quotes from reviews/testimonials

**Pain Language:**
- How they describe the problem
- Emotional words around frustration
- Before-state descriptions

**Desire Language:**
- How they describe wanted solution
- After-state descriptions
- Transformation language

### Extraction Format

```markdown
## VOC Phrases

### Sticky Copy
- "[exact quote 1]"
- "[exact quote 2]"

### Pain Language
- "[how they describe problem 1]"
- "[frustration phrase 2]"

### Desire Language
- "[wanted outcome 1]"
- "[transformation phrase 2]"

### Objections Noted
- "[objection 1]"
- "[objection 2]"
```

### If VOC Data NOT Provided

Infer likely phrases based on:
1. Offer description → likely pain points
2. Target audience → likely language patterns
3. Primary pain → likely objection themes

Flag for validation:
```markdown
⚠️ **VOC Validation Needed**
Copy based on inferred pain points. Validate with real customer language before publishing.
```

### Quality Check

Good VOC phrases:
- Specific and concrete
- Emotional resonance
- Could only come from a real customer
- Include sensory or visceral language

Bad VOC phrases:
- Generic marketing speak
- Could be written by anyone
- Vague and abstract
- Missing emotional component

## Output

Returns extracted or inferred VOC phrases.

## Validation

- [ ] Sticky copy phrases extracted (or noted as inferred)
- [ ] Pain language documented
- [ ] Desire language documented
- [ ] Objections identified
- [ ] Validation flag set if inferred
