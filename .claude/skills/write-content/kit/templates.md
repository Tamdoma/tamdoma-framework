# Write Content Templates

Unit skeletons for `write-content`. Copy structure, fill with vectorized content.

---

## Service Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: service
slug: [service-slug]
route: /services/[service-slug]/
target_location: [Primary Location]
target_word_count: [number|null]
---

# [Service Name] in [Location]

<!-- section: hero -->

[Emotional hook with location context - 2-3 sentences]

[Value proposition with brand anchor]

[CTA: "Schedule your [service] consultation in [location]"]

---

<!-- section: service-intro -->

## What Is [Service]?

### Service Definition
[Citation Nugget - 40-60 words, purely factual definition]

### What We Do
[SPO paragraph explaining the service - what it does, who needs it]

### Key Benefits
[Benefits paragraph with entity anchoring]

---

<!-- section: process-steps -->

## Our [Service] Process

### [Step Name]

[Step description with specific details - 2-3 sentences]

**2. [Step Name]**

[Step description - Russian Doll logic from previous step]

**3. [Step Name]**

[Step description - conclude with benefit]

---

### Benefits Section

## Benefits of [Service]

### [Benefit Title]

[Benefit explanation with Trojan Horse pattern]

### [Benefit Title]

[Benefit with token proximity - brand within 5-7 words of outcome]

---

### FAQ Section

## Common Questions About [Service]

**[Question with service keyword]?**

[Answer with SPO integrity - 2-3 sentences]

**[Question with location context]?**

[Answer with local specifics]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| 1. Context Injection & Simulated Specificity | "[quote]" |
| 2. Vector Space & Semantic Embeddings | "[quote]" |
| 3. SPO Integrity | "[quote]" |
| 4. Trojan Horse Strategy | "[quote]" |
| 5. Entity Anchoring | "[quote]" |
| 6. Russian Doll Logic | "[quote]" |
| 7. Information Gain & Density | "[quote]" |
| 8. Citation Nugget | "[quote]" |
| 9. Double Duty Rule | "[quote]" |
| 10. Conversion Pattern Integration | "[quote]" |
| 11. Technical Hygiene | "[quote]" |
| 12. Paragraph Structure & Readability | "[quote]" |

## Handoff Notes

- Completed: [pages written, word count, SEO elements]
- Decisions: [voice choices, emphasis decisions]
- Open: [missing info, suggested improvements]
```

---

## Location Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: location
slug: [location-slug]
route: /locations/[location-slug]/
target_location: [Location Name]
target_word_count: [number|null]
---

# [Business Name] Serving [Location]

### Hero Section

[Location-first hook - mention city/neighborhood immediately]

[Services available statement with brand anchor]

[CTA: "Call [Brand] for [service category] in [location]"]

---

### Location Intro Section

## Serving [Location] and Surrounding Areas

[Neighborhood context - specific areas, landmarks, ZIP codes]

[Service area boundaries - what's included]

[Local expertise statement with trust signals]

---

### Services Available Section

## Our Services in [Location]

### [Service Category 1]

[Brief service description with location-specific note]

### [Service Category 2]

[Brief service description with local context]

---

### Why [Location] Trusts Us Section

## Why [Location] Homeowners Choose [Brand]

| What We Provide | Why It Matters |
|-----------------|----------------|
| [Specific offering] | [Local benefit] |
| [Specific offering] | [Local benefit] |

[Community involvement or local awards paragraph]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| 1. Context Injection & Simulated Specificity | "[quote]" |
| ... | ... |
| 11. Technical Hygiene | "[quote]" |
| 12. Paragraph Structure & Readability | "[quote]" |

## Handoff Notes

- Completed: [pages written, word count, SEO elements]
- Decisions: [voice choices, emphasis decisions]
- Open: [missing info, suggested improvements]
```

---

## Core Homepage Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: core
slug: homepage
route: /
target_location: [Primary Location]
target_word_count: [number|null]
---

# [Business Name] - [Primary Service] in [Location]

### Hero Section

[Brand-first hook with primary value proposition]

[Service overview with location context]

[Primary CTA: "Get your free [service] estimate in [location]"]

---

### Services Overview Section

## Our [Service Category] Services

[Brief overview of service categories - 2-3 sentences]

### [Service 1]
[One-paragraph description with internal link]

### [Service 2]
[One-paragraph description with internal link]

---

### Why Choose Us Section

## Why [Location] Chooses [Brand]

[Trust signals - years in business, certifications, local awards]

[Differentiators with SPO integrity]

---

### Service Area Section

## Serving [Region]

[Service area description with neighborhood mentions]

