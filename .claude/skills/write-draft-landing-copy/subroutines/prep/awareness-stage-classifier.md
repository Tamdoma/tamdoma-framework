# Subroutine: prep/awareness-stage-classifier

## Purpose

Classify the audience into one awareness stage, separate offer commitment from awareness, and recommend the copy mode the landing page should use.

## When to Use

Invoke first in Phase 2a of `write-draft-landing-copy`. This subroutine has no upstream dependency and produces the copy-mode decision consumed by `prep/section-sequence-planner`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `campaign_brief` | file | Yes | `/.spec/shared/business/campaigns/brief.md` with offer, promise, and acquisition context. |
| `audience_notes` | file | Yes | `/.spec/shared/business/goals/audience.md` with maturity, objections, and buying context. |
| `conversion_goal` | file | Yes | `/.spec/shared/business/goals/conversion.md` with CTA friction and commitment level. |
| `context_note` | string | No | Campaign-specific observation that should influence the reasoning trace, not the score. |

## Process

### Step 1: Gather Classification Inputs

Read the campaign brief, audience notes, and conversion goal. Summarize the offer, the reader's current problem awareness, the CTA friction, and any context note before scoring.

### Step 2: Ask the Fixed Awareness Questions

Use Joanna Wiebe's Stages of Awareness framing and Eugene Schwartz's original model by name when presenting the checkpoint.

1. **How does the audience describe its current state?**
   - "We do not see a problem yet." -> `Unaware +1`
   - "We know something is wrong but cannot name the cause." -> `Pain Aware +1`
   - "We know solutions exist and are comparing categories." -> `Solution Aware +1`
   - "We are comparing named products or providers." -> `Product Aware +1`
   - "We already know this offer and mostly need a reason to act now." -> `Most Aware +1`
2. **What would they search for today?**
   - General symptoms or curiosity -> `Unaware +1`
   - Problem-language searches -> `Pain Aware +1`
   - Category or approach searches -> `Solution Aware +1`
   - Brand or product comparisons -> `Product Aware +1`
   - Branded offer, coupon, or pricing terms -> `Most Aware +1`
3. **How familiar are they with this brand or product?**
   - No meaningful familiarity -> `Unaware +1`
   - Familiar with the pain, not the brand -> `Pain Aware +1`
   - Familiar with solution types, not this offer -> `Solution Aware +1`
   - Familiar with this offer as one option -> `Product Aware +1`
   - Familiar with this offer and its claim -> `Most Aware +1`
4. **What proof do they need before moving?**
   - Education that the problem is worth solving -> `Unaware +1`
   - Clarity about consequences and urgency -> `Pain Aware +1`
   - Why this solution category works -> `Solution Aware +1`
   - Why this offer beats alternatives -> `Product Aware +1`
   - Why now is the right time -> `Most Aware +1`
5. **How do they talk about alternatives?**
   - They are not comparing anything yet -> `Unaware +1`
   - They compare pain-management workarounds -> `Pain Aware +1`
   - They compare solution categories -> `Solution Aware +1`
   - They compare vendors, products, or plans -> `Product Aware +1`
   - They compare purchase timing, bonuses, or deal terms -> `Most Aware +1`
6. **What buying signal is strongest right now?**
   - Passive interest only -> `Unaware +1`
   - Desire to stop the pain soon -> `Pain Aware +1`
   - Interest in a solution shortlist -> `Solution Aware +1`
   - Intent to choose a provider soon -> `Product Aware +1`
   - Intent to buy or book immediately -> `Most Aware +1`
7. **How much commitment does the CTA ask for?**
   - Zero-risk click, free resource, or soft opt-in -> `Low commitment`
   - Short form, low-friction trial, or discovery call -> `Medium commitment`
   - Payment, contract, application, or multi-step handoff -> `High commitment`

### Step 3: Score and Resolve the Recommendation

Add one point for each awareness answer. The highest total wins. If two stages tie, favor the later-funnel stage only when Question 6 also points there; otherwise choose the earlier stage.

Set base copy mode from the winning stage:
- `Unaware`, `Pain Aware`, `Solution Aware` -> `Long`
- `Product Aware`, `Most Aware` -> `Short`

Apply the offer-commitment modifier after the stage is chosen:
- `High commitment` nudges borderline cases toward `Long`
- `Low commitment` nudges borderline cases toward `Short`
- `Medium commitment` keeps the base mode

### Step 4: Produce the Output Block

Write a structured result with:
- `Stage`
- `Score breakdown`
- `Offer commitment`
- `Recommended copy mode`
- `Reasoning trace`
- `Context note` when one was provided

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md` as:

```markdown
## Awareness Classification

**Stage:** [winning stage]
**Score breakdown:** Unaware [n], Pain Aware [n], Solution Aware [n], Product Aware [n], Most Aware [n]
**Offer commitment:** [Low | Medium | High]
**Recommended copy mode:** [Short | Long]
**Reasoning trace:** [which answers drove the outcome]
**Context note:** [optional]
```

## Validation

- [ ] Names one awareness stage explicitly
- [ ] Separates offer commitment from awareness scoring
- [ ] Resolves to `Short` or `Long` with a reasoning trace
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-offer-mode.md`
