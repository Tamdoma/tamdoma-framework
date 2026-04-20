# Writing Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = write-content`

### SEO Principles Applied Table (REQUIRED)
- **Rule:** Deliverable must include "SEO Principles Applied" table with all 12 principles
- **Check:** Search for "SEO Principles Applied" heading with 12 rows
- **Severity:** Critical if missing or incomplete

### Actual Examples in SEO Table
- **Rule:** SEO table must contain quoted examples from actual written content
- **Check:** Verify examples are specific quotes, not generic descriptions
- **Severity:** High if examples are generic or missing

### Required Frontmatter Fields
- **Rule:** Frontmatter must include: created, skill, status, business, page_type, target_location
- **Check:** Verify all 6 fields present in YAML frontmatter
- **Severity:** High if fields missing

### Vector Density
- **Rule:** Every paragraph contains at least one industry-specific term
- **Check:** Spot-check 3-5 paragraphs for service/industry terms
- **Severity:** Medium if vectors sparse

### Geographical Vectors
- **Rule:** Location mentioned in first 100 words of each page
- **Check:** Verify city/region name in opening paragraph
- **Severity:** High if location missing from opening

### Entity Anchoring
- **Rule:** Brand re-anchored every 3 sentences maximum
- **Check:** Spot-check paragraphs for brand mentions
- **Severity:** Medium if excessive pronoun drift

### Citation Nugget
- **Rule:** Exactly ONE Citation Nugget per page (40-60 words, purely factual)
- **Check:** Search for factual definition block, verify it's singular
- **Severity:** Medium if missing or multiple

### Vectorized CTAs
- **Rule:** All CTAs include service AND location keywords
- **Check:** Search for CTA sections, verify geo+service terms
- **Severity:** High if generic CTAs like "Contact us"

### Paragraph Structure (Token-Proximity Aligned)
- **Rule:** Max 1 long sentence per paragraph, max 3 sentences, max ~45 words:
  - Paragraph with long sentence (21+ words): max 1 long sentence allowed
  - Paragraph with all short/medium: max 3 sentences
  - One-sentence paragraphs OK for hooks, CTAs, transitions
  - Max ~45 words per paragraph
  - NEVER: 2+ long sentences in one paragraph
- **Check:** Verify no paragraph exceeds 45 words, no paragraph has more than 1 long sentence (21+ words), max 3 sentences per paragraph
- **Severity:** Medium if limits exceeded

### Problem-Solution-Benefit Pattern
- **Rule:** Service descriptions use 3-paragraph structure
- **Check:** Verify services aren't single dense paragraphs
- **Severity:** Medium if pattern broken

### Placeholder Detection
- **Rule:** No placeholder content remains
- **Check:** Scan for [INSERT], [COMPANY], [LOCATION], [TODO], Lorem ipsum
- **Severity:** Critical if found

### Handoff Notes Section
- **Rule:** Deliverable must include Handoff Notes with Completed, Decisions, Open
- **Check:** Verify all three Handoff Notes items present
- **Severity:** High if missing

### Internal Linking Map
- **Rule:** If multiple pages written, _internal-links.md must exist
- **Check:** Verify linking map with From Page, Link Text, To Page URL
- **Severity:** Medium if missing (multi-page projects)

---

## When `target_skill = write-content` (Partitioned v3.0.0)

### Unit Spec Validation
- **Rule:** Unit spec files exist at `/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/`
- **Check:** Glob for `.yaml` files, verify YAML schema (unit_id, unit_type, output_relpath)
- **Severity:** Critical if missing or malformed

### Manifest Tracking
- **Rule:** manifest.yaml exists and tracks all units
- **Check:** Compare manifest entries to actual files at output_path
- **Severity:** Critical if manifest out of sync with files

### Unit Completeness
- **Rule:** Each manifest entry with `status: complete` has corresponding .md file
- **Check:** For each complete unit, verify file exists at declared path
- **Severity:** Critical if file missing

### Kit Structure
- **Rule:** Partitioned skill has required kit/ files
- **Check:** Verify existence of:
  - `kit/quickref.md` (required)
  - `kit/contracts.md` (required)
  - `kit/templates.md` (optional but recommended)
- **Severity:** High if quickref or contracts missing

### Unit Subroutine Structure
- **Rule:** Each unit_type has corresponding subroutine
- **Check:** For each unit_type in manifest, verify `subroutines/units/[type].md` exists
- **Severity:** Medium if subroutine missing

### Prep Subroutines
- **Rule:** Prep subroutines exist for unit spec generation
- **Check:** Verify:
  - `subroutines/prep/extract-unit-specs.md`
  - `subroutines/prep/init-manifest.md`
- **Severity:** High if prep subroutines missing

---

## Universal Writing Rules

### Heading Hierarchy
- **Rule:** Headings must follow proper hierarchy (H1 > H2 > H3)
- **Check:** Verify no skipped heading levels
- **Severity:** Medium if hierarchy broken

### No Placeholder Text
- **Rule:** No [TBD], [TODO], "your business", "company name" in final copy
- **Check:** Scan for placeholder patterns
- **Severity:** Critical if found

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/workspaces/[workspace]/logs/writing/[skill]/` has log file
- **Severity:** High if log missing

### Manifest Required (Multi-Page Writing)
- **Rule:** For multi-page writing outputs, `manifest.yaml` must exist
- **Check:** Verify:
  - `manifest.yaml` exists at `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/manifest.yaml`
  - `status: complete`
  - Every `pages[].path` file exists
  - Every entry includes `slug`, `page_type`, and `route`
- **Severity:** High if missing/incomplete
