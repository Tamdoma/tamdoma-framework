# Subroutine: semantic/description-generation

## Purpose

Apply 6 LLM-friendly principles to generate clear, discoverable YAML descriptions for skills.

## When to Use

Invoke during Step 4 of meta-create-skill when generating the skill description.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `skill_name` | string | Yes | Name of the skill being created |
| `primary_output` | string | Yes | What the skill produces |
| `process_steps` | array | Yes | Steps the skill executes |

## Process

### Load Reference Guide

Read `libraries/semantic-description-guide.md` for full optimization patterns.

### Apply 6 LLM-Friendly Principles

**1. Vector Density:**
Include specific domain examples users would search for (plumber, dentist, electrician - not "business").

**2. SPO Integrity:**
Use clear Subject â†’ Verb â†’ Object in each sentence.

**3. Proposition Density:**
Remove glue words, maximize content words.

**4. Token Proximity:**
Keep related terms within 5-7 words of each other.

**5. Russian Doll:**
Object of sentence A = Subject of sentence B.

**6. Entity Anchoring:**
Re-anchor to skill's key deliverable every 2-3 clauses.

### Use 3-Layer Expansion

- **Layer 1:** Action + Output (what the skill produces)
- **Layer 2:** Specific Examples (domains/industries/use cases)
- **Layer 3:** Methods + Deliverables (how it works, what files it creates)

### Target Length

40-80 words, 2-4 sentences.

### Disambiguation

If similar skills exist, add distinguishing context or explicit negation.

## Output

Returns optimized YAML description string (40-80 words).

## Validation

- [ ] Description is 40-80 words
- [ ] Uses specific domain examples (not generic categories)
- [ ] Has clear SPO structure in each sentence
- [ ] Related terms within 5-7 words
- [ ] Anchors to deliverable every 2-3 clauses
