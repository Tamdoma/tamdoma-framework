---
name: prep/content-shape-extraction
parent_skill: design-create-components
version: "1.0.0"
description: |
  Extract content shapes from written page files to identify what component types are needed.
  Parallelizable prep subroutine — one agent processes a batch of page files.
inputs:
  required:
    - key: page_paths
      type: array
      description: "Written page file paths to process — the stem-sampled set from _sample-list.yaml when produced by phases/whole-skill-default Step 4b"
    - key: content_path
      type: path
      description: "Root content deliverable directory"
outputs:
  - key: shape_manifests
    type: array
    description: "Per-page YAML manifests with page_slug, page_type, and sections containing typed content blocks"
---

# Subroutine: prep/content-shape-extraction

## Purpose

Extract content shapes from written page files to identify what component types are needed. This is a parallelizable prep subroutine — one agent processes a batch of page files.

## When to Use

Invoke during Step 4b of design-create-components (Round 1, parallel).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_paths` | array | Yes | Written page file paths to process — the stem-sampled set from `_sample-list.yaml` when produced by `phases/whole-skill-default` Step 4b |
| `content_path` | string | Yes | Root content deliverable directory |

## Process

### Step 1: Read Written Pages

When `page_paths` is produced by `phases/whole-skill-default` Step 4b it is the stem-sampled set from `_sample-list.yaml` -- the sampling algorithm is defined there and is not repeated here.

For each page path in `page_paths`:
1. Read the markdown file
2. Parse YAML frontmatter for page metadata (page_type, slug, title)
3. Extract the body content (after frontmatter)

### Step 2: Split at Section Boundaries and Identify Content Units

Before classifying shapes, split the page content at two levels:

1. **Section boundaries** — Split at `<!-- section: {id} -->` metadata markers (see `/.claude/skills/_shared/constants/section-markers.json`). Each marker starts a new section.
2. **Content unit detection** — Within each section, identify repeating content units using multiple signals (strongest first):
   - **H3 headings** — `### Subheading` boundaries (strongest signal)
   - **Repeated list structures** — 3+ similar list items with consistent formatting
   - **Repeated blockquote + attribution patterns** — testimonial/quote sequences
   - **Markdown tables** — structured tabular data
   - **Bold-lead paragraph patterns** — `**Feature Name:** description` repeated entries
   - **Numbered sequences** — `1. 2. 3.` with descriptions

This produces small, self-evident content blocks instead of monolithic sections. Classify shapes per identified content unit. When a section has repeating units (from any signal), classify per unit. When a section is flowing narrative, classify the section as a whole.

```yaml
# Example: A service page splits into section → blocks
sections:
  - id: service-intro
    blocks:
      - heading: "What Is Emergency Plumbing?"
        content: "Citation nugget + explanation..."
        shape: heading-plus-prose
      - heading: "When You Need Emergency Service"
        content: "Scenario descriptions..."
        shape: heading-plus-prose
  - id: benefits
    blocks:
      - heading: "24/7 Availability"
        content: "We respond within 60 minutes..."
        shape: feature-list
      - heading: "Licensed & Insured"
        content: "All technicians carry..."
        shape: heading-plus-prose
```

### Step 3: Identify Content Shapes Per Block

**Semantic naming principle:** Identify content by its semantic purpose, not just its layout structure. When content has a distinct domain-specific purpose (pricing tiers, credentials, treatment options, team bios), create a descriptive kebab-case type name that captures what the content IS. The table below shows common shapes as starting points — create new type names whenever the content's purpose is more specific than a generic structural pattern.

Classify each identified content unit for recognizable content shapes:

