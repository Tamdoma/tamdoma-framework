# Subroutine: mapping/industry-verticals

## Purpose

Build industry vertical pages for B2B national brands, mapping target industries to solutions, case studies, and keywords.

## When to Use

Invoke after detection/business-model confirms `business_model = B2B` within national scope. Industry verticals are the B2B equivalent of local service-area pages -- they create topical authority for each target market segment.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_industries` | array | Yes | List of industries the business serves |
| `solutions` | array | Yes | Core solutions from mapping/solution-hierarchy |
| `case_studies` | array | No | Available case studies with industry tags |

## Process

### Step 1: Identify Target Industries

Select 4-8 target industries that represent the primary market segments:
- Each industry should have enough differentiation to warrant its own page
- Industries must be specific enough to signal expertise (e.g., "Healthcare" > "Hospital Systems")
- Avoid vanity industries with no real traction or case studies
- Prioritize industries with existing customers or case studies

**Examples:**
```
Industries Hub
├── Healthcare
├── Financial Services
├── Manufacturing
├── Retail & E-commerce
├── Education
└── Government
```

### Step 2: Map Solutions to Industries

For each industry, identify which solutions are most relevant:
- Every industry page must link to at least 2 solutions
- Highlight the primary solution for each industry
- Note industry-specific configurations or use cases

| Industry | Primary Solution | Secondary Solutions |
|----------|-----------------|---------------------|
| Healthcare | Compliance Automation | Workflow Management, Analytics |
| Financial Services | Risk Management | Compliance Automation, Reporting |
| Manufacturing | Supply Chain Optimization | Workflow Management, Analytics |

### Step 3: Identify Industry-Specific Pain Points

For each industry, document:
- Top 3-5 pain points that the business solves
- Industry-specific terminology and jargon
- Regulatory or compliance requirements unique to the industry
- Common objections or concerns from buyers in this industry

This content differentiates industry pages from generic solution pages.

### Step 4: Link Case Studies

Map available case studies to their respective industries:
- Each industry page should ideally feature 1-3 case studies
- If no case study exists for an industry, note it as a content gap
- Case studies provide social proof and specificity

### Step 5: Assign URLs

All industry pages follow a consistent pattern:
- Hub: `/industries/` — pageType = CUSTOM
- Individual: `/industries/[slug]/` — pageType = INDUSTRY

| Page | URL | Example | pageType |
|------|-----|---------|----------|
| Industries hub | `/industries/` | /industries/ | CUSTOM |
| Individual industry | `/industries/[slug]/` | /industries/healthcare/ | INDUSTRY |

### Keyword Assignment

- Industry hub: `[product category] for enterprises` or `[product] by industry`
  - Example: "compliance software by industry"
- Industry pages: `[product category] for [industry]`
  - Example: "compliance software for healthcare"
- Long-tail variants: `[specific solution] for [industry sub-segment]`
  - Example: "HIPAA compliance automation for hospital systems"

### Cross-Link Strategy

Each industry page should link to:
- 2-4 relevant solution pages
- 1-3 case studies from that industry
- Related blog posts or resources tagged to the industry
- Adjacent industry pages (e.g., Healthcare <> Life Sciences)

## Output

Returns:
- Industry list (4-8 industries)
- Solution-to-industry mapping
- Pain points per industry
- Case study assignments
- URL assignments for all industry pages
- pageType assignments
- Keyword targets per page
- Cross-link map (industry > solutions, case studies, resources)

## Validation

- [ ] 4-8 target industries identified
- [ ] Each industry mapped to at least 2 solutions
- [ ] Industry-specific pain points documented
- [ ] Case studies linked where available
- [ ] Content gaps noted for industries without case studies
- [ ] URLs follow `/industries/[slug]/` pattern
- [ ] Keywords follow `[product] for [industry]` format
- [ ] Cross-links mapped to solutions, case studies, and resources