[Internal links to location pages]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [pages written, word count, SEO elements]
- Decisions: [voice choices, emphasis decisions]
- Open: [missing info, suggested improvements]
```

---

## Reusable Blocks

### Canonical Markdown Patterns

Unit writers select one writer pattern per section from the section's wireframe role. These patterns map to `shape_kind` values in `.claude/skills/_shared/schemas/section-shape-contract.ts`.

| Writer pattern | `shape_kind` |
|---|---|
| H3 plus unordered list | `bullets` |
| H3 plus card-shaped paragraph | `cards` |
| H3 question plus answer paragraph | `qa-pairs` |
| blockquote plus attribution | `quote-attribution` |
| markdown table | `card-grid` |
| H3 plus plain paragraphs | `paragraphs` |
| H3 plus numbered ordered list | `process-steps` |

### Canonical Client Gallery Framing

Use this named section when the Local-Business Coverage Contract requires `comp-section-client-gallery`. The section remains writer-owned and is referenced by `content_source: "client-gallery"`.

```yaml
client-gallery:
  homepage:
    eyebrow: "Recent work"
    headline: "See what our team has completed nearby"
    subhead: "Browse real project photos and examples from customers across the service area."
    cta:
      label: "Plan your project"
      href: "/contact/"
  service-detail:
    eyebrow: "[Service] results"
    headline: "Examples of [service] work we handle"
    subhead: "Use the gallery to see common project conditions, finishes, and outcomes before booking."
  industry-detail:
    eyebrow: "[Industry] project gallery"
    headline: "Work examples for [industry] properties"
    subhead: "Review recent local projects that match the service needs of [industry] facilities."
  geo-page:
    eyebrow: "Local project photos"
    headline: "Recent work around [location]"
    subhead: "See examples from nearby homes and businesses before scheduling service."
```

### Canonical Service Area Grid Framing

Use this named-prop block when the Local-Business Coverage Contract requires `comp-section-service-area-grid`. The section is `dataSource`-bound; composition sections bind to this block through `propsSource`, and the finalize composition validator resolves the binding against `canonical_section_props`.

```yaml
canonical_section_props:
  service-area-grid:
    homepage:
      props:
        eyebrow: "Service areas"
        headline: "Serving customers across the region"
        subhead: "Find the nearest city page and see where our team is already working."
        cta:
          label: "Request service"
          href: "/contact/"
    service-detail:
      props:
        eyebrow: "[Service] service areas"
        headline: "[Service] help across nearby counties"
        subhead: "Choose your city to see local availability, routes, and service details."
    industry-detail:
      props:
        eyebrow: "[Industry] coverage"
        headline: "Coverage for [industry] properties nearby"
        subhead: "Browse city pages grouped by county for local [industry] service details."
    geo-page:
      props:
        eyebrow: "Nearby service areas"
        headline: "More places we serve around [location]"
        subhead: "Use the city links to compare local pages and request help in the right area."
```

### FAQ Block

```markdown
**[Question with keyword]?**

[Answer paragraph - 2-3 sentences with SPO integrity]
```

### Process Block

```markdown
**[Step Number]. [Step Name]**

[Step description - 2-3 sentences with specific details]
```

### Benefits Block

```markdown
### [Benefit Title]

[Benefit explanation - Trojan Horse pattern: emotion + logic + outcome]
```

### Trust Signals Block

```markdown
| What We Provide | Why It Matters |
|-----------------|----------------|
| [Offering 1] | [Benefit 1] |
| [Offering 2] | [Benefit 2] |
```

---

## Section Marker Reference

Use `<!-- section: {id} -->` markers with kebab-case IDs from the wireframe. Place on own line before the section's H2 heading.

### Format
```markdown
<!-- section: hero -->
## [Page Title]
[Hero content...]

<!-- section: service-intro -->
## [Section Heading]
### [Content Block]
[Content...]
```

Section IDs are defined by the wireframe deliverable. See `/.claude/skills/_shared/constants/section-markers.json` for the formal specification.

### Heading Hierarchy
- **H1** — Page title (in hero section); the bare canonical title only, never label-prefixed, and disclaimer copy never in narrative sections — self-audit per `kit/contracts.md` § Render-Ready Field Contract (H1 hygiene, disclaimer placement)
- **H2** — Section heading (one per section marker)
- **H3** — Content subheading blocks (as many as content needs)
- **H4** — Sub-points within H3 blocks

### Metadata Delimiter (All Scopes)
- `<!-- METADATA -->` *(delimiter — hard boundary between page content and writer metadata)*
- `## SEO Principles Applied`
- `## Handoff Notes`

