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
| 📦 | CATEGORY (department/category) |
| ⚙️ | FUNCTIONAL (cart/checkout/order tracking) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | route | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "matcha"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "loose leaf tea"
│   ├── 📦 Green Tea | /shop/green-tea | CATEGORY | CATEGORY | "green tea"
│   │   ├── 📦 Sencha | /shop/sencha | CATEGORY | CATEGORY | "sencha green tea"
│   │   │   └── 🛒 Sencha 100 g | /products/sencha-100g | PRODUCT | PRODUCT | "sencha 100g"
│   │   └── 📦 Matcha | /shop/matcha | CATEGORY | CATEGORY | "matcha powder"
│   └── 📦 Black Tea | /shop/black-tea | CATEGORY | CATEGORY | "black tea"
│       ├── 📦 Assam | /shop/assam | CATEGORY | CATEGORY | "assam"
│       │   └── 🛒 Assam 100 g | /products/assam-100g | PRODUCT | PRODUCT | "assam 100g"
│       └── 📦 Earl Grey | /shop/earl-grey | CATEGORY | CATEGORY | "earl gray black tea"
├── 📂 Our Story | /about | CUSTOM | CUSTOM | "about fernhollow tea"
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
| CUSTOM | 2 | Shop, Our Story |
| CATEGORY | 6 | Green Tea, Black Tea, Sencha, Matcha, Assam, Earl Grey |
| PRODUCT | 2 | Sencha 100 g, Assam 100 g |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 5 | Contact, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **19** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| Home | / | Matcha-led hero, links to both departments and all four categories, product picks, story teaser |
| Shop | /shop | Catalog root: links to Green Tea and Black Tea and their categories |
| Green Tea | /shop/green-tea | Department page: category description, links to Sencha and Matcha, product grid |
| Sencha | /shop/sencha | Category page: description, product grid (Sencha 100 g), link back to Green Tea |
| Matcha | /shop/matcha | Category page: description, product grid, link back to Green Tea |
| Black Tea | /shop/black-tea | Department page: category description, links to Assam and Earl Grey, product grid |
| Assam | /shop/assam | Category page: description, product grid (Assam 100 g), link back to Black Tea |
| Earl Grey | /shop/earl-grey | Category page: description, product grid, link back to Black Tea |
| Sencha 100 g | /products/sencha-100g | Product page: price (14.00 USD) and buy action in the first phone screen, breadcrumb Home > Shop > Green Tea > Sencha |
| Assam 100 g | /products/assam-100g | Product page: price (12.00 USD) and buy action in the first phone screen, breadcrumb Home > Shop > Black Tea > Assam |
| Our Story | /about | Brand story (DTC "Our Story" slot) |
| Contact | /contact | Generic contact form |
| Cart | /cart | noindex |
| Checkout | /checkout | noindex, one page in the IA even if built as steps |
| Order Tracking | /order-tracking | Indexable order lookup |
| Shipping | /shipping | US-only shipping, 3-5 business days standard |
| Returns | /returns | 30-day returns on unopened tea |
| Privacy Policy | /privacy | Legal prose |
| Terms of Service | /terms | Legal prose |

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| Green Tea | Sencha, Matcha | 1 (Sencha 100 g) |
| Black Tea | Assam, Earl Grey | 1 (Assam 100 g) |

Each product has one canonical parent. Hierarchy lives in breadcrumbs and navigation. All category routes sit flat under `/shop/<slug>`.

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| Green Tea | Sencha, Matcha, Sencha 100 g |
| Black Tea | Assam, Earl Grey, Assam 100 g |
| Home | Green Tea, Black Tea, Sencha, Matcha, Assam, Earl Grey |

No buying guides or comparison pages are planned (see Decisions).

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages. Ten pairs share 0 competitor pages (keep band). The five pairs with Assam (matcha, green-tea, earl-grey, black-tea and sencha, each paired with assam) keep because the Assam read is thin.
- Homepage and Matcha share the query "matcha". Home holds "matcha" because it is the `phrases.yaml` homepage term. `/shop/matcha` takes "matcha powder" (135,000), the largest other term in the matcha group, which a ranking competitor category page also uses ("Matcha Powder & Tea").
- No kept live URLs. The business records name no live site.
- The catalog has 2 products, which the depth guide would list flat. Departments and categories are kept anyway because the records name them and each answers its own searched query (green tea 135,000, black tea 49,500, earl gray black tea 60,500, sencha green tea 27,100, assam 18,100). Cost: Matcha and Earl Grey launch with no product, and product breadcrumbs run four levels.
- Two departments, not the guide's 3-8, because the records name only Green tea and Black tea.
- No collections, buying guides or comparison pages. Guides need at least 3 products to link and categories with 5 or more products. Comparisons need two products in the same category. The catalog has one product in each of two categories.
- `/shop` holds "loose leaf tea" from `business/info.md` ("online loose-leaf tea shop"). This term has no volume in `phrases.yaml`.
- `/cart` and `/checkout` are noindex. `/order-tracking`, `/shipping` and `/returns` are indexable with brand-qualified keywords.
- DTC navigation puts Our Story at `/about` in primary nav. No reviews or materials page is planned because no record supports one.

### Open

- Unread pages: none. All 6 reads are ok.
- Title suggestions: none. Assam (`united-states--assam`) is due because of `unsure: [unknown_volume]` and a thin read. It is listed under `none` with reason `no_titles` because page 1 has no real competitor. The "assam" results are about the Indian state (Wikipedia, Britannica, government and tourism sites), not tea. "assam tea" (22,200) and "assam black tea" (14,800) are tea queries in the same group. Changing the head term needs a new read and `targeted/apply-change`.
- Geo pages: none. Refused areas: none. `phrases.yaml` lists no geo areas.
- Recorded-fact conflicts: none.
- The Matcha and Earl Grey categories have no product record. Add products before launch, or the category pages render empty.
- `/shipping` and `/returns` are SECONDARY as `mapping/commerce-pages` requires, but `write-content/scripts/map-unit-types.ts` has no rule for them and prints `UNMAPPED_IA_PAGE` for both on ECOMMERCE scope. The content phase will stop on these two rows until that script maps them.
- No record says whether the store has customer accounts or wishlists. `/account`, `/account/orders` and `/account/wishlist` are not planned. Add them through `targeted/apply-change` if the platform supports accounts.
