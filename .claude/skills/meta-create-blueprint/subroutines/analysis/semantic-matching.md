# Subroutine: analysis/semantic-matching

## Purpose

Assess how well referenced skills match phase purposes.

## When to Use

Invoke during Step 3c of meta-create-blueprint (for existing skills).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `phase` | object | Yes | Phase with purpose and skill |
| `skill_path` | string | Yes | Path to skill SKILL.md |

## Process

### Extract Phase Purpose

Get the purpose description from phase:
- What this phase accomplishes
- What inputs it needs
- What outputs it produces

### Compare Skill Descriptions

Read the referenced skill description alongside nearby skill descriptions:

```bash
Read relevant skill descriptions under `.claude/skills/` and compare them to the phase purpose
```

### Score Confidence

Based on description-fit review:

| Result | Confidence | Meaning |
|--------|------------|---------|
| Referenced skill is #1 | High | Perfect match |
| Referenced skill in top 3 | Medium | Good match, alternatives exist |
| Referenced skill not in top 10 | Low | Poor match, consider alternatives |
| Referenced skill not found | Missing | Skill doesn't exist |

### Identify Alternatives

If confidence is Medium or Low:
1. List the top 3 matching skills from your description review
2. Briefly explain why each might fit
3. Note trade-offs

### Document Assessment

```markdown
### Phase [n]: [name]

**Purpose:** [phase purpose]
**Referenced Skill:** [prefix]-[name]
**Confidence:** [High/Medium/Low]

**Description Review:**
1. [prefix]-[skill-1] (score: X)
2. [prefix]-[skill-2] (score: Y)
3. [prefix]-[skill-3] (score: Z)

**Assessment:** [explanation of match quality]
**Alternatives:** [if confidence < High]
```

## Output

Returns confidence assessment for phase-skill match.

## Validation

- [ ] Phase purpose extracted
- [ ] Description review completed
- [ ] Confidence scored
- [ ] Alternatives identified if needed
- [ ] Assessment documented
