# Subroutine: mapping/content-hub

## Purpose

Design pillar-spoke content hub architecture for topical authority, mapping core topics into pillar pages with supporting spoke articles.

## When to Use

Invoke for any national scope business that needs a content strategy for organic traffic. Content hubs build topical authority through systematic internal linking between pillar (broad) and spoke (specific) content.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `core_topics` | array | Yes | 3-5 broad topic areas related to the business |
| `keyword_research` | array | No | Keyword list with volume and intent data |
| `business_model` | string | Yes | B2B, B2C, B2B2C, D2C, or ecommerce model |

## Process

### Step 1: Identify Pillar Topics

Select 3-5 pillar topics that represent broad, high-volume keyword themes:
- Each pillar should be broad enough to support 5-10 spoke articles
- Pillars must align with business solutions or product categories
- Pillar pages are comprehensive, long-form guides (2,000-5,000 words)
- Each pillar targets a high-volume, competitive keyword

**Pillar selection criteria:**
- Monthly search volume > 1,000 (or relevant threshold for niche)
- Directly related to a product or solution the business sells
- Broad enough for multiple subtopics
- Commercial or informational intent (not navigational)

**Example pillars:**
```
Content Hub
├── Pillar: "Project Management" (guide)
├── Pillar: "Remote Team Collaboration" (guide)
├── Pillar: "Agile Methodology" (guide)
└── Pillar: "Productivity for Teams" (guide)
```

### Step 2: Map Spoke Articles per Pillar

For each pillar, identify 5-10 spoke articles targeting long-tail keywords:
- Spokes answer specific questions within the pillar topic
- Each spoke targets a unique long-tail keyword
- Spokes should cover different intent types (how-to, comparison, definition, list)
- No two spokes should target the same keyword

**Example spokes for "Project Management" pillar:**
```
Pillar: Project Management
├── How to Create a Project Timeline
├── Project Management Methodologies Compared
├── Best Practices for Project Kickoff Meetings
├── How to Manage Scope Creep
├── Project Management for Small Teams
├── Waterfall vs Agile: Which Is Right for You?
├── How to Write a Project Brief
└── Project Risk Management Guide
```

### Step 3: Enforce Internal Linking Rules

Every content hub must follow these linking rules:

1. **Every spoke links to its pillar** -- each spoke article must contain at least one contextual link to its parent pillar page
2. **Pillar links to all its spokes** -- the pillar page must link to every spoke article, either inline or in a structured table of contents
3. **Spokes can cross-link to sibling spokes** -- related spoke articles within the same pillar should link to each other
4. **Cross-pillar links are optional** -- spokes may link to spokes in other pillars if topically relevant, but this is not required

### Step 4: Plan Content Calendar

Prioritize spoke articles for creation:
- **Phase 1:** Pillar pages (publish first, even as shorter versions)
- **Phase 2:** High-intent spokes (closest to purchase decision)
- **Phase 3:** Informational spokes (top-of-funnel awareness)
- **Phase 4:** Comparison and alternative spokes (competitive positioning)

Cadence recommendation: 2-4 spoke articles per month per pillar.

### Step 5: Assign URLs

Two URL strategies depending on preference:

**Strategy A -- Resources hub:**
- Pillar: `/resources/[pillar-slug]`
- Spoke: `/resources/[article-slug]`

**Strategy B -- Flat (recommended for blogs):**
- Pillar: `/blog/[pillar-slug]`
- Spoke: `/blog/[article-slug]`

| Page Type | Strategy A | Strategy B |
|-----------|-----------|-----------|
| Pillar | /resources/project-management | /blog/project-management-guide |
| Spoke | /resources/scope-creep | /blog/how-to-manage-scope-creep |

Choose one strategy and apply consistently. Both strategies rely on internal linking for cluster signals. URLs follow the URL Rule in `kit/contracts.md`.

**Hub condition:** a `/resources` or `/blog` hub row exists only when this mapping returns at least one RESOURCE article row. With no article, write no hub row, no hub navigation entry and no `## Footer Navigation` link to it. A hub is never empty.

**pageType assignments:**
- Pillar pages: pageType = RESOURCE
- Spoke pages: pageType = RESOURCE

### Keyword Assignment

- Pillar pages: broad, high-volume keyword
  - Example: "project management guide", "remote collaboration tools"
- Spoke pages: specific, long-tail keyword
  - Example: "how to manage scope creep", "waterfall vs agile comparison"
- Ensure no keyword cannibalization between pillar and spokes

## Output

Returns:
- Content hub map with 3-5 pillars
- 5-10 spoke articles per pillar with titles
- Pillar-spoke relationship diagram
- Internal linking rules per hub
- URL assignments (Strategy A or B)
- pageType assignments per page
- Keyword targets per pillar and spoke
- Content calendar priority order

## Validation

- [ ] 3-5 pillar topics identified
- [ ] Each pillar has 5-10 spoke articles mapped
- [ ] Every spoke links to its parent pillar
- [ ] Every pillar links to all its spokes
- [ ] No keyword cannibalization between pillar and spokes
- [ ] URLs follow chosen strategy consistently
- [ ] Content calendar prioritizes high-intent spokes first
- [ ] Cross-links between sibling spokes identified
- [ ] A hub row and its footer link exist only with at least one RESOURCE article row
