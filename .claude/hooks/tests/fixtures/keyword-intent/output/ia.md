---
created: 2026-11-13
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
| Departments | 0 (flat catalog: 2 category pages, 2 products directly under Shop) |
| Target Audience | Home cooks buying cast iron cookware direct from the maker |
| Site URL | https://emberline.example.com |
| Head Term | "cast iron cookware" (owned by Shop) |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 🛒 | PRODUCT |
| 📦 | CATEGORY |
| 📖 | BUYING-GUIDE |
| ⚖️ | COMPARISON |
| ⚙️ | FUNCTIONAL |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "emberline ironworks"
├── 📂 Shop | /shop/ | CUSTOM | CUSTOM | "cast iron cookware"
│   ├── 🛒 10-Inch Cast Iron Skillet | /products/10-inch-cast-iron-skillet/ | PRODUCT | PRODUCT | "10 inch cast iron skillet"
│   ├── 🛒 Reversible Grill Griddle | /products/reversible-grill-griddle/ | PRODUCT | PRODUCT | "reversible cast iron grill griddle"
│   ├── 📦 Dutch Ovens | /shop/dutch-ovens/ | CATEGORY | CATEGORY | "cast iron dutch ovens"
│   │   ├── 🛒 5.5 Qt Cast Iron Dutch Oven | /products/5-5-qt-cast-iron-dutch-oven/ | PRODUCT | PRODUCT | "5.5 qt cast iron dutch oven"
│   │   ├── 🛒 7 Qt Cast Iron Dutch Oven | /products/7-qt-cast-iron-dutch-oven/ | PRODUCT | PRODUCT | "7 qt cast iron dutch oven"
│   │   └── 🛒 3.5 Qt Enameled Dutch Oven | /products/3-5-qt-enameled-dutch-oven/ | PRODUCT | PRODUCT | "3.5 qt enameled dutch oven"
│   └── 📦 Cast Iron Care | /shop/care/ | CATEGORY | CATEGORY | "cast iron care products"
│       ├── 🛒 Cast Iron Seasoning Oil | /products/cast-iron-seasoning-oil/ | PRODUCT | PRODUCT | "cast iron seasoning oil"
│       └── 🛒 Chainmail Scrubber | /products/chainmail-scrubber/ | PRODUCT | PRODUCT | "chainmail scrubber"
├── 📖 How to Choose a Cast Iron Skillet | /guides/how-to-choose-a-cast-iron-skillet/ | BUYING-GUIDE | BUYING-GUIDE | "how to choose a cast iron skillet"
├── ⚖️ Enameled vs Bare Cast Iron Dutch Oven | /compare/enameled-vs-bare-cast-iron-dutch-oven/ | COMPARISON | COMPARISON | "enameled vs bare cast iron dutch oven"
├── ⚙️ Cart | /cart/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Order Tracking | /order-tracking/ | FUNCTIONAL | FUNCTIONAL | -
├── 📂 About | /about/ | CUSTOM | CUSTOM | "who makes emberline cast iron"
├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact emberline ironworks"
├── 📄 FAQ | /faq/ | SECONDARY | SECONDARY | "emberline ironworks faq"
├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | "emberline ironworks shipping policy"
├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | "emberline ironworks return policy"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | Home |
| CUSTOM | 2 | Shop, About |
| PRODUCT | 7 | 10-Inch Cast Iron Skillet, Reversible Grill Griddle, 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, 3.5 Qt Enameled Dutch Oven, Cast Iron Seasoning Oil, Chainmail Scrubber |
| CATEGORY | 2 | Dutch Ovens, Cast Iron Care |
| COLLECTION | 0 | None |
| BUYING-GUIDE | 1 | How to Choose a Cast Iron Skillet |
| COMPARISON | 1 | Enameled vs Bare Cast Iron Dutch Oven |
| FUNCTIONAL | 3 | Cart, Checkout, Order Tracking |
| SECONDARY | 6 | Contact, FAQ, Shipping, Returns, Privacy Policy, Terms of Service |
| **Total** | **23** | |

## Index Status

| Page | Index | Reason |
|------|-------|--------|
| `/cart/`, `/checkout/` | noindex | Session-specific |
| `/order-tracking/` | noindex | FUNCTIONAL pages carry no keyword; brand order-tracking searches land on Home |
| `/privacy/`, `/terms/` | noindex | Legal pages, no target query |
| All other pages | index | Each owns one keyword |

## Catalog Taxonomy

Catalog has 7 products, so it is flat: no departments, flat product URLs (`/products/[slug]/`), categories at `/shop/[category]/`.

| Parent | Category Page | Products | Product Count |
|--------|---------------|----------|---------------|
| Shop | — | 10-Inch Cast Iron Skillet | 1 |
| Shop | — | Reversible Grill Griddle | 1 |
| Shop | Dutch Ovens (`/shop/dutch-ovens/`) | 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, 3.5 Qt Enameled Dutch Oven | 3 |
| Shop | Cast Iron Care (`/shop/care/`) | Cast Iron Seasoning Oil, Chainmail Scrubber | 2 |

