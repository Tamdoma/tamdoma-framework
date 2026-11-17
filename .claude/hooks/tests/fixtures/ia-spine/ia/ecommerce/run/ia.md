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
| ⚙️ | FUNCTIONAL (cart/checkout/order tracking) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "online tea shop"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "loose leaf tea"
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
| CUSTOM | 3 | Home, Shop, About |
| PRODUCT | 2 | Sencha 100 g, Assam 100 g |
| CATEGORY | 6 | Green Tea, Matcha, Sencha, Black Tea, Earl Grey, Assam |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 5 | Contact, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **19** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Brand intro, Green Tea and Black Tea department entries, featured products, shipping and returns promise |
| Shop | /shop | Department cards (Green Tea, Black Tea), all category links |
| Green Tea | /shop/green-tea | Department intro, Matcha and Sencha category cards, product grid, FDA disclosure |
| Matcha | /shop/matcha | Category intro, product grid, FDA disclosure |
| Sencha | /shop/sencha | Category intro, product grid, FDA disclosure |
| Sencha 100 g | /products/sencha-100g | Title, price (14.00 USD) and Add to Cart in the first phone screen, description, specs, reviews, cross-sell, FDA disclosure |
| Black Tea | /shop/black-tea | Department intro, Earl Grey and Assam category cards, product grid, FDA disclosure |
| Earl Grey | /shop/earl-grey | Category intro, product grid, FDA disclosure |
| Assam | /shop/assam | Category intro, product grid, FDA disclosure |
| Assam 100 g | /products/assam-100g | Title, price (12.00 USD) and Add to Cart in the first phone screen, description, specs, reviews, cross-sell, FDA disclosure |
| About | /about | Our story, how the tea is sourced |
| Contact | /contact | Contact form |
| Cart | /cart | Cart contents, quantity update, proceed to checkout (noindex) |
| Checkout | /checkout | Single checkout flow (noindex) |
| Order Tracking | /order-tracking | Order lookup form (indexable) |
| Shipping | /shipping | United States only, standard 3-5 business days |
| Returns | /returns | 30-day returns on unopened tea |
| Privacy Policy | /privacy | Legal text |
| Terms of Service | /terms | Legal text |

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea | Matcha, Sencha | 1 (Sencha 100 g under Sencha) |
| Black Tea | Earl Grey, Assam | 1 (Assam 100 g under Assam) |

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| None planned | No category holds 5 products, the minimum for a buying guide. The two products sit in different departments, so no comparison qualifies. |

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages. Every read pair shares 0 competitor pages. Pairs with assam keep because the assam read is thin.
- Homepage and offering keyword: "matcha" is both the homepage term and the matcha offering query. `/shop/matcha` holds "matcha" because the store sells green and black tea, and the competitors for "matcha" are matcha stores and matcha collections. Home holds "online tea shop".
- Shop holds "loose leaf tea", matching the business record "online loose-leaf tea shop".
- Sencha and Assam stay category pages above their one product each. The category query ("sencha green tea", "assam") differs from the product query ("sencha 100g", "assam 100g"), and the category URL holds when more pack sizes arrive.
- Catalog depth: the records list 2 products, below the 50-product flat threshold. Departments and categories stay as pages because each holds a researched head term from `phrases.yaml`.
- Two departments only. The records list Green tea and Black tea, and no other department is invented to reach 3.
- No kept live URLs. The business records name no live site.
- No collections, buying guides or comparisons. The records name no collections, and no category has enough products for a guide or a comparison.
- Cart and checkout are noindex. Order tracking, shipping and returns stay indexable.

### Open

- Unread pages: none.
- Title suggestion for assam: none (`no_titles`). The "assam" read returned only pages about the Indian state, with no tea seller on pages 1-2. `phrases.yaml` also lists "assam tea" (22,200) and "assam black tea" (14,800). The head term stays "assam" until changed through the targeted route.
- Geo pages: none. Refused areas: none.
- Account pages: not planned. No record says the store supports accounts or wishlists. Confirm before adding `/account`, `/account/orders` or `/account/wishlist`.
- Matcha and Earl Grey have no product records. Their category pages hold no products until records are added.
