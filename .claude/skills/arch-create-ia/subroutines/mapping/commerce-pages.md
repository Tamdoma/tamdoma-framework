# Subroutine: mapping/commerce-pages

## Purpose

Define functional commerce pages for e-commerce IA.

## When to Use

Invoke during ECOM-3 step of the e-commerce IA process.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `catalog_size` | number | Yes | Total number of products in catalog |
| `has_accounts` | boolean | Yes | Whether the store supports user accounts |
| `has_wishlist` | boolean | Yes | Whether the store supports wishlists |

## Process

### ECOM-3a: Create Required Pages

These pages are always created for every e-commerce site:

| Page | URL | Type | Notes |
|------|-----|------|-------|
| Shopping Cart | `/cart/` | FUNCTIONAL | Cart contents, quantity update, proceed to checkout |
| Checkout | `/checkout/` | FUNCTIONAL | Single entry point for checkout flow |

**Multi-step checkout note:** Checkout may be implemented as multi-step internally (`/checkout/shipping/`, `/checkout/payment/`, `/checkout/review/`) but these are handled as a **single FUNCTIONAL page** in the IA. Do not count each step as a separate page.

### ECOM-3b: Create Conditional Pages

Add pages based on feature flags:

| Condition | Page | URL | Type |
|-----------|------|-----|------|
| `has_accounts = true` | My Account | `/account/` | FUNCTIONAL |
| `has_accounts = true` | Order History | `/account/orders/` | FUNCTIONAL |
| `has_wishlist = true` | Wishlist | `/account/wishlist/` | FUNCTIONAL |
| Always (e-commerce) | Order Tracking | `/order-tracking/` | FUNCTIONAL |

### ECOM-3c: Create Policy Pages

Policy pages are always created for e-commerce sites:

| Page | URL | Type | Notes |
|------|-----|------|-------|
| Shipping Policy | `/shipping/` | SECONDARY | Shipping rates, delivery times, methods |
| Returns Policy | `/returns/` | SECONDARY | Return window, process, refund policy |

### ECOM-3d: Apply SEO Directives

All functional commerce pages follow these SEO rules:
- **Primary focus:** Conversion, not organic traffic
- **Recommended:** `noindex` for cart, checkout, and account pages
- **Indexable:** Shipping and returns policy pages (these can rank for "[brand] shipping policy" queries)
- **Indexable:** Order tracking page (can rank for "[brand] order tracking")

| Page | Index Status | Rationale |
|------|-------------|-----------|
| `/cart/` | `noindex` | Session-specific, no SEO value |
| `/checkout/` | `noindex` | Session-specific, no SEO value |
| `/account/` | `noindex` | Authenticated content |
| `/account/orders/` | `noindex` | Authenticated content |
| `/account/wishlist/` | `noindex` | Authenticated content |
| `/order-tracking/` | index | Captures "[brand] order tracking" searches |
| `/shipping/` | index | Captures shipping-related searches |
| `/returns/` | index | Captures return policy searches |

### Template Assignment

Cart, checkout, account, wishlist, and order-tracking pages use the FUNCTIONAL template type, marked with the FUNCTIONAL emoji. Policy pages (shipping, returns) use SECONDARY.

## Output

Returns:
- Complete list of functional pages with URLs
- Page types (all FUNCTIONAL)
- `noindex` recommendations per page
- Feature-flag mapping (which pages depend on which flags)

## Validation

- [ ] Cart page (`/cart/`) always present
- [ ] Checkout page (`/checkout/`) always present
- [ ] Shipping policy (`/shipping/`) always present
- [ ] Returns policy (`/returns/`) always present
- [ ] Account pages present only when `has_accounts = true`
- [ ] Wishlist page present only when `has_wishlist = true`
- [ ] All functional pages (cart, checkout, account, wishlist, order-tracking) assigned FUNCTIONAL type
- [ ] `noindex` directives applied to session/authenticated pages
