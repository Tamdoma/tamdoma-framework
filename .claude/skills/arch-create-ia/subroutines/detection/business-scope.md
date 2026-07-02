# Subroutine: detection/business-scope

## Purpose

Determine business scope for IA process routing: LOCAL vs NATIONAL vs ECOMMERCE, plus `has_ecommerce` flag.

## When to Use

Invoke before detection/business-type to determine which IA branch to follow. This is the first detection step that decides whether the local business IA applies or a national/ecommerce IA is needed.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_description` | string | Yes | Description of the business |
| `business_info.revenue_model` | string | No | How the business makes money |
| `business_info.customer_type` | string | No | Who buys (consumers, businesses, both) |
| `business_info.delivery_model` | string | No | How product/service reaches customer |
| `business_info.geographic_focus` | string | No | Where the business operates |

## Process

### LOCAL Indicators

Business serves a specific geographic area with physical presence:
- Physical storefront or office where customers visit
- Serves specific cities, counties, or metro areas
- Walk-in customers or local service calls
- Local service area (radius-based or county-based)
- Geo-targeted keywords matter (e.g., "dentist in Summit NJ")
- Revenue tied to local foot traffic or local service delivery
- Google Business Profile is a primary marketing channel

**Examples:** dentists, restaurants, plumbers, salons, gyms, landscapers, auto repair

### NATIONAL Indicators

Business serves an entire country or multiple regions without geographic constraint:
- Serves entire country or multiple regions
- No physical customer-facing locations (or locations are irrelevant to service)
- SaaS, media, subscription, or consulting model
- Brand-focused not location-focused
- Topical authority keywords matter (e.g., "best project management software")
- Revenue not tied to any specific geography
- Content marketing and thought leadership drive traffic

**Examples:** SaaS companies, media brands, national consulting firms, online education platforms, subscription services

### ECOMMERCE Indicators

Business primarily sells products online:
- Primary revenue from product sales online
- Product catalog is central to the business
- Shopping cart and checkout are core functionality
- Product-focused keywords (e.g., "organic cotton t-shirts")
- Category and product pages drive majority of traffic
- Inventory management is a core concern
- Product reviews and comparisons are key content

**Examples:** online retailers, fashion brands, electronics stores, specialty food shops, marketplace sellers

### has_ecommerce Flag

Set `has_ecommerce = true` if the business sells physical or digital products online, **regardless of primary scope**:

| Business | Scope | has_ecommerce | Reasoning |
|----------|-------|---------------|-----------|
| Local bakery with online ordering | LOCAL | true | Primary scope is local, but sells products online |
| SaaS company with merch store | NATIONAL | true | Primary scope is national, but has an online store |
| Plumber with no online sales | LOCAL | false | No products sold online |
| Online clothing retailer | ECOMMERCE | true | E-commerce is the primary scope |
| National media site, no store | NATIONAL | false | No products sold online |

### Detection Flow

1. Extract geographic focus and delivery model from input
2. Check for LOCAL indicators first (most common case)
3. Check for ECOMMERCE indicators (product catalog as primary driver)
4. Check for NATIONAL indicators (brand/topical focus)
5. Evaluate `has_ecommerce` independently of primary scope
6. If ambiguous, ask user: "Is your business primarily local (serving specific cities/areas), national (serving the whole country), or focused on e-commerce (selling products online)?"

### Ambiguous Cases (Ask User)

Indicators alone cannot settle these cases; ask the user which pole applies before routing:

- Franchise businesses: one location's site (LOCAL) or the national brand site (NATIONAL)
- Regional chains: a small footprint (2-3 states) can still be LOCAL; a wide footprint (10+ states) points to NATIONAL
- Online service providers: geo-specific targeting (LOCAL) or no geo-targeting (NATIONAL)
- Hybrid retail: physical store plus significant online sales — LOCAL with `has_ecommerce = true` or ECOMMERCE, depending on which revenue stream is primary

## Output

Returns:
- `scope`: "LOCAL" | "NATIONAL" | "ECOMMERCE"
- `has_ecommerce`: boolean
- `confidence`: "high" | "medium" | "ambiguous"
- `clarification_needed`: boolean

## Validation

- [ ] Business description analyzed for geographic signals
- [ ] Revenue model evaluated
- [ ] Delivery model checked
- [ ] Scope determined or flagged ambiguous
- [ ] has_ecommerce flag set independently of scope
- [ ] User asked if ambiguous
- [ ] Final scope confirmed
