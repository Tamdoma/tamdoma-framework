# Mobile Indexing Analysis Guide

## Purpose

Verify the site is ready for Google's mobile-first indexing.

## Mobile-First Indexing

Google primarily uses the mobile version of content for indexing and ranking. Sites must ensure:

1. Mobile version has same content as desktop
2. Mobile version is properly configured
3. Mobile version is crawlable

## Viewport Configuration

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Viewport meta present | Check `<head>` | Grep for viewport | High |
| Correct viewport values | Validate content | Validate content | Medium |
| No fixed width | Check for `width=` numbers | Check for fixed widths | High |

### Correct Viewport Tag

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

### Problematic Viewport Tags

```html
<!-- Missing viewport (High severity) -->
<!-- No meta viewport tag at all -->

<!-- Fixed width (High severity) -->
<meta name="viewport" content="width=1024">

<!-- User-scalable disabled (Low severity, accessibility issue) -->
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
```

## Mobile Content Parity

| Check | Method | Severity if Failed |
|-------|--------|-------------------|
| Same primary content | Compare mobile/desktop | Medium |
| Same headings (H1, H2) | Compare heading structure | Medium |
| Same structured data | Compare JSON-LD | Medium |
| Same internal links | Compare link count | Medium |
| Same images (with alt text) | Compare image counts | Medium |

### Detection (Live Site)

1. Fetch page with desktop user agent
2. Fetch page with mobile user agent
3. Compare critical elements:
   - Text content length
   - Heading count
   - Link count
   - Image count
   - Structured data presence

## Responsive Design Checks

| Check | Method | Severity if Failed |
|-------|--------|-------------------|
| No horizontal scroll | Check for overflow | Medium |
| Readable font sizes | Check for tiny text | Medium |
| Tap targets sized properly | Check button sizes | Low |
| Content fits viewport | Check for fixed widths | Medium |

### Codebase Detection

```bash
# Check for responsive design patterns
grep -r "@media" src/ --include="*.css" --include="*.scss"

# Check for fixed widths in CSS
grep -r "width:\s*[0-9]+px" src/ --include="*.css"

# Check for Tailwind responsive prefixes
grep -r "md:\|lg:\|xl:" src/ --include="*.astro" --include="*.svelte"
```

## Mobile-Specific Issues

| Issue | Severity | Impact |
|-------|----------|--------|
| Missing viewport | High | Content may not render correctly |
| Fixed width viewport | High | Horizontal scrolling required |
| Hidden mobile content | High | Google won't see full content |
| Blocked mobile resources | Critical | Can't render page |
| Interstitials/popups | Medium | User experience, may affect ranking |

## Detection Methods

### Live Site

```
1. Fetch with mobile user agent
2. Check viewport meta tag
3. Compare content with desktop version
4. Check for mobile-specific blocks in robots.txt
```

### Codebase

```bash
# Find viewport configuration
grep -r 'name="viewport"' src/ --include="*.astro" --include="*.html"

# Check for mobile-specific hiding
grep -r "hidden-mobile\|d-none\|display:\s*none" src/

# Check for responsive breakpoints
grep -r "breakpoint\|@media" src/
```

## Recommendations Format

```markdown
#### [MOB-001] Missing Viewport Meta Tag
- **Location:** All pages (base layout)
- **Issue:** No viewport meta tag found
- **Evidence:** `<head>` section has no `<meta name="viewport">`
- **Impact:** Mobile devices will render at desktop width, requiring zoom
- **Recommendation:** Add `<meta name="viewport" content="width=device-width, initial-scale=1">`
- **Implementation Skill:** dev-build-astro

#### [MOB-002] Content Hidden on Mobile
- **Location:** `/services`
- **Issue:** Service descriptions hidden on mobile with CSS
- **Evidence:**
  ```css
  .service-details {
    display: none;
  }
  @media (min-width: 768px) {
    .service-details {
      display: block;
    }
  }
  ```
- **Impact:** Google's mobile crawler won't see this content
- **Recommendation:** Show condensed version on mobile instead of hiding
- **Implementation Skill:** dev-build-astro
```

## Report Section Format

```markdown
### Mobile Indexing

**Viewport Configuration:** [Correct/Missing/Issues]
**Content Parity:** [Yes/Partial/No]
**Responsive Design:** [Yes/Issues Found]

| Check | Status |
|-------|--------|
| Viewport meta tag | Present/Missing |
| Mobile content matches desktop | Yes/No |
| No horizontal scroll | Pass/Fail |
| Readable font sizes | Pass/Fail |
| Proper tap targets | Pass/Fail |

**Findings:** [list findings]
```
