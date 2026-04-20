# Subroutine: mapping/buying-guides

## Purpose

Plan content-commerce pages that drive organic traffic to products.

## When to Use

Invoke during ECOM-4 step of the e-commerce IA process.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `product_categories` | array | Yes | Product categories from catalog taxonomy |
| `top_products` | array | Yes | High-priority products with competitor overlap |
| `competitor_content` | array | No | Known competitor content pages for gap analysis |

## Process

### ECOM-4a: Plan Buying Guides

For each major product category, plan 1-2 buying guides:

**Buying guide title patterns:**
- "Best [Category] for [Use Case]" — targets commercial intent
- "How to Choose [Product Type]" — targets informational intent
- "[Category] Buyer's Guide [Year]" — targets decision-stage intent
- "[Number] Things to Know Before Buying [Product Type]" — targets early-stage intent

**Example for an electronics store:**
```
Category: Headphones
├── Guide: "Best Headphones for Working Out"
└── Guide: "How to Choose the Right Headphones"

Category: Speakers
├── Guide: "Best Bluetooth Speakers Under $100"
└── Guide: "How to Choose a Home Speaker System"
```

**Rules:**
- Each buying guide must link to at least 3 product pages within its category
- Guides should target keywords with informational or commercial intent
- Avoid guides for categories with fewer than 5 products (not enough to recommend)

### ECOM-4b: Plan Comparison Pages

For top competing products, plan comparison pages:

**Comparison title patterns:**
- "[Product A] vs [Product B]" — head-to-head comparison
- "[Product A] vs [Product B] vs [Product C]" — multi-product comparison (max 3)
- "Best [Category]: [Product A] vs [Product B]" — category-qualified comparison

**Rules:**
- Each comparison must link to all compared products
- Only compare products in the same category or solving the same problem
- Prioritize comparisons where at least one product is yours (if applicable)
- Comparisons between competitor products are valid for stores that carry multiple brands

### ECOM-4c: Assign URLs

| Content Type | URL Pattern | Example | pageType |
|-------------|-------------|---------|----------|
| Buying Guides | `/guides/[slug]/` | `/guides/best-headphones-for-working-out/` | BUYING-GUIDE |
| Comparisons | `/compare/[slug]/` | `/compare/product-a-vs-product-b/` | COMPARISON |

### ECOM-4d: Plan Supporting Blog Content

Plan blog posts that create an informational-to-commercial intent funnel:

```
Blog Post (Informational Intent)
  → Links to Buying Guide (Commercial Intent)
    → Links to Product Pages (Transactional Intent)
```

**Example funnel:**
```
Blog: "What is Noise Cancellation?" (informational)
  → Guide: "Best Noise-Cancelling Headphones" (commercial)
    → Product: Sony WH-1000XM5 (transactional)
    → Product: Bose QuietComfort 45 (transactional)
    → Product: Apple AirPods Max (transactional)
```

**Blog content prioritization:**
- Prioritize topics that support high-value product categories
- Target informational keywords that feed into buying guide keywords
- Each blog post should link to at least one buying guide or comparison page

### ECOM-4e: Map Cross-Links

For each content-commerce page, define explicit cross-links:

| From | To | Link Type |
|------|----|-----------|
| Buying Guide | Product pages (3+ per guide) | Product recommendations |
| Buying Guide | Related buying guides | "See also" links |
| Comparison | All compared products | Product links in comparison table |
| Comparison | Relevant buying guide | "Read our full guide" link |
| Blog Post | Buying guide or comparison | Intent escalation link |
| Category Page | Related buying guide | "Need help choosing?" link |

## Output

Returns:
- Content-commerce page list with URLs
- pageType assignments
- Product cross-link map (which content pages link to which products)
- Keyword targets for each content page
- Content funnel map (blog → guide → product)
- Competitor content gap analysis (if competitor_content provided)

## Validation

- [ ] Every buying guide links to at least 3 product pages
- [ ] Every comparison links to all compared products
- [ ] No orphaned content pages (pages without product cross-links)
- [ ] URLs follow `/guides/` and `/compare/` patterns
- [ ] No duplicate topics across buying guides
- [ ] Blog posts link to at least one guide or comparison
- [ ] Major product categories have at least one buying guide
