---
name: sections/hero
parent_skill: write-draft-landing-copy
inputs:
  required:
    - key: campaign_brief_path
      type: path
      description: "Campaign brief file `/.spec/shared/business/campaigns/brief.md` carrying the offer, audience, pain and CTA"
    - key: audience_path
      type: path
      description: "Audience goals file `/.spec/shared/business/goals/audience.md`"
    - key: conversion_path
      type: path
      description: "Conversion goals file `/.spec/shared/business/goals/conversion.md`"
    - key: voc_research_path
      type: path
      description: "Sourced customer quotes file written by write-research-voc, `/.spec/shared/business/voc/research.md`"
    - key: section_sequence_path
      type: path
      description: "Ordered section list `prep/section-sequence.md` written by copy-prep; the single section authority"
  optional:
    - key: approved_copy_path
      type: path
      description: "Approved copy file `/.spec/shared/business/brand/approved-copy.md` when present"
    - key: voice_path
      type: path
      description: "Brand voice file `/.spec/shared/business/brand/voice.md` when present"
    - key: testimonials_path
      type: path
      description: "Customer testimonials file `/.spec/shared/business/customers/testimonials.md` when present"
    - key: neutral_draft_approval
      type: string
      description: "Who approved a plain neutral draft without a client voice source, and when"
    - key: no_customer_words_approval
      type: string
      description: "Who approved drafting without customer words, when and why"
---

# Subroutine: sections/hero

## Purpose

Write hero section copy and the page title from the Writer brief.

## When to Use

Invoke during Step 4 of write-draft-landing-copy (Hero Section).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief_path` | file | Yes | Campaign brief carrying offer, audience, pain and CTA. |
| `audience_path` | file | Yes | Audience notes file. |
| `voc_phrases` | object | Yes | Extracted VOC phrases from Step 2. |
| `section_spec` | object | Yes | The hero row of `section_sequence_path` (route execution/default) or the hero spec of `prep/wireframe-spec.md` (route wireframe). |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions from campaign evidence. |

## Process

Write in this order:

1. **Page Title:** names the offer's main concepts and entities, not necessarily exact match, and is persuasive.
2. **Headline:** the hero H1. States the offer's promise to the audience.
3. **Subheadline:** says what the reader gets and how.
4. **CTA Button:** names the one CTA action (the campaign brief's `cta_goal`, or `inputs.cta_goal` on route wireframe).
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
