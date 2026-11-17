---
created: 2026-11-17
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
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "buy tea online"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   │   └── 📦 Sencha Green Tea | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │       └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha 100g"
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

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea | Matcha, Sencha | 1 recorded (Sencha 100 g) |
| Black Tea | Assam, Earl Grey | 1 recorded (Assam 100 g) |

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| None planned | Every category has fewer than 5 recorded products, below the buying-guide minimum, and no comparison has 2 recorded products in one category |

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages: 0 shared competitor pages on every pair (keep band), and every pair with Assam is thin because the Assam read has 0 real competitors.
- Homepage/offering keyword: the homepage term "matcha" is also the Matcha offering's query. `/shop/matcha` holds "matcha" because the page-1 competitors for it are matcha shops and matcha category pages, and a two-department tea store home does not answer it. Home takes "loose leaf tea", which names the business as recorded (online loose-leaf tea shop).
- Sencha and Assam are category pages with one recorded product each. The category query ("sencha green tea", "assam") is a browse query that differs from the product's own name ("sencha 100g", "assam 100g"), and the records call the 2 products samples, so the categories keep a stable home as the catalog grows.
- No collections, buying guides or comparisons: no product sits in two categories, and no category has enough recorded products to support a guide or comparison.
- Cart and checkout are noindex. Order tracking, shipping and returns stay indexable for brand queries.
- No kept live URLs: the business records list no live site.

### Open

- Assam keyword intent: every saved result for "assam" (pages 1 and 2) is about the Indian state (Wikipedia, Britannica, state and tourism portals, news). No result sells tea, so `/shop/assam` targets a query no shopper intent backs. Recommend replacing the head term with "assam tea" (22,200/mo, the largest term in the Assam group) or "assam black tea" (14,800/mo), then rereading the competition for the new term. Title suggestion: none (no_titles, read united-states--assam has 0 real competitors on page 1).
- Home keyword "loose leaf tea" has no volume in phrases.yaml. Confirm it or pick another home phrase.
- Matcha and Earl Grey have no recorded products. Their category pages need product records before build.
- Account, order history and wishlist pages are not planned: the business records do not say whether the store has customer accounts or wishlists.
- Unread pages: none. Geo pages: none. Refused areas: none. Recorded-fact conflicts: none.
