---
name: page-section-intelligence
parent_skill: write-content
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
  - key: business_data_path
    type: path
    description: Path to /.spec/shared/business/ for domain knowledge discovery.
---

# Subroutine: research/page-section-intelligence

## Purpose

Research competitive landscape, integrate domain knowledge from `/.spec/shared/business/`, and apply expert content methodology to produce content intelligence briefs. Outputs `_content-research.yaml` consumed by unit writers for research-informed content structure.

Adapted from the former `arch-create-wireframe/subroutines/research/page-section-intelligence.md` — preserves the three-source research model but outputs content intelligence briefs instead of section contracts.

## When to Use

Invoke during Step 0.7 of write-content, after Business Data Discovery (Step 0.5) and before Input Validation (Step 1).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_type` | string | Yes | Business type (PLB, SAB, B2B, B2C, ECOMMERCE) |
| `page_types` | array | Yes | Page types from IA (e.g., SERVICE, LOCATION, SOLUTION, PRODUCT) |
| `ia_pages` | object | Yes | Pages with URLs, types, and pageType classifications from IA |
| `business_data_path` | path | No | Path to `/.spec/shared/business/` for domain knowledge |
| `industry` | string | No | Industry vertical (e.g., "plumbing", "SaaS", "fashion") |
| `niche` | string | No | Niche within industry (e.g., "emergency plumbing", "HR SaaS") |
| `max_competitors_per_type` | number | No | Max competitor URLs to analyze per page type (default: 3) |
| `max_total_research_pages` | number | No | Max total pages across all types (default: 15) |

## Process

### Step 1: Competitive Content Analysis (Source 1)

For each page type in `page_types` (respecting `max_total_research_pages` across all types):

**1a. Find competitor URLs:**

Use WebSearch with queries:
- `"best [industry] website [page_type] page content"`
- `"[business_type] [page_type] page examples [industry]"`

Select up to `max_competitors_per_type` URLs from results. Prefer top-ranking pages from different competitors.

**1b. Extract content structure per URL:**

For each competitor URL, load `_shared/subroutines/connectors/browser-automation.md`, navigate through `connectors/browser-automation`, and inspect the rendered page to extract:
- Heading hierarchy (H1, H2, H3 structure)
- Section topics covered
- Content depth per section (word count estimate)
- CTA placement and types
- Trust signals (testimonials, badges, certifications)
- FAQ presence and topics
- Media usage patterns (hero images, inline photos, videos)

**1c. Aggregate into coverage matrix:**

For each page type, build a matrix:
- Topics covered across competitors (frequency)
- Sections used (heading patterns)
- Content gaps (topics some competitors cover but others don't)
- Average content depth per section

### Step 2: Domain Knowledge Integration (Source 2)

If `business_data_path` is provided, read available domain knowledge using structural discovery per `_shared/business-data-discovery.md`:

| File | What to Extract | Maps To |
|------|----------------|---------|
| `.spec/shared/business/usp.md` | Unique differentiators | Content opportunities (unique angles competitors miss) |
| `goals/audience.md` | Target customer profiles | Content tone, depth, and technical level |
| `goals/conversion.md` | Primary/secondary CTAs | Content structure around conversion points |
| `customers/testimonials.md` | Social proof inventory | Whether testimonial content is available for integration |
| `media/credentials.md` | Certifications, awards | Whether credentials content is available |
| `.spec/shared/business/competitors.md` | What to avoid/emulate | Direct competitive intelligence from user |

Skip any files that don't exist. Source 2 never requires external services and always succeeds for available files.

### Step 3: Expert Methodology Application (Source 3)

Apply established content strategy frameworks to evaluate research findings:

| Expert / Source | Methodology | Application |
|---|---|---|
| **Abby Covert** ("How to Make Sense of Any Mess") | Content structure from user mental models | Topics must follow how users think about the subject, not internal jargon |
| **Nielsen Norman Group** | Content-first design; scannable content; inverted pyramid | Section ordering follows information priority; front-load key messages |
| **Steve Krug** ("Don't Make Me Think") | F-pattern scanning; satisficing; convention compliance | Content structure follows reading conventions; key info above-fold |
| **Baymard Institute** | Research-backed UX content patterns | E-commerce: product descriptions, category intros, trust signals placement |
| **CXL** (Peep Laja) | Buyer journey alignment (awareness → consideration → decision) | Content sections map to buyer journey stages |

### Step 4: Synthesize Content Intelligence Briefs

For each page type, produce:

- **Topics to cover** — Research-informed list of topics the content should address within wireframe-defined sections, ordered by buyer journey stage
- **Competitor coverage analysis** — What content competitors consistently include (consensus patterns) — informs depth within sections, not section naming (section names come from wireframes)
- **Content gaps** — Topics present on competitor pages but missing from current content plan — suggests additional content blocks within existing sections
- **Domain opportunities** — Content angles available from user data that competitors lack (USPs, unique credentials, specific testimonials)
- **Expert recommendations** — Content structure recommendations from methodology application (content block organization, content hierarchy within sections)
- **Recommended content depth** — Depth guidance per section based on competitor analysis

### Degraded-Mode Fallback

If WebSearch or the browser connector is unavailable or fails:

1. **Source 1 partially fails** (some URLs fail): Proceed with available competitor data. Log failed URLs in `degraded_reasons`.
2. **Source 1 completely fails** (no competitor data): Set `research_status: domain_only`. Proceed with Source 2 (domain knowledge) and Source 3 (expert methodology) — these never require external services.
3. **Source 2 partially fails** (some business files missing): Proceed with available files. Missing files are expected — business folder may be sparse.

Partial coverage is acceptable. The key invariant: `_content-research.yaml` is always produced, even if research is degraded.

## Output

Write `_content-research.yaml` to the content output directory:

```yaml
research_status: complete | degraded | domain_only
coverage:
  page_types_researched: N
  competitors_analyzed: N
  urls_failed: N
degraded_reasons: []  # empty if complete; otherwise list of {page_type, reason}
methodology_applied: [Covert, NN/g, Krug, Baymard, CXL]
page_types:
  [page_type]:
    competitor_urls:
      - url: [url]
        topics_found: [list of topic names]
    consensus_topics:
      - name: [topic name]
        frequency: [n of m competitors]
        expert_backing: [methodology reference]
        recommended_depth: [word count range]
    content_gaps:
      - name: [topic name]
        competitor_evidence: [which competitors cover it]
        rationale: [why it should be included]
    opportunity_topics:
      - name: [topic name]
        source: usp | audience | conversion | testimonials | credentials
        rationale: [why domain knowledge warrants this content]
    recommended_structure:
      - section: [section name]
        buyer_journey_stage: awareness | consideration | decision
        priority: must-have | recommended | optional
        depth_guidance: [word count range]
    domain_insights:
      usp_driven: []
      audience_driven: []
      conversion_driven: []
```

## Validation

- [ ] Research attempted for all page types in `page_types`
- [ ] Runtime caps respected (`max_competitors_per_type`, `max_total_research_pages`)
- [ ] Content intelligence brief produced for each page type
- [ ] Domain knowledge consumed from available `/.spec/shared/business/` files
- [ ] `_content-research.yaml` produced with `research_status`, `coverage`, `degraded_reasons`
- [ ] `research_status` accurately reflects actual coverage
- [ ] Expert methodology applied to structure recommendations
- [ ] Buyer journey stages assigned to recommended sections
