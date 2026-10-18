# Subroutine: prep/trust-signal-planner

## Purpose

Map each available trust signal to the hesitation point and page section where it answers the reader's doubt.

## When to Use

Invoke during Phase 2a after `prep/section-sequence-planner` has produced the page order. This subroutine depends on `section-sequence.md` and translates that sequence into proof placement decisions.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief_path` | file | Yes | `/.spec/shared/business/campaigns/brief.md` with offer claims and promise intensity. |
| `audience_path` | file | Yes | `/.spec/shared/business/goals/audience.md` with objections and hesitation points. |
| `section_sequence` | file | Yes | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md` with ordered sections. |
| `testimonials_path` | file | No | `/.spec/shared/business/customers/testimonials.md` with proof language. |
| `brand_assets` | path | No | `/.spec/shared/business/brand/assets/` for logos, badges, or certifications. |

## Process

### Step 1: Inventory the Trust Signals

Sort available proof into these categories: testimonials, guarantees, certifications, partner logos, case studies, and statistics. If a category is empty, call it out explicitly.

### Step 2: Map Proof to Hesitation Points

Use the actual section sequence and place proof where the reader is most likely to hesitate:

| Hesitation Point | Recommended Placement | Trust Signal Types |
|------------------|-----------------------|--------------------|
| "Is this real?" | After hero claims | social proof, logos |
| "Does this work?" | After mechanism or solution | case studies, testimonials |
| "Can I trust these people?" | Near form or CTA | guarantees, certifications |
| "Is this worth the money?" | Near price or commitment ask | ROI stats, comparisons |

### Step 3: Produce a Placement Map

For each section in `section_sequence`, state:
- hesitation to answer
- trust asset to place there
- why the placement reduces risk at that moment

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/trust-signal-plan.md` as a trust-signal placement map with section assignments, hesitation type, and missing-category notes.

## Validation

- [ ] Uses `section_sequence` as a required input
- [ ] Maps proof to concrete sections and hesitation points
- [ ] Calls out empty trust categories instead of skipping them
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/trust-signal-plan.md`
