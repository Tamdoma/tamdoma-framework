---
created: 2026-11-17
skill: arch-create-ia
business-type: ecommerce
ecommerce-model: DTC
status: draft
project: ecommerce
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
│   │   ├── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │   │   └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha 100g"
│   │   └── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam"
│       │   └── 🛒 Assam 100 g | /products/assam-100g | PRODUCT | PRODUCT | "assam 100g"
│       └── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
├── 📂 Our Story | /about | CUSTOM | CUSTOM | "about fernhollow tea"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | "fernhollow tea order tracking"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact fernhollow tea"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "fernhollow tea shipping"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "fernhollow tea returns"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

Index status: `/cart` and `/checkout` are noindex. Every other row is indexable.

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea (`/shop/green-tea`) | Sencha (`/shop/sencha`), Matcha (`/shop/matcha`) | 1 (Sencha 100 g) |
| Black Tea (`/shop/black-tea`) | Assam (`/shop/assam`), Earl Grey (`/shop/earl-grey`) | 1 (Assam 100 g) |

The catalog holds 2 recorded products, so the taxonomy stays at Departments → Categories → Products with one canonical parent per product. No collections: no product needs a second path.

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| None planned | A buying guide needs at least 3 product links and a category with 5 or more products. No category meets that yet. |

Category cross-links: each department links to its two categories, and each category links back to its department and to the sibling category.

## Handoff Notes

### Decisions

- No merges. `plan-pages.ts` keeps every service pair on its own page: 10 pairs share 0 real competitor pages (keep band), and the 5 pairs with assam are thin because the assam read has no real competitor.
- Homepage/offering keyword: the homepage term "matcha" is also the Matcha category's query. `/shop/matcha` holds "matcha" because its read ranks tea sellers' matcha pages and the store sells green and black tea, not only matcha. `/` takes "loose leaf tea", the business's own description in `business/info.md`.
- Categories follow the recorded departments and categories (`products/departments/*.md`). Each category answers a browse query that differs from its product's size-specific name ("sencha green tea" vs "sencha 100g", "assam" vs "assam 100g").
- DTC model (`facts/market.yaml`): nav uses Shop and Our Story. No Brands, Deals, Collections or Guides hubs, because no records or pages fill them.
- No kept live URLs: the business records list no live site.

### Open

- Unread pages: none. All 7 page keys have a current ok read.
- Title suggestion for assam (read `united-states--assam`): none, reason `no_titles`. The read has 0 real competitors: Google reads "assam" as the Indian state (Wikipedia, Britannica, state and tourism portals, news). The category keeps "assam" per the page plan. Consider "assam tea" (volume 22200, higher than "assam" at 18100) through the targeted route.
- Geo pages: none (`geo_areas` is empty). Refused areas: none.
- Matcha and Earl Grey categories have no product records yet. Add product records so these categories list products.
- Accounts and wishlist: no record says whether the store has customer accounts or wishlists, so `/account`, `/account/orders` and `/account/wishlist` are not planned. Confirm and add them through the targeted route if accounts exist.
- Buying guides and comparisons are deferred until a category holds 5 or more products. Candidate queries from `phrases.yaml`: "ceremonial grade matcha" (90500), "best matcha powder" (12100), "decaf green tea" (18100).
- Recorded-fact conflicts: none.
