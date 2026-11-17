---
created: 2026-11-17
skill: arch-create-ia
business-type: ecommerce
ecommerce-model: DTC
status: draft
project: fernhollow-tea
---

# Fernhollow Tea Co. — Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 🛒 | PRODUCT |
| 📦 | CATEGORY (department/category/subcategory) |
| 🏷️ | COLLECTION (curated/brand) |
| 📖 | BUYING-GUIDE |
| ⚖️ | COMPARISON |
| ⚙️ | FUNCTIONAL (cart/checkout/account) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "loose leaf tea"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "green and black tea"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   │   └── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │       └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha loose leaf tea 100g"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
│       └── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam"
│           └── 🛒 Assam 100 g | /products/assam-100g | PRODUCT | PRODUCT | "assam loose leaf tea 100g"
├── 📂 Our Story | /about | CUSTOM | CUSTOM | "about fernhollow tea"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact fernhollow tea"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | "fernhollow tea order tracking"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "fernhollow tea shipping policy"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "fernhollow tea returns policy"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | 3 | Home, Shop, Our Story |
| PRODUCT | 2 | Sencha 100 g, Assam 100 g |
| CATEGORY | 6 | Green Tea, Matcha, Sencha, Black Tea, Earl Grey, Assam |
| COLLECTION | 0 | - |
| BUYING-GUIDE | 0 | - |
| COMPARISON | 0 | - |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 5 | Contact, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **19** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Hero with shop CTA, Green Tea and Black Tea department tiles, featured products, US shipping and 30-day returns strip, brand story teaser |
| Shop | /shop | Department tiles (Green Tea, Black Tea), category links, all products grid |
| Green Tea | /shop/green-tea | Category intro, Matcha and Sencha tiles, product grid, FDA disclosure |
| Matcha | /shop/matcha | Category intro, product grid, link back to Green Tea, FDA disclosure |
| Sencha | /shop/sencha | Category intro, product grid, link back to Green Tea, FDA disclosure |
| Black Tea | /shop/black-tea | Category intro, Earl Grey and Assam tiles, product grid, FDA disclosure |
| Earl Grey | /shop/earl-grey | Category intro, product grid, link back to Black Tea, FDA disclosure |
| Assam | /shop/assam | Category intro, product grid, link back to Black Tea, FDA disclosure |
| Sencha 100 g | /products/sencha-100g | Gallery, title, price (14.00 USD) and Add to Cart in first phone screen, description, specs, shipping and returns note, related products, FDA disclosure |
| Assam 100 g | /products/assam-100g | Gallery, title, price (12.00 USD) and Add to Cart in first phone screen, description, specs, shipping and returns note, related products, FDA disclosure |
| Our Story | /about | Brand story, sourcing, contact CTA |
| Contact | /contact | Contact form |
| Cart | /cart | Cart lines, quantity update, checkout CTA (noindex) |
| Checkout | /checkout | Single checkout flow (noindex) |
| Order Tracking | /order-tracking | Order lookup form |
| Shipping | /shipping | US-only shipping, 3-5 business day standard delivery |
| Returns | /returns | 30-day returns on unopened tea, how to return |
| Privacy Policy | /privacy | Legal prose |
| Terms of Service | /terms | Legal prose |

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea | Matcha, Sencha | 1 (Sencha 100 g) |
| Black Tea | Earl Grey, Assam | 1 (Assam 100 g) |

Breadcrumbs follow the tree: Home > Shop > Green Tea > Sencha > Sencha 100 g, and Home > Shop > Black Tea > Assam > Assam 100 g. Filters and sort stay as URL parameters, noindexed and canonical to the base category URL.

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| - | No buying guide or comparison is planned (see Decisions) |

## Handoff Notes

### Decisions

- No merges. plan-pages.ts kept every service pair on its own page. Pairs among matcha, green-tea, earl-grey, black-tea and sencha share 0 real competitor pages (keep band). Every pair with assam is kept because the assam read is thin (0 real competitors).
- Homepage/offering keyword: the homepage term "matcha" is also the matcha offering's query. The Matcha category (/shop/matcha) holds "matcha" because shops rank on that results page with matcha category and collection pages (shop.sugimotousa.com, tezumi.com). Home takes "loose leaf tea", which describes the whole store (green and black tea), not one category.
- Catalog depth: 2 recorded products, so the tree uses the 2 departments and 4 categories the business records name, with no subcategories. Each category answers a broader query than its products.
- No buying guides or comparisons: no category has 5 or more recorded products, so there is nothing to recommend yet. No /guides hub and no blog are planned.
- No collections: the 2 recorded products each have one category, so no cross-category grouping is needed.
- DTC model: About is labelled Our Story in navigation.
- Cart and checkout are noindex. Order tracking, shipping and returns stay indexable.
- No kept live URLs: the business records list no live site.

### Open

- Assam keyword intent: the "assam" read has 0 real competitors on page 1. Every result is about the Indian state (Wikipedia, Britannica, the state portal, tourism sites, news). A shopper does not search "assam" to buy tea. The page plan keeps the current head term "assam". The same service group holds "assam tea" (22,200) and "assam black tea" (14,800), both above "assam" (18,100). Recommend switching /shop/assam to "assam tea" through the targeted route.
- Title suggestions: assam is due (unsure: unknown_volume, thin read). No suggestion was possible because no page-1 result is a real competitor (none: no_titles). No other service is due.
- Unread pages: none. Geo pages: none. Refused areas: none.
- Matcha and Earl Grey have no product records. Their category pages are planned from the department records and will be empty until products are added.
- Accounts and wishlist: no business record says the store has customer accounts or a wishlist, so /account, /account/orders and /account/wishlist are not planned. Confirm and add them if the store supports them.
- No page was dropped because of a recorded fact.
