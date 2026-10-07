---
version: "1.0.0"
skill: design-create-compositions
purpose: Quick reference for composition authoring
---

# Composition Quick Reference

## What This Skill Does

Creates per-page composition JSON files that map written content to design components. This is the bridge between the component library and development — it answers "which components appear on each page, in what order, and why?"

## Three Page Strategies

| pageType | Strategy | Output |
|----------|----------|--------|
| CUSTOM | Bespoke composition per page | `custom/[slug].json` |
| Named template | Shared template composition | `templates/[type].json` |
| SECONDARY | Prose wrapper (no composition) | Noted in `_composition-notes.md` |

## Component Matching Guide

| Content Shape | Likely Component | Notes |
|---------------|-----------------|-------|
| Hero heading + subheading | `comp-hero-*` | Use image variant if photo available |
| Long-form prose | `comp-section-content` | Base variant for text-only |
| FAQ questions + answers | `comp-section-faq` | Accordion or list |
| Statistics / numbers | `comp-section-stats` | Callout grid |
| Feature list | `comp-section-features` + `comp-block-feature-item` | Grid for 3+ items |
| Testimonials | `comp-section-testimonials` + `comp-block-testimonial` | Cards or carousel |
| CTA paragraph | `comp-cta-*` | Banner or inline |
| Card-like repeating items | `comp-card-grid` | Service cards, team cards |
| Comparison table | `comp-comparison-*` | Side-by-side or matrix |
| Process steps | `comp-steps-*` | Numbered or timeline |

## Background Rhythm

Apply alternating backgrounds for visual rhythm:
1. `bg-surface-base` — default for most sections
2. `bg-surface-card` — alternating surface
3. `bg-surface-elevated` — CTA and emphasized sections
4. Follow the pattern from the chosen variant

## Section Ordering Principles

Follow buyer journey:
1. **Awareness:** Hero, introduction, problem statement
2. **Consideration:** Features, benefits, how-it-works, comparisons
3. **Decision:** Social proof, testimonials, FAQ, pricing
4. **Action:** CTA, contact form, next steps

Every composition ends on its CTA — the highest-`order` section is a non-conditional `cta` role. One geo surface per page.

## Content Authority

Every section declares exactly one of three branches:

1. `content_source` / `content_mapping`: a single writer section ID, or an ordered non-empty list of writer section IDs rendered in list order.
2. `content_source: "props"` / `content_mapping: "props"`: the section renders its resolved `props` alone. The `"props"` token is never a writer ID and never a list member.
3. `dataSource`: a canonical framework inventory.

A multi-source or props-only section needs a `consumer` field for its consumer ID; a single-source section defaults to its bare source ID.

## Image Assignment Rules

- Only assign images to sections using `variant: image`
- Use `media_path` with repo-relative paths (`/.spec/shared/business/media/photos/...`)
- Match images semantically (team photos → about page, service photos → service hero)
- If no suitable photo exists, use `variant: base` instead

## Path Safety

All `media_path` values must be:
- Repo-relative (start with `/.spec/` or `/public/`)
- No path traversal (`../`)
- No external URLs (`http://`, `https://`)
- No data URIs (`data:`)
- No script injection (`javascript:`)
