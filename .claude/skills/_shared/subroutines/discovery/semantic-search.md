---
name: discovery/semantic-search
type: shared
version: "1.0.0"
description: |
  General-purpose keyword search for any path received via handoff.
  When a skill receives a path-based input and structural discovery (Glob/Read)
  returns nothing, invoke this subroutine to keyword-search within that path
  using `rg`.
---

# Subroutine: discovery/semantic-search

## Purpose

Enable any skill to keyword-search within any handoff path. Works for `business_data_path`, `media_path`, `brand_assets_path`, or any future path-based input.

## When to Invoke

- After structural discovery (Glob/Read of known paths) returns zero results for a data category
- When the skill needs to find content within a path but doesn't know the exact file location
- NOT for binary files (images, fonts) - this subroutine searches text files only

## Process

1. **Construct query** from the skill's data category keywords (see Category Query Templates below)
2. **Run:** `rg -n -i --glob "*.md" --glob "*.yaml" --glob "*.yml" --glob "*.json" --glob "*.txt" "<category keywords>" <path>`
3. **If result returns matching file path(s):** Read the first most relevant file
4. **If the matched file is within the scoped path:** use it - folder structure may differ from conventions
5. **If zero results:** proceed without (non-blocking)

## Constraints

- Scope queries to the specific path, not project root
- Search text files only (`.md`, `.yaml`, `.yml`, `.json`, `.txt`)
- Prefer short keyword phrases over complex regexes
- **Bounded attempts:** max 3 `rg` queries per step batch (not per individual item). When a step has multiple unmapped categories/sections, batch them into one bounded pass of up to 3 queries, prioritized by relevance to the skill's purpose

## Category Query Templates

Default query keywords for common data categories. Use these templates when a skill's declared category matches a row below. Domain-specific queries (e.g., `"<section-name> photos"` for per-section media matching) are only for cases not covered by this table.

| Category | Query Keywords |
|----------|---------------|
| Business info | `"business overview description company"` |
| Brand guidelines | `"brand guidelines colors typography style"` |
| Brand voice | `"brand voice tone personality writing style"` |
| Testimonials | `"customer testimonials reviews feedback quotes"` |
| Team | `"team members staff leadership bios"` |
| Goals | `"goals objectives website purpose target audience"` |
| Solutions | `"solutions services offerings products capabilities"` |
| Industries | `"industry vertical market sector niche"` |
| Photos/media | `"photos images visual assets media"` |

**Structural-only categories** - these use Glob/Read exclusively and should NOT trigger keyword search:
- **Logos** (`media/photos/logos/*`) - binary image files, Glob only
- **Media index** (`media/MEDIA-INDEX.md`) - single known file path, Read only
