# Subroutine: sections/benefits

## Purpose

Write the offer's benefits from business records in the client's voice, most important first.

## When to Use

Invoke during Step 4 of write-draft-landing-copy (Benefits Section).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief_path` | file | Yes | Campaign brief carrying offer, audience and CTA. |
| `audience_path` | file | Yes | Audience notes file. |
| `voc_phrases` | object | Yes | Extracted VOC phrases from Step 2. |
| `section_spec` | object | Yes | The benefits row of `section_sequence_path` (route execution/default) or the benefits spec of `prep/wireframe-spec.md` (route wireframe). |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions from campaign evidence. |

## Process

Write the benefits of the offer that the business records support, in the client's voice. Put the most important benefit first.

Use named people, credentials, affiliations, and proof attributions only when they appear in `proper_noun_allowlist`; otherwise write the benefit without the name.

### Output Format

```markdown
## Benefits Section

### Primary Benefit
**Headline:** [benefit headline]
**Supporting copy:** [1-2 sentences]

### Benefit 2
**Headline:** [benefit headline]
**Supporting copy:** [1-2 sentences]

### Benefit 3
**Headline:** [benefit headline]
**Supporting copy:** [1-2 sentences]
```

## Output

Returns complete benefits section copy.

## Validation

- [ ] Every benefit traces to the business records or the handoff
- [ ] Benefits ordered by importance
- [ ] Names appear only in `proper_noun_allowlist`
