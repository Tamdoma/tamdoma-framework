---
name: meta-tag-generation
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

# Subroutine: planning/meta-tag-generation

## Purpose

Generate title tags and meta descriptions for all pages from IA deliverable.

## When to Use

Invoke during Planning Mode (Steps P2-P3) of test-audit-technical-seo.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ia_pages` | array | Yes | Pages from IA deliverable |
| `business_name` | string | Yes | Business name for titles |
| `business_type` | string | No | PLB or SAB for formatting |

## Process

### Title Tag Generation (P2)

**Format by Template Type:**

| Template | Format | Example |
|----------|--------|---------|
| HOME | `[Primary Keyword] - [Business Name]` | `Med Spa Summit NJ - Glow Aesthetics` |
| LOCATION | `[Business Type] in [City] - [Business Name]` | `Med Spa in Summit NJ - Glow Aesthetics` |
| SERVICE | `[Service Name] - [Location] - [Business Name]` | `Botox Treatments - Summit NJ - Glow Aesthetics` |
| SERVICE-LOCATION | `[Service] in [City] - [Business Name]` | `Botox in Summit NJ - Glow Aesthetics` |
| SERVICE-AREA | `[Service] [County] - [Business Name]` | `Plumbing Somerset County - Glow Aesthetics` |
| SERVICE-AREA-COMBO | `[Service] [County] ([Base Location]) - [Business Name]` | `Drain Cleaning Somerset County (Summit NJ) - Glow Aesthetics` |
| CUSTOM (hub) | `[Hub Title] - [Business Name]` | `Our Services - Glow Aesthetics` |
| SECONDARY | `[Page Title] - [Business Name]` | `Contact Us - Glow Aesthetics` |

**Title Guidelines:**
- Length: 50-60 characters optimal
- Primary keyword near beginning
- Brand at end with separator (` - ` or ` | `)
- Unique per page

### Meta Description Generation (P3)

**Format by Template Type:**

| Template | Format |
|----------|--------|
| HOME | `[Value proposition]. [Key services]. [CTA with location].` |
| LOCATION | `Visit [Business] in [City]. [Top 2 services]. [CTA].` |
| SERVICE | `[Service benefit]. [What it includes]. [CTA with location].` |
| SERVICE-LOCATION | `[Service] in [City]. [Specific benefit]. [CTA].` |
| SERVICE-AREA | `[Service] in [County]. [Coverage note]. [CTA].` |
| SERVICE-AREA-COMBO | `[Service] in [County] and surrounding areas. [Specific benefit]. [CTA].` |
| CUSTOM | `[Hub purpose]. [What visitors find]. [CTA].` |
| SECONDARY | `[Page purpose]. [Key info]. [CTA if applicable].` |

**Description Guidelines:**
- Length: 150-160 characters optimal
- Include primary keyword naturally
- Compelling call-to-action
- Unique per page

## Output

Returns meta-mapping table with title and description for each page.

The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping. Build the summary rows from the script's `plan` records and `plan_violations` output; never write summary claims in prose.

## Validation

- [ ] Every page from IA has title tag
- [ ] Every page from IA has meta description
- [ ] Title lengths are 50-60 characters
- [ ] Description lengths are 150-160 characters
- [ ] All titles are unique
- [ ] All descriptions are unique
- [ ] No placeholder text remains
