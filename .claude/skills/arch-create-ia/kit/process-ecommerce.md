---
version: "1.0.0"
scope: ecommerce
skill: arch-create-ia
purpose: Standalone e-commerce IA process
---

# E-commerce IA Process

## Scope Characteristics

Standalone e-commerce sites differ from local and national:
- **SEO Strategy**: Product-focused keywords, category page authority, buying intent content
- **Page Types**: Product, category, collection, buying guide, comparison, functional (cart/checkout/account)
- **Keywords**: `[product name]`, `buy [product]`, `best [category] for [use case]`
- **IA Depth**: 3-5 levels (department → category → subcategory → product)
- **Content Model**: Product catalog + content-commerce hybrid (buying guides, comparisons)
- **Conversion**: Add to cart, buy now, compare options

## E-commerce Model Detection

Use `subroutines/detection/ecommerce-model.md` to classify:
- **B2C**: Consumer retail (fashion, electronics, home goods)
- **DTC**: Direct-to-consumer brand (own products only)
- **Marketplace**: Multi-seller platform
- **B2B Commerce**: Wholesale/business purchasing portal

## Product Catalog Hierarchy

### ECOM-1. Map Product Catalog Structure

Invoke `subroutines/mapping/product-catalog.md`.

Build the catalog taxonomy:
- **Departments** (top level): 3-8 major product groupings
  - URL: `/shop/[department]/`
- **Categories** (second level): 3-10 per department
  - URL: `/shop/[department]/[category]/`
- **Subcategories** (optional third level): only if catalog is deep
  - URL: `/shop/[department]/[category]/[subcategory]/`
- **Products** (leaf level): individual product pages
  - URL: `/products/[slug]/` (flat) OR `/shop/[department]/[category]/[product]/` (hierarchical)

Decision: flat vs hierarchical product URLs depends on catalog size:
- < 50 products: flat `/products/[slug]/` recommended
- 50-500 products: hierarchical under category
- 500+ products: hierarchical with subcategories

### ECOM-2. Map Collection and Brand Pages

- **Collections**: Curated groupings (seasonal, themed, bestsellers)
  - URL: `/collections/[slug]/`
- **Brand pages** (if multi-brand): Pages per brand
  - URL: `/brands/[slug]/`
- Collections and brands cross-link to product pages

### ECOM-3. Map Commerce Functional Pages

Invoke `subroutines/mapping/commerce-pages.md`.

Required functional pages:
- `/cart/` — Shopping cart (FUNCTIONAL)
- `/checkout/` — Checkout flow (FUNCTIONAL)
- `/account/` — Customer account dashboard (FUNCTIONAL, when `has_accounts = true`)
- `/account/orders/` — Order history (FUNCTIONAL, when `has_accounts = true`)
- `/account/wishlist/` — Saved items (FUNCTIONAL, when `has_wishlist = true`)
- `/order-tracking/` — Order status lookup (FUNCTIONAL)

Required policy pages:
- `/shipping/` — Shipping information (SECONDARY)
- `/returns/` — Returns & exchanges policy (SECONDARY)

### ECOM-4. Map Content-Commerce Pages

Invoke `subroutines/mapping/buying-guides.md`.

- **Buying Guides**: "How to choose [category]", "Best [product] for [use case]"
  - URL: `/guides/[slug]/`
  - Link to relevant products and categories
- **Comparison Pages**: "[Product A] vs [Product B]", "Top 5 [category]"
  - URL: `/compare/[slug]/`
  - Feature matrices with links to compared products
- **Blog/Advice**: General content supporting product discovery
  - URL: `/blog/[slug]/`

### ECOM-5. Assign Template Types

- **CUSTOM**: Shop hub, Guides hub, About, Contact (5-8 pages)
- **PRODUCT** (🛒): Individual product pages
- **CATEGORY** (📦): Department/category/subcategory pages
- **COLLECTION** (🏷️): Curated collection and brand pages
- **BUYING-GUIDE** (📖): Buying guides and resource articles
- **COMPARISON** (⚖️): Side-by-side comparison pages
- **FUNCTIONAL** (⚙️): Cart, checkout, account, wishlist, order tracking
- **SECONDARY** (📄): Privacy, terms, shipping, returns, FAQ

