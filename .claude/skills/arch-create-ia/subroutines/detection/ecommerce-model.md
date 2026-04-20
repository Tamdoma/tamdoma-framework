# Subroutine: detection/ecommerce-model

## Purpose

Classify e-commerce model within ecommerce scope to determine catalog structure, page types, and navigation patterns.

## When to Use

Invoke after detection/business-scope returns `scope = ECOMMERCE`. This determines whether the IA follows B2C retail patterns (multi-brand catalog), DTC patterns (own-brand focus), marketplace patterns (seller platform), or B2B commerce patterns (wholesale portal).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_description` | string | Yes | Description of the business |
| `product_type` | string | Yes | What is sold (physical, digital, both) |
| `seller_model` | string | Yes | Who supplies products (own-brand, resale, third-party sellers) |

## Process

### B2C Retail

Multi-brand retailer that resells others' products (Amazon-style):
- Resells products from multiple brands
- Curated catalog across categories
- Brand is the retailer, not the manufacturer
- Competitive pricing and selection are key differentiators
- Product comparison and filtering are core UX needs

**Nav patterns:** Shop by Category, Brands, Deals, New Arrivals, Account
**Key page types:** Category pages, Brand pages, Product detail pages, Comparison pages
**URL pattern:** `/shop/[category]/[product]/`

### DTC (Direct-to-Consumer)

Own-brand manufacturer selling directly (Warby Parker-style):
- Sells own-brand products only
- Manufacturer or creator selling direct
- Strong brand narrative and design aesthetic
- Fewer SKUs but deeper product storytelling
- Brand experience is the differentiator, not selection

**Nav patterns:** Shop, Our Story, Reviews, Materials/Process, Account
**Key page types:** Product pages (rich), Brand story, Process/materials, Lookbook/gallery
**URL pattern:** `/shop/[product]/` or `/products/[product]/`

### Marketplace

Platform connecting sellers and buyers (Etsy-style):
- Platform hosts third-party sellers
- Takes commission or listing fees
- Seller profiles and ratings are core features
- Trust and discovery are key UX challenges
- Two-sided content: seller tools + buyer experience

**Nav patterns:** Browse, Categories, Seller Hub, How It Works, Account
**Key page types:** Seller profile pages, Category browse, Search results, Trust/safety pages
**URL pattern:** `/shop/[seller]/[product]/` or `/c/[category]/`

### B2B Commerce

Wholesale portal for business purchasing (Grainger-style):
- Sells to businesses, not consumers
- Bulk pricing, quote requests, net terms
- Account-based purchasing with approval workflows
- Technical specifications and compliance docs matter
- Reorder and procurement integration are key features

**Nav patterns:** Products, Industries, Solutions, Account/Orders, Request Quote
**Key page types:** Product catalog, Spec sheets, Industry solutions, Account dashboard
**URL pattern:** `/products/[category]/[product]/`

### Detection Flow

1. Identify who supplies the products (own-brand vs resale vs third-party)
2. Identify who buys (consumers vs businesses)
3. Check if the platform hosts multiple sellers
4. Match against indicator lists above
5. If ambiguous, ask: "Does your e-commerce business resell other brands' products (B2C retail), sell your own manufactured products directly (DTC), host third-party sellers on a platform (marketplace), or sell wholesale to businesses (B2B commerce)?"

## Output

Returns:
- `ecommerce_model`: "B2C" | "DTC" | "MARKETPLACE" | "B2B"
- `confidence`: "high" | "medium" | "ambiguous"

## Validation

- [ ] Product type identified (physical, digital, both)
- [ ] Seller model analyzed (own-brand, resale, third-party)
- [ ] Buyer type confirmed (consumer vs business)
- [ ] Platform vs direct-sell checked
- [ ] Model determined or flagged ambiguous
- [ ] User asked if ambiguous
- [ ] Final model confirmed
