---
created: 2026-11-24
skill: arch-create-ia
business-type: ecommerce
ecommerce-model: DTC
status: draft
project: fernhollow-tea-co
---

# Fernhollow Tea Co. — Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 🛒 | PRODUCT |
| 📦 | CATEGORY (department/category) |
| ⚙️ | FUNCTIONAL (cart/checkout/order tracking) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "loose leaf tea"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "fernhollow tea shop"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │   │   └── 🛒 Sencha 100 g | /products/sencha | PRODUCT | PRODUCT | "fernhollow sencha"
│   │   └── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam tea"
│       │   └── 🛒 Assam 100 g | /products/assam | PRODUCT | PRODUCT | "fernhollow assam"
│       └── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
├── 📂 About | /about | CUSTOM | CUSTOM | "about fernhollow tea co"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact fernhollow tea co"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | "fernhollow tea order tracking"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "fernhollow tea shipping"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "fernhollow tea returns"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Catalog Taxonomy

| Department | Categories | Recorded products |
|-----------|-----------|---------------|
| Green Tea | Sencha, Matcha | 1 (Sencha 100 g) |
| Black Tea | Assam, Earl Grey | 1 (Assam 100 g) |

Indexing: `/cart` and `/checkout` are noindex. `/order-tracking`, `/shipping` and `/returns` are indexable. Filter, sort and page parameters on `/shop/*` canonical to the base category URL.

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| None planned | Each department has 1 recorded product, below the 5 a buying guide needs and the 2 in one category a comparison needs |

## Handoff Notes

### Decisions

- No merges. All 15 service pairs are `keep` with 0 shared competitor pages, so each of matcha, green tea, sencha, black tea, assam and earl grey keeps its own page.
- Homepage/offering keyword: the homepage term "matcha" is also the Matcha category's query. `/shop/matcha` holds "matcha" because Matcha is one category of four and the page-1 sellers for "matcha" (matcha.com, sugimotousa.com, tezumi.com) rank matcha pages. `/` takes "loose leaf tea", the store's own description in `business/info.md`.
- Assam keyword: `/shop/assam` holds "assam tea" (22,200/mo, a term in the assam group), not the head term "assam". All 16 saved results for "assam" are about the Indian state (Wikipedia, assam.gov.in, tourism and news sites). None sells tea, so "assam" is a place query a tea category cannot rank for.
- Taxonomy follows the recorded departments and categories (`products/departments/*.md`): 2 departments, 4 categories. Each category answers its own measured tea-type query, which differs from its product's brand-name query.
- Product URLs carry no size. "100 g" is the recorded size, so other sizes become selector variants on `/products/sencha` and `/products/assam`.
- No collections, buying guides, comparisons, brand pages or blog: 2 recorded products cannot fill them.
- No account, order history or wishlist pages: no record says the store has accounts or wishlists.
- No kept live URLs: the business records name no live site.

### Open

- Title suggestion for assam: none (`no_titles`). The "assam" read has 0 real competitors, so it gives no source titles and no volume. Consider changing the head term in `phrases.yaml` to "assam tea" and rerunning the Assam competition read: the current read gives the wireframe no tea-seller evidence.
- Unread pages: none.
- Geo pages and refused areas: none (no geo areas on this route).
- Matcha and Earl Grey have no product records. The catalog lists only 2 sample products, so catalog size, real product names and any further categories need records before the product layer is final.
- Accounts and wishlist: confirm whether the store offers them. If yes, add `/account`, `/account/orders` and `/account/wishlist`.
- "loose leaf tea" on `/` and the brand keywords on `/shop`, `/about`, `/contact`, `/order-tracking`, `/shipping` and `/returns` have no measured volume in `phrases.yaml`.
