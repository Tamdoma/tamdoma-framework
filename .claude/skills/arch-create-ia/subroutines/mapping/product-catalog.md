# Subroutine: mapping/product-catalog

## Purpose

Build product catalog taxonomy for e-commerce IA.

## When to Use

Invoke during ECOM-1 step of the e-commerce IA process.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `products` | array | Yes | Full list of products to organize |
| `product_categories` | array | Yes | Existing or proposed category groupings |
| `catalog_size` | number | Yes | Total number of products in catalog |

## Process

### ECOM-1a: Assess Catalog Depth

Determine taxonomy depth based on catalog size thresholds:

| Catalog Size | Depth Strategy | Structure |
|-------------|----------------|-----------|
| < 50 | **Flat** | Products listed directly, minimal categorization |
| 50 – 500 | **Categories** | Departments → Categories → Products |
| 500+ | **Subcategories** | Departments → Categories → Subcategories → Products |

### ECOM-1b: Group Products into Departments

Create 3-8 top-level departments:
- Departments should be mutually exclusive (a product belongs to exactly one)
- Use customer-facing language (how shoppers think, not internal terminology)
- Balance department sizes — avoid one department with 80% of products

```
Shop
├── Department A (15-30% of catalog)
├── Department B (15-30% of catalog)
├── Department C (15-30% of catalog)
└── Department D (15-30% of catalog)
```

### ECOM-1c: Create Categories Within Departments

For each department, create 3-10 categories:
- Categories must be distinct and non-overlapping
- Name categories with common shopping terms
- Create a category page only when you can name a query it answers that differs from each of its products. Otherwise place the product directly under its parent (department or Shop) and keep it reachable from Shop.

```
Department A
├── Category 1
├── Category 2
└── Category 3
```

### ECOM-1d: Create Subcategories (Deep Catalogs Only)

For catalogs with 500+ products, add subcategories within categories:
- Only add subcategories where a category has 15+ products
- Keep subcategory depth to one level (never nest subcategories within subcategories)

```
Category 1
├── Subcategory A
├── Subcategory B
└── Subcategory C
```

### ECOM-1e: Assign Products to Parents

Assign each product to exactly one parent (category, subcategory, department or Shop):
- Every product must have a single canonical home in the taxonomy
- Products that fit multiple categories are handled via **collections**, not duplicate pages
- Collections are curated groups (e.g., "Summer Essentials", "Gift Ideas") that reference products without creating duplicate URLs

**Anti-pattern:** Do NOT create duplicate product pages under multiple categories. One product = one URL.

### ECOM-1f: Determine URL Strategy

Choose between flat and hierarchical URL structures:

| Strategy | Pattern | Best For | pageType |
|----------|---------|----------|----------|
| **Flat** | `/products/[slug]/` | Small catalogs (< 50), simple navigation | PRODUCT |
| **Hierarchical** | `/shop/[dept]/[cat]/[product]/` | Large catalogs (500+), deep taxonomy | PRODUCT (products), CATEGORY (categories) |
| **Hybrid** | `/shop/[cat]/[product]/` | Medium catalogs (50-500), balanced depth | PRODUCT (products), CATEGORY (categories) |

**Decision rule:** Match URL depth to taxonomy depth. Flat catalogs get flat URLs; deep catalogs get hierarchical URLs.

### ECOM-1g: Map Breadcrumb Trails

For each product, define the breadcrumb path:
- Breadcrumbs must follow the taxonomy hierarchy exactly
- Every intermediate level in the breadcrumb must be a real, navigable page

**Example:**
```
Home > Shop > Electronics > Headphones > [Product Name]
```

## Output

Returns:
- Catalog taxonomy tree (departments, categories, subcategories)
- Product-to-category assignments
- URL assignments for all products and category pages
- pageType assignments (PRODUCT for products, CATEGORY for category/department pages)
- Breadcrumb map for each product
- Collection definitions (for cross-category product groupings)

## Validation

- [ ] Every product assigned to exactly one parent (category, subcategory, department or Shop)
- [ ] No orphaned products: a product directly under its parent is valid when it is reachable from Shop
- [ ] Consistent depth across similar branches (avoid 1-level and 4-level branches side by side)
- [ ] No duplicate URLs across the catalog
- [ ] Departments limited to 3-8 top-level groups
- [ ] Every category answers a query that differs from each of its products
- [ ] Breadcrumb trails are complete and navigable
