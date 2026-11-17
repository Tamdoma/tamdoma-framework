# Subroutine: detection/business-model

## Purpose

Read the recorded business model for national scope; it sets nav structure and page types.

## When to Use

Invoke on the `national-brand` route. The model decides whether the IA follows B2B patterns (solutions + industries), B2C patterns (products + content), B2B2C patterns (partner + consumer), or D2C patterns (brand + product).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_model` | string | Yes | `facts/market.yaml` under `business_data_path` |

## Process

1. Read `business_model` from `facts/market.yaml`.
2. When the file or the field is missing, or the value is not one of "B2B" | "B2C" | "B2B2C" | "D2C": `HALT: MISSING_BUSINESS_DATA: facts/market.yaml business_model`. The orchestrator's halt runbook adds the record through `admin-add-business-records` and reruns this phase.
3. Write the value as `business-model` in the deliverable frontmatter.
4. Follow the matching model pattern below.

## Model Patterns

### B2B Indicators

Business sells products or services to other businesses:
- Sells to businesses, not individual consumers
- Enterprise pricing or tiered plans by company size
- Demo/trial/sales-call model (not self-serve checkout)
- Account-based sales with dedicated reps
- Industry-specific solutions or vertical focus
- Content focuses on ROI, efficiency, compliance
- Decision involves multiple stakeholders

**Nav patterns:** Solutions, Industries, Resources, Pricing, Company, Contact/Demo
**Key page types:** Solution pages, Industry verticals, Case studies, Whitepapers

### B2C Indicators

Business sells directly to individual consumers:
- Sells to individual consumers
- Subscription or one-time purchase model
- Self-serve signup or purchase flow
- Consumer marketing (social, influencer, brand)
- Content focuses on lifestyle, benefits, personal value
- Single decision-maker purchase

**Nav patterns:** Products/Features, Pricing, Resources/Blog, About, Get Started
**Key page types:** Feature pages, Pricing comparison, Blog/guides, About/mission

### B2B2C Indicators

Business sells through channel partners to reach end consumers:
- Sells through channel partners to end consumers
- Has both a partner portal and consumer-facing presence
- Partners resell, distribute, or white-label the product
- Revenue from both partner fees and end-consumer transactions
- Content serves two audiences: partners and consumers

**Nav patterns:** For Partners, For Consumers, Solutions, Resources, Company
**Key page types:** Partner program page, Partner directory, Consumer landing pages, Joint case studies

### D2C Indicators

Manufacturer selling directly to consumers, bypassing traditional retail:
- Manufacturer or creator selling own-brand products
- Bypasses retail middlemen
- Own-brand products only (not reselling others)
- Strong brand storytelling and origin narrative
- Direct relationship with end consumer
- Often subscription or loyalty-based retention

**Nav patterns:** Shop, Our Story, Reviews, Blog/Journal, About
**Key page types:** Product pages, Brand story, Customer reviews, Lifestyle content

## Output

Returns:
- `business_model`: "B2B" | "B2C" | "B2B2C" | "D2C"

## Validation

- [ ] `business_model` read from `facts/market.yaml`
- [ ] `business-model` written in the deliverable frontmatter
