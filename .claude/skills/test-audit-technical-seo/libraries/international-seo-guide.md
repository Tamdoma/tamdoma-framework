# International SEO Check Guide

## Purpose

Verify proper implementation of hreflang tags and international targeting.

## When to Check

Only applicable when site has:
- Multiple language versions (e.g., /en/, /es/, /fr/)
- Multiple regional versions (e.g., /us/, /uk/, /au/)
- Multi-language content for same region

If none apply, note in report: "N/A - Single language/region site"

## Hreflang Tag Validation

### Presence Check

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Hreflang tags present | Check `<head>` for `hreflang` | Grep for `hreflang` | High |
| All language versions tagged | Compare across versions | Check layout components | High |
| Self-referential tag exists | Each page references itself | Check template logic | Medium |
| x-default specified | Check for fallback | Check template logic | Medium |

### Format Validation

**Correct Format:**
```html
<link rel="alternate" hreflang="en" href="https://example.com/en/page" />
<link rel="alternate" hreflang="es" href="https://example.com/es/page" />
<link rel="alternate" hreflang="x-default" href="https://example.com/page" />
```

**Language Codes:**
- Use ISO 639-1 codes: `en`, `es`, `fr`, `de`
- Optional region: `en-US`, `en-GB`, `es-MX`
- `x-default` for language selector or default

### Common Issues

| Issue | Severity | Impact |
|-------|----------|--------|
| Missing hreflang on multilingual site | High | Wrong language in search results |
| Missing self-referential tag | Medium | Incomplete signal to search engines |
| Invalid language code | High | Tags ignored |
| Missing x-default | Medium | No fallback specified |
| Non-reciprocal tags | High | Conflicting signals |
| Relative URLs in hreflang | High | Cannot resolve correctly |

### Reciprocity Check

All hreflang relationships must be reciprocal:
- If /en/page points to /es/page
- Then /es/page must point back to /en/page

**Detection:**
1. Get hreflang tags from page A
2. Visit each referenced page
3. Verify page A is listed in their hreflang tags

## Content Duplication Across Regions

| Check | Method | Severity if Failed |
|-------|--------|-------------------|
| Different content per language | Compare page content | Medium |
| Proper translation (not just flags) | Sample content review | Low |
| No duplicate content issues | Check canonicals | High |

## Detection Methods

### Live Site
```
1. Load `_shared/subroutines/connectors/browser-automation.md`, navigate through `connectors/browser-automation`, and inspect the rendered HTML
2. Parse <link rel="alternate" hreflang="...">
3. Extract all language versions
4. Verify reciprocity by fetching each version
```

### Codebase
```bash
# Find hreflang implementations
grep -r "hreflang" src/ --include="*.astro" --include="*.svelte"

# Check for i18n configuration
cat src/i18n/config.* || cat astro.config.* | grep -A 10 "i18n"
```

## Recommendations Format

```markdown
#### [I18N-001] Missing Hreflang Tags
- **Location:** All Spanish pages (/es/*)
- **Issue:** No hreflang tags found on Spanish language pages
- **Evidence:** `/es/servicios` has no `<link rel="alternate" hreflang>` tags
- **Impact:** Google may show wrong language version in Spanish search results
- **Recommendation:** Add hreflang tags to all pages, including self-referential
- **Implementation Skill:** dev-build-astro

#### [I18N-002] Non-Reciprocal Hreflang
- **Location:** `/en/about`
- **Issue:** English page references Spanish, but Spanish doesn't reference English
- **Evidence:**
  ```html
  <!-- /en/about has: -->
  <link rel="alternate" hreflang="es" href="/es/sobre" />

  <!-- /es/sobre missing: -->
  <link rel="alternate" hreflang="en" href="/en/about" />
  ```
- **Impact:** Hreflang signal may be ignored
- **Recommendation:** Ensure all hreflang relationships are reciprocal
- **Implementation Skill:** dev-build-astro
```

## Report Section Format

```markdown
### International SEO

**Languages Detected:** en, es, fr
**Hreflang Implementation:** [Present/Missing/Partial]

| Language | Pages | Self-Referential | Reciprocal |
|----------|-------|------------------|------------|
| en | 15 | Yes | Yes |
| es | 15 | No | Partial |
| fr | 10 | Yes | Yes |

**Findings:** [list findings]
```
