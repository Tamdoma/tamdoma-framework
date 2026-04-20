# Subroutine: planning/content-cluster-mapping

## Purpose

Map pillar-spoke internal linking for content clusters — ensuring every content hub has bidirectional links between pillar pages and their spoke pages, and identifying cross-cluster linking opportunities.

> *This subroutine is used during planning to define the intended link architecture. For post-build verification, see `validation/content-cluster-validation.md`.*

## When to Use

Invoke during Planning Mode (Step P3) of test-audit-technical-seo when scope is **national** and a content hub architecture exists in the IA.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content_hub_map` | object | Yes | Map of pillars with their associated spoke pages (from IA deliverable) |
| `ia_pages` | array | Yes | Full page list from IA deliverable with slugs and page names |

> **Input Resolution:** `content_hub_map` is extracted from the IA deliverable's resource/content hub section. Each pillar entry must list its spoke pages. If the IA does not define explicit pillar-spoke relationships, infer them from URL hierarchy and topic grouping, then confirm with the operator.

### Expected content_hub_map Structure

```yaml
content_hub_map:
  - pillar:
      slug: /resources/data-governance
      name: "Data Governance Guide"
    spokes:
      - slug: /blog/data-governance-frameworks
        name: "Top Data Governance Frameworks"
      - slug: /blog/data-quality-metrics
        name: "Data Quality Metrics That Matter"
      - slug: /blog/data-catalog-tools
        name: "Choosing a Data Catalog Tool"
  - pillar:
      slug: /resources/analytics-strategy
      name: "Analytics Strategy Playbook"
    spokes:
      - slug: /blog/kpi-dashboard-design
        name: "KPI Dashboard Design Best Practices"
```

## Process

### 1. Pillar-to-Spoke Link Mapping

For each pillar page, generate the complete list of outbound links to its spoke pages:

| Pillar Page | Links To (Spoke) | Anchor Text Guidance |
|-------------|-------------------|---------------------|
| /resources/data-governance | /blog/data-governance-frameworks | "data governance frameworks" |
| /resources/data-governance | /blog/data-quality-metrics | "data quality metrics" |
| /resources/data-governance | /blog/data-catalog-tools | "data catalog tools" |

**Anchor text rules:**
- Use the spoke's primary keyword as anchor text
- Avoid generic anchors ("click here", "read more")
- Vary anchor text slightly across references if the pillar links to the spoke more than once

### 2. Spoke-to-Pillar Link Mapping

For each spoke page, define the required backlink to its parent pillar:

| Spoke Page | Links To (Pillar) | Anchor Text Guidance |
|------------|-------------------|---------------------|
| /blog/data-governance-frameworks | /resources/data-governance | "data governance guide" |
| /blog/data-quality-metrics | /resources/data-governance | "data governance" |

**Placement guidance:**
- Contextual link within the article body (first 2-3 paragraphs preferred)
- Optional: hub navigation component linking to the pillar and sibling spokes

### 3. Cross-Cluster Link Identification

Identify spokes that should link to pillar pages in **other** clusters when topically relevant:

| Spoke Page | Cross-Links To | Reason |
|------------|---------------|--------|
| /blog/data-quality-metrics | /resources/analytics-strategy | Metrics topic overlaps with analytics strategy |

**Cross-linking rules:**
- Only link when there is genuine topical overlap
- Maximum 1-2 cross-cluster links per spoke to avoid dilution
- Always prioritize the spoke's own pillar link over cross-cluster links

### 4. Orphan Detection

Scan `ia_pages` for content pages (RESOURCE template type) that do not appear in any pillar's spoke list:

| Orphaned Page | Recommendation |
|---------------|---------------|
| /blog/old-analytics-post | Assign to analytics-strategy pillar or deprecate |

### 5. Generate Internal Link Map Deliverable

Produce a consolidated link map:

```
Cluster: Data Governance
  Pillar: /resources/data-governance
    -> /blog/data-governance-frameworks (spoke)
    -> /blog/data-quality-metrics (spoke)
    -> /blog/data-catalog-tools (spoke)
    <- /blog/data-governance-frameworks (backlink)
    <- /blog/data-quality-metrics (backlink)
    <- /blog/data-catalog-tools (backlink)
    <- /blog/data-quality-metrics (cross-cluster from analytics-strategy)
```

## Output

Returns content cluster link map containing:
- Per-cluster pillar-to-spoke link list with anchor text guidance
- Per-spoke backlink to pillar with placement guidance
- Cross-cluster link recommendations
- Orphaned content list with recommendations
- Consolidated link map deliverable

## Validation

- [ ] Every spoke links to its parent pillar
- [ ] Every pillar links to all of its spoke pages
- [ ] No orphaned content pages exist (or orphans are flagged with recommendations)
- [ ] Cross-cluster links are topically justified
- [ ] Anchor text uses topic keywords (no generic anchors)
- [ ] No spoke is assigned to multiple pillars without explicit justification
- [ ] Link map deliverable is complete and consistent with IA