| Shape | Detection Pattern | Example |
|-------|-------------------|---------|
| `heading-plus-prose` | `### Heading` followed by 1+ paragraphs | Service description blocks |
| `faq` | `### FAQ` or repeated `**Q:**`/`**A:**` patterns | FAQ sections |
| `numbered-steps` | Ordered list (`1.`, `2.`, `3.`) with descriptions | Process/how-it-works |
| `comparison-table` | Markdown table with 3+ columns | Feature comparison |
| `stat-callouts` | Numbers with labels (e.g., "500+ clients", "99% satisfaction") | Trust/credibility stats |
| `feature-list` | Unordered list with bold lead items | Feature/benefit lists |
| `cta-block` | Paragraph ending with action phrase + link/button text | Call-to-action sections |
| `testimonial` | Blockquote or attributed quote pattern | Customer testimonials |
| `image-plus-text` | Image reference adjacent to text block | Split content sections |
| `card-grid` | Repeated similar structures (3+ siblings with same pattern) | Service cards, team cards |
| `pricing-table` | Tiered pricing with plan names, prices, and feature lists | SaaS pricing, service packages |
| `credentials-list` | Certifications, licenses, or qualifications with issuer/date | Professional credentials |
| `team-profile-grid` | Repeated name + role + bio blocks with optional image refs | Staff/team member bios |
| `treatment-options` | Categorized procedures/services with descriptions and indicators | Medical/dental treatment menus |
| `product-card` | Image + title + price + rating + CTA pattern | Product listings |
| `category-card` | Image + title + item count | Category showcases |
| `review-rating` | Stars + text + author + date | Product reviews |
| `cart-line-item` | Image + name + qty + price + remove | Shopping cart |
| `location-card` | Address + hours + phone + directions | Multi-location |
| `case-study-card` | Image + title + industry + result metric | National/B2B |
| `event-card` | Date + title + location + register CTA | Events |
| `resource-card` | Icon + title + type badge + download | Resource libraries |
| `video-testimonial` | Thumbnail + play + quote + author | Video social proof |

> **Common shapes (non-exhaustive):** The table above lists frequently occurring patterns. When you encounter content with a distinct semantic purpose not captured by these types, create a new kebab-case type name that describes the content's purpose (e.g., `service-area-map`, `insurance-partners`, `before-after-gallery`, `appointment-scheduler`). Prefer specific semantic names over generic structural ones — `pricing-table` is better than `comparison-table` when the content IS pricing.
>
> **Prefer existing names:** When content matches an existing type in the reference table, always use that type name. Only create new type names when the content's semantic purpose is genuinely distinct from all listed types. Near-synonyms (e.g., `feature-card` vs `feature-item`) defeat cross-page deduplication — shape-merge deduplicates by exact string match only.

> **E-commerce page types:** When page metadata indicates an e-commerce template token (`PRODUCT`, `CATEGORY`, `COLLECTION`, or `FUNCTIONAL` per `arch-create-ia` IA emission), prefer the e-commerce shape names from `kit/contracts.md` E-commerce Coverage Contract over generic structural names -- `pdp-layout` over `split-content`, `product-specs` over `comparison-table`, `category-grid` over `card-grid`, `cart-summary` over `tabular-data`, `checkout-steps` over `numbered-steps`.

### Step 4: Extract Representative Samples

For each shape found, capture one representative sample:
- The actual markdown content (truncated to ~200 words)
- The content unit heading text (if present)
- The parent section ID (from `<!-- section: {id} -->` marker)
- Approximate word count
- Position within the section (first/middle/last block)

### Step 5: Produce Per-Page Manifest

Output a YAML manifest per page with two-level structure (section → blocks):

```yaml
page_slug: [slug]
page_type: [type from frontmatter]
sections:
  - id: hero
    blocks:
      - type: cta-block
        heading: null  # Hero may not have H3 subheadings
        word_count: 80
  - id: service-intro
    block_count: 3
    blocks:
      - type: heading-plus-prose
        heading: "What Is Emergency Plumbing?"
        word_count: 120
      - type: heading-plus-prose
        heading: "When You Need Emergency Service"
        word_count: 95
      - type: feature-list
        heading: "Our Specialties"
        word_count: 60
  - id: faq
    block_count: 1
    blocks:
      - type: faq
        heading: "Frequently Asked Questions"
        item_count: 6
        word_count: 450
```

## Output

Per-page YAML manifests written to a temporary working directory. Each manifest contains:
- `page_slug`: Page identifier
- `page_type`: Page type from IA
- `sections`: Array of sections (keyed by section ID from metadata markers), each containing an array of `blocks` with type, heading, and representative sample

## Constraints

- **Extract only, do NOT design.** This subroutine identifies what's in the content. It does not make design decisions.
- Shapes are content-structural, not visual — they describe what the content IS, not how it should LOOK.
- One sample per shape type per page is sufficient. Do not extract every instance.

## Validation

- [ ] When `_sample-list.yaml` exists, `page_paths` derives from its sample set (no unsampled pages added)
- [ ] Every page in `page_paths` has a manifest produced
- [ ] Each manifest has at least one shape identified
- [ ] Samples are truncated to ~200 words (no full page content in manifests)
- [ ] Shape types use descriptive kebab-case semantic identifiers (from the common shapes table or newly created for domain-specific content)
- [ ] No design decisions embedded in manifests (shapes only)
