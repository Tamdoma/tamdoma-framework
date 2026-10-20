---
name: units/custom-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes custom page content. Accepts unit spec, produces single page file.
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: unit_spec_path
    type: path
    description: Unit spec YAML for the specific page.
  - key: manifest_path
    type: path
    description: Path to manifest.yaml for status tracking.
  - key: unit_id
    type: string
    description: Page slug for the unit being written.
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from spec)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
---

# Custom Page Writer

## Purpose

Writes a single custom page based on a pre-generated unit spec. Produces one markdown file with a fixed editorial outline: hero, intro, overview when the page has child pages, body, and CTA.

## When to Use

- Orchestrator dispatches with `subroutine: units/custom-page`
- Unit spec has `unit_type: custom-page`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`, then `inputs.voc.research_path`) | Voice sources, then customer-words research, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links`, `inputs.page_title` and `inputs.has_child_pages` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Wireframes | `inputs.sections` is null; the outline below is fixed |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
| Other unit specs | Cross-unit work belongs in Finalize phase |

### Failure Mode

If required data is missing from unit spec:
1. **Do NOT** read shared files to find it
2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

This surfaces the problem to prep phase where it belongs.

---

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML
- `output_path`: Base path for output
- `manifest_path`: Path to manifest.yaml
- `unit_id`: Page slug

**From Unit Spec (all required unless noted):**
- `unit_id`: Page slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords
- `inputs.business.name`: Business name
- `inputs.page_title`: Render-ready display label, canonical source for the hero H1
- `inputs.has_child_pages`: Boolean, true when the IA places other pages under this route
- `inputs.sections`: null — custom pages use the fixed outline below
- `inputs.internal_links`: Links to include (from IA)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` input (direct). Verify:
1. `unit_type` is `custom-page`
2. All required `inputs.*` fields are present
3. `inputs.has_child_pages` is a boolean

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.page_title
  - inputs.has_child_pages
  - inputs.internal_links
```

**Exception:** `inputs.sections` is null for custom pages — this is expected, not an error.

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

Follow `libraries/writer-brief.md` for every section below: voice, customer words, facts from records, the page job and approved text. Use the section markers and the render-ready field contract in `kit/contracts.md`.

### Step 3.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Page Title]

[Hook: what this page gives the reader]

[Value proposition]

[CTA line: the spec's next step, as the button label]
```

**Render-ready interpolation rule:** The hero H1 is `inputs.page_title` verbatim — the canonical source for this unit type per `kit/contracts.md` §Render-Ready Field Contract. Never derive the H1 from `route`, `unit_id`, or any slug; never title-case.

**Display-line mapping:** the hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

### Step 5: Write Intro Section

```markdown
<!-- section: intro -->

## [Intro heading naming the page subject]

[What this page is about, in plain factual terms]

[Who it serves and what the reader takes away]
```

### Step 6: Write Overview Section (only when `inputs.has_child_pages` is true)

```markdown
<!-- section: overview -->

## [Overview headline]

[Framing intro copy: what the pages under this one cover, and how they group]
```

Write this section only when `inputs.has_child_pages` is true. It is a headline plus framing intro copy — never a list of child pages. Child-page enumeration is forbidden (canonical source violation; composition owns child listings).

### Step 7: Write Body Section

```markdown
<!-- section: body -->

## [Body heading]

[Sourced facts only: what the spec's inputs and `source_paths` records support]

### [Content block heading]
[Content...]
```

Every claim in the body comes from spec fields or the voice/research sources. No invented facts, no filler.

### Step 8: Write CTA Section

```markdown
<!-- section: cta -->

## [CTA heading]

[Closing copy and the next step for the reader]
```

### Step 9: Add Internal Links

Insert links from `inputs.internal_links` where they fit the fixed outline.

### Step 10: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 11: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written]
- Decisions: [voice choices, overview included or skipped and why]
- Open: [any missing info, suggested follow-ups]
```

### Step 12: Validate Output

- [ ] Structural outputs per `libraries/writer-brief.md` § Structural outputs
- [ ] H1 equals `inputs.page_title` verbatim
- [ ] Overview present exactly when `inputs.has_child_pages` is true
- [ ] No child-page enumeration anywhere in the page
- [ ] Frontmatter `page_type: custom`

### Step 13: Write Output File

Write to `[output_path]/custom-pages/[unit_id].md` with `page_type: custom` in frontmatter.

### Step 14: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/custom-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All fixed-outline sections present in order (overview conditional)
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Never enumerates child pages: `inputs.has_child_pages` controls framing copy only
- Never reads the IA or wireframes
