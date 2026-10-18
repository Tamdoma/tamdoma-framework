---
name: prep/voc-research-synthesis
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

# Subroutine: prep/voc-research-synthesis

## Purpose

Turn raw VOC inputs into one research document that rankings, objections, sticky phrases, and strategic notes can flow from during copy drafting.

## When to Use

Invoke during Phase 2a after `extraction/voc-phrases.md` has produced raw customer language or when equivalent VOC material is already available. This subroutine can run in parallel with awareness classification and feeds downstream copy decisions with ranked language patterns.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief_path` | file | Yes | `/.spec/shared/business/campaigns/brief.md` for offer framing and traffic context. |
| `audience_path` | file | Yes | `/.spec/shared/business/goals/audience.md` with objections and buying context. |
| `conversion_path` | file | Yes | `/.spec/shared/business/goals/conversion.md` with CTA friction and commitment level. |
| `voc_research_path` | file | Yes | `/.spec/shared/business/voc/research.md` with sourced customer quotes, read whole after Step 2's check prints `usable`. |
| `testimonials_path` | file | No | `/.spec/shared/business/customers/testimonials.md` with direct customer language. |
| `voc_phrases` | file | No | `/.claude/skills/write-draft-landing-copy/subroutines/extraction/voc-phrases.md` output or equivalent extracted VOC document. |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions derived from campaign, testimonial, VOC, or brand sources. |

## Process

### Step 1: Confirm Source Quality

List which VOC sources are present. The synthesis uses only quoted entries from these sources. Do not invent direct quotations.

### Step 2: Rank the Core Conversion Signals

Rank:
- pain points by severity and frequency
- desire statements by specificity and emotional intensity
- objection patterns by how likely they are to block action
- sticky phrases by how reusable they are in hero, proof, CTA, and FAQ copy

### Step 3: Add Strategic Synthesis

For each objection, write a rebuttal angle. For each sticky phrase, suggest likely page placement. Then write synthesis notes covering:
- primary emotional driver
- language register
- trust gap
- unexploited angle

Reference Joanna Wiebe's VOC methodology by name when framing the work.

Also carry a `Proper Noun Allowlist` section when named people, credentials, affiliations, or testimonial attributions appear in the source material. Do not add names from inference.

### Step 4: Write One Consolidated Document

Produce a single research artifact with these H2 sections in order:
- `Pain Points`
- `Desire Statements`
- `Objection Patterns`
- `Sticky Phrases`
- `Synthesis Notes`

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md` as one consolidated markdown document. Each H2 contains ranked items and short reasoning notes.

## Validation

- [ ] States whether VOC was present or absent
- [ ] Uses H2 sections for pain points, desires, objections, sticky phrases, and synthesis notes
- [ ] Includes rebuttal angles and page-placement suggestions
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md`
