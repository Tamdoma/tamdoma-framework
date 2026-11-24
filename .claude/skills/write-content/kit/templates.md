# Write Content Templates

Reusable structure examples for `write-content` sections, not unit skeletons. Pick the structure the content needs and write the content per `libraries/writer-brief.md`.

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
      href: "/contact"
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
          href: "/contact"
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
