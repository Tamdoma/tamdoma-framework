# Subroutine: prep/awareness-stage-classifier

## Purpose

Classify the audience into one awareness stage, separate offer commitment from awareness, and recommend the copy mode the landing page should use.

## When to Use

Invoke first in Phase 2a of `write-draft-landing-copy`. This subroutine has no upstream dependency and produces the copy-mode decision consumed by `prep/section-sequence-planner`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief_path` | file | Yes | `/.spec/shared/business/campaigns/brief.md` with offer, promise, and acquisition context. |
| `audience_path` | file | Yes | `/.spec/shared/business/goals/audience.md` with maturity, objections, and buying context. |
| `conversion_path` | file | Yes | `/.spec/shared/business/goals/conversion.md` with CTA friction and commitment level. |
| `context_note` | string | No | Campaign-specific observation that should influence the reasoning trace. |

## Process

### Step 1: Gather Classification Inputs

Read the campaign brief, audience notes, and conversion goal. Summarize the offer, the reader's current problem awareness, the CTA friction, and any context note before choosing.

### Step 2: Pick the Stage and Offer Commitment

Pick one awareness stage from the campaign inputs: `Unaware`, `Pain Aware`, `Solution Aware`, `Product Aware` or `Most Aware`.

Pick the offer commitment from the CTA:
- `Low`: free resource, soft opt-in or zero-risk click
- `Medium`: short form, low-friction trial or discovery call
- `High`: payment, contract, application or multi-step handoff

### Step 3: Recommend the Copy Mode

Base copy mode from the stage:
- `Unaware`, `Pain Aware`, `Solution Aware` -> `Long`
- `Product Aware`, `Most Aware` -> `Short`

Apply the offer commitment after the stage is chosen:
- `High` nudges borderline cases toward `Long`
- `Low` nudges borderline cases toward `Short`
- `Medium` keeps the base mode

### Step 4: Produce the Output Block

Write a structured result with:
- `Stage`
- `Offer commitment`
- `Recommended copy mode`
- `Reasoning trace`
- `Context note` when one was provided

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md` as:

```markdown
## Awareness Classification

**Stage:** [Unaware | Pain Aware | Solution Aware | Product Aware | Most Aware]
**Offer commitment:** [Low | Medium | High]
**Recommended copy mode:** [Short | Long]
**Reasoning trace:** [which campaign inputs drove the outcome]
**Context note:** [optional]
```

## Validation

- [ ] Names one awareness stage explicitly
- [ ] Separates offer commitment from awareness
- [ ] Resolves to `Short` or `Long` with a reasoning trace
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md`
