# Product Page Guide (Structure, Variants, Cross-Sell)

## Product Page Required Elements

Every product page must include these elements for both user experience and SEO:

### 1. Product Title (H1)

| Guideline | Example |
|-----------|---------|
| Descriptive, includes key attributes | "Sony WH-1000XM5 Wireless Noise-Cancelling Headphones" |
| Matches what users search for | Not internal SKU name ("SKU-WH5-BLK") |
| Unique across the catalog | No two products share the same H1 |
| 50-70 characters | Long enough to be descriptive, short enough for search results |

### 2. Product Description

| Guideline | Detail |
|-----------|--------|
| **Minimum length** | 150 words of unique description |
| **Unique content** | Do NOT copy manufacturer descriptions (Google canonicalizes duplicates — not a penalty) |
| **Structure** | Opening paragraph (what it is + key benefit) → Features → Use cases |
| **Voice** | Write for the customer, not the manufacturer |
| **Keywords** | Include primary keyword naturally, plus 2-3 secondary variations |

**Good description pattern:**
```
[Opening: What the product is and who it's for]
[Paragraph: Key features and benefits in customer language]
[Paragraph: Use cases or scenarios where this product excels]
[Paragraph: What's included / what to expect]
```

### 3. Price

| Element | Guideline |
|---------|-----------|
| Current price | In the first phone screen together with a way to buy (the finished-site review measures the first 800 CSS px of a 360x800 capture). See First-Screen Outcome (Price and Buy Action) |
| Compare-at price | Show original price if on sale (with strikethrough) |
| Currency | Display with currency symbol, match store locale |
| Price per unit | If applicable (e.g., "$2.50/oz") |
| Availability | "In Stock", "Low Stock", "Out of Stock" near price |

### 4. Product Images

| Guideline | Detail |
|-----------|--------|
| **Minimum** | 3 images per product |
| **Primary image** | Product on white/clean background, shows full product |
| **Additional images** | Different angles, lifestyle/context shots, detail close-ups |
| **Alt text** | Descriptive, includes product name + distinguishing detail |
| **Format** | WebP with JPEG fallback, optimized for web |
| **Zoom** | Enable zoom/lightbox on click |

### 5. Add-to-Cart CTA

| Guideline | Detail |
|-----------|--------|
| **Visibility** | In the first phone screen together with the price, never by shortening the title, hiding required options or hiding the consent banner. See First-Screen Outcome (Price and Buy Action) |
| **Button text** | "Add to Cart" (standard), "Pre-Order" (if not yet available) |
| **Variant selection** | User must select required variants before CTA is active |
| **Feedback** | Visual confirmation when item is added (drawer, modal, or animation) |
| **Quantity selector** | Allow quantity adjustment before adding |

### First-Screen Outcome (Price and Buy Action)

The first phone screen must show the price and a way to buy. The finished-site review measures the first 800 CSS px of a 360x800 capture, so the outcome is judged on that measured area, not on the desktop layout.

| Valid variation | Detail |
|-----------------|--------|
| Sticky buy bar | A buy bar visible at load counts as the way to buy |
| Price only in that bar | The bar may carry the only above-fold price |
| "Choose options" step | When the product needs a choice before Add to Cart, the first screen shows that step |
| Pre-order or sold-out state | Shown clearly in place of the buy action |
| Taller gallery | The gallery may run past the first screen when the title and price still fit |

Never fit the first screen by shortening the title, hiding required options or hiding the consent banner.

A dismissible consent banner that covers the buy action is judged in its dismissed state. First-visit coverage is its own finding, not a first-screen defect. An undismissable overlay, or a buy action still covered after dismissal, is a defect.

### 6. Specifications / Features Table

| Guideline | Detail |
|-----------|--------|
| **Format** | Structured table (label: value pairs) |
| **Content** | All technical specifications relevant to purchase decision |
| **Consistency** | Same spec categories across products in same category |
| **Searchability** | Specs should be text (not images) for search indexing |

