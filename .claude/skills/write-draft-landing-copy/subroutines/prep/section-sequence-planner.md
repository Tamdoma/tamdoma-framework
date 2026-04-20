# Subroutine: prep/section-sequence-planner

## Purpose

Define the conversion-first section order the landing page should use so copy drafting and mockup work inherit one stable page flow.

## When to Use

Invoke during Phase 2a after `prep/awareness-stage-classifier` has set the copy mode. This subroutine documents the runtime dependency on `awareness-and-offer-mode.md` and produces the section sequence consumed by `prep/trust-signal-planner`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief` | file | Yes | `/.spec/shared/business/campaigns/brief.md` with offer, promise, and campaign angle. |
| `awareness_mode` | file | Yes | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md` with the approved copy mode. |
| `voc_synthesis` | file | No | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md` for objection and proof pressure. |

## Process

### Step 1: Choose the Default Sequence

Use the copy mode to pick the default structure:

| Copy Mode | Default Sequence |
|-----------|------------------|
| `Short` | hero -> benefits -> proof -> CTA |
| `Long` | hero -> problem -> agitate -> solution -> benefits -> mechanism -> proof -> CTA -> FAQ |

Reference Joanna Wiebe's PAS and Why-Try-Buy structures by name when explaining the long-form logic.

### Step 2: Adapt the Sequence to Campaign Reality

Apply these adjustments only when the campaign calls for them:

| Condition | Adaptation |
|-----------|------------|
| Heavy proof available | Move proof earlier |
| Strong brand recognition | Shorten agitation |
| Technical product | Add mechanism in short mode |
| High objection count | Add FAQ in short mode |
| Free or low-commitment offer | Remove price-focused sections |

### Step 3: Write the Ordered Section List

Return a numbered list of section names with one-line rationale per section. Do not take `trust-signal-plan.md` as input; this file defines the sequence that trust planning must follow.

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md` as a numbered section list with:
- section name
- why it appears in that position
- any applied adaptation notes

## Validation

- [ ] Reflects the copy mode from `awareness-and-offer-mode.md`
- [ ] Removes the old `trust-signal-plan.md` dependency from the stub
- [ ] Produces a numbered section list with section names
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md`