Skillets and Griddles get no category page. Each holds one product, so a category page would answer the same query as that product. Both products sit directly under Shop and appear on the Shop page and in the Shop menu. If a second skillet or griddle is added, create `/shop/skillets/` or `/shop/griddles/`.

### Breadcrumbs

| Product | Breadcrumb |
|---------|-----------|
| 10-Inch Cast Iron Skillet | Home > Shop > 10-Inch Cast Iron Skillet |
| Reversible Grill Griddle | Home > Shop > Reversible Grill Griddle |
| 5.5 Qt / 7 Qt / 3.5 Qt Enameled Dutch Oven | Home > Shop > Dutch Ovens > [Product] |
| Cast Iron Seasoning Oil, Chainmail Scrubber | Home > Shop > Cast Iron Care > [Product] |
| Buying guide, comparison | Home > [Page] |

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| How to Choose a Cast Iron Skillet | 10-Inch Cast Iron Skillet (primary), Reversible Grill Griddle (alternative flat surface), Cast Iron Seasoning Oil, Chainmail Scrubber (care), Shop |
| Enameled vs Bare Cast Iron Dutch Oven | 3.5 Qt Enameled Dutch Oven, 5.5 Qt Cast Iron Dutch Oven, 7 Qt Cast Iron Dutch Oven, Dutch Ovens category |

| From | To | Link Type |
|------|----|-----------|
| 10-Inch Cast Iron Skillet | How to Choose a Cast Iron Skillet | "Need help choosing?" |
| Dutch Ovens category | Enameled vs Bare Cast Iron Dutch Oven | "Need help choosing?" |
| Each Dutch oven product | Enameled vs Bare Cast Iron Dutch Oven | Comparison link |
| Bare cast iron products (skillet, griddle, 5.5 Qt, 7 Qt) | Cast Iron Care category | Cross-sell module |

## Keyword Ownership Check

All 18 keyworded rows read as one list. No two rows claim the same query or a page-type variant of it.

| Query family | Owner | Neighbors and why they differ |
|--------------|-------|-------------------------------|
| cast iron cookware | Shop | Home owns the brand query instead |
| cast iron skillet | 10-Inch Cast Iron Skillet ("10 inch cast iron skillet") | Guide owns the buyer question "how to choose a cast iron skillet" |
| dutch oven | Dutch Ovens ("cast iron dutch ovens") | Products own size-specific queries. Comparison owns the enameled-vs-bare choice |
| cast iron care | Cast Iron Care ("cast iron care products") | Products own "cast iron seasoning oil" and "chainmail scrubber" |
| brand | Home ("emberline ironworks") | About, Contact, FAQ, Shipping, Returns each own a distinct brand intent (maker, contact, questions, shipping policy, return policy) |

## Template Type Registry

| Template | Chrome | Content Area |
|----------|--------|--------------|
| PRODUCT | Standard header with cart, standard footer, breadcrumb, no sidebar. Sticky mobile buy bar | Gallery, H1, price and add-to-cart in the first phone screen, description, specs table, reviews, cross-sell module (care products for bare cast iron), guide or comparison link |
| CATEGORY | Standard header, standard footer, breadcrumb, no sidebar (catalog too small for filters) | H1, 150-300 word description, product grid, link to the related guide or comparison |
| BUYING-GUIDE | Standard header, standard footer, breadcrumb | Long-form article with product cards (3+ product links) and a link to Shop |
| COMPARISON | Standard header, standard footer, breadcrumb | Side-by-side table, written analysis, links to every compared product |
| FUNCTIONAL | Minimal header (logo, cart), minimal footer on checkout | Cart contents, checkout flow (single IA page), order lookup form |
| SECONDARY | Standard header, standard footer | Prose wrapper |

## Handoff Notes

- **Completed:** 23-page DTC e-commerce IA with 5-column site tree, catalog taxonomy, breadcrumbs, content-commerce map and keyword ownership check.
- **Decisions:**
  - Flat catalog with flat product URLs (7 products, under 50).
  - No Skillets or Griddles category pages. Each would duplicate its single product's query.
  - Head term "cast iron cookware" goes to Shop, which shows the full range. Home owns the brand query.
  - No collections or brand pages. Single brand, 7 products, and the owner requested none.
  - No `/guides/` hub. With one guide and one comparison, a hub would be a thin page with no query of its own. The Guides menu uses a non-clickable header instead. Add the hub when there are enough guides to give it its own query.
  - No account or wishlist pages (`has_accounts: false`, `has_wishlist: false`).
  - Order Tracking is FUNCTIONAL with `-` and noindex, following ECOM-6 over the commerce-pages index suggestion.
- **Content Strategy:** One owner-requested buying guide and one comparison. The guide runs on a 1-product category, below the 5-product threshold, because the owner asked for it. It still links 4 products.
- **Open:** None.
