# Writing Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = write-content`

### Required Frontmatter Fields
- **Rule:** Frontmatter must include: created, skill, status, business, page_type, target_location
- **Check:** Verify all 6 fields present in YAML frontmatter
- **Severity:** High if fields missing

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
