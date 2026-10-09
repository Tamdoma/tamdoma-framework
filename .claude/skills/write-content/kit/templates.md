# Write Content Templates

Unit skeletons for `write-content`. Copy the structure and write the content per `libraries/writer-brief.md`.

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
---

# [Service Name] in [Location]

<!-- section: hero -->

---

<!-- section: service-intro -->

## What Is [Service]?

### Service Definition

### What We Do

### Key Benefits

---

<!-- section: process-steps -->

## Our [Service] Process

### [Step Name]

**2. [Step Name]**

**3. [Step Name]**

---

<!-- section: benefits -->

## Benefits of [Service]

### [Benefit Title]

### [Benefit Title]

---

<!-- section: faq -->

## Common Questions About [Service]

**[Question with service keyword]?**

**[Question with location context]?**

---

<!-- METADATA -->

## Handoff Notes

- Completed: [pages written]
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
---

# [Business Name] Serving [Location]

<!-- section: hero -->

---

<!-- section: location-intro -->

## Serving [Location] and Surrounding Areas

---

<!-- section: services-available -->

## Our Services in [Location]

### [Service Category 1]

### [Service Category 2]

---

<!-- section: why-choose-us -->

## Why [Location] Homeowners Choose [Brand]

| What We Provide | Why It Matters |
|-----------------|----------------|
| [Specific offering] | [Local benefit] |
| [Specific offering] | [Local benefit] |

---

<!-- METADATA -->

## Handoff Notes

- Completed: [pages written]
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
---

# [Business Name] - [Primary Service] in [Location]

<!-- section: hero -->

---

<!-- section: services-overview -->

## Our [Service Category] Services

### [Service 1]

### [Service 2]

---

<!-- section: why-choose-us -->

## Why [Location] Chooses [Brand]

---

<!-- section: service-area -->

## Serving [Region]

---

<!-- METADATA -->

## Handoff Notes

- Completed: [pages written]
- Decisions: [voice choices, emphasis decisions]
- Open: [missing info, suggested improvements]
```

---

## Reusable Blocks

### Canonical Structure Examples

Illustrative markdown shapes, not a closed set. Pick the structure the content needs; the wireframe role is a hint.

Price list:

```markdown
| Service | Price |
| --- | --- |
| Leak tracing | $50 |
| Pipe replacement | $120 |
```

Feature rows:

```markdown
### Licensed crew

Every visit by a licensed plumber.

### Same-week visits

Book today, fixed this week.
```

Table:

```markdown
| Drain | 2 inch |
| --- | --- |
| Vent | Through roof |
```

Gallery framing:

```markdown
![Replaced water heater](/public/heater.png)
*New 50-gallon heater in a Harrison basement*
```

Lists:

```markdown
- Isolate the water supply
- Replace the failed section
- Pressure-test the line
```

A real component-library gap routes to the design owner with the section, the content shape, and the nearest approved block. Never flatten structured content into prose to fit a block.

### Canonical Client Gallery Framing

Use this named section when the Local-Business Coverage Contract requires `comp-section-client-gallery`. The section remains writer-owned and is referenced by `content_source: "client-gallery"`.

```yaml
client-gallery:
  homepage:
    headline: "See what our team has completed nearby"
    subhead: "Browse real project photos and examples from customers across the service area."
    cta:
      label: "Plan your project"
      href: "/contact/"
  service-detail:
    headline: "Examples of [service] work we handle"
    subhead: "Use the gallery to see common project conditions, finishes, and outcomes before booking."
  industry-detail:
    headline: "Work examples for [industry] properties"
    subhead: "Review recent local projects that match the service needs of [industry] facilities."
  geo-page:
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
        headline: "Serving customers across the region"
        subhead: "Find the nearest city page and see where our team is already working."
        cta:
          label: "Request service"
          href: "/contact/"
    service-detail:
      props:
        headline: "[Service] help across nearby counties"
        subhead: "Choose your city to see local availability, routes, and service details."
    industry-detail:
      props:
        headline: "Coverage for [industry] properties nearby"
        subhead: "Browse city pages grouped by county for local [industry] service details."
    geo-page:
      props:
        headline: "More places we serve around [location]"
        subhead: "Use the city links to compare local pages and request help in the right area."
