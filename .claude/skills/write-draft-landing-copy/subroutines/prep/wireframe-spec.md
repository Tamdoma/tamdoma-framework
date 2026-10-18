---
name: prep/wireframe-spec
parent_skill: write-draft-landing-copy
inputs:
  required:
    - key: wireframe_path
      type: path
      description: "Path to landing page wireframe"
    - key: offer_description
      type: string
      description: "What is being offered (product/service/lead magnet)"
    - key: target_audience
      type: string
      description: "Who is this for (specific person, not demographic)"
    - key: primary_pain
      type: string
      description: "The main problem/frustration the audience faces"
    - key: cta_goal
      type: string
      description: "Primary action (call, form submit, purchase)"
    - key: output_path
      type: path
      description: "Where to write copy deliverables"
    - key: voc_research_path
      type: path
      description: "Sourced customer quotes file written by write-research-voc, `/.spec/shared/business/voc/research.md`"
  optional:
    - key: brand_voice
      type: string
      description: "Brand voice guidelines if available"
    - key: neutral_draft_approval
      type: string
      description: "Who approved a plain neutral draft without a client voice source, and when"
    - key: no_customer_words_approval
      type: string
      description: "Who approved drafting without customer words, when and why"
---

# Subroutine: prep/wireframe-spec

## Purpose

Turn a wireframe file into the ordered section list and per-section specs the wireframe route drafts from, so section drafting reads one authority either way.

## When to Use

Invoke as the first entry of route `wireframe` in `write-draft-landing-copy`. A direct call with a wireframe stays an explicit mode; blueprint copy-prep and copy-execution never run this subroutine.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wireframe_path` | file | Yes | The wireframe naming the page's sections in order. |
| `offer_description` | string | Yes | What is being offered, from the handoff. |
| `target_audience` | string | Yes | Who the page is for, from the handoff. |
| `cta_goal` | string | Yes | The one CTA action, from the handoff. |

## Process

1. Read `wireframe_path` whole and extract the ordered section list.
2. For each section, write a spec block naming the section and the wireframe's stated content requirements for it.
3. Keep the wireframe's order verbatim; never reorder by conversion logic here.

## Output

Write `prep/wireframe-spec.md` under the handoff's `output_path` deliverable directory as:

```markdown
# Wireframe Spec

Wireframe: [wireframe_path]

1. **[Section name].** [Spec: what this section must say or do, from the wireframe]
2. **[Section name].** [Spec]
...
```

## Validation

- [ ] Every wireframe section appears once, in wireframe order
- [ ] Each entry carries the wireframe's stated requirements for that section
- [ ] Preserves output path `prep/wireframe-spec.md` inside the deliverable directory
