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
| 📦 | CATEGORY (department/category) |
| ⚙️ | FUNCTIONAL (cart/checkout/order tracking) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "loose leaf tea"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "buy tea online"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   │   └── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │       └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha 100g"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
│       └── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam"
│           └── 🛒 Assam 100 g | /products/assam-100g | PRODUCT | PRODUCT | "assam 100g"
├── 📂 About | /about | CUSTOM | CUSTOM | "about fernhollow tea"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact fernhollow tea"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | "fernhollow tea order tracking"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "fernhollow tea shipping"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "fernhollow tea returns"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 2 | Shop, About |
| CATEGORY | 6 | Green Tea, Matcha, Sencha, Black Tea, Earl Grey, Assam |
| PRODUCT | 2 | Sencha 100 g, Assam 100 g |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 5 | Contact, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **19** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Brand intro, department entry points (Green Tea, Black Tea), featured products, shipping and returns promise |
| Shop | /shop | Department cards, category links, all products |
| Green Tea | /shop/green-tea | Department description, Matcha and Sencha category links, product grid |
| Matcha | /shop/matcha | Category description, product grid, link to Green Tea |
| Sencha | /shop/sencha | Category description, product grid, link to Green Tea |
| Black Tea | /shop/black-tea | Department description, Earl Grey and Assam category links, product grid |
| Earl Grey | /shop/earl-grey | Category description, product grid, link to Black Tea |
| Assam | /shop/assam | Category description, product grid, link to Black Tea |
| Sencha 100 g | /products/sencha-100g | Title, price and buy action in the first phone screen, description, specs, reviews, related products |
| Assam 100 g | /products/assam-100g | Title, price and buy action in the first phone screen, description, specs, reviews, related products |
| About | /about | Brand story |
| Contact | /contact | Contact form |
| Cart | /cart | Cart contents (noindex) |
| Checkout | /checkout | Checkout flow, one page in the IA (noindex) |
| Order Tracking | /order-tracking | Order lookup (indexable) |
| Shipping | /shipping | US-only shipping, 3-5 business days standard |
| Returns | /returns | 30-day returns on unopened tea |
| Privacy Policy | /privacy | Legal text |
| Terms of Service | /terms | Legal text |

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea | Matcha, Sencha | 1 (Sencha 100 g) |
| Black Tea | Earl Grey, Assam | 1 (Assam 100 g) |

Catalog size is 2 recorded products, under the 50-product flat threshold. The two departments and four categories still get pages because each answers its own `phrases.yaml` offering query, which no product answers. Each product has one canonical parent. Breadcrumbs follow the tree, for example Home > Shop > Green Tea > Sencha > Sencha 100 g.

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| None planned | Buying guides need at least 3 product links and comparisons need two products in one category. The catalog has 2 products in different categories. |

## Handoff Notes

### Decisions

- No merges. The script kept all 15 service pairs apart: 10 pairs share 0 real-competitor pages (keep band), and the 5 pairs with assam are kept because the assam read is thin.
- Homepage/offering keyword: the homepage term "matcha" is also the matcha offering query. `/shop/matcha` holds "matcha" because 2 of the 3 real competitors on that read rank a matcha category page and this store sells more than matcha. Home takes "loose leaf tea", the business description in `business/info.md`. That phrase has no volume in `phrases.yaml`.
- Shop hub takes "buy tea online" so it does not repeat the homepage keyword.
- No kept live URLs. The business records list no live site.
- No buying guides, comparisons or collections. The catalog has 2 products, below the 3-product minimum for a guide, and no records name a curated set.
- No account, order history or wishlist pages. The records do not say the store has accounts or wishlists.
- No pricing page and no deals page. No record supports them.

### Open

- Unread pages: none.
- Title suggestion for assam (read `united-states--assam`): none, reason `no_titles`. The read has 0 real competitors. Every result is about the Indian state (Wikipedia, government and tourism sites, news), so the head term "assam" does not match a tea buyer. "assam tea" (22,200) and "assam black tea" (14,800) are in the assam terms. A head-term change goes through the `targeted` route.
- Geo pages: none. `phrases.yaml` lists no geo areas.
- Refused areas: none.
- Pages not planned because of a recorded fact: none.
- Accounts: confirm whether the store will have customer accounts or wishlists. If yes, add `/account`, `/account/orders` and `/account/wishlist` as noindex FUNCTIONAL pages.
- Catalog: `products/catalog-overview.md` lists 2 sample products. Matcha and Earl Grey have no recorded product. Confirm the full product list so each category has products.
