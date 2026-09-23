# Design Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = design-create-design-system`

### Dual Output Files
- **Rule:** Both design-system.md AND tokens.yaml must be created
- **Check:** Verify both files exist at deliverable path
- **Severity:** Critical if either missing

### File Synchronization
- **Rule:** tokens.yaml structure must match design-system.md exactly
- **Check:** Compare token categories between files
- **Severity:** High if mismatch

### Client Fonts Recorded
- **Rule:** Primary and secondary fonts must be recorded in the design system `client_fonts`, from any source
- **Check:** Verify each used font family appears in `client_fonts`
- **Severity:** Critical if fonts used are not recorded

### Font Delivery
- **Rule:** design-system.md must include a delivery URL or embed reference for each recorded client font that requires one
- **Check:** Verify each `client_fonts` entry with a remote source has an embed URL
- **Severity:** High if missing

### WCAG Contrast
- **Rule:** Text colors must meet WCAG 2.1 AA contrast (4.5:1 body, 3:1 large)
- **Check:** Verify contrast notes or calculations present
- **Severity:** High if no accessibility verification

### Color System Completeness
- **Rule:** Color system must include surfaces, typography, brand, semantic, data viz colors
- **Check:** Verify all 5 color categories present
- **Severity:** High if categories missing

### Typography Scale
- **Rule:** Typography scale must cover xs through 6xl with line-heights
- **Check:** Verify scale range and line-heights documented
- **Severity:** Medium if incomplete

### Focus States
- **Rule:** Focus states must have visible indicators (ring or outline)
- **Check:** Search for focus-visible or focus ring documentation
- **Severity:** High if missing

### Reduced Motion
- **Rule:** Motion system must include reduced-motion fallbacks
- **Check:** Search for "reduced-motion" or "prefers-reduced-motion"
- **Severity:** Medium if missing

### Design Principles
- **Rule:** Design principles section must have 3-5 principles
- **Check:** Count principles in Design Principles section
- **Severity:** Medium if outside range

