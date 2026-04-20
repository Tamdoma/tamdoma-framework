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
| CUSTOM | `[Hub purpose]. [What visitors find]. [CTA].` |
| SECONDARY | `[Page purpose]. [Key info]. [CTA if applicable].` |

**Description Guidelines:**
- Length: 150-160 characters optimal
- Include primary keyword naturally
- Compelling call-to-action
- Unique per page

## Output

Returns meta-mapping table with title and description for each page.

## Validation

- [ ] Every page from IA has title tag
- [ ] Every page from IA has meta description
- [ ] Title lengths are 50-60 characters
- [ ] Description lengths are 150-160 characters
- [ ] All titles are unique
- [ ] All descriptions are unique
- [ ] No placeholder text remains
