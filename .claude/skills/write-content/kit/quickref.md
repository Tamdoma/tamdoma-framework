---
version: "1.2.0"
skill: write-content
bindings:
  - path: libraries/writer-brief.md
---

# Write Content Quick Reference

Default-loaded context for `write-content`. Provides 80/20 guidance for page writing.

## Required Libraries

| Library | Purpose |
|---------|---------|
| `libraries/writer-brief.md` | Voice, truth, page job and structural outputs for every page |

**Note:** Libraries are injected at spawn time per the `context_loading` bindings of the selected subroutine target.

---

## Decision Tree

### Unit Type Selection

```
Page Type → Unit Type → Subroutine
──────────────────────────────────
LOCAL SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
service-*       → service   → units/service-page
location-*      → location  → units/location-page
service-area-*  → location  → units/location-page
custom-*        → custom    → units/custom-page
privacy/terms   → legal     → units/legal-page   # verbatim-source when inputs.legal_source present

NATIONAL SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
solution-*      → solution  → units/solution-page
industry-*      → industry  → units/industry-page
resource-*      → resource  → units/resource-page
case-study-*    → case-study → units/case-study-page
pricing         → pricing   → units/core-pricing
custom-*        → custom    → units/custom-page
privacy/terms   → legal     → units/legal-page   # verbatim-source when inputs.legal_source present

ECOMMERCE SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
product-*       → product   → units/product-page
category-*      → category  → units/category-page
buying-guide-*  → guide     → units/buying-guide
comparison-*    → comparison → units/comparison-page
cart/checkout/* → functional → units/commerce-functional
custom-*        → custom     → units/custom-page
privacy/terms   → legal      → units/legal-page   # verbatim-source when inputs.legal_source present
```

---

## Validation Shortcuts

### Quick Checks (Run Always)

| Check | Pass Condition | Fail Action |
|-------|----------------|-------------|
| No placeholder text | Zero `[TODO]` patterns | Replace all placeholders |
| No disclaimer copy in narrative | Legal/privacy text only in a `disclaimer` field | See `kit/contracts.md` § Render-Ready Field Contract (disclaimer placement) |
| H1 is bare title; hook is the display line | No label prefix on the bound H1 value; first post-H1 paragraph is the display line | See `kit/contracts.md` § Render-Ready Field Contract (H1 hygiene) |
