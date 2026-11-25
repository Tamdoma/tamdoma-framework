---
name: meta-tag-generation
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

# Subroutine: planning/meta-tag-generation

## Purpose

Generate the title tag, meta description and H1 for every page in the page plan.

## When to Use

Invoke during Planning Mode (Steps P2-P4) of test-audit-technical-seo.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the pages to map |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `business_data_path` | path | Yes | Client business folder |
| `business_name` | string | Yes | Business name for titles |

## Process

### Page Set And Target Keyword (P1)

The pages are exactly the page plan's `routes[]` (`route`, `page_role`, `offices`, `office`, `area`, `services`, `parent`). Map no page the plan lacks. Never write sections or slugs.

Read each route's view:

```bash
bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>
```

The view's `template_type` picks the description format below. The **Target Keyword** is the page plan entry's `keyword` for the route (`page_plan_path`, stamped by `arch-create-ia/scripts/stamp-page-plan.ts`), `-` when that keyword is `-`.

### Title Tag Generation (P2)

Write each title tag under the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". Local slot values: the place is `City, ST` for a city or area keyword and the region words for a region keyword, and the commercial ending is one site-wide short call to action, chosen once and reused on every commercial page.

A page whose wireframe briefs ask it to report an outcome (form confirmation, form error, 404, unsubscribe) gets a title tag that states the outcome, because a form redirect loads a new page.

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

### H1 (P4)

Write the H1s under the family rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". A page whose wireframe briefs ask it to report an outcome (form confirmation, form error, 404, unsubscribe) gets an H1 that states the outcome, because a form redirect loads a new page.

## Output

Returns the meta-mapping table with title, description and H1 for each page (`kit/planning-meta-mapping-template.md`).

The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping. Build the summary rows from the script's `plan` records and `plan_violations` output; never write summary claims in prose.

## Validation

- [ ] Every page-plan route has a title tag
- [ ] Every page-plan route has a meta description
- [ ] Every page-plan route has an H1
- [ ] No page outside the page plan
- [ ] Description lengths are 150-160 characters
- [ ] All titles are unique
- [ ] All descriptions are unique
- [ ] No placeholder text remains
