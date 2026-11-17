# Subroutine: detection/ecommerce-model

## Purpose

Read the recorded e-commerce model; it sets catalog structure, page types, and navigation patterns.

## When to Use

Invoke on the `ecommerce` route. The model decides whether the IA follows B2C retail patterns (multi-brand catalog), DTC patterns (own-brand focus), marketplace patterns (seller platform), or B2B commerce patterns (wholesale portal).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ecommerce_model` | string | Yes | `facts/market.yaml` under `business_data_path` |

## Process

1. Read `ecommerce_model` from `facts/market.yaml`.
2. When the file or the field is missing, or the value is not one of "B2C" | "DTC" | "MARKETPLACE" | "B2B": `HALT: MISSING_BUSINESS_DATA: facts/market.yaml ecommerce_model`. The orchestrator's halt runbook adds the record through `admin-add-business-records` and reruns this phase.
3. Write the value as `ecommerce-model` in the deliverable frontmatter.
4. Follow the matching model pattern below.

## Model Patterns

### B2C Retail

Multi-brand retailer that resells others' products (Amazon-style):
- Resells products from multiple brands
- Curated catalog across categories
- Brand is the retailer, not the manufacturer
- Competitive pricing and selection are key differentiators
- Product comparison and filtering are core UX needs

**Nav patterns:** Shop by Category, Brands, Deals, New Arrivals, Account
**Key page types:** Category pages, Brand pages, Product detail pages, Comparison pages
**URL pattern:** see the URL Rule in `kit/contracts.md`

### DTC (Direct-to-Consumer)

Own-brand manufacturer selling directly (Warby Parker-style):
- Sells own-brand products only
- Manufacturer or creator selling direct
- Strong brand narrative and design aesthetic
- Fewer SKUs but deeper product storytelling
- Brand experience is the differentiator, not selection

**Nav patterns:** Shop, Our Story, Reviews, Materials/Process, Account
**Key page types:** Product pages (rich), Brand story, Process/materials, Lookbook/gallery
**URL pattern:** see the URL Rule in `kit/contracts.md`

### Marketplace

Platform connecting sellers and buyers (Etsy-style):
- Platform hosts third-party sellers
- Takes commission or listing fees
- Seller profiles and ratings are core features
- Trust and discovery are key UX challenges
- Two-sided content: seller tools + buyer experience

**Nav patterns:** Browse, Categories, Seller Hub, How It Works, Account
**Key page types:** Seller profile pages, Category browse, Search results, Trust/safety pages
**URL pattern:** see the URL Rule in `kit/contracts.md`

### B2B Commerce

Wholesale portal for business purchasing (Grainger-style):
- Sells to businesses, not consumers
- Bulk pricing, quote requests, net terms
- Account-based purchasing with approval workflows
- Technical specifications and compliance docs matter
- Reorder and procurement integration are key features

**Nav patterns:** Products, Industries, Solutions, Account/Orders, Request Quote
**Key page types:** Product catalog, Spec sheets, Industry solutions, Account dashboard
**URL pattern:** see the URL Rule in `kit/contracts.md`

## Output

Returns:
- `ecommerce_model`: "B2C" | "DTC" | "MARKETPLACE" | "B2B"

## Validation

- [ ] `ecommerce_model` read from `facts/market.yaml`
- [ ] `ecommerce-model` written in the deliverable frontmatter
