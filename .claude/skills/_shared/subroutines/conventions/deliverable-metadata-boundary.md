---
name: conventions/deliverable-metadata-boundary
type: shared
version: "1.0.0"
description: |
  Framework-wide convention for separating renderable page content from
  producer-internal metadata in markdown deliverables.
---

# Deliverable Metadata Boundary Convention

## Purpose

Framework-wide convention for separating renderable page content from producer-internal metadata in markdown deliverables. This ensures downstream consumers (build skills, validators, renderers) can reliably truncate internal metadata without coupling to specific skill names.

## Delimiter

The canonical delimiter is defined in `/_shared/constants/metadata-boundary.json`:

```
<!-- METADATA -->
```

This HTML comment MUST appear on its own line. Everything above it is renderable content; everything below is producer-internal metadata (e.g., SEO evidence tables, handoff notes, writing notes).

## Producer Contract (MUST)

Skills producing markdown deliverables **MUST**:

1. Include `<!-- METADATA -->` on its own line to separate renderable content from internal metadata
2. Place all internal-only sections (SEO Principles Applied, Handoff Notes, Writing Notes) **after** the delimiter
3. Never rely on downstream consumers knowing the producer skill name

## Consumer Contract (MUST)

Skills consuming markdown deliverables **MUST**:

1. Truncate at `<!-- METADATA -->` — discard everything from the delimiter onward
2. **Fallback:** If no delimiter found, truncate at the first `## ` heading matching canonical fallback patterns from `/_shared/constants/metadata-boundary.json`
3. Never reference the producing skill by name when describing truncation behavior

## Reference Implementation

```typescript
// Canonical stripping function — see dev-build-astro/subroutines/phases/content-extraction.md for production version
function stripWriterMetadata(markdownBody: string): string {
  // Primary: truncate at <!-- METADATA --> delimiter
  const delimiterIndex = markdownBody.indexOf('<!-- METADATA -->');
  if (delimiterIndex !== -1) {
    return markdownBody.slice(0, delimiterIndex);
  }
  // Fallback: truncate at first writer-internal heading
  // Heading patterns sourced from /.claude/skills/_shared/constants/metadata-boundary.json
  const metaHeading = /^##\s+(SEO Principles|Handoff Notes|Writing Notes)/im;
  const match = metaHeading.exec(markdownBody);
  if (match) {
    return markdownBody.slice(0, match.index);
  }
  return markdownBody;
}
```

## Verification

The `dev-build-astro/scripts/verify-metadata-boundary.js` script checks that no fallback heading patterns leak into generated data files. It loads patterns from the canonical `metadata-boundary.json` constants file.

## Canonical Fallback Headings

Defined in `/_shared/constants/metadata-boundary.json`:

- `SEO Principles` — SEO evidence tables
- `Handoff Notes` — execution handoff metadata
- `Writing Notes` — writer-internal notes

These headings are used as fallback truncation points only when the `<!-- METADATA -->` delimiter is missing.
