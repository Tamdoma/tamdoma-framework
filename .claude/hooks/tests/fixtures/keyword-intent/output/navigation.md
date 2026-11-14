---
created: 2026-11-14
skill: arch-create-ia
business-type: ecommerce
status: draft
project: emberline-ironworks
---

# Emberline Ironworks — Navigation

Clickable items show `→ /url`. Items marked `(header - no link)` group links only. They have no URL, are not pages and do not appear in the site tree. Breadcrumbs skip them.

## Primary Navigation (Desktop)

1. Home → /
2. Shop (dropdown):
   - Shop All → /shop
   - COOKWARE (header - no link)
     - 10-Inch Cast Iron Skillet → /products/10-inch-cast-iron-skillet
     - Reversible Grill Griddle → /products/reversible-grill-griddle
   - Dutch Ovens → /shop/dutch-ovens
     - 5.5 Qt Cast Iron Dutch Oven → /products/5-5-qt-cast-iron-dutch-oven
     - 7 Qt Cast Iron Dutch Oven → /products/7-qt-cast-iron-dutch-oven
     - 3.5 Qt Enameled Dutch Oven → /products/3-5-qt-enameled-dutch-oven
   - Cast Iron Care → /shop/cast-iron-care
     - Cast Iron Seasoning Oil → /products/cast-iron-seasoning-oil
     - Chainmail Scrubber → /products/chainmail-scrubber
3. Guides (dropdown trigger - no link):
   - How to Choose a Cast Iron Skillet → /guides/how-to-choose-a-cast-iron-skillet
   - Enameled vs Bare Cast Iron Dutch Oven → /compare/enameled-vs-bare-cast-iron-dutch-oven
4. About → /about

## Utility Navigation (Top Right)

- Search (site search field, not a page)
- Order Tracking → /order-tracking
- Cart (icon with item count) → /cart

No account or wishlist icons. The store has no customer accounts.

## Checkout Access

- Checkout → /checkout is reached from the Cart page button. It is not in any menu.

## Mobile Navigation

- Header: logo, search icon, cart icon, menu button.
- Drawer with accordions:
  1. Shop (accordion): Shop All, COOKWARE (header - no link) with the skillet and griddle, Dutch Ovens with its 3 products, Cast Iron Care with its 2 products
  2. Guides (accordion trigger - no link): the guide and the comparison
  3. About
  4. Order Tracking

## Footer Navigation

| Shop | Help | Company | Legal |
|------|------|---------|-------|
| Shop All → /shop | FAQ → /faq | About → /about | Privacy Policy → /privacy |
| Dutch Ovens → /shop/dutch-ovens | Shipping → /shipping | | Terms of Service → /terms |
| Cast Iron Care → /shop/cast-iron-care | Returns → /returns | | |
| How to Choose a Cast Iron Skillet → /guides/how-to-choose-a-cast-iron-skillet | Order Tracking → /order-tracking | | |
| Enameled vs Bare Cast Iron Dutch Oven → /compare/enameled-vs-bare-cast-iron-dutch-oven | Contact → /contact | | |

## Page Reachability

Every page in the site tree is linked from the primary, utility or footer navigation, except Checkout, which is reached from Cart.
