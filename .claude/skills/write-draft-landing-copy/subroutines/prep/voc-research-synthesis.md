# Subroutine: prep/voc-research-synthesis

## Purpose

Turn raw VOC inputs into one research document that rankings, objections, sticky phrases, and strategic notes can flow from during copy drafting.

## When to Use

Invoke during Phase 2a after `extraction/voc-phrases.md` has produced raw customer language or when equivalent VOC material is already available. This subroutine can run in parallel with awareness classification and feeds downstream copy decisions with ranked language patterns.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `voc_phrases` | file | No | `/.claude/skills/write-draft-landing-copy/subroutines/extraction/voc-phrases.md` output or equivalent extracted VOC document. |
| `testimonials` | file | No | `/.spec/shared/business/voc/testimonials.md` with direct customer language. |
| `voc_research` | file | No | `/.spec/shared/business/voc/research.md` with interviews, surveys, or notes. |
| `campaign_brief` | file | Yes | `/.spec/shared/business/campaigns/brief.md` for offer framing and traffic context. |
| `proper_noun_allowlist` | object | No | Approved names, credentials, affiliations, and testimonial attributions derived from campaign, testimonial, VOC, or brand sources. |

## Process

### Step 1: Confirm Source Quality

List which VOC sources are present. If none are present, continue with inferred patterns only and carry the warning `based on inferred VOC data` into every synthesis section. Do not invent direct quotations.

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

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md` as one consolidated markdown document. Each H2 contains ranked items and short reasoning notes, plus the VOC warning whenever the synthesis is inferred instead of quoted.

## Validation

- [ ] States whether VOC was present or absent
- [ ] Uses H2 sections for pain points, desires, objections, sticky phrases, and synthesis notes
- [ ] Includes rebuttal angles and page-placement suggestions
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md`
