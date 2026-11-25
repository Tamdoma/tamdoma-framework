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

**Line Format:** `[emoji] Page Name | URL | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "loose leaf tea"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "green and black tea"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │   │   └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha 100 g"
│   │   └── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam"
│       │   └── 🛒 Assam 100 g | /products/assam-100g | PRODUCT | PRODUCT | "assam 100 g"
│       └── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
├── 📂 About | /about | CUSTOM | CUSTOM | "about fernhollow tea"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact fernhollow tea"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | "fernhollow tea order tracking"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "fernhollow tea shipping policy"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "fernhollow tea return policy"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

Index status: `/cart` and `/checkout` are `noindex`. Every other row is indexable.

## Catalog Taxonomy

| Department | Categories | Recorded products |
|-----------|-----------|---------------|
| Green Tea (`/shop/green-tea`) | Sencha, Matcha | Sencha 100 g (under Sencha) |
| Black Tea (`/shop/black-tea`) | Assam, Earl Grey | Assam 100 g (under Assam) |

Departments and categories come from `products/departments/*.md`. Products come from `products/sample-products/*.md`. Each product has one parent and one URL. Variants (sizes) stay on the product URL as on-page selectors.

## Content-Commerce Map

No buying guide or comparison page is planned. Each category holds at most one recorded product, below the 5-product floor for a guide and the 3-product-link minimum per guide.

| Page | Links to |
|------|----------|
| Shop | Green Tea, Black Tea |
| Green Tea | Sencha, Matcha |
| Black Tea | Assam, Earl Grey |
| Sencha | Sencha 100 g |
| Assam | Assam 100 g |
| Sencha 100 g | Sencha (breadcrumb), Green Tea (related department) |
| Assam 100 g | Assam (breadcrumb), Black Tea (related department) |

## Handoff Notes

### Decisions

- No service pair merges. All 15 pairs of matcha, green-tea, earl-grey, black-tea, assam and sencha are `keep`: their reads share 0 real competitor pages.
- The homepage term `matcha` is also the matcha offering query. `/shop/matcha` holds "matcha" because shoppers searching it want matcha products, and the page-1 competitors rank matcha collection pages. `/` takes "loose leaf tea", which matches the store's recorded description (online loose-leaf tea shop).
- No kept live URLs. The business records name no live site.
- The taxonomy keeps the 2 departments and 4 categories the records list, even though only 2 sample products are recorded. Each category owns its own head term and read, so each answers a query different from its product (for example "sencha green tea" vs "sencha 100 g"). Cost: Matcha and Earl Grey ship with no recorded product.
- No collections or brand pages. The store sells its own brand (DTC) and the records define no curated sets.
- No buying guides or comparisons until a category holds at least 5 products.
- Contact is SECONDARY (form-only, no location details in the records).

### Open

- Unread pages: none. All 6 reads are ok.
- Title suggestion for assam: none (`no_titles`). The `assam` read has 0 real competitors on page 1. Its results are about the Indian state (Wikipedia, Britannica, state portal, tourism sites). The head term "assam" does not reach tea shoppers. Consider "assam tea" (volume 22,200) or "assam black tea" (14,800) from `phrases.yaml` through the `targeted` route.
- Geo pages: none (e-commerce route, `geo_areas` is empty).
- Refused areas: none.
- Pages not planned because a recorded fact contradicts them: none.
- Account, order history and wishlist pages are not planned. No record says the store supports accounts or wishlists. Add `/account`, `/account/orders` and `/account/wishlist` if it does.
- Matcha and Earl Grey have no recorded product. Confirm the products or drop the categories.
- "loose leaf tea" on `/` is not in `phrases.yaml`, so its volume is unknown.