### ECOM-6. Assign Target Keywords

Follow Keyword Ownership in `kit/contracts.md`. Give each page the query it answers:

- Category pages: the product type or use shoppers browse ("dutch ovens", "camping cookware").
- Product pages: the item and its spec ("7 qt cast iron dutch oven").
- Buying guide pages: the buyer's question ("how to choose a cast iron skillet").
- Comparison pages: the choice ("enameled vs bare cast iron dutch oven").
- Collection pages: the theme the collection gathers.
- Head term: the store's broad query belongs to exactly one of Home or the Shop hub, whichever page answers the broad query. The other page takes its own keyword.
- SECONDARY pages carry `-` or their own navigational keyword ("[brand] shipping policy").
- FUNCTIONAL pages carry `-`.

### ECOM-7. Design Navigation

1. Home
2. **Shop** (mega-menu with departments → categories, featured collections)
3. Collections/Brands (dropdown)
4. Deals/Sale (if applicable)
5. Blog/Guides (dropdown)
6. About
7. Cart icon + Account icon (top-right utility nav)

**Navigation tiers:**
- **Primary nav**: Shop categories, collections
- **Utility nav**: Cart, account, search, wishlist
- **Footer nav**: Policies (shipping, returns, privacy, terms), customer service, social links

---

## Common Steps

### 3. Create URL Structure

Invoke `subroutines/structure/url-design.md` with `max_depth: 5`.

E-commerce URL patterns:
- `/shop/` — Shop hub
- `/shop/[department]/` — Department page
- `/shop/[department]/[category]/` — Category page
- `/products/[slug]/` — Product page (flat) or `/shop/.../[product]/` (hierarchical)
- `/collections/[slug]/` — Collection page
- `/brands/[slug]/` — Brand page
- `/guides/[slug]/` — Buying guide
- `/compare/[slug]/` — Comparison page
- `/cart/`, `/checkout/`, `/account/` — Functional pages

### 4. Build Tree Diagram

Invoke `subroutines/output/site-tree-diagram.md`.
Use e-commerce emoji set: 🛒 PRODUCT, 📦 CATEGORY, 🏷️ COLLECTION, 📖 BUYING-GUIDE, ⚖️ COMPARISON, ⚙️ FUNCTIONAL.

### 5. Validate Against Checklist

## Validation Checklist — E-commerce Scope

### Common
- [ ] Architecture.md AND navigation.md created
- [ ] Every page has exactly one template type
- [ ] No duplicate URLs
- [ ] Navigation.md URLs match architecture.md
- [ ] Site Tree Diagram uses correct e-commerce emojis

### Catalog Structure
- [ ] Catalog taxonomy is consistent (no orphaned products)
- [ ] Every category page answers a query that differs from each of its products; a product without such a category sits directly under its parent and is reachable from Shop
- [ ] Product URLs are accessible and follow chosen pattern (flat or hierarchical)
- [ ] Collections cross-link to product pages

### Keywords
- [ ] Read all keywords as one list: no two indexable rows claim the same query or a page-type variant of it

### Content-Commerce
- [ ] Buying guides link to relevant product and category pages
- [ ] Comparison pages link to compared products
- [ ] Content pages support product discovery (not isolated)

### Functional
- [ ] Cart, checkout, account pages included
- [ ] Shipping and returns policy pages included
- [ ] Functional pages marked as noindex or minimal SEO

### Navigation
- [ ] Shop/categories prominent in primary nav
- [ ] Utility nav includes cart, account, search
- [ ] Footer includes policies and customer service

## Quality Criteria

### Good E-commerce Architecture
- Clear catalog hierarchy (department → category → product)
- Content-commerce pages (buying guides) drive organic traffic to products
- Functional pages are accessible but not competing for SEO
- Navigation enables both browsing (categories) and searching (search bar)
- Collection pages enable cross-category product discovery

### Bad E-commerce Architecture
- Flat product listing with no category structure
- No content strategy (only product pages, no guides/comparisons)
- Functional pages indexed and competing with product pages
- Deep catalog with no breadcrumb navigation
- Products unreachable from Shop
