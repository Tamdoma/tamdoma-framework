---
name: gap-analysis
parent_skill: design-create-components
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write component library deliverables
  - key: chosen_variant_path
    type: path
    description: Path to the selected variant HTML file
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: pages
    type: array
    description: All page types to build components for
  optional:
  - key: business_scope
    type: string
    description: Project business scope. PLB and SAB plus a SERVICE page trigger the client-gallery and services-directory rows of the Local-Business Coverage Contract regardless of industry; plumbing, hvac, electrical, and roofing also satisfy the service-area-grid row.
  - key: industry
    type: string
    description: Project industry. plumbing, hvac, electrical, and roofing trigger the service-area-grid row of the Local-Business Coverage Contract when paired with PLB/SAB scope and a SERVICE page; the client-gallery and services-directory rows apply regardless of industry.
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: media_path
    type: path
    description: Path to user-provided photos directory (hero images, team portraits, location shots).
  - key: ia_path
    type: path
    description: Path to IA deliverable. When present, navigation hierarchy must be represented.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory.
---

# Subroutine: analysis/gap-analysis

## Purpose

Cross-reference the section inventory (from shape-merge + section-extraction) against all page requirements to identify what needs to be built, categorize each component, and establish build priority.

## When to Use

Round 2 of the design-create-components process. Runs after section-extraction and shape-merge, before component-construction.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `section_inventory` | object | Yes | Output from section-extraction — variant-extracted sections |
| `content_only_sections` | array | Yes | Output from shape-merge — content shapes with no variant equivalent (`status: unmatched` entries from `_section-inventory.yaml`) |
| `pages` | array | Yes | All page types to build components for |
| `design_system_path` | string | No | Path to design system tokens for category inference |
| `composition_maps_path` | string | No | Path to composition maps directory. When present, `_navigation-spec.json` is read for navigation hierarchy coverage checks |
| `ia_navigation_requirements` | array | No | Navigation component types required by IA (from Step 4e). Each entry specifies a nav pattern type (`dropdown`, `mega-menu`, `mobile-drawer`) and its source annotation |
| `ecommerce_page_types` | array | No | E-commerce page type records derived from IA page metadata. Each entry specifies a normalized token (`product`, `category`, `collection`, `functional`) and source URL |
| `business_scope` | string | No | Local-business scope from handoff inputs (`PLB` or `SAB` triggers local-business coverage) |
| `industry` | string | No | Project industry from handoff inputs (`plumbing`, `hvac`, `electrical`, or `roofing` satisfies the service-area-grid row; the client-gallery and services-directory rows need PLB/SAB scope plus a SERVICE page regardless of industry) |

## Process

### Step 0: Inject Required E-commerce Shapes

If `ecommerce_page_types` is empty, continue to Step 1 unchanged.

If `ecommerce_page_types` contains any records, load `kit/contracts.md` and evaluate the E-commerce Coverage Contract table:

- Match rows by `Page-type Trigger` against normalized `ecommerce_page_types[].token`.
- For `FUNCTIONAL` rows with a `Required URL Pattern`, require at least one matching `ecommerce_page_types[].url`.
- For `Any ...` rows, require at least one listed token.

For each satisfied contract row whose `Required Shape Type` is absent from the working inventory, append a working inventory entry:

```yaml
type: <Required Shape Type>
status: needs-creation
source: content
variant_match: null
notes: "required by ecommerce coverage contract row [N]"
```

Rows satisfied by multiple pages are still injected once per `Required Shape Type`.

### Step 1: Map Sections to Pages

For each page type in `pages` array:
- Identify which sections from the variant inventory are needed — these get `source: variant`
- Flag sections that exist in the variant but aren't needed for any page
- Flag pages that need sections not found in the variant

**Content-Only Sections:**
For each entry in `content_only_sections` from shape-merge:
- Each semantically distinct content shape gets its own gap-table entry — do NOT collapse multiple semantic types into a single generic component (e.g., `pricing-table` and `credentials-list` must be separate entries even if both use table-like layouts)
- Create a gap-table entry with `source: content` and status `needs-creation`
- Map to the page types identified by the shape frequency data
- These components have no variant HTML to extract from — the content shape provides structural intent (what content exists) and the variant provides aesthetic language (typography, color palette, spacing rhythm, animation tier)

