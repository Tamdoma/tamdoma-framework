# Subroutine: analysis/skill-gap

## Purpose

Generate skill suggestions for phases with missing or weak coverage.

## When to Use

Invoke during Steps 3e-3f of meta-create-blueprint.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `gaps` | array | Yes | Phases with Missing or Low confidence |

## Process

### Analyze Each Gap

For phases with gaps:
1. What capability is needed?
2. What existing skills are close?
3. Why don't they fit?

### Search Adjacent Categories

Look for skills in related categories:
- Same category (for example architecture or writing)
- Adjacent domains (design ↔ development)
- Generic patterns (testing, review)

### Determine if New Skill Needed

Decision tree:
1. Can existing skill be extended? → Suggest enhancement
2. Can skills be composed? → Suggest composition
3. New capability needed? → Suggest new skill

### Generate Skill Suggestions

For each needed skill:

| Field | Description |
|-------|-------------|
| Name | `[prefix]-[verb]-[domain]` |
| Purpose | One-sentence description |
| Category | Where it belongs |
| Priority | High/Medium/Low |
| Reasoning | Why existing skills don't fit |

### Priority Assignment

| Priority | Criteria |
|----------|----------|
| High | Blocks blueprint execution |
| Medium | Reduces quality without it |
| Low | Nice to have, workarounds exist |

### Output Format

```markdown
## Skill Gap Analysis

### Phase [n]: [name]

**Required Capability:** [what's needed]
**Existing Alternatives:**
- [prefix]-[skill-1]: [why it doesn't fit]
- [prefix]-[skill-2]: [why it doesn't fit]

**Recommendation:**
- **Name:** [prefix]-[suggested-name]
- **Purpose:** [one sentence]
- **Category:** [workspace]
- **Priority:** [High/Medium/Low]
- **Reasoning:** [why new skill is needed]
```

## Output

Returns skill suggestions with reasoning.

## Validation

- [ ] All gaps analyzed
- [ ] Alternatives checked before suggesting new
- [ ] Suggested names follow convention
- [ ] Priority assigned with justification
- [ ] Reasoning explains why existing skills insufficient