### Brand Colors Verified
- **Rule:** Brand colors must be actual values, not smart defaults (unless explicitly allowed)
- **Check:** Verify brand colors are not generic (#3B82F6 blue without business context)
- **Severity:** Medium if generic defaults without justification

---

## When `target_skill = design-create-mockup`

### HTML Files Present
- **Rule:** HTML mockup file exists for each page in `pages` array
- **Check:** Count HTML files vs requested pages
- **Severity:** Critical if pages missing

### Delivered Fonts in HTML
- **Rule:** Each HTML file must load the delivered client fonts in `<head>`
- **Check:** Verify the HTML loads the embed URL recorded for each client font
- **Severity:** High if missing

### Tailwind Config Present
- **Rule:** HTML includes Tailwind CSS via CDN with custom config
- **Check:** Verify `tailwind.config` object in script tag
- **Severity:** High if missing

### Animation Library Integration
- **Rule:** Mockups must include animations (Tailwind CSS transitions, GSAP, or Motion.js per tier)
- **Check:** Verify at least one of: Tailwind transition/animate classes, gsap CDN link, or motion.min.js CDN link present
- **Severity:** Medium if missing

### Animation Implementation
- **Rule:** Required animations: hero fade-in, section reveal on scroll, hover states
- **Check:** Search for `gsap.*`, `Motion.*`, IntersectionObserver, or Tailwind transition/animate classes
- **Severity:** Medium if no animations

### Single Animation Library
- **Rule:** A page must NOT load both GSAP and Motion.js — only one JS animation library per page
- **Check:** Verify page does not contain both `gsap.min.js` and `motion.min.js` CDN links
- **Severity:** High if both present

### Tier Selection Justification
- **Rule:** When a mockup uses Tier 2 (GSAP) or Tier 3 (Motion.js), the mockup notes must document the selected tier and why escalation from Tier 1 was required
- **Check:** If GSAP or Motion.js CDN is present, verify `_mockup-notes.md` contains `animation_tier:` and `tier_reason:` fields (or equivalent justification under Handoff Notes)
- **Severity:** Medium if missing — "start minimal, escalate only when needed" must be auditable

### CDN Script Integrity
- **Rule:** All CDN `<script>` tags must include `integrity` and `crossorigin="anonymous"` attributes
- **Check:** Verify every `cdn.jsdelivr.net` script tag includes `integrity="sha384-..."` and `crossorigin="anonymous"`
- **Severity:** High if missing — supply-chain hardening requirement

### Typography Plugin Presence
- **Rule:** When HTML uses `prose` classes, the Tailwind CDN must load the typography plugin
- **Check:** If `\bprose\b` appears in any `class` attribute, verify CDN script tag matches the pinned preview contract `https://cdn.tailwindcss.com/3.4.17?plugins=typography`
- **Severity:** High if prose classes present without typography plugin — content renders unstyled

### Responsive Layout
- **Rule:** Mockups must work at 375px, 768px, 1024px, 1440px
- **Check:** Verify responsive Tailwind classes (sm:, md:, lg:, xl:)
- **Severity:** High if not responsive

### Mockup Notes File
- **Rule:** _mockup-notes.md must exist with required sections
- **Check:** Verify file exists with Design source, Trends Applied, Handoff Notes
- **Severity:** High if missing

### Trends Applied Section
- **Rule:** _mockup-notes.md must include Trends Applied table
- **Check:** Search for "Trends Applied" with table format (Trend | Source | How Applied)
- **Severity:** Medium if missing

### No Placeholder Text
- **Rule:** No Lorem ipsum, [TODO], "Coming soon" in mockups
- **Check:** Scan HTML for placeholder patterns
- **Severity:** Critical if found

### Content from Input
- **Rule:** Actual content from `content` object must be used
- **Check:** Verify text is real business content, not generic
- **Severity:** High if generic content

---

## When `target_skill = design-create-components`

### Component Library HTML Present
- **Rule:** `_component-library.html` must exist in output directory
- **Check:** Verify file exists at deliverable path
- **Severity:** Critical if missing

### Component Map JSON Present
- **Rule:** `_component-map.json` must exist with valid schema
- **Check:** Verify file exists and contains `"$schema": "component-map-v1"`. Optional image fields (`imageVariant`, `imageVariantOf`, `requiresImage`, `imageTreatment`) are valid when present.
- **Severity:** Critical if missing

### Comp-* Naming Convention
- **Rule:** All component IDs in library must use `comp-*` prefix
- **Check:** Scan `_component-library.html` for `id="comp-*"` patterns
- **Severity:** Critical if non-compliant IDs found

### Component Taxonomy Coverage
- **Rule:** Components must span multiple taxonomy categories (atoms, content-blocks, cards, heroes-banners, navigation, etc.)
- **Check:** Count unique categories in `_component-map.json`
- **Severity:** Medium if fewer than 3 categories represented

### Content Specimen Present
- **Rule:** Each component must include a Content Specimen showing real content mapping
- **Check:** Verify components contain actual content, not placeholder text
- **Severity:** High if placeholder content found

### Gap Analysis Documented
- **Rule:** Gap analysis must account for all pages in the project
- **Check:** Verify gap analysis covers all page types from IA
- **Severity:** Medium if pages unaccounted for

### Responsive Components
- **Rule:** Components must include responsive Tailwind classes
- **Check:** Verify responsive class usage (sm:, md:, lg:, xl:) in library HTML
- **Severity:** High if not responsive

### Typography Plugin Presence
- **Rule:** When library HTML uses `prose` classes (Content Specimen or contentArea components), the Tailwind CDN must load the typography plugin
- **Check:** If `\bprose\b` appears in any `class` attribute, verify CDN script tag matches the pinned preview contract `https://cdn.tailwindcss.com/3.4.17?plugins=typography`
- **Severity:** High if prose classes present without typography plugin — Content Specimen and prose content render unstyled

### Dual-Variant Independence (Image-Eligible Components)
- **Rule:** Image-eligible components must have both a base variant (e.g., `comp-section-{root}`) and an image variant (e.g., `comp-section-{root}-image`) in the library, and the two variants must be structurally different (Independence Test)
- **Check:** For each component with `imageVariant` or `imageVariantOf` in `_component-map.json`: (1) both base and image variant exist in `_component-library.html`, (2) `imageVariant`/`imageVariantOf` cross-references are bidirectional, (3) base variant HTML does not contain image-shaped wells or gradient placeholders standing in for photos, (4) base and image variant have different grid/flex structure
- **Severity:** High if Independence Test fails — base variant that is a copy of image variant with gradient swap defeats the purpose of dual variants

---

## Universal Design Rules

### Placeholder Detection
- **Rule:** No placeholder values in final deliverables
- **Check:** Scan for [TBD], [TODO], "", null for required fields
- **Severity:** Critical if found

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/workspaces/[workspace]/logs/design/[skill]/` has log file
- **Severity:** High if log missing

### Handoff Notes
- **Rule:** Deliverable includes Handoff Notes section
- **Check:** Search for "Handoff Notes" in notes file or main deliverable
- **Severity:** Medium if missing

### Frontmatter Complete
- **Rule:** All YAML frontmatter fields populated
- **Check:** Verify no empty values in frontmatter
- **Severity:** High if incomplete
