# Content Hub Guide (Pillar-Spoke Methodology)

## What is Pillar-Spoke Content Architecture?

Pillar-spoke (also called hub-and-spoke) is a content organization strategy where a broad "pillar" page acts as the central hub for a topic cluster, and narrower "spoke" articles cover specific subtopics within that cluster.

```
                    ┌──── Spoke A
                    ├──── Spoke B
Pillar Page ────────┼──── Spoke C
                    ├──── Spoke D
                    └──── Spoke E
```

Each spoke links back to the pillar. The pillar links to all spokes. This creates a tightly interlinked cluster that search engines recognize as demonstrating topical authority.

## Why It Works for SEO

### Topical Authority
Search engines evaluate whether a site comprehensively covers a topic. A pillar with 5-10 supporting spokes signals depth and expertise far more than isolated blog posts.

### Internal Linking
The hub-and-spoke structure creates a natural internal linking pattern. Link equity flows from spokes to pillar and back, strengthening the entire cluster's ranking potential.

### Keyword Clustering
Instead of competing with yourself across multiple loosely related pages, pillar-spoke organizes keywords into clusters. Each page has a distinct primary keyword, reducing cannibalization.

### User Experience
Visitors who land on any spoke can navigate to the pillar for the full picture, or to other spokes for related subtopics. This increases time on site and pages per session.

## Pillar Page Characteristics

| Attribute | Guideline |
|-----------|-----------|
| **Topic scope** | Broad — covers the full topic at a high level |
| **Word count** | 2,000 – 5,000 words |
| **Target keyword** | High-volume, competitive head term |
| **Content depth** | Overview of each subtopic (not exhaustive — spokes go deep) |
| **Internal links** | Links to ALL spoke articles in the cluster |
| **Structure** | Table of contents, clear H2 sections for each subtopic area |
| **Update frequency** | Refreshed when new spokes are added |

**Example pillar:** "The Complete Guide to Home Security"
- Covers cameras, alarms, smart locks, monitoring, DIY vs professional
- Each section summarizes and links to the detailed spoke article

## Spoke Article Characteristics

| Attribute | Guideline |
|-----------|-----------|
| **Topic scope** | Narrow — one specific subtopic |
| **Word count** | 800 – 1,500 words |
| **Target keyword** | Long-tail variation of pillar keyword |
| **Content depth** | Comprehensive coverage of the subtopic |
| **Internal links** | Links back to pillar (required), may link to sibling spokes |
| **Update frequency** | As needed based on topic changes |

**Example spokes for "Home Security" pillar:**
- "Best Wireless Security Cameras for 2026"
- "How to Install a Smart Lock"
- "DIY Home Security vs Professional Monitoring"
- "What to Look for in a Home Alarm System"
- "How Much Does Home Security Cost?"

## How Many Pillars?

**Recommended: 3-5 pillars for most businesses.**

Each pillar represents a core topic area that aligns with a primary business objective or service offering. More than 5 pillars typically dilutes focus and makes it difficult to build sufficient spoke depth for each.

| Business Size | Pillar Count | Rationale |
|--------------|-------------|-----------|
| Small / niche | 2-3 | Focus on core expertise |
| Medium | 3-5 | Cover main service/product areas |
| Large / enterprise | 5-7 | Broader topic coverage, more resources |

## How Many Spokes Per Pillar?

**Recommended: 5-10 initial spokes, expandable over time.**

| Minimum | Target | Maximum (initial) |
|---------|--------|-------------------|
| 5 spokes | 7-8 spokes | 10 spokes |

Start with the highest-value spokes (best search volume + business relevance) and add more over time. A pillar with fewer than 5 spokes may not establish sufficient topical authority.

## Internal Linking Rules

### Required Links
- **Every spoke links to its pillar** — This is non-negotiable. Use contextual anchor text, not "click here."
- **Pillar links to all its spokes** — Each spoke should be linked from the relevant section of the pillar page.

### Recommended Links
- **Spoke-to-spoke within same cluster** — If Spoke A mentions a concept covered in Spoke B, link them. This strengthens the cluster.
- **Pillar-to-pillar** — If two pillar topics are related, a contextual cross-link is valuable.

### Use Sparingly
- **Spoke-to-spoke across clusters** — Occasional cross-cluster links are fine, but too many dilute the cluster structure.

### Link Implementation

