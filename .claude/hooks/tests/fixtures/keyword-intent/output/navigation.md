---
created: 2026-11-13
skill: arch-create-ia
business-type: ecommerce
status: draft
project: emberline-ironworks
---

# Emberline Ironworks — Navigation

All URLs match `architecture.md`. Non-clickable headers have no URL, are not pages, and do not appear in page counts or breadcrumbs.

## Primary Nav

1. Home → /
2. Shop (dropdown) → /shop/
   - Dutch Ovens → /shop/dutch-ovens/
     - 5.5 Qt Cast Iron Dutch Oven → /products/5-5-qt-cast-iron-dutch-oven/
     - 7 Qt Cast Iron Dutch Oven → /products/7-qt-cast-iron-dutch-oven/
     - 3.5 Qt Enameled Dutch Oven → /products/3-5-qt-enameled-dutch-oven/
   - 10-Inch Cast Iron Skillet → /products/10-inch-cast-iron-skillet/
   - Reversible Grill Griddle → /products/reversible-grill-griddle/
   - Cast Iron Care → /shop/care/
     - Cast Iron Seasoning Oil → /products/cast-iron-seasoning-oil/
     - Chainmail Scrubber → /products/chainmail-scrubber/
3. Guides (dropdown):
   - GUIDES (header - no link)
     - How to Choose a Cast Iron Skillet → /guides/how-to-choose-a-cast-iron-skillet/
     - Enameled vs Bare Cast Iron Dutch Oven → /compare/enameled-vs-bare-cast-iron-dutch-oven/
4. About → /about/

No Collections/Brands or Deals items: the store has no collections, one brand and no sale section.

## Utility Nav (top right)

- Search (site search, no page)
- Order Tracking → /order-tracking/
- Cart (icon with item count) → /cart/

No account or wishlist icons (`has_accounts: false`, `has_wishlist: false`). Checkout → /checkout/ is reached from the Cart page button, not from nav.

## Footer Nav

- SHOP (header - no link)
  - Shop All → /shop/
  - Dutch Ovens → /shop/dutch-ovens/
  - 10-Inch Cast Iron Skillet → /products/10-inch-cast-iron-skillet/
  - Reversible Grill Griddle → /products/reversible-grill-griddle/
  - Cast Iron Care → /shop/care/
- CUSTOMER SERVICE (header - no link)
  - Contact → /contact/
  - FAQ → /faq/
  - Order Tracking → /order-tracking/
  - Shipping → /shipping/
  - Returns → /returns/
- COMPANY (header - no link)
  - About → /about/
  - How to Choose a Cast Iron Skillet → /guides/how-to-choose-a-cast-iron-skillet/
  - Enameled vs Bare Cast Iron Dutch Oven → /compare/enameled-vs-bare-cast-iron-dutch-oven/
- LEGAL (header - no link)
  - Privacy Policy → /privacy/
  - Terms of Service → /terms/
- Social links (external, no pages)

## Reachability

| Page | Reached From |
|------|--------------|
| All 23 pages except Checkout | Primary, utility or footer nav |
| Checkout | Cart page |
