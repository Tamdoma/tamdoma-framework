---
created: 2026-11-14
skill: arch-create-ia
business-type: ecommerce
status: draft
project: emberline-ironworks
---

# Emberline Ironworks — Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | E-commerce |
| E-commerce Model | DTC |
| Industry | Cast iron cookware |
| Catalog Size | 7 products |
| Departments | 2 category pages (Dutch Ovens, Cast Iron Care) plus 2 products placed directly under Shop |
| Target Audience | Home cooks buying cast iron cookware direct from the maker |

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
🏠 Home | / | HOME | CUSTOM | "emberline ironworks"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "cast iron cookware"
│   ├── 🛒 10-Inch Cast Iron Skillet | /products/10-inch-cast-iron-skillet | PRODUCT | PRODUCT | "10 inch cast iron skillet"
│   ├── 🛒 Reversible Grill Griddle | /products/reversible-grill-griddle | PRODUCT | PRODUCT | "reversible cast iron grill griddle"
│   ├── 📦 Dutch Ovens | /shop/dutch-ovens | CATEGORY | CATEGORY | "cast iron dutch ovens"
│   │   ├── 🛒 5.5 Qt Cast Iron Dutch Oven | /products/5-5-qt-cast-iron-dutch-oven | PRODUCT | PRODUCT | "5.5 qt cast iron dutch oven"
│   │   ├── 🛒 7 Qt Cast Iron Dutch Oven | /products/7-qt-cast-iron-dutch-oven | PRODUCT | PRODUCT | "7 qt cast iron dutch oven"
│   │   └── 🛒 3.5 Qt Enameled Dutch Oven | /products/3-5-qt-enameled-dutch-oven | PRODUCT | PRODUCT | "3.5 qt enameled dutch oven"
│   └── 📦 Cast Iron Care | /shop/cast-iron-care | CATEGORY | CATEGORY | "cast iron care products"
│       ├── 🛒 Cast Iron Seasoning Oil | /products/cast-iron-seasoning-oil | PRODUCT | PRODUCT | "cast iron seasoning oil"
│       └── 🛒 Chainmail Scrubber | /products/chainmail-scrubber | PRODUCT | PRODUCT | "chainmail scrubber"
├── 📖 How to Choose a Cast Iron Skillet | /guides/how-to-choose-a-cast-iron-skillet | BUYING-GUIDE | BUYING-GUIDE | "how to choose a cast iron skillet"
├── ⚖️ Enameled vs Bare Cast Iron Dutch Oven | /compare/enameled-vs-bare-cast-iron-dutch-oven | COMPARISON | COMPARISON | "enameled vs bare cast iron dutch oven"
├── ⚙️ Cart | /cart | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking | FUNCTIONAL | FUNCTIONAL | -
├── 📂 About | /about | CUSTOM | CUSTOM | "emberline ironworks story"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact emberline ironworks"
├── 📄 FAQ | /faq | SECONDARY | SECONDARY | "emberline ironworks faq"
├── 📄 Shipping | /shipping | SECONDARY | SECONDARY | "emberline ironworks shipping policy"
├── 📄 Returns | /returns | SECONDARY | SECONDARY | "emberline ironworks returns policy"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | 3 | Home, Shop, About |
| PRODUCT | 7 | 10-Inch Cast Iron Skillet, Reversible Grill Griddle, 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, 3.5 Qt Enameled Dutch Oven, Cast Iron Seasoning Oil, Chainmail Scrubber |
| CATEGORY | 2 | Dutch Ovens, Cast Iron Care |
| COLLECTION | 0 | - |
| BUYING-GUIDE | 1 | How to Choose a Cast Iron Skillet |
| COMPARISON | 1 | Enameled vs Bare Cast Iron Dutch Oven |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 6 | Contact, FAQ, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **23** | |

## Template Type Registry