**Example:**
| Spec | Value |
|------|-------|
| Weight | 250g |
| Battery Life | 30 hours |
| Connectivity | Bluetooth 5.2, 3.5mm |
| Noise Cancellation | Active (adaptive) |

### 7. Reviews / Ratings

| Guideline | Detail |
|-----------|--------|
| **Display** | Star rating + review count near title and in review section |
| **Schema markup** | AggregateRating for rich snippets in search results |
| **Sort/filter** | Allow sorting by rating, date, helpfulness |
| **Verified purchases** | Badge for reviews from verified buyers |
| **Response** | Business should respond to negative reviews |

## Variant Handling

### Same URL with Selector

Color, size, material, and other variants should use the **same URL** with an on-page selector — not separate pages.

```
CORRECT:
/products/classic-t-shirt/            ← One URL, color/size selector on page

INCORRECT:
/products/classic-t-shirt-red/        ← Separate page per variant
/products/classic-t-shirt-blue/       ← Duplicate content, wasted crawl budget
/products/classic-t-shirt-small/      ← Thin pages with identical descriptions
```

### When Variants Warrant Separate Pages

In rare cases, variants are different enough to justify separate URLs:

| Scenario | Example | Approach |
|----------|---------|----------|
| Significantly different products | Phone 128GB vs 256GB with different features | Separate URLs, unique content per page |
| Different target keywords | "Men's Running Shoes" vs "Women's Running Shoes" | Separate URLs, different keywords |
| Different price points with different descriptions | Basic Plan vs Premium Plan | Separate URLs (these are different products) |

### Canonical URLs for Variants

If variants do have separate URLs (e.g., from URL parameters), use canonical tags:

```
/products/classic-t-shirt/?color=red     → canonical: /products/classic-t-shirt/
/products/classic-t-shirt/?color=blue    → canonical: /products/classic-t-shirt/
/products/classic-t-shirt/?size=medium   → canonical: /products/classic-t-shirt/
```

### Variant Image Updates

When a user selects a variant (e.g., changes color), the product images should update to show the selected variant. This is a UX requirement, not an SEO concern — it happens client-side on the same URL.

## SEO for Product Pages

### Title Tag Formula

`[Product Name] - [Key Attribute] | [Brand/Store Name]`

**Examples:**
- "Sony WH-1000XM5 Wireless Headphones | AudioShop"
- "Classic Cotton T-Shirt - Organic | EcoWear"

### Meta Description Formula

`[Action verb] the [product name]. [Key benefit]. [Feature highlight]. [Availability/shipping note].`

**Example:**
"Shop the Sony WH-1000XM5 wireless headphones. Industry-leading noise cancellation with 30-hour battery life. Free shipping on orders over $50."

### Keyword Targeting

| Keyword Type | Pattern | Example |
|-------------|---------|---------|
| **Primary** | `[product name]` | "Sony WH-1000XM5" |
| **Secondary** | `buy [product name]` | "buy Sony WH-1000XM5" |
| **Category** | `[product type]` | "wireless noise-cancelling headphones" |
| **Long-tail** | `[product name] [attribute]` | "Sony WH-1000XM5 battery life" |

### Unique Descriptions Are Critical

| Do | Do Not |
|----|--------|
| Write original descriptions per product | Copy manufacturer boilerplate text |
| Highlight what makes this product unique | Use the same template for all products |
| Include use cases and benefits | List only technical specifications |
| Write naturally with keywords woven in | Keyword-stuff the description |

## Schema Markup

### Required Structured Data

Implement these Schema.org types on every product page:

#### Product Schema
```json
{
  "@type": "Product",
  "name": "Sony WH-1000XM5",
  "description": "Wireless noise-cancelling headphones...",
  "image": ["url1.jpg", "url2.jpg"],
  "brand": { "@type": "Brand", "name": "Sony" },
  "sku": "WH1000XM5",
  "offers": {
    "@type": "Offer",
    "price": "348.00",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock",
    "url": "https://example.com/products/sony-wh-1000xm5/"
  }
}
```

