# Seeded Framework Issue

## User Intent Snapshot

Multiple composition sections bind to the same `content_source` ID (an N:1 binding). The user expects each section to receive only its matched slice of the source content. Instead, Mode A content extraction gives every consumer the full parsed `sections[id]` entry verbatim, producing visible content duplication on the rendered page. No warning or HALT is raised.

## Observed Symptom

A CUSTOM homepage composition maps three UI sections to `content_source: "hub-content"` and one section to `content_source: "hero"`. The writing deliverable's `hub-content` metadata marker contains three H3-delimited content units (Conditions, Treatments, MSK). The `hero` metadata marker contains the hero copy.

After Mode A composition-driven extraction:

- All three hub-content consumers received identical structured entries: the same `body` string (all three H3 sub-blocks concatenated) and the same `blocks[]` array (all four blocks including the empty title block). Each composition section's `props.eyebrow` value matched exactly one H3 heading in the source, but the extraction logic did not use this signal to distribute sub-blocks.
- The hero-intro consumer received a verbatim copy of the hero section's content, producing the same body text as the hero section above it.

The rendered homepage showed the same wall of text in four consecutive visual sections. No `WARN`, `HALT`, or `INFO` was emitted during extraction.

## Expected Behavior

When Mode A encounters N composition sections binding to one `content_source` ID:

1. The extraction step should attempt sub-block distribution: match each consumer's `props.eyebrow` or `props.heading` against the source section's H3 content-unit headings and project only the matched sub-block(s) into that consumer's structured entry.
2. When sub-block matching succeeds for all N consumers, each receives only its slice — no duplication.
3. When sub-block matching fails for any consumer (no heading match found), the extraction step should HALT with a diagnostic identifying the unmatched consumer and the available source headings.
4. The `_vocabulary-manifest.json` should report N:1 cardinality so downstream validators can flag the pattern.

## Violated Framework Intent

The `dev-build-astro` content-extraction subroutine (`subroutines/phases/content-extraction.md`) defines Mode A as the mandatory extraction path when `composition_maps_path` is provided. Mode A Step 3 (lines 266-273) specifies:

> "For each composition section: resolve section ID → `sections[id]` → detect content shapes per content unit → project each detected unit into a `shape_kind`"

The resolution `sections[id]` returns the FULL parsed section — all blocks. When N composition sections share one `content_source`, each gets the same full section. The step has no logic to partition blocks across consumers.

The composition skill's contract (`design-create-compositions/kit/contracts.md` line 69) states:

> "`content_source` or `dataSource`: Exactly one content authority."

This enforces mutual exclusion between content_source and dataSource per section, but does not constrain how many composition sections may reference the same `content_source` ID. The N:1 pattern is implicitly allowed — the homepage composition proves this is an intended design pattern, not an edge case.

The `_vocabulary-manifest.json` records each `canonicalDataKey` with a `pages[]` array but does not track per-page cardinality (how many composition sections consume each key on a given page). This makes N:1 bindings invisible at validation time.

## Why This Is Framework-Owned

The three-stage pipeline is entirely framework-controlled:

1. **`write-content`** produces deliverables with metadata markers per `_shared/constants/section-markers.json`. The writer has no visibility into how many composition sections will consume each marker.
2. **`design-create-compositions`** produces composition JSONs with `content_source` bindings. The composition skill allows (and in practice creates) N:1 bindings without constraint.
3. **`dev-build-astro` content-extraction** (Mode A) resolves each binding independently. The gap is here: no slicing, no deduplication check, no HALT.

No consumer-app code participates in the mapping pipeline. The `section-props.ts` adapter in the consumer app faithfully renders whatever `body` the extraction step produces — the adapter is working correctly.

## Broken Systemic Contract

Mode A content extraction resolves `content_source → sections[id]` as a 1:1 lookup. When the composition creates N:1 bindings, the extraction step:

- Has no **sub-block distribution logic** to match consumers to their intended slice of the source
- Has no **deduplication check** to detect identical `body`/`blocks[]` across multiple output entries
- Has no **HALT or WARN** for the N:1 pattern despite having HALTs for many other conditions (UNRESOLVED_CONTENT_SOURCE, COMPOSITION_IGNORED, SECTION_SHAPE_MISMATCH, SECTION_FIELD_EMPTY, BLOCK_DETECTION_GAP)
- The `_vocabulary-manifest.json` has no **cardinality metadata** to make N:1 bindings visible to validators

The composition-override merge (Step 3b) applies `props.eyebrow` and `props.heading` overrides AFTER content parsing, but does not use them to select which source sub-blocks to include. These values are available matching hints that the extraction step ignores.

## Scope Of The Framework Problem

This affects any CUSTOM page where the composition maps multiple UI sections to a single writer metadata marker. The pattern is most common on homepages and landing pages where the design splits one content domain across multiple visual treatments (editorial rooms, deep bands, hub cards).