---

## National Templates

### Solution Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: solution
slug: [solution-slug]
route: /solutions/[solution-slug]/
---

# [Solution Name] — [Value Proposition]

### Hero Section

[Value proposition with target persona pain point]

[CTA: "Request a demo of [Solution]" or "Start your free trial"]

---

### Solution Overview Section

## What Is [Solution]?

[Citation Nugget — 40-60 words, factual definition]

[SPO explanation of how the solution works]

---

### Features Section

## [Solution] Capabilities

### [Feature 1]
[Feature description with benefit — Trojan Horse pattern]

### [Feature 2]
[Feature description with benefit]

---

### Use Cases Section

## How Teams Use [Solution]

[Use case descriptions with specific outcomes]

---

### Social Proof Section

## Trusted by [Industry] Teams

[Case study highlight with metrics]

[Customer quote]

---

### FAQ Section

## Common Questions

**[Question]?**
[Answer]

---

### CTA Section

[CTA: "See [Solution] in action — request a demo"]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

### Industry Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: industry
slug: [industry-slug]
route: /industries/[industry-slug]/
---

# [Solution] for [Industry]

### Hero Section

[Industry-specific pain point + solution fit]

[CTA: "See how [Solution] works for [Industry]"]

---

### Industry Challenges Section

## Challenges Facing [Industry] Teams

[3-5 industry-specific pain points with terminology]

---

### Solution Fit Section

## How [Solution] Solves [Industry] Problems

[Pain point to feature mapping]

---

### Case Study Highlight Section

## [Customer Name] Results

[Challenge → Solution → Metrics → Quote]

---

### CTA Section

[CTA: "Talk to a [Industry] specialist"]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

### Resource Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: resource
slug: [resource-slug]
route: /resources/[pillar]/[slug]/ or /blog/[slug]/
---

# [Resource Title]

### Hero Section

[Topic introduction with search intent alignment]

---

### Main Content Section

## [H2 Topic]

[Educational content — value-first, no hard sell]

---

### Key Takeaways Section

## Key Takeaways

[Bulleted summary of main points]

---

### Related Resources Section

## Related Reading

[Links to pillar page (if spoke) or spoke articles (if pillar)]

---

### CTA Section

[Soft CTA: newsletter signup, download, related content]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

---

## E-commerce Templates

### Product Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: product
slug: [product-slug]
route: /products/[product-slug]/
---

# [Product Name]

### Product Description Section

[Compelling product description — unique, not manufacturer copy]

[Key selling points with benefit framing]

---

### Specifications Section

## Specifications

| Specification | Value |
|--------------|-------|
| [Spec 1] | [Value] |
| [Spec 2] | [Value] |

---

### Features Benefits Section

## Features & Benefits

### [Feature 1]
[Feature with benefit explanation]

---

### FAQ Section

## Common Questions

**[Product question]?**
[Answer]

---

### Cross-Sell Section

## You May Also Like

[Related product recommendations]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

### Category Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: category
slug: [category-slug]
route: /shop/[dept]/[category-slug]/
---

# [Category Name]

### Category Description Section

## Shop [Category Name]

[SEO-optimized category description — 150-300 words, unique per category]

[What to look for when shopping this category]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

### Buying Guide Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: buying-guide
slug: [guide-slug]
route: /guides/[guide-slug]/
---

# Best [Category] for [Use Case]

### Hero Section

[Introduction — what this guide covers and who it's for]

---

### Comparison Criteria Section

## What to Look For

[Factors that matter when choosing, with explanations]

---

### Top Picks Section

## Our Top Picks

### [Product 1] — Best Overall
[Product description with pros/cons and link]

### [Product 2] — Best Value
[Product description with pros/cons and link]

---

### FAQ Section

## Common Questions

**[Buying question]?**
[Answer with product recommendations]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```

### Comparison Page Template

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: comparison
slug: [comparison-slug]
route: /compare/[comparison-slug]/
---

# [Product A] vs [Product B]

### Quick Verdict Section

[1-2 sentence verdict — which is better for what]

---

### Comparison Table Section

## Feature Comparison

| Feature | [Product A] | [Product B] |
|---------|------------|------------|
| [Feature 1] | [Value] | [Value] |
| [Feature 2] | [Value] | [Value] |

---

### Detailed Analysis Section

## [Product A] — In Detail

[Detailed review with pros/cons]

## [Product B] — In Detail

[Detailed review with pros/cons]

---

### Final Verdict Section

## Our Recommendation

[Final verdict with links to both product pages]

---

<!-- METADATA -->

## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| ... | ... |

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```
