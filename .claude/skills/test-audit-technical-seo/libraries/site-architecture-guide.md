# Site Architecture Analysis Guide

## Purpose

Evaluate the website's structure for optimal crawlability and user navigation.

## Checklist

### URL Structure

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Clean, readable URLs | Analyze URL patterns | Check route definitions | Medium |
| No excessive parameters | Check for ?id=123&cat=4 patterns | Check route patterns | Medium |
| Consistent structure | Compare across sections | Analyze navigation and URL structure | Low |
| Lowercase URLs | Check for mixed case | Grep for uppercase in routes | Low |
| No special characters | Check for %20, etc. | Check route definitions | Medium |

**Good URL Examples:**
- `/plumbing/drain-cleaning`
- `/blog/how-to-fix-leaky-faucet`

**Bad URL Examples:**
- `/page.php?id=123&cat=4`
- `/Plumbing/Drain%20Cleaning`
- `/p/12345`

Path depth follows the IA's URL Rule (arch-create-ia `kit/contracts.md`).

### Internal Linking

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Key pages within 3 clicks | Analyze link depth | Check navigation structure | Medium |
| No orphan pages | Crawl for unlinked pages | Cross-reference routes with links | High |
| Logical hierarchy | Analyze link patterns | Check component structure | Medium |
| Descriptive anchor text | Sample internal links | Grep for link text | Low |

**Orphan Page Detection (Codebase):**
1. List all route definitions (pages)
2. Grep for internal links across all components
3. Identify pages with no incoming links

### Navigation Hierarchy

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Clear main navigation | Inspect nav structure | Read nav component | Medium |
| Breadcrumbs present | Check for breadcrumb markup | Grep for breadcrumb component | Medium |
| Footer links to key pages | Inspect footer | Read footer component | Low |
| Mobile nav accessible | Check responsive nav | Review nav component | Medium |

### Site Depth

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Most pages within 4 levels | Calculate click depth | Analyze route nesting | Medium |
| No excessively deep pages | Identify 5+ level pages | Check route depth | Low |
| Flat structure for key content | Verify service/product pages | Check content routes | Medium |

**Calculating Click Depth:**
- Level 1: Homepage (/)
- Level 2: /services, /about
- Level 3: /plumbing
- Level 4: /plumbing/drain-cleaning
- Level 5+: Flag for review

## Evidence Collection

For architecture issues:
```
- Problematic URL or pattern
- Current structure diagram (if applicable)
- Recommended structure
- Affected pages count
```

## Recommendations Format

```markdown
#### [ARCH-001] Orphan Service Pages Detected
- **Location:** Multiple pages
- **Issue:** 3 service pages have no internal links pointing to them
- **Evidence:**
  ```
  /emergency-repair (0 incoming links)
  /water-heater-install (0 incoming links)
  /gas-line-repair (0 incoming links)
  ```
- **Impact:** Search engines may not discover these pages; users can't navigate to them
- **Recommendation:** Add links from main services page and relevant content
- **Implementation Skill:** dev-build-astro
```
