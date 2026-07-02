---
version: "1.0.0"
scope: national
skill: arch-create-ia
purpose: National brand IA process (B2B + B2C branches)
---

# National Brand IA Process

## Scope Characteristics

National brands differ from local businesses:
- **SEO Strategy**: Topical authority and content clusters (not geographic entity vectors)
- **Page Types**: Solution, industry, resource/blog, case study (not location, service-area)
- **Keywords**: `[solution]`, `[industry] + [solution]` (not `[service] in [city]`)
- **IA Depth**: 3-4 levels, solution-first nav (not flat 2-level, location-first)
- **Content Model**: Content hub with pillar + spoke architecture (not static pages)
- **Conversion**: Demo, trial, gated content, contact sales (not phone, form, walk-in)

## Business Model Detection

Use `subroutines/detection/business-model.md` to classify:
- **B2B**: Sells to other businesses (SaaS, professional services, consulting, manufacturing)
- **B2C**: Sells directly to consumers at national scale (media, subscription, nationwide services)
- **B2B2C**: Sells through channel partners to end consumers
- **D2C**: Direct-to-consumer brand (typically also has e-commerce component)

## B2B Branch

### NAT-B2B-1. Map Solution Hierarchy

Invoke `subroutines/mapping/solution-hierarchy.md`.

- Identify 3-7 core solutions/products
- Group solutions by buyer persona or problem area
- Each solution becomes a dedicated page at `/solutions/[slug]/`
- Optional: sub-solution pages at `/solutions/[solution]/[feature]/`

### NAT-B2B-2. Map Industry Verticals

Invoke `subroutines/mapping/industry-verticals.md`.

- Identify 4-8 target industries
- Each industry becomes a page at `/industries/[slug]/`
- Industry pages cross-link to relevant solutions
- Industry-specific case studies live under `/case-studies/[slug]/`

### NAT-B2B-3. Design Content Hub

Invoke `subroutines/mapping/content-hub.md`.

- Identify 3-5 pillar topics (broad, high-volume keywords)
- Map 5-10 spoke articles per pillar (long-tail keywords)
- Pillar pages at `/resources/[pillar-slug]/`
- Spoke articles at `/resources/[pillar-slug]/[article-slug]/` or `/blog/[slug]/`
- Every spoke links back to its pillar; pillar links to all spokes

### NAT-B2B-4. Assign Template Types

- **CUSTOM**: Home, Solutions hub, Industries hub, Resources hub, Pricing, About, Contact/Demo (7-10 pages)
- **SOLUTION**: Individual solution pages (💡)
- **INDUSTRY**: Industry vertical pages (🏭)
- **RESOURCE**: Blog posts, guides, whitepapers (📚)
- **SECONDARY**: Privacy, Terms, Careers, Press, Legal

### NAT-B2B-5. Assign Target Keywords

- Solution pages: `[solution name]` or `[solution] software`
- Industry pages: `[solution] for [industry]`
- Resource pages: `[topical keyword]` — informational intent
- Case study pages: `[customer name] case study` or `[industry] [solution] results`

### NAT-B2B-6. Design Navigation

1. Home
2. **Solutions** (mega-menu with solution categories + featured solutions)
3. Industries (dropdown)
4. Resources (dropdown: Blog, Guides, Webinars, Case Studies)
5. Pricing
6. About (dropdown: Company, Team, Careers, Press)
7. Contact/Request Demo (CTA button)

---

## B2C Branch

### NAT-B2C-1. Map Product/Feature Hierarchy

- Identify core product/feature set
- Group by feature category or use case
- Each product/feature becomes a page at `/features/[slug]/` or `/products/[slug]/`
- Use case pages at `/use-cases/[slug]/`

### NAT-B2C-2. Map Content Hub

Same as B2B but consumer-focused:
- Pillar topics align with consumer pain points
- Spoke articles are how-to guides, tips, comparisons
- Content at `/blog/[slug]/` or `/learn/[topic]/[slug]/`

### NAT-B2C-3. Assign Template Types

- **CUSTOM**: Home, Features/Products hub, Pricing, Blog hub, About, Contact/Sign Up
- **SOLUTION**: Feature/product pages (💡)
- **RESOURCE**: Blog posts, guides (📚)
- **SECONDARY**: Privacy, Terms, Help Center, FAQ

### NAT-B2C-4. Assign Target Keywords

- Product/feature pages: `[product/feature name]`
- Use case pages: `[use case]` or `how to [verb]`
- Resource pages: `[topic] guide`, `best [topic]`, `[topic] tips`

### NAT-B2C-5. Design Navigation

1. Home
2. **Products/Features** (mega-menu)
3. Pricing
4. Resources/Blog (dropdown)
5. About
6. Sign Up/Get Started (CTA button)

---

## Common Steps (Both B2B and B2C)

### 3. Create URL Structure

Invoke `subroutines/structure/url-design.md` with `max_depth: 4`.

URL patterns:
- `/solutions/[slug]/` — solution pages
- `/solutions/[solution]/[feature]/` — sub-solution (3 levels)
- `/industries/[slug]/` — industry pages
- `/resources/[pillar]/` — pillar pages
- `/resources/[pillar]/[article]/` — spoke articles (3 levels)
- `/blog/[slug]/` — standalone blog posts
- `/case-studies/[slug]/` — case studies
- `/pricing/` — pricing page

### 4. Build Tree Diagram

Invoke `subroutines/output/site-tree-diagram.md`.
Use national emoji set: 💡 SOLUTION, 🏭 INDUSTRY, 📚 RESOURCE.

### 5. Validate Against Checklist

Run through all validation items.

## Validation Checklist — National Scope

### Common
- [ ] Architecture.md AND navigation.md created
- [ ] Every page has exactly one template type
- [ ] All URLs max 3 levels (exception: deep resource hierarchies = 4)
- [ ] No duplicate URLs
- [ ] Navigation.md URLs match architecture.md
- [ ] Site Tree Diagram uses correct national emojis
- [ ] Content hub pillar pages link to all spoke articles
- [ ] Spoke articles link back to their pillar

### B2B-Specific
- [ ] Solutions appear before Industries in navigation
- [ ] Industry pages cross-link to relevant solutions
- [ ] Case studies linked from industry pages
- [ ] Pricing page exists (or explicit decision to omit with rationale)
- [ ] Demo/contact CTA prominent in nav

### B2C-Specific
- [ ] Products/Features prominently featured in nav
- [ ] Pricing is clear and accessible
- [ ] Sign-up CTA visible in nav
- [ ] Resource/blog content supports product discovery

## Quality Criteria

### Good National Architecture
- Solution/product-first navigation (primary value proposition upfront)
- Clear content hub structure with bidirectional internal links
- Industry pages demonstrate vertical expertise
- Resource section builds topical authority
- Clear conversion path (CTA in nav, pricing accessible)

### Bad National Architecture
- Flat structure with no content hierarchy
- Missing content hub (no pillar-spoke architecture)
- Industry pages that are thin or generic
- No clear conversion path
- Blog posts not linked to pillar pages (orphaned content)
