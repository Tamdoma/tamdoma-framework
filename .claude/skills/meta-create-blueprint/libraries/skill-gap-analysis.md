# Skill Gap Analysis Guide

## Semantic Matching Method

Use skill descriptions and existing blueprint outputs to assess skill-phase fit:

```bash
Read relevant skill descriptions under `.claude/skills/` and compare them to the phase purpose
```

### Confidence Scoring

| Confidence | Criteria |
|------------|----------|
| **High** | Referenced skill is top result |
| **Medium** | Referenced skill in top 3 results |
| **Low** | Referenced skill not in top results (capability mismatch) |
| **Missing** | Skill doesn't exist in `/.claude/skills/` |

## Common Workflow Skill Patterns

| Workflow Type | Expected Skills | Common Gaps |
|---------------|-----------------|-------------|
| Website | IA, wireframe, content, design, mockup, development | Testing, accessibility, SEO audit |
| API | Schema design, endpoints, auth, testing | Documentation, monitoring, rate limiting |
| Mobile App | Design, development, testing | App store submission, analytics, push notifications |
| Data Pipeline | Schema, ETL, validation | Monitoring, alerting, data quality |
| Content | Research, writing, editing | SEO, localization, accessibility |

## Skill Suggestion Format

When suggesting a new skill:

- **Name**: `[prefix]-[verb]-[domain]` (e.g., `test-audit-accessibility`)
- **Purpose**: One sentence describing the deliverable
- **Category**: Match existing folders (architecture, design, development, writing, testing, broadcasting, meta, improvement)
- **Priority**:
  - **High**: Blocks a phase - no existing skill can handle it
  - **Medium**: Enhances quality - existing skills partially cover it
  - **Low**: Nice-to-have - workflow works without it

## Gap Reasoning Template

For each identified gap, document:

1. **Required Capability**: What the phase needs to accomplish
2. **Available Alternatives**: Existing skills and why they don't fit
3. **Recommendation**: Specific skill to create with purpose

## Alternative Skill Discovery

When a referenced skill is missing or has low confidence:

1. Search for skills in the same category that might work
2. Check adjacent categories (e.g., testing skills for quality phases)
3. Consider if the phase could be split into existing skill combinations
4. If no alternatives: suggest new skill creation
