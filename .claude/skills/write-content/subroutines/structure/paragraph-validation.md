# Subroutine: structure/paragraph-validation

## Purpose

Enforce paragraph structure patterns for readability and token proximity. Validates sentence length, paragraph composition, and visual rhythm.

## When to Use

Invoke during the Paragraph Validation Pass step (Step Na) of each unit writer subroutine, after content completion and before the `<!-- METADATA -->` delimiter.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content` | string | Yes | Content to validate |
| `fix_mode` | boolean | No | If true, returns corrected content |

## Process

### Step 1: Categorize Sentences

Sentence categories by word count:
- **Short (≤15 words):** Token-tight, high density
- **Medium (16-20 words):** Double Duty formula length
- **Long (21+ words):** Risk zone—needs space

### Step 2: Apply Paragraph Rules

| Composition | Max Sentences |
|-------------|---------------|
| Standalone impact sentence | 1 (OK for hooks, CTAs, transitions) |
| Contains long sentence (21+ words) | 1 max (only long sentence allowed) |
| All short/medium (≤20 words each) | 1-3 |
| Any composition | Max 3 sentences |

**NEVER:** Two or more long sentences in one paragraph.

### Step 3: Check Breaking Points

Break on:
- Topic shift
- New claim
- Emotional pivot
- When adding a 2nd sentence if any existing sentence is long

### Step 4: Validate Body Block Rule

Each required section must include at least one body block:
- Paragraph
- Bullet list
- Numbered steps
- Table
- Callout

**Exception:** Designed blocks (cards/callouts/accordions/tables) already provide visual separation.

### Step 5: Paragraph Rhythm Validation

| Rule | Check |
|------|-------|
| 1-sentence paragraphs OK | Used for hooks, emphasis, transitions |
| Default length | 1-3 sentences per paragraph |
| Hard max | ~45 words per paragraph |
| Long sentence trigger | 21+ words - only 1 per paragraph |
| Split on idea changes | One main idea per paragraph |
| Lists beat walls | 3+ items/steps → prefer bullets/numbered |
| Break after hooks | Strong opening claims get breathing room |

### Anti-Patterns to Detect

**Anti-Pattern 1: Wall of Text**
```
**[Service Name]**
Premier Asphalt Services does X. This involves Y. The result is Z. We use A technique. This provides B benefit. Customers appreciate C.
```

**Anti-Pattern 2: Single-Paragraph Section**
```markdown
### [Subheading]

One lonely paragraph with all the content crammed together.
```

**Correct Pattern:**
```
**[Service Name]**

Premier Asphalt Services does X. This involves Y and addresses [problem].

The result is Z—[emotional benefit]. We use A technique to ensure B outcome.

Customers in [location] appreciate C because [specific reason].
```

### Common Violation Patterns Observed in Production

**Violation 1: Hero Paragraph**
```
Our team brings decades of combined experience to every residential and commercial roofing project, delivering precision craftsmanship that protects your property and enhances curb appeal across the greater metro area.
```
**Fix (split at topic shift):**
```
Our team brings decades of combined experience to every residential and commercial roofing project.

We deliver precision craftsmanship that protects your property and enhances curb appeal across the greater metro area.
```

**Violation 2: Citation Nugget Paragraph**
```
A roof inspection is a systematic evaluation of roofing materials, structure, and weatherproofing integrity. Most inspectors recommend scheduling one annually, especially after severe weather events that may have caused hidden damage.
```
**Fix (split after the nugget so it stands alone):**
```
A roof inspection is a systematic evaluation of roofing materials, structure, and weatherproofing integrity.

Most inspectors recommend scheduling one annually, especially after severe weather events that may have caused hidden damage.
```

**Violation 3: Multi-Entity Paragraph**
```
We offer residential shingle replacement starting at competitive rates, commercial flat roof systems with 20-year warranties, and emergency tarping services available within 2 hours of your call for storm damage situations.
```
**Fix (one entity cluster per paragraph):**
```
We offer residential shingle replacement starting at competitive rates.

Commercial flat roof systems come with 20-year warranties.

Emergency tarping services are available within 2 hours of your call for storm damage situations.
```

## Output

Returns validation report:

```yaml
validation_result: PASS | FAIL
issues:
  - type: paragraph_too_long
    location: "Section: Benefits, Paragraph 2"
    word_count: 52
    fix: "Split into 2 paragraphs after 'benefit' sentence"
  - type: long_sentence_cluster
    location: "Section: Process, Paragraph 1"
    sentence_count: 3
    long_sentences: 2
    fix: "Break paragraph after first long sentence"
summary:
  paragraphs_checked: 24
  issues_found: 3
  paragraphs_over_45_words: 1
  long_sentence_clusters: 1
```

## Validation Checklist

- [ ] No paragraph exceeds ~45 words
- [ ] No paragraph with a long sentence (21+ words) has more than 1 long sentence
- [ ] No paragraph has 2+ long sentences
- [ ] One-sentence paragraphs used intentionally (hooks, CTAs, transitions)
- [ ] Each section has at least 1 body block
- [ ] Emotional hooks followed by paragraph breaks
- [ ] Visual scan test: content has clear visual rhythm
