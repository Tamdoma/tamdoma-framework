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

Writes a single custom page based on a pre-generated unit spec. Produces one markdown file with one section per `inputs.sections` id, in order.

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
| Wireframes | It should be in `inputs.sections`, `inputs.page_brief` and `sections.<id>.brief` |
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
- `inputs.seo.description`: Meta description (from meta-mapping) (used when present)
- `inputs.seo.keywords`: Target keywords (used when present); `[]` or no key is valid
- `inputs.business.name`: Business name
- `inputs.seo.h1`: Hero H1 (meta-mapping)
- `inputs.page_title`: Render-ready display label
- `inputs.has_child_pages`: Boolean, true when the IA places other pages under this route
- `inputs.sections`: Ordered section ids (from wireframes)
- `inputs.page_brief`: Stem blocks, prohibited topics and prohibited sections
- `sections.<id>.brief`: Per-section brief (`required_topics`, `resolution_brief`, `word_ceiling`, optional `heading_directive`)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)
- `inputs.offices` (optional): `[{label, phone}]` office phones, present only when prep found `facts/gbp-profiles.yaml`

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
  - inputs.seo.h1
  - inputs.business.name
  - inputs.voice
  - inputs.sections
  - sections.<id>.brief
  - inputs.page_brief
  - inputs.internal_links
  - inputs.page_title
  - inputs.has_child_pages
```

`inputs.seo.description` and `inputs.seo.keywords` are used when present. `[]` or no key passes.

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

### Step 4: Write the Page

Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

**Status pages.** This block applies when the section briefs ask the page to report an outcome: a form confirmation, a form error, a 404 or an unsubscribe. For these pages, the hero rules below take precedence over the hero form in `libraries/writer-brief.md` § 4 and the missing-line rule in `kit/contracts.md` § Render-Ready Field Contract.

- Write 40-80 words for the page. No hook, no sales copy.
- The hero is the H1 (`inputs.seo.h1` verbatim) and the outcome lines only, whatever the hero id. It has no hook, no value proposition and no CTA button line. These lines are absent by design, so do not report them missing.
- The title tag and H1 state the outcome, because a form redirect loads a new page. Both come from the SEO plan. Keep `inputs.seo.h1` verbatim, and name an H1 that does not state the outcome under Handoff Notes `Open`. `noindex` stays with the SEO plan.
- Confirmation (e.g. `/thank-you`): the H1 says the request arrived. Say what happens next and when. Give a time only when a spec field or a `source_paths` file states one, else give no time. Give the office phone numbers for an urgent need and one link onward.
- Error (e.g. `/form-error`): the H1 says the form did not send and the request did not reach the business. No blame and no error codes. Give a link back to the form to retry, from `inputs.internal_links`, and the office phone numbers as the sure route.
- Other (404, unsubscribe): say what happened and give one way forward.
- Phones come only from `inputs.offices`. Write each `phone` with its `label` when present, and write a number several offices share once. When `inputs.offices` is absent or `[]`, write no phone and invent none.

When `inputs.has_child_pages` is true, framing copy may say what the pages under this one cover and how they group. Never list child pages outside a `child-links` section: child-page enumeration anywhere else is a canonical source violation, and composition owns other child listings.

A `child-links` section lists its `section: child-links` rows from `inputs.internal_links`. Any other section whose brief asks for a line or link per child page gets framing copy only. Composition renders that list from the IA.

### Step 6: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 7: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written]
- Decisions: [voice choices]
- Open: [any missing info, suggested follow-ups]
```

### Step 8: Validate Output

- [ ] Structural outputs per `libraries/writer-brief.md` § Structural outputs
- [ ] H1 equals `inputs.seo.h1` verbatim
- [ ] One section per `inputs.sections` id, in order
- [ ] No child-page enumeration outside the `child-links` section
- [ ] Frontmatter `page_type: custom`

### Step 9: Write Output File

Write to `[output_path]/custom-pages/[unit_id].md` with `page_type: custom` in frontmatter.

### Step 10: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/custom-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All `inputs.sections` sections present in order
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Never enumerates child pages outside the `child-links` section, which lists its `section: child-links` rows: `inputs.has_child_pages` controls framing copy only
- Never reads the IA or wireframes