| pageType | Chrome | Content Area |
|----------|--------|--------------|
| PRODUCT | Standard header with cart icon, standard footer, no sidebar, breadcrumb | Gallery (3+ images), H1, price and Add to Cart in the first phone screen, variant/quantity selector, description (150+ words), specs table, reviews, one cross-sell module |
| CATEGORY | Standard header, standard footer, no sidebar, breadcrumb | H1, 150-300 words of category copy, product grid with count, link to the related guide or comparison |
| BUYING-GUIDE | Standard header, standard footer, no sidebar, breadcrumb | Long-form article answering the buyer's question, product recommendation cards with links, "see also" link to the comparison |
| COMPARISON | Standard header, standard footer, no sidebar, breadcrumb | Side-by-side comparison table, written analysis with pros and cons, links to every compared product |
| FUNCTIONAL | Minimal header (logo, cart), minimal footer, no sidebar, noindex | Cart line items and totals, checkout flow as one page, order lookup form |

## Catalog Taxonomy

| Parent | Category Page | Products | Product Count |
|--------|---------------|----------|---------------|
| Shop | - (no Skillets page) | 10-Inch Cast Iron Skillet | 1 |
| Shop | - (no Griddles page) | Reversible Grill Griddle | 1 |
| Shop | Dutch Ovens | 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, 3.5 Qt Enameled Dutch Oven | 3 |
| Shop | Cast Iron Care | Cast Iron Seasoning Oil, Chainmail Scrubber | 2 |

Breadcrumbs follow the tree:
- Home > Shop > 10-Inch Cast Iron Skillet
- Home > Shop > Reversible Grill Griddle
- Home > Shop > Dutch Ovens > [Dutch oven product]
- Home > Shop > Cast Iron Care > [Care product]

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| How to Choose a Cast Iron Skillet | 10-Inch Cast Iron Skillet, Reversible Grill Griddle, Cast Iron Seasoning Oil, Chainmail Scrubber, Shop; "see also" Enameled vs Bare Cast Iron Dutch Oven |
| Enameled vs Bare Cast Iron Dutch Oven | 3.5 Qt Enameled Dutch Oven, 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, Dutch Ovens; "read the guide" link to How to Choose a Cast Iron Skillet |
| Dutch Ovens (category) | "Need help choosing?" link to Enameled vs Bare Cast Iron Dutch Oven |
| 10-Inch Cast Iron Skillet (product) | Link to How to Choose a Cast Iron Skillet |

## Handoff Notes

- **Completed:** Full e-commerce IA for a 7-product DTC catalog: 23 pages, all new URLs within 2 levels, unique keyword per indexable URL.
- **Decisions:**
  - Skillets and Griddles get no category page. Each holds one product, so a category page would answer the same query as that product. The skillet and griddle sit directly under Shop and stay reachable from the Shop page and Shop menu.
  - Dutch Ovens (3 products) and Cast Iron Care (2 products) get category pages because each answers a broader query than any of its products. "Care" is renamed "Cast Iron Care" for shoppers.
  - Shop owns the head term "cast iron cookware" because it lists the whole catalog. Home owns the brand query "emberline ironworks".
  - No Collections hub, no Guides hub and no blog. The records list no collections, and two content pages do not justify a hub. The guide and comparison sit at root level under Home and appear in a Guides dropdown.
  - No account or wishlist pages (`has_accounts: false`, `has_wishlist: false`).
  - Order Tracking is FUNCTIONAL and carries `-` (noindex) per the e-commerce keyword rule.
  - The buying guide covers a category with one product. It is kept because the owner asked for it. It links to the skillet plus the griddle and both care products to reach 3+ product links.
  - The handoff sets `has_ecommerce: false` with ECOMMERCE scope. The ECOMMERCE route ignores the flag, so it changed nothing.
- **Content Strategy:** One buying guide (skillet) and one comparison (enameled vs bare Dutch oven), cross-linked to each other and to their products and categories.
- **Open:** No live site URLs are listed in the business records. If emberline.example.com is already live, list its URLs so any live page this IA replaces can keep its URL.
