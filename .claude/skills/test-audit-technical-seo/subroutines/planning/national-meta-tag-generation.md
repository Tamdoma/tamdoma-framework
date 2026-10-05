---
name: national-meta-tag-generation
parent_skill: test-audit-technical-seo
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  - key: ia_path
    type: path
    description: Path to IA deliverable.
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
    description: Analytics config path used by validation/security-audit to read security.csp_hints when analytics is in scope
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
    - key: ia_path
      type: path
      description: Path to IA deliverable (architecture.md)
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

# Subroutine: planning/national-meta-tag-generation

## Purpose

Generate title tags and meta descriptions for national page types — no geographic modifiers, focused on product/solution authority and brand positioning.

> *This subroutine handles national-scope meta tags. For local/multi-location meta tags with geo modifiers, see `planning/meta-tag-generation.md`.*

## When to Use

Invoke during Planning Mode (Steps P2-P3) of test-audit-technical-seo when scope is **national**.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ia_pages` | array | Yes | Pages from IA deliverable with page type, slug, and page name |
| `business_name` | string | Yes | Brand name for title suffixes |

> **Input Resolution:** `ia_pages` comes from the IA deliverable (`architecture.md`). Each entry must have a `template_type` and `page_name` at minimum.

## Process

### Title Tag Generation (P2)

**Format by Template Type:**

| Template | Format | Example |
|----------|--------|---------|
| HOME | `[Primary Value Prop] \| [Brand]` | `AI-Powered Analytics Platform \| Datawise` |
| SOLUTION | `[Solution Name] \| [Brand]` | `Real-Time Dashboards \| Datawise` |
| INDUSTRY | `[Solution] for [Industry] \| [Brand]` | `Analytics for Healthcare \| Datawise` |
| RESOURCE (pillar) | `[Topic]: Complete Guide \| [Brand]` | `Data Governance: Complete Guide \| Datawise` |
| RESOURCE (spoke/blog) | `[Topic Title] \| [Brand]` | `5 Dashboard Design Mistakes \| Datawise` |
| CASE STUDY | `[Customer] Case Study \| [Brand]` | `Acme Corp Case Study \| Datawise` |
| PRICING | `[Brand] Pricing & Plans` | `Datawise Pricing & Plans` |
| SECONDARY (about) | `About [Brand] \| [Mission/Tagline]` | `About Datawise \| Our Story` |
| SECONDARY (contact) | `Contact [Brand] \| Get in Touch` | `Contact Datawise \| Get in Touch` |
| SECONDARY (other) | `[Page Title] \| [Brand]` | `Careers \| Datawise` |

**Title Guidelines:**
- Length: 50-60 characters optimal (hard max: 60)
- Primary keyword near beginning
- Brand at end with pipe separator (` | `)
- Unique per page
- No geographic modifiers (city, state, region)

### Meta Description Generation (P3)

**Format by Template Type:**

| Template | Format | Example |
|----------|--------|---------|
| HOME | `[Value prop]. [Key differentiator]. [CTA].` | `Transform raw data into insights. AI-powered analytics for modern teams. Start free trial.` |
| SOLUTION | `Discover [solution] features. [Key benefit]. [CTA].` | `Discover real-time dashboard features. Monitor KPIs instantly. Request a demo.` |
| INDUSTRY | `[Industry] teams use [solution] to [benefit]. [CTA].` | `Healthcare teams use Datawise to track patient outcomes. See how it works.` |
| RESOURCE (pillar) | `Learn about [topic]. [What guide covers]. [CTA].` | `Learn about data governance. Covers policies, tools, and best practices. Read the guide.` |
| RESOURCE (spoke/blog) | `[Hook or question]. [What reader learns]. [CTA].` | `Are your dashboards misleading? Learn the 5 most common design mistakes. Read now.` |
| CASE STUDY | `See how [customer] achieved [result] with [brand]. [CTA].` | `See how Acme Corp reduced reporting time 60% with Datawise. Read the story.` |
| PRICING | `Compare [brand] plans and pricing. [Key differentiator]. [CTA].` | `Compare Datawise plans and pricing. Free tier available. See all plans.` |
| SECONDARY | `[Page purpose]. [Key info]. [CTA if applicable].` | `Meet the Datawise team. Learn about our mission and values. Join us.` |

**Description Guidelines:**
- Length: 150-160 characters optimal (hard max: 160)
- Include primary keyword naturally
- Compelling call-to-action at the end
- Unique per page
- No geographic modifiers (city, state, region)

## Output

Returns meta-mapping table with title and description for each page:

| Page | Template Type | Title Tag | Chars | Meta Description | Chars |
|------|--------------|-----------|-------|-----------------|-------|
| / | HOME | ... | 52 | ... | 148 |
| /solutions/dashboards | SOLUTION | ... | 38 | ... | 142 |

The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping. Build the summary rows from the script's `plan` records and `plan_violations` output; never write summary claims in prose.

## Validation

- [ ] Every page from IA has a title tag
- [ ] Every page from IA has a meta description
- [ ] Title lengths are within 50-60 characters
- [ ] Description lengths are within 150-160 characters
- [ ] All titles are unique across the site
- [ ] All descriptions are unique across the site
- [ ] No geographic modifiers present (city, state, ZIP, region)
- [ ] No placeholder text remains
- [ ] Brand name appears in every title