**Container + Block Pattern:**
Section-level components are layout containers. Inner content units become child subcomponent instances. The gap table should distinguish:
- **Container components** — section-level wrappers (e.g., `comp-section-benefits`, `comp-section-faq`) that define section layout, background, padding
- **Block components** — inner content blocks (e.g., `comp-block-feature-list`, `comp-block-heading-prose`, `comp-block-faq-item`) that render individual content units

Expected component counts vary by project scope:

| Project Type | Section Patterns | Block Patterns |
|---|---|---|
| Simple SMB (3-5 pages) | 8-12 | 6-10 |
| Standard SMB (5-10 pages) | 12-18 | 10-14 |
| Content-rich SMB (10-15+ pages) | 15-22 | 12-18 |
| E-commerce (product catalog + content) | 18-25 | 14-20 |
| National/multi-location | 16-24 | 12-18 |

This produces far fewer unique components than N monolith sections — fewer unique components, more reuse.

### Step 2: Categorize Using Taxonomy

Assign each component to one of the 10 taxonomy categories:
`atoms`, `content-blocks`, `form-elements`, `cards`, `heroes-banners`, `navigation`, `feedback`, `data-display`, `layout`, `overlays`

Apply category assignment rules (see SKILL.md Component Taxonomy section).

### Step 3: Determine Status and Source

For each section:
- **needs-creation** — must be built from scratch
- **needs-adaptation** — variant has a similar component that needs modification for other pages

Assign `source` field:
- `source: variant` — section extracted from the chosen variant HTML (variant provides both structure and aesthetic)
- `source: content` — section originated from content shape analysis with no variant equivalent (content provides structure, variant provides aesthetic)
- `source: ia` — section required by IA specification (navigation hierarchy, dropdown/mega-menu components). When `ia_path` or `composition_maps_path/_navigation-spec.json` specifies dropdown or mega-menu navigation, the header/navigation component must support that structure. If the variant's header is a simple flat nav, mark the navigation component as `needs-adaptation` with notes specifying the required hierarchy depth.

### Step 3.5: Navigation Coverage Check

When `ia_navigation_requirements` is provided (from Step 4e) or `composition_maps_path/_navigation-spec.json` exists:

1. For each required navigation component type (dropdown, mega-menu, mobile-drawer):
   - Check if the section inventory already includes a matching `navigation` category component
   - If a matching component exists but only supports flat links: mark it `needs-adaptation` with `source: ia` and notes specifying the required hierarchy depth
   - If no matching component exists: add a `needs-creation` entry with `source: ia`, `category: navigation`, and notes describing the required pattern

2. Ensure the gap table includes ALL IA-specified navigation component types — no silent drops

3. When `ia_navigation_requirements` is absent and `composition_maps_path/_navigation-spec.json` does not exist: skip this step

### Step 3.6: E-commerce Coverage Check

If `ecommerce_page_types` is empty, skip this validation.

If `ecommerce_page_types` contains any records:

- Re-evaluate the E-commerce Coverage Contract rows from `kit/contracts.md`.
- Confirm every satisfied row's `Required Component ID` appears in the gap table.
- If any required component ID is missing, HALT with:

`HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`

### Step 3.7: Local-Business Coverage Check

If `business_scope` is not `PLB` or `SAB`, skip this validation.

If `pages` does not include at least one page with pageType `SERVICE`, skip this validation.

If `industry` is not `plumbing`, `hvac`, `electrical`, or `roofing`, the `comp-section-service-area-grid` row is unsatisfied; the `comp-section-client-gallery` and `comp-section-services-directory` rows still apply.

Evaluate each Local-Business Coverage Contract row from `kit/contracts.md` against its own trigger cells:

- Confirm every satisfied row's `Required Component ID` appears in the gap table.
- Confirm every satisfied row's public `consumes_shape` value is carried into the gap table and later into `_component-map.json`.
- If any required component ID is missing, HALT with:

