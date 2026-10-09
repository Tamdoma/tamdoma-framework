---
name: units/resource-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes resource/blog page content (pillar or spoke). Accepts unit spec,
  produces single page file. Emphasizes informational intent, topical
  authority, and pillar-spoke internal linking.
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  - key: unit_spec_path
    type: path
    description: Unit spec YAML for the specific page.
  - key: manifest_path
    type: path
    description: Path to manifest.yaml for status tracking.
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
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
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
---

# Resource Page Writer

## Purpose

Writes a single resource page (pillar or spoke article) based on a pre-generated unit spec. Produces one markdown file with educational, value-first content optimized for informational intent and topical authority clustering.

## When to Use

- Orchestrator dispatches with `subroutine: units/resource-page`
- Unit spec has `unit_type: resource-page`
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
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
| Other unit specs | Cross-unit work belongs in Finalize phase |

### Failure Mode

If required data is missing from unit spec:
1. **Do NOT** read shared files to find it
2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

---

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML
- `output_path`: Base path for output
- `manifest_path`: Path to manifest.yaml

**From Unit Spec (all required unless noted):**
- `unit_id`: Resource slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (informational intent)
- `inputs.business.name`: Brand name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.resource_topic`: Primary topic (render-ready display label)
- `inputs.resource_type`: "pillar" or "spoke" (optional)
- `inputs.pillar_ref`: Pillar page slug this spoke belongs to (optional; spoke only)
- `inputs.spoke_refs`: Spoke page slugs this pillar links to (optional; pillar only)
- `inputs.key_takeaways`: Main points the reader should learn (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Resource page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `resource-page`
2. All required `inputs.*` fields are present
3. `inputs.resource_type`, if present, is either "pillar" or "spoke"

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.sections
  - inputs.internal_links
  - inputs.resource_topic
```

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

# [Resource Topic]

[Topic-first hook - state the question or problem the reader has]

[Promise of value: what they will learn by reading this]

[If pillar: scope statement covering all subtopics]
[If spoke: focused angle statement]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

### Step 5: Write Introduction Section

```markdown
<!-- section: introduction -->

## [Topic Introduction or "What Is [Topic]?"]

[Plain factual definition or context]

[Why this matters - connect to reader's situation]

[Road map of what the article covers]
```

### Step 6: Write Main Content Sections

**For Pillar Pages:**
```markdown
<!-- section: main-content-pillar -->

## [Subtopic 1 Heading]
[Coverage of the subtopic]
[Link to spoke article for deeper dive]

## [Subtopic 2 Heading]
[Comprehensive coverage with examples]
[Link to spoke article]

## [Subtopic 3 Heading]
[Comprehensive coverage with data or expert context]
[Link to spoke article]
```

**For Spoke Articles:**
```markdown
<!-- section: main-content-spoke -->

## [Focused Subtopic Heading]
[Deep dive into a single aspect]
[Practical examples and actionable advice]

## [Supporting Section]
[Additional context or how-to steps]
```

### Step 7: Write Key Takeaways Section

```markdown
<!-- section: key-takeaways -->

## Key Takeaways

- [Takeaway 1 - actionable, specific]
- [Takeaway 2 - actionable, specific]
- [Takeaway 3 - actionable, specific]
```

### Step 8: Write Related Resources Section

```markdown
<!-- section: related-resources -->

## Related Resources

[If pillar: link to all spoke articles in the cluster]
[If spoke: link back to pillar + link to 2-3 sibling spokes]

[Related solution or product page links where natural]
```

### Step 9: Write CTA Section

```markdown
<!-- section: cta -->

[Value-add closing - not hard sell]

[Soft CTA: "Subscribe to our newsletter" / "Download the complete guide" / "Explore related resources"]

[Optional: light product mention if naturally relevant]
```

### Step 10: Add Internal Links

Insert links from `inputs.internal_links`:
- **Pillar**: link to ALL spoke articles in cluster
- **Spoke**: link back to pillar page + 2-3 sibling spokes
- Related solution/product pages where natural
- Minimum 3 internal links per spoke, 5+ per pillar

### Step 10b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 12: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, resource type]
- Decisions: [pillar/spoke scope, tone choices, CTA approach]
- Open: [spoke articles not yet written, suggested follow-ups]
```

### Step 13: Validate Output

Run validation shortcuts:
- [ ] Brand mentioned but not dominant (educational tone)
- [ ] CTA is soft (not hard-sell)
- [ ] Pillar links to all spokes / Spoke links back to pillar

### Step 14: Write Output File

Write to `[output_path]/resource-pages/[unit_id].md`

### Step 15: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/resource-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Pillar-spoke linking correct for resource type

## Notes

- Produces exactly ONE page per execution
- Educational tone takes priority over promotional messaging
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