Template pages are less affected because their wireframes typically define 1:1 section-to-component mappings.

The `_vocabulary-manifest.json` already lists all section IDs per page but does not track per-page composition cardinality. The `verify-composition-coverage.js` gate checks for orphan keys and missing coverage but does not check for duplicate body content across sections.

## Recommended Direction

Two complementary changes within `dev-build-astro`:

**1. Sub-block distribution in Mode A Step 3 (primary fix):**

When the extraction step encounters N composition sections binding to one `content_source`:
- Count the consumer sections for that source ID
- If N > 1, attempt H3-heading matching: for each consumer, compare `props.eyebrow` (or `props.heading`) against the source section's content-unit headings
- If all N consumers match a distinct sub-block, project only the matched sub-block(s) into each consumer's structured entry
- If matching fails, HALT with `N1_SOURCE_UNRESOLVED: [page]/[sectionId] — content_source "[id]" consumed by [N] sections but props.eyebrow "[value]" matches no H3 heading in source. Available headings: [list]`

**2. Cardinality metadata in `_vocabulary-manifest.json` (safety net):**

Add a `cardinality` or `consumers_per_page` field to vocabulary entries so validators can flag N:1 bindings explicitly. This makes the pattern visible without requiring a full extraction run.

**3. Deduplication check in `verify-composition-coverage.js` (post-extraction guard):**

After extraction, compare `body` strings across all sections in each page's output JSON. If two or more sections share identical body content (normalized), emit a WARN or HALT.

## Acceptance Criteria

- When N composition sections bind to one `content_source` and the source contains N matching H3 content units, each section receives only its matched content unit(s)
- When N composition sections bind to one `content_source` and the source does NOT contain matchable content units, Mode A emits `HALT: N1_SOURCE_UNRESOLVED` with consumer details and available source headings
- `_vocabulary-manifest.json` reports per-page consumer count for each section ID
- `verify-composition-coverage.js` detects and warns on identical body content across multiple sections in the same page data file
- No silent content duplication in any output JSON

## Constraints And Exclusions

- The consumer-app homepage content fix (commit `61dd61c9`) is out of scope — it was a local data repair, not a framework change
- Changes to the `write-content` skill's metadata marker format are out of scope — the existing `<!-- section: {id} -->` convention is sufficient
- Changes to the `design-create-compositions` schema are out of scope — `composition-v1` should continue to allow N:1 `content_source` bindings; the fix belongs in extraction, not in schema restriction
- Template wireframe changes are out of scope — templates already use 1:1 mappings

## Sanitized Evidence Summary

A CUSTOM-page composition bound three UI sections to `content_source: "hub-content"` and one section to `content_source: "hero"`. The writing deliverable's `hub-content` metadata marker contained three H3-delimited content units whose headings matched the three composition sections' `props.eyebrow` values exactly. Mode A content extraction resolved each consumer to the full `sections["hub-content"]` entry without sub-block distribution. The hero-intro consumer received the full `sections["hero"]` entry verbatim. The rendered page showed identical content in four consecutive visual sections. No HALT, WARN, or INFO was emitted. The composition validator and `verify-composition-coverage.js` did not flag the N:1 binding or the resulting duplication.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Mode A composition-driven extraction, Step 3 resolution logic
- `.claude/skills/dev-build-astro/kit/contracts.md` — data file output schema, key derivation precedence
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — post-extraction coverage gate
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema, `content_source` definition
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — composition build checklist
- `.claude/skills/write-content/kit/contracts.md` — writer section marker contract
- `.claude/skills/_shared/constants/section-markers.json` — metadata marker format constant

### Documentation

- `.claude/docs/framework-overview.md` — three-zone architecture, skill execution model
- `.claude/docs/architecture.md` — ownership model, deliverable placement

### Workflow

- (none consulted)

### Principles

- (none consulted)

### Root Artifacts

- `.spec/workspaces/website/deliverables/design/compositions/soris-pain-vascular/_vocabulary-manifest.json` — canonical vocabulary artifact (lacks cardinality metadata)

## Doc/Code Tensions

1. **`content_source` cardinality**: `design-create-compositions/kit/contracts.md` line 69 defines `content_source` as "Exactly one content authority" — meaning each section has exactly one source, but the contract is silent on whether multiple sections may share the same source. The homepage composition proves N:1 is intended, but the extraction pipeline's Mode A Step 3 treats each resolution as independent without acknowledging the shared-source pattern. The contract should explicitly address N:1 cardinality and the extraction step should document its distribution strategy.

2. **Composition-override merge timing vs. matching**: Mode A Step 3b applies `props.eyebrow`/`props.heading` overrides AFTER content parsing, which means these values are available during extraction but not used as matching hints for sub-block selection. The step's documentation says composition overrides apply "after the content-derived entry exists" — but in an N:1 scenario, the entry should be derived differently depending on which consumer is being served, and the override values are the only available signal for that distinction.