```

### FAQ Block

```markdown
**[Question with keyword]?**

```

### Process Block

```markdown
**[Step Number]. [Step Name]**

```

### Benefits Block

```markdown
### [Benefit Title]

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

<!-- section: service-intro -->
## [Section Heading]
### [Content Block]
```

Section IDs are defined by the wireframe deliverable. See `/.claude/skills/_shared/constants/section-markers.json` for the formal specification.

### Heading Hierarchy
- **H1** — Page title (in hero section); the bare canonical title only, never label-prefixed, and disclaimer copy never in narrative sections — self-audit per `kit/contracts.md` § Render-Ready Field Contract (H1 hygiene, disclaimer placement)
- **H2** — Section heading (one per section marker)
- **H3** — Content subheading blocks (as many as content needs)
- **H4** — Sub-points within H3 blocks

### Metadata Delimiter (All Scopes)
- `<!-- METADATA -->` *(delimiter — hard boundary between page content and writer metadata)*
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

<!-- section: hero -->

---

<!-- section: solution-overview -->

## What Is [Solution]?

---

<!-- section: features-capabilities -->

## [Solution] Capabilities

### [Feature 1]

### [Feature 2]

---

<!-- section: use-cases -->

## How Teams Use [Solution]

---

<!-- section: social-proof -->

## Trusted by [Industry] Teams

---

<!-- section: faq -->

## Common Questions

**[Question]?**

---

<!-- section: cta -->

---

<!-- METADATA -->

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

<!-- section: hero -->

---

<!-- section: industry-challenges -->

## Challenges Facing [Industry] Teams

---

<!-- section: solution-fit -->

## How [Solution] Solves [Industry] Problems

---

<!-- section: case-study-highlight -->

## [Customer Name] Results

---

<!-- section: cta -->

---

<!-- METADATA -->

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

<!-- section: hero -->

---

<!-- section: main-content -->

## [H2 Topic]

---

<!-- section: key-takeaways -->

## Key Takeaways

---

<!-- section: related-resources -->

## Related Reading

---

<!-- section: cta -->

---

<!-- METADATA -->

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

<!-- section: product-description -->

---

<!-- section: specifications -->

## Specifications

| Specification | Value |
|--------------|-------|
| [Spec 1] | [Value] |
| [Spec 2] | [Value] |

---

<!-- section: features-benefits -->

## Features & Benefits

### [Feature 1]

---

<!-- section: faq -->

## Common Questions

**[Product question]?**

---

<!-- section: cross-sell -->

## You May Also Like

---

<!-- METADATA -->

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

<!-- section: category-description -->

## Shop [Category Name]

---

<!-- METADATA -->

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

<!-- section: hero -->

---

<!-- section: comparison-criteria -->

## What to Look For

---

<!-- section: top-picks -->

## Our Top Picks

### [Product 1] — Best Overall

### [Product 2] — Best Value

---

<!-- section: faq -->

## Common Questions

**[Buying question]?**

---

<!-- METADATA -->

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

<!-- section: quick-verdict -->

---

<!-- section: comparison-table -->

## Feature Comparison

| Feature | [Product A] | [Product B] |
|---------|------------|------------|
| [Feature 1] | [Value] | [Value] |
| [Feature 2] | [Value] | [Value] |

---

<!-- section: detailed-analysis -->

## [Product A] — In Detail

## [Product B] — In Detail

---

<!-- section: final-verdict -->

## Our Recommendation

---

<!-- METADATA -->

## Handoff Notes

- Completed: [summary]
- Decisions: [choices]
- Open: [questions]
```
