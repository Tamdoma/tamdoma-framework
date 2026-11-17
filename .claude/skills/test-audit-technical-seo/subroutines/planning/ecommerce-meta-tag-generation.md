---
name: ecommerce-meta-tag-generation
parent_skill: test-audit-technical-seo
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  - key: page_plan_path
    type: path
    description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
  - key: wireframes_path
    type: path
    description: Wireframes dir, read per route through read-wireframes.ts.
  - key: business_data_path
    type: path
    description: Client business folder.
  optional:
  - key: target_url
    type: string
    description: Website URL or local project path (validation modes)
  - key: business_name
    type: string
    description: Business name for title formatting (optional)
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)
  - key: business_scope
    type: string
    description: Planning scope override (LOCAL, NATIONAL, ECOMMERCE). Auto-detected from business_type if omitted.
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce schema/meta subroutines additionally.
  - key: business_schema_type
    type: string
    description: Specific Schema.org type for local planning mode (e.g., Electrician, Dentist, Attorney). Required when scope=planning and business_scope=LOCAL.
  - key: pages
    type: array
    items_type: string
    description: Specific URLs to audit (optional)
  - key: prior_meta_mapping
    type: path
    description: Planning output path for implementation verification (optional)
  - key: prior_audit_path
    type: path
    description: Prior audit path for comparison (optional)
  - key: analytics_config_path
    type: path
    description: Analytics config path used by analytics-in-scope audit flows
  variants:
  - when:
      scope: setup
    optional:
    - key: target_url
      type: string
      description: Target website URL if already known during preflight
  - when:
      scope: crawl
    required:
    - key: target_url
      type: string
      description: Website URL to crawl through the SEO Spider integration
  - when:
      scope: planning
    required:
    - key: page_plan_path
      type: path
      description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
    - key: wireframes_path
      type: path
      description: Wireframes dir, read per route through read-wireframes.ts.
    - key: business_data_path
      type: path
      description: Client business folder.
    optional:
    - key: business_schema_type
      type: string
      description: Specific Schema.org type (e.g., Electrician, Dentist). Required for LOCAL scope only.
  - when:
      scope: validation
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: full
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: crawl-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: architecture-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: security-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
---

# Subroutine: planning/ecommerce-meta-tag-generation

## Purpose

Generate title tags and meta descriptions for e-commerce page types — product-focused keywords, category authority, and transactional intent CTAs.

> *This subroutine handles e-commerce meta tags. For local/multi-location meta tags with geo modifiers, see `planning/meta-tag-generation.md`. For national/B2B meta tags, see `planning/national-meta-tag-generation.md`.*

## When to Use

Invoke during Planning Mode (Steps P2-P4) of test-audit-technical-seo when scope is **ECOMMERCE**.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the pages to map |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `business_data_path` | path | Yes | Client business folder |
| `business_name` | string | Yes | Store/brand name for title suffixes |

## Process

### Page Set And Target Keyword (P1)

The pages are exactly the page plan's `routes[]` (`route`, `page_role`, `offices`, `office`, `area`, `services`, `parent`). Map no page the plan lacks. Never write sections or slugs.

Read each route's view:

```bash
bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>
```

The view's `template_type` picks the description format below. The **Target Keyword** is the view's `page_brief.evidence.read.query` when `page_brief` has a read, else `-`.

### Title Tag Generation (P2)

The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive.

**Title Guidelines:**
- Brand at end with pipe separator (` | `) or dash (` - `)
- Unique per page
- No geographic modifiers unless store has physical locations

### Meta Description Generation (P3)

**Format by Template Type:**

| Template | Format | Example |
|----------|--------|---------|
| HOME | `[Value prop]. [Key categories]. [Trust signal + CTA].` | `Premium outdoor equipment for every adventure. Tents, backpacks, and apparel. Free shipping over $50. Shop now.` |
| PRODUCT | `[Product benefit]. [Key spec]. [Trust signal + CTA].` | `Ultralight 2-person tent for 3-season camping. 3.5 lbs packed weight. Free returns. Shop now.` |
| CATEGORY | `[Page keyword, as shoppers browse it]. [What's available]. [Trust signal + CTA].` | `Camping gear for every trip: tents, sleeping bags, and camp cooking. Free shipping over $50. Browse now.` |
| COLLECTION | `Discover [collection]. [What's included]. [CTA].` | `Discover summer essentials. Curated picks for warm-weather adventures. Shop the collection.` |
| BUYING_GUIDE | `[Page keyword, as the question the guide answers]. [What the guide covers]. [CTA].` | `How to choose a backpacking tent: we compare weight, price, and durability. Read the guide.` |
| COMPARISON | `[Product A] vs [Product B]: [comparison angle]. [CTA].` | `Alpine Pro vs Summit X2: weight, price, and weather protection compared. See the verdict.` |
| FUNCTIONAL | `[Page purpose]. [Trust signal].` | `Review your cart and checkout securely. Free shipping on orders over $50.` |
| SECONDARY | `[Page purpose]. [Key info]. [CTA if applicable].` | `Free shipping on orders over $50. Easy 30-day returns. Learn about our shipping policy.` |

**Description Guidelines:**
- Length: 150-160 characters optimal (hard max: 160)
- Include the page's own Target Keyword naturally
- Include trust signals (free shipping, returns, guarantees) where appropriate
- Transactional CTA verbs: "Shop now", "Browse", "Compare", "Add to cart"
- Unique per page
- No geographic modifiers unless store has physical locations

### H1 (P4)

Write each page's exact on-page H1. It names the page's main subject in plain words. Wireframes carry no H1 directive, so this row is the only H1 source for the page.

## Output

Returns the meta-mapping table with title, description and H1 for each page (`kit/planning-meta-mapping-template.md`):

| Page | Template Type | Title Tag | Chars | Meta Description | Chars | H1 |
|------|--------------|-----------|-------|-----------------|-------|----|
| / | HOME | ... | 48 | ... | 148 | ... |
| /products/alpine-pro-tent | PRODUCT | ... | 52 | ... | 142 | ... |
| /categories/camping-gear | CATEGORY | ... | 38 | ... | 146 | ... |
| /guides/best-tents | BUYING_GUIDE | ... | 55 | ... | 150 | ... |

The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping. Build the summary rows from the script's `plan` records and `plan_violations` output; never write summary claims in prose.

## Validation

- [ ] Every page-plan route has a title tag
- [ ] Every page-plan route has a meta description
- [ ] Every page-plan route has an H1
- [ ] No page outside the page plan
- [ ] Description lengths are within 150-160 characters
- [ ] All titles are unique across the site
- [ ] All descriptions are unique across the site
- [ ] Product/category keywords present in titles
- [ ] Trust signals present in product/category descriptions
- [ ] No placeholder text remains
- [ ] Brand name appears in every title