```
Pillar: "Home Security Guide"
  ├── Links TO: Spoke 1, Spoke 2, Spoke 3, Spoke 4, Spoke 5
  │
  Spoke 1: "Best Wireless Cameras"
  ├── Links TO: Pillar (required)
  ├── Links TO: Spoke 3 "Smart Lock Guide" (recommended, same cluster)
  │
  Spoke 2: "DIY vs Professional"
  ├── Links TO: Pillar (required)
  └── Links TO: Spoke 5 "How Much Does Security Cost?" (recommended)
```

## Content Planning Process

### Step 1: Define Pillars
Identify 3-5 broad topics that represent core business areas. Each pillar should have enough subtopics to support 5-10 spokes.

### Step 2: Keyword Research Per Pillar
For each pillar, identify:
- **Pillar keyword:** High-volume head term (e.g., "home security")
- **Spoke keywords:** Long-tail variations (e.g., "best wireless security cameras", "DIY home security cost")

### Step 3: Prioritize Spokes
Rank spokes by:
1. **Search volume** — Higher volume = more traffic potential
2. **Business relevance** — Closer to conversion = more business value
3. **Competition** — Lower competition = easier to rank
4. **Content gap** — Topics competitors cover that you do not

### Step 4: Create Content Calendar
- Publish pillar page first (even if incomplete — update as spokes are published)
- Publish 1-2 spokes per week
- Update pillar page each time a new spoke is published (add link)

### Step 5: Monitor and Expand
- Track rankings for pillar and spoke keywords
- Add new spokes for emerging subtopics
- Refresh pillar content quarterly

## URL Structure Options

URLs follow the URL Rule in `kit/contracts.md`. Pillars are hub pages at the same level as their spokes.

### Resources Hub (Recommended for Content-Heavy Sites)
```
/resources/[pillar-slug]   ← Pillar page
/resources/[spoke-slug]    ← Spoke article
```
**Example:**
```
/resources/home-security
/resources/best-wireless-cameras
/resources/diy-vs-professional
```

**Pros:** Keeps evergreen resources apart from news, easy to reorganize
**Cons:** URL does not show relationship, relies on internal links

### Flat (Recommended for Blog-Centric Sites)
```
/blog/[pillar-slug]        ← Pillar page
/blog/[spoke-slug]         ← Spoke article
```
**Example:**
```
/blog/home-security-guide
/blog/best-wireless-cameras
/blog/diy-vs-professional-security
```

**Pros:** Short URLs, easy to reorganize
**Cons:** URL does not show relationship, relies entirely on internal links

### Decision Rule
- If you have 3+ pillars with 7+ spokes each, use the **resources hub**
- If you have a small blog with mixed content, use **flat**

## Common Mistakes

| Mistake | Why It Fails | Correction |
|---------|-------------|------------|
| Too many pillars (8+) | Dilutes authority across too many topics | Consolidate to 3-5 core pillars |
| Orphaned spokes | Spoke not linked from pillar, gets no link equity | Audit pillar links monthly |
| Pillars too narrow | "Best Red Running Shoes" cannot support 5+ spokes | Broaden to "Running Shoes Guide" |
| Ignoring internal links | Cluster structure exists in your head but not on the site | Implement all required links before publishing |
| Duplicate keywords | Pillar and spoke target same keyword | Distinct primary keyword per page |
| Never updating | Pillar becomes stale, spokes are not linked | Refresh pillar when adding spokes |
| Skipping the pillar | Publishing spokes without the hub page | Always create pillar first |

## Measuring Success

### Key Metrics Per Cluster

| Metric | What to Track | Target |
|--------|--------------|--------|
| **Pillar rankings** | Position for head term keyword | Top 10 within 6 months |
| **Spoke rankings** | Position for long-tail keywords | Top 10 within 3 months |
| **Organic traffic** | Sessions to entire cluster | Month-over-month growth |
| **Internal link equity** | Pages with inbound internal links | Every spoke has 2+ internal links |
| **Engagement** | Time on page, pages per session | Above site average |
| **Conversions** | Goal completions from cluster pages | Improving conversion rate |

### Tracking Approach
1. Group all cluster URLs in analytics
2. Track cluster-level organic traffic (not just individual pages)
3. Monitor keyword cannibalization (are pages competing with each other?)
4. Check for orphaned pages quarterly (spokes missing pillar links)
