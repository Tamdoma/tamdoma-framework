# Subroutine: detection/business-model

## Purpose

Classify business model within national scope to determine nav structure and page types.

## When to Use

Invoke after detection/business-scope returns `scope = NATIONAL`. This determines whether the IA follows B2B patterns (solutions + industries), B2C patterns (products + content), B2B2C patterns (partner + consumer), or D2C patterns (brand + product).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_description` | string | Yes | Description of the business |
| `revenue_model` | string | Yes | How the business makes money |
| `customer_type` | string | Yes | Who buys (businesses, consumers, both) |

## Process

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

### Detection Flow

1. Identify who the buyer is (business or consumer)
2. Check if there is a channel/partner layer
3. Determine if the business manufactures its own products
4. Match against indicator lists above
5. If ambiguous, ask: "Does your business sell to other businesses (B2B), directly to consumers (B2C), through partners to consumers (B2B2C), or manufacture your own products sold directly (D2C)?"

## Output

Returns:
- `business_model`: "B2B" | "B2C" | "B2B2C" | "D2C"
- `confidence`: "high" | "medium" | "ambiguous"

## Validation

- [ ] Customer type identified (business vs consumer)
- [ ] Revenue model analyzed
- [ ] Channel/partner layer checked
- [ ] Own-brand manufacturing checked
- [ ] Model determined or flagged ambiguous
- [ ] User asked if ambiguous
- [ ] Final model confirmed
