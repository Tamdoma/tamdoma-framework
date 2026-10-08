# Subroutine: sections/hero

## Purpose

Write hero section copy and the page title from the Writer brief.

## When to Use

Invoke during Step 4 of write-draft-landing-copy (Hero Section).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_phrases` | object | Yes | Extracted VOC phrases |
| `offer_description` | string | Yes | What is being offered, from the handoff |
| `target_audience` | string | Yes | Who the page is for, from the handoff |
| `cta_goal` | string | Yes | The one CTA action, from the handoff |
| `wireframe_spec` | object | Yes | Hero section from wireframe |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions from campaign evidence. |

## Process

Write in this order:

1. **Page Title:** names the offer's main concepts and entities, not necessarily exact match, and is persuasive.
2. **Headline:** the hero H1. States the offer's promise to the audience.
3. **Subheadline:** says what the reader gets and how.
4. **CTA Button:** names the `cta_goal` action.
5. **Text under the button:** answers the reader's most immediate doubt about taking that action.

Named people, credentials, affiliations, and proof attributions must appear in `proper_noun_allowlist`; otherwise use role-only proof or omit the attribution.

### Output Format

```markdown
## Hero Section

**Page Title:** [page title]

**Headline:** [headline text]

**Subheadline:** [subheadline text]

**CTA Button:** [button text]

**Click Trigger:** [text under the button]
```

## Output

Returns complete hero section copy.

## Validation

- [ ] Page title present and names the offer's main concepts and entities
- [ ] Headline present
- [ ] CTA is the handoff action
- [ ] Names appear only in `proper_noun_allowlist`
