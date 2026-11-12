---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: ecommerce
status: draft
project: [project-name]
---

# [Business Name] — Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | E-commerce |
| E-commerce Model | [B2C/DTC/Marketplace/B2B Commerce] |
| Industry | [industry] |
| Catalog Size | [count] products |
| Departments | [count] |
| Target Audience | [description] |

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

**Line Format:** `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Shop | /shop/ | CUSTOM | CUSTOM | "[head term or the hub's own keyword]"
│   ├── 📦 [Department 1] | /shop/[dept-slug]/ | CATEGORY | CATEGORY | "[department keyword]"
│   │   ├── 📦 [Category 1] | /shop/[dept]/[cat]/ | CATEGORY | CATEGORY | "[category keyword]"
│   │   │   ├── 🛒 [Product] | /products/[slug]/ | PRODUCT | PRODUCT | "[product name]"
│   │   │   └── 🛒 [Product] | /products/[slug]/ | PRODUCT | PRODUCT | "[product name]"
│   │   └── 📦 [Category 2] | /shop/[dept]/[cat]/ | CATEGORY | CATEGORY | "[category keyword]"
│   └── 📦 [Department 2] | /shop/[dept-slug]/ | CATEGORY | CATEGORY | "[department keyword]"
├── 📂 Collections | /collections/ | CUSTOM | CUSTOM | "[collections keyword]"
│   ├── 🏷️ [Collection 1] | /collections/[slug]/ | COLLECTION | COLLECTION | "[collection keyword]"
│   └── 🏷️ [Collection 2] | /collections/[slug]/ | COLLECTION | COLLECTION | "[collection keyword]"
├── 📂 Guides | /guides/ | CUSTOM | CUSTOM | "[buying guides keyword]"
│   ├── 📖 [Buying Guide] | /guides/[slug]/ | BUYING-GUIDE | BUYING-GUIDE | "best [category] for [use case]"
│   └── ⚖️ [Comparison] | /compare/[slug]/ | COMPARISON | COMPARISON | "[product A] vs [product B]"
├── ⚙️ Cart | /cart/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Account | /account/ | FUNCTIONAL | FUNCTIONAL | -
├── 📂 About | /about/ | CUSTOM | SECONDARY | "about [brand]"
├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact [brand]"
├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | "shipping policy"
├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | "returns policy"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| PRODUCT | [n] | [list] |
| CATEGORY | [n] | [list] |
| COLLECTION | [n] | [list] |
| BUYING-GUIDE | [n] | [list] |
| COMPARISON | [n] | [list] |
| FUNCTIONAL | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Catalog Taxonomy

| Department | Categories | Product Count |
|-----------|-----------|---------------|
| [Dept 1] | [list] | [n] |
| [Dept 2] | [list] | [n] |

## Content-Commerce Map

| Content Page | Linked Products/Categories |
|-------------|---------------------------|
| [Buying Guide] | [list of product/category links] |
| [Comparison] | [list of compared products] |

## Handoff Notes

- **Completed:** [what was done]
- **Decisions:** [catalog URL strategy (flat/hierarchical), collection strategy]
- **Content Strategy:** [buying guides and comparison pages planned]
- **Open:** [questions or incomplete items]
