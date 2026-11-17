# Architecture Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = arch-create-ia`

### Site Tree Diagram (REQUIRED)
- **Rule:** Deliverable must include the site tree diagram
- **Check:** Search for the `## Page Hierarchy` heading with an ASCII tree
- **Severity:** Critical if missing

### Tree Diagram Format
- **Rule:** Tree lines under `## Page Hierarchy` use the five-column format: `[emoji] Name | /url | TYPE | pageType | "keyword"`
- **Check:** Verify 5 columns present in tree lines
- **Severity:** High if format incorrect

### Tree Emoji Legend
- **Rule:** Correct emojis used (🏠 HOME, 📂 CUSTOM, 📍 SERVICE-AREA/LOCATION, 🔧 SERVICE, 📄 SECONDARY)
- **Check:** Verify HOME page uses 🏠 not 📂
- **Severity:** Medium if wrong emojis

### Navigation Files
- **Rule:** `[project].md`, `navigation.md` and `page-plan.yaml` all created
- **Check:** Verify all three files exist at the deliverable path `/.spec/workspaces/[workspace]/deliverables/architecture/ia/`
- **Severity:** Critical if any is missing

### Page Plan
- **Rule:** `page-plan.yaml` exists and passes the page plan check
- **Check:** Run `bun .claude/skills/arch-create-ia/scripts/check-page-plan.ts --ia <[project].md> --plan <page-plan.yaml> --nav <navigation.md> --phrases <phrases.yaml> --competition <competition directory containing report.yaml> --marks <competitors.yaml> --business <business folder>`. Exit 0 is clean. Exit 1 prints one `<CODE> <detail>` line per problem, and each line is a finding naming the page plan.
- **Severity:** Critical if `page-plan.yaml` is missing or the check exits non-zero

### Navigation Match
- **Rule:** `navigation.md` URLs must match `[project].md`
- **Check:** Cross-reference URL lists
- **Severity:** High if mismatch

### Custom Page Count
- **Rule:** CUSTOM pages should be ≤ 7
- **Check:** Count pages with CUSTOM type
- **Severity:** Medium if exceeded

### URL Depth
- **Rule:** URL depth follows the URL Rule in arch-create-ia `kit/contracts.md`: count the non-empty path segments of each route, at most 2. Routes the IA's decisions keep as existing live URLs are exempt. Geo area pages under an office location page (`/locations/<location-slug>/<area-slug>/`) are exempt.
- **Check:** Count non-empty path segments per route, skip routes kept as existing live URLs and geo area pages under an office location page.
- **Severity:** High if exceeded

### Local Navigation Order
- **Rule:** For PLB and SAB offices in more than one city, Locations comes before Services. A one-city site uses its homepage as the shared landing page and omits the Locations group.
- **Check:** Group the offices by their recorded read city and compare the navigation with `arch-create-ia/kit/contracts.md` Local Navigation Ordering Rules.
- **Severity:** High if the navigation contradicts the office-city structure

### Geo Areas
- **Rule:** PLB and SAB geo pages follow the office-owned, fact-gated `plan-pages.ts` selection. City, town, neighborhood and county rows use the same rule.
- **Check:** Use the Page Plan check above to verify the selected areas, order, parent offices and borrowed home reads. Verify refused areas are listed in Handoff Notes with their reasons.
- **Severity:** High if a selected area is dropped or an unselected area is added

---

## When `target_skill = arch-create-wireframe`

### Section List Format
- **Rule:** Each stem list `wireframes/<stem>.md` is a numbered `## Sections` list of kebab-case section ids with no metadata (no Required/Optional elements, no traceability fields), per `arch-create-wireframe/kit/contracts.md` Section List Format
- **Check:** The section-contract hook (`validate-section-contract.ts`) passes on every stem list
- **Severity:** High if missing or incorrect format

### Stem and Page Briefs
- **Rule:** Each stem has a stem brief `wireframes/briefs/<stem>.yaml`, and each page with a read or route facts has a page brief `wireframes/briefs/<stem>/<route-key>.yaml`
- **Check:** The traceability gate (`verify-section-traceability.ts`, `finalize/section-traceability`) passes
- **Severity:** High if a brief is missing or the gate fails

### Wireframe Notes
- **Rule:** _wireframe-notes.md must exist
- **Check:** Verify file exists in wireframes folder
- **Severity:** Medium if missing

### No Structural Mandates
- **Rule:** Wireframes should NOT specify word/element/paragraph counts
- **Check:** Search for "words", "paragraphs", "4-6 cards", "3-5 testimonials", numeric limits
- **Severity:** Medium if found (writer determines depth)

### No Paragraph Minimums
- **Rule:** Wireframes should NOT mandate paragraph counts per section
- **Check:** Search for "minimum paragraphs", "at least 2 paragraphs", "3 paragraphs"
- **Severity:** Medium if found

### Stem Coverage
- **Rule:** One stem list exists for each stem the IA pages resolve to (`resolveStem` in the shared wireframe reader)
- **Check:** Compare stem list files against the stems of the IA pages
- **Severity:** High if stems missing

---

## When `target_skill = arch-design-landing-wireframe`

### No Navigation Menu
- **Rule:** Landing page wireframe has no main navigation
- **Check:** Verify no nav section in Section Order list
- **Severity:** Critical

### Above-Fold CTA Present
- **Rule:** Primary CTA appears in hero/above-fold section
- **Check:** Search for CTA in first wireframe section
- **Severity:** Critical

### CTA Repeated
- **Rule:** Primary CTA appears 2-3 times on page
- **Check:** Count CTA occurrences in wireframe
- **Severity:** High

### Section Skeleton Contract Format
- **Rule:** Each section uses Section Skeleton Contract format with Required/Optional elements
- **Check:** Verify per-section contract exists with "Required:" and "Optional:" blocks
- **Severity:** High

### Single CTA Type
- **Rule:** One CTA goal (call OR form, not competing)
- **Check:** Verify single CTA strategy in wireframe notes
- **Severity:** High

### Handoff Notes Complete
- **Rule:** Handoff Notes section present with Completed, Decisions, Open
- **Check:** Search for Handoff Notes heading
- **Severity:** Medium

---

## Universal Architecture Rules

### Placeholder Detection
- **Rule:** No placeholder content in final deliverables
- **Check:** Scan for [TBD], [TODO], Lorem ipsum, "placeholder"
- **Severity:** Critical if found

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/workspaces/[workspace]/logs/architecture/[skill]/` has log file
- **Severity:** High if log missing

### Handoff Notes
- **Rule:** Deliverable includes Handoff Notes section
- **Check:** Search for "Handoff Notes" heading
- **Severity:** Medium if missing

### Frontmatter Complete
- **Rule:** All YAML frontmatter fields populated
- **Check:** Verify no empty or placeholder values in frontmatter
- **Severity:** High if incomplete
