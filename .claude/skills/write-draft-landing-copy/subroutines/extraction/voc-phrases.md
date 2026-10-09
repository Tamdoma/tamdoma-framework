# Subroutine: extraction/voc-phrases

## Purpose

Extract Voice of Customer phrases from the research file entries.

## When to Use

Invoke during Step 2 of write-draft-landing-copy.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_research_path` | path | Yes | `/.spec/shared/business/voc/research.md` entries, read whole after Step 2's check prints `usable` |
| `offer_description` | string | Yes | What is being offered |
| `target_audience` | string | Yes | Who this is for |
| `primary_pain` | string | Yes | Main problem/frustration |

## Process

Extract three categories of phrases from the entries. Keep each phrase's `source_tag`. Competitor and market quotes never stand for the client's own outcomes.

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

## Output

Returns extracted VOC phrases.

## Validation

- [ ] Sticky copy phrases extracted
- [ ] Pain language documented
- [ ] Desire language documented
- [ ] Objections identified