`HALT: LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`

### Step 4: Prioritize

Output a prioritized gap table ordered by:
1. **Shared components first** — used across multiple pages, highest reuse value
2. **Heroes & navigation** — define the page structure
3. **Cards & content blocks** — fill the page sections
4. **Atoms** — smallest, built last or inline

## Output

Gap analysis table with columns:

| Column | Description |
|--------|-------------|
| `comp_id` | `comp-section-{root}`, `comp-block-{root}`, or `comp-{root}` identifier |
| `category` | One of 10 taxonomy categories |
| `status` | `needs-adaptation` or `needs-creation` |
| `source` | `variant`, `content`, or `ia` — tracks component origin |
| `pages` | Which page types use this component |
| `priority` | Build priority (1 = highest) |
| `consumes_shape` | Public section role array consumed by the component. Emit `["unknown"]` only when variant HTML does not provide enough signal; the verifier rejects `unknown` at component-build time, so resolve it by reading `libraries/canonical-sections/` before completion. |
| `notes` | Specific requirements or adaptation details |
| `background` | Section background class (carried from extraction) |
| `decorations` | Decoration identifiers (carried from extraction) |
| `wrapper` | Wrapper pattern (carried from extraction) |

## Validation

- [ ] Every section from variant inventory has a corresponding gap table entry
- [ ] Every content-only section (from `content_only_sections`) has a gap table entry with `source: content` and status `needs-creation`
- [ ] All entries have a valid taxonomy category assigned
- [ ] All entries have a valid `source` field (`variant`, `content`, or `ia`)
- [ ] Priority order is logical (shared > structural > content > atoms)
- [ ] No orphan components (entries with no page assignment)
- [ ] All page types have sufficient component coverage
- [ ] No content shapes silently dropped — every content-only section must appear in the gap table
- [ ] `source: content` entry count >= input semantic shape count from `content_only_sections` — if fewer entries appear, shapes were collapsed or dropped
- [ ] Navigation hierarchy coverage: when `ia_navigation_requirements` is provided (from Step 4e) OR `_navigation-spec.json` exists in `composition_maps_path` and specifies `type: "dropdown"` or `type: "mega-menu"` items, at least one `navigation` category component has `notes` documenting support for the required hierarchy depth (dropdown groups, mega-menu categories). If the variant header only supports flat links, it must be marked `needs-adaptation` with `source: ia`.
- [ ] **HALT: NAV_COVERAGE_FAILED** — If either `ia_navigation_requirements` or `_navigation-spec.json` specifies dropdown/mega-menu items AND no `navigation` category component is marked for adaptation or creation to support the required hierarchy depth: HALT with `HALT: NAV_COVERAGE_FAILED: [list of unsupported nav types]`. This prevents downstream builds from producing flat-nav headers when the IA requires hierarchical navigation.

- [ ] E-commerce inventory injection: when `ecommerce_page_types` is non-empty, every required shape type from `kit/contracts.md` E-commerce Coverage Contract appears in `_section-inventory.yaml`.
- [ ] E-commerce page type coverage: when `ecommerce_page_types` contains `product`, `category`, `collection`, or `functional` records, every satisfied E-commerce Coverage Contract row from `kit/contracts.md` has a gap-table entry with the required component ID.
- [ ] **HALT: ECOMMERCE_COVERAGE_FAILED** -- If `ecommerce_page_types` requires e-commerce coverage AND any required component ID is absent from the gap table: HALT with `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`.
- [ ] Local-business page type coverage: when `business_scope`, `industry`, and `pages` satisfy the Local-Business Coverage Contract trigger, every satisfied row from `kit/contracts.md` has a gap-table entry with the required component ID.
- [ ] **HALT: LOCAL_BUSINESS_COVERAGE_FAILED** -- If local-business coverage is required AND any required component ID is absent from the gap table: HALT with `HALT: LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`.

## Reference

See: `kit/contracts.md` for gap analysis table schema and validation criteria.