#### AggregateRating (If Reviews Exist)
```json
{
  "@type": "AggregateRating",
  "ratingValue": "4.7",
  "reviewCount": "1243"
}
```

#### Review (Individual Reviews)
```json
{
  "@type": "Review",
  "author": { "@type": "Person", "name": "Reviewer Name" },
  "datePublished": "2026-01-15",
  "reviewRating": { "@type": "Rating", "ratingValue": "5" },
  "reviewBody": "Review text..."
}
```

### Rich Snippet Benefits

Properly implemented schema can trigger:
- Star ratings in search results
- Price display in search results
- Availability status in search results
- Product image in search results (Google Shopping)

## Cross-Sell Patterns

### Frequently Bought Together

| Attribute | Guideline |
|-----------|-----------|
| **Data source** | Cart analysis — products commonly purchased in same order |
| **Display** | 2-3 complementary products with combined price |
| **Placement** | Below add-to-cart area or in cart drawer |
| **Example** | Camera → Memory card + Camera bag + Extra battery |

### Customers Also Viewed

| Attribute | Guideline |
|-----------|-----------|
| **Data source** | Browse behavior — products viewed in same session |
| **Display** | Horizontal carousel of 4-8 products |
| **Placement** | Below product details section |
| **Example** | Sony WH-1000XM5 → Bose QC45, AirPods Max, Sennheiser Momentum 4 |

### Complete the Look

| Attribute | Guideline |
|-----------|-----------|
| **Data source** | Manual curation by merchandising team |
| **Display** | Styled outfit/setup with individual product links |
| **Placement** | Mid-page, with lifestyle imagery |
| **Example** | Blazer → Matching pants + Dress shirt + Belt + Shoes |
| **Best for** | Fashion, home decor, electronics setups |

### You May Also Like

| Attribute | Guideline |
|-----------|-----------|
| **Data source** | Algorithmic — similar attributes, same category, collaborative filtering |
| **Display** | Horizontal carousel of 4-8 products |
| **Placement** | Bottom of page, before footer |
| **Example** | Running shoes → Other running shoes in similar price range |

## Upsell Patterns

### Upgrade to Premium

| Attribute | Guideline |
|-----------|-----------|
| **Trigger** | User viewing standard/basic version of a product |
| **Display** | Comparison callout showing premium benefits |
| **Placement** | Near price/variant selector |
| **Example** | "Upgrade to Pro for $50 more — includes extended warranty and premium case" |

### Also Available In

| Attribute | Guideline |
|-----------|-----------|
| **Trigger** | Product has premium variants (better material, larger size, bundle) |
| **Display** | Link or selector showing upgrade options |
| **Placement** | Variant selector area |
| **Example** | "Also available in: Leather ($149) | Canvas ($89)" |

## Out-of-Stock Handling

### Keep the Page Live

**Never 404 an out-of-stock product page.** The page has SEO equity, backlinks, and user bookmarks.

| Action | Implementation |
|--------|---------------|
| **Keep page indexed** | Do not add noindex or redirect to 404 |
| **Update availability** | Show "Out of Stock" clearly, update schema to `OutOfStock` |
| **Remove from category listings** | Optionally hide from category pages, or move to end with "Out of Stock" badge |
| **Back-in-stock notification** | Offer email signup: "Notify me when back in stock" |
| **Show alternatives** | Display similar in-stock products prominently |

### Permanently Discontinued Products

| Action | Implementation |
|--------|---------------|
| **301 redirect** | Redirect to the closest replacement product or parent category |
| **Timing** | Keep the page live for 3-6 months after discontinuation, then redirect |
| **Schema** | Update to `Discontinued` availability |

## Product Page Content Depth Summary

| Element | Minimum Requirement |
|---------|-------------------|
| Unique description | 150 words |
| Product images | 3 images |
| Specifications table | All relevant specs for purchase decision |
| Reviews/ratings | Display if available, solicit if not |
| Cross-sell modules | At least one cross-sell pattern implemented |
| Schema markup | Product + Offer at minimum |
| Breadcrumb | Full taxonomy path |
