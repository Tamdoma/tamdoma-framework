# On-Page SEO Elements Guide

## Purpose

Audit title tags, meta descriptions, and heading hierarchy. Generate title/meta mapping for all pages.

## Title Tags

### Validation Criteria

| Check | Severity if Failed |
|-------|-------------------|
| Present on all pages | High |
| Unique per page | High |
| Contains primary keyword | Medium |
| Not truncated in SERPs | Low |
| No duplicate titles | High |

### Character Limits

- **Maximum display:** ~60 characters (600px width)
- **Too short:** Under 30 characters (missed opportunity)
- **Too long:** Over 60 characters (will be truncated)

### Common Issues

| Issue | Severity | Example |
|-------|----------|---------|
| Missing title | High | No `<title>` tag |
| Duplicate title | High | Same title on multiple pages |
| Too long | Medium | "Best Professional Plumbing Services in Springfield Illinois Area - Acme Plumbing Company" |
| Too short | Low | "Home" |
| Keyword stuffing | Medium | "Plumber Plumbing Plumbers Pipe Plumber" |
| Boilerplate only | Medium | "Acme Plumbing" on every page |

## Meta Descriptions

### Validation Criteria

| Check | Severity if Failed |
|-------|-------------------|
| Present on all pages | Medium |
| Unique per page | Medium |
| 150-160 characters | Low |
| Contains call to action | Low |
| Matches page content | Low |

### Character Limits

- **Optimal:** 150-160 characters
- **Too long:** Over 160 characters — this is the one cap
- **Too short:** Under 70 characters

### Common Issues

| Issue | Severity | Example |
|-------|----------|---------|
| Missing meta description | Medium | No meta description tag |
| Duplicate description | Medium | Same description on multiple pages |
| Too long | Low | Truncated in search results |
| Not compelling | Low | "This is our website about plumbing" |

## Heading Hierarchy (H1-H6)

### Validation Criteria

| Check | Severity if Failed |
|-------|-------------------|
| One H1 per page | High |
| H1 matches/relates to title | Medium |
| Logical hierarchy (H1→H2→H3) | Medium |
| No skipped levels | Low |
| Headings are descriptive | Low |

### Common Issues

| Issue | Severity |
|-------|----------|
| Missing H1 | High |
| Multiple H1s | Medium |
| H1 is just logo image | High |
| Skipped levels (H1→H3) | Low |
| Empty headings | Medium |

## Detection Methods

### Live Site

```
1. Load `_shared/subroutines/connectors/browser-automation.md`, navigate through `connectors/browser-automation`, and inspect the rendered HTML
2. Extract <title> content
3. Extract <meta name="description"> content
4. Extract all heading tags (H1-H6)
5. Check for duplicates across pages
```

### Codebase

```bash
# Find title tag implementations
grep -r "<title>" src/ --include="*.astro" --include="*.svelte"

# Find meta description implementations
grep -r 'name="description"' src/

# Find H1 tags
grep -r "<h1" src/ --include="*.astro" --include="*.svelte"

# Check for SEO component
cat src/components/SEO.astro || cat src/components/Seo.svelte
```

## Meta Mapping Deliverable

Generate a table of all pages with current and recommended titles/descriptions:

```markdown
| Page URL | Current Title | Recommended Title | Current Meta | Recommended Meta |
|----------|---------------|-------------------|--------------|------------------|
| / | Home - Acme | Acme Plumbing - 24/7 Emergency Plumber in Springfield | (none) | Professional plumbing services in Springfield, IL. 24/7 emergency repairs, drain cleaning, water heater installation. Call (555) 123-4567 |
| /services | Services | Plumbing Services - Acme Plumbing Springfield | Our services | Full-service plumbing: repairs, installations, maintenance. Licensed plumbers serving Springfield and surrounding areas. |
| /about | About | About Acme Plumbing - 20 Years Serving Springfield | About us | Family-owned plumbing company since 2004. Licensed, insured, and committed to quality service in Springfield, IL. |
```

### Mapping Guidelines

**For Title Recommendations:**
- Name the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and make it persuasive
- Include brand name
- Make unique and descriptive

**For Meta Description Recommendations:**
- Include primary keyword naturally
- Include a call to action
- Make unique and compelling
- Include location if relevant
- Stay within 150-160 characters

**For H1 Recommendations:**
- Write each page's exact on-page H1. It names the page's main subject in plain words. Wireframes carry no H1 directive, so this row is the only H1 source for the page.
- Write H1s family by family: a family is the pages that share a page-plan role and a service or a place. Members do not share one sentence form with only names swapped. Each keeps its target keyword words and its place, and every qualifier comes from a business record.

## Recommendations Format

```markdown
#### [ONPAGE-001] Missing H1 Tag
- **Location:** `/services`
- **Issue:** Page has no H1 heading tag
- **Evidence:** No `<h1>` element found in page source
- **Impact:** Reduced clarity for search engines about page topic
- **Recommendation:** Add H1 that describes the page content: "Our Plumbing Services"
- **Implementation Skill:** dev-build-astro

#### [ONPAGE-002] Duplicate Title Tags
- **Location:** `/services/plumbing`, `/services/drain-cleaning`
- **Issue:** Both pages have identical title tag
- **Evidence:**
  ```html
  <!-- Both pages: -->
  <title>Services - Acme Plumbing</title>
  ```
- **Impact:** Search engines may not distinguish between pages
- **Recommendation:** Make titles unique and descriptive:
  - `/services/plumbing`: "Plumbing Repairs & Installation - Acme Plumbing Springfield"
  - `/services/drain-cleaning`: "Drain Cleaning Services - Acme Plumbing Springfield"
- **Implementation Skill:** dev-build-astro
```

## Report Section Format

```markdown
### On-Page SEO Elements

**Title Tags:** [X pages audited]
- Unique: X
- Duplicates: X
- Missing: X
- Too long: X

**Meta Descriptions:** [X pages audited]
- Present: X
- Missing: X
- Duplicates: X

**H1 Tags:** [X pages audited]
- Correct (1 per page): X
- Missing: X
- Multiple: X

**See:** Meta Mapping deliverable for full page-by-page breakdown

**Findings:** [list findings]
```
