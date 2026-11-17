---
name: content-cluster-validation
parent_skill: test-audit-technical-seo
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  optional:
  - key: ia_path
    type: path
    description: Path to IA deliverable (planning mode)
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
    required: []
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
  - when:
      mode: codebase
    required:
    - key: codebase_path
      type: path
      description: Local codebase path required when mode is codebase
---

# Subroutine: validation/content-cluster-validation

## Purpose

Verify pillar-spoke link integrity in a built site — confirming that all planned internal links between pillar pages and their spoke pages are present, functional, and use appropriate anchor text.

> *This subroutine validates the hub links the IA plans: the page plan's `parent` routes and the IA navigation.*

## When to Use

Invoke during Validation Mode (Step V3) of test-audit-technical-seo when scope is **national** and a content hub architecture was planned.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_url` | string | Conditional | Live site URL to audit (required if `mode` is "live-site") |
| `codebase_path` | string | Conditional | Local path to codebase (required if `mode` is "codebase") |
| `content_hub_map` | object | Yes | Expected pillar-spoke map built from the IA page plan and navigation |

> **Input Resolution:** Build `content_hub_map` from the IA page plan (`page-plan.yaml`): each route with a `parent` is a spoke of that parent route. Add the hub links listed in the IA navigation (`navigation.md`). No planning file supplies this map.

## Process

### 1. Pillar-to-Spoke Link Verification

For each pillar page, check that it contains links to all of its spoke pages:

**Live Site Mode:**
```bash
curl -s [pillar_url] | grep -o 'href="[^"]*"' | sort -u
```

**Codebase Mode:**
```bash
# Find the pillar page source file and extract internal links
grep -r 'href=' [pillar_page_file]
```

**Record for each pillar:**

| Pillar | Expected Spoke | Link Found | Anchor Text | Status |
|--------|---------------|------------|-------------|--------|
| /resources/data-governance | /blog/data-governance-frameworks | Yes | "data governance frameworks" | PASS |
| /resources/data-governance | /blog/data-quality-metrics | No | N/A | FAIL |

### 2. Spoke-to-Pillar Link Verification

For each spoke page, check that it contains a link back to its parent pillar:

| Spoke | Expected Pillar | Link Found | Anchor Text | Status |
|-------|----------------|------------|-------------|--------|
| /blog/data-governance-frameworks | /resources/data-governance | Yes | "data governance guide" | PASS |
| /blog/data-quality-metrics | /resources/data-governance | No | N/A | FAIL |

### 3. Anchor Text Relevance Check

For each link found, evaluate anchor text quality:

| Criteria | Pass | Fail |
|----------|------|------|
| Contains topic keyword | "data governance frameworks" | "click here" |
| Descriptive of destination | "complete governance guide" | "read more" |
| Not over-optimized | "learn about data governance" | "best data governance guide 2026 top rated" |

**Flag** any anchor text that:
- Is generic ("click here", "read more", "learn more")
- Is exact-match keyword stuffed
- Does not relate to the destination page topic

### 4. Orphaned Content Detection

Scan the resource/blog section for pages that:
- Are not listed as a spoke in any pillar's cluster
- Do not link to any pillar page
- Have no inbound links from any pillar page

**Live Site Mode:**
```bash
# Compare sitemap URLs against content_hub_map entries
curl -s [domain]/sitemap.xml | grep '/blog\|/resources'
```

**Codebase Mode:**
```bash
# List all resource/blog page files not in content_hub_map
ls src/pages/blog/ src/pages/resources/
```

### 5. Broken Internal Link Detection

For every internal link found during steps 1-2, verify the destination returns HTTP 200:

**Live Site Mode:**
```bash
curl -s -o /dev/null -w "%{http_code}" [link_url]
```

**Codebase Mode:**
- Verify the target page file exists at the expected path

### 6. Severity Classification

| Finding | Severity | Impact |
|---------|----------|--------|
| Missing pillar-to-spoke link | High | Spoke page loses topical authority signal |
| Missing spoke-to-pillar link | High | Pillar page loses authority consolidation |
| Broken internal link (4xx/5xx) | Critical | Crawl dead-end, lost link equity |
| Generic anchor text | Medium | Reduced contextual signal for search engines |
| Orphaned content page | Medium | Page lacks cluster authority, may underperform |
| Over-optimized anchor text | Low | Minor penalty risk |

## Output

Returns content cluster audit report containing:
- Per-cluster pillar-to-spoke link status table
- Per-spoke backlink status table
- Anchor text quality findings
- Orphaned content list
- Broken link list with HTTP status codes
- Summary counts: total links checked, passed, failed by severity

## Validation

- [ ] All pillar-to-spoke links verified (present or flagged)
- [ ] All spoke-to-pillar links verified (present or flagged)
- [ ] Anchor text evaluated for every found link
- [ ] Orphaned content pages identified
- [ ] Broken internal links flagged with HTTP status
- [ ] Every finding has severity and remediation recommendation
- [ ] Report covers all clusters in `content_hub_map`
