# Business Data Discovery

## When to Use

When your handoff includes `business_data_path`, use this guide to discover relevant business data for your skill's needs.

## Precedence Rule

Explicit handoff paths always override discovery. If your handoff already includes `brand_voice_path`, do NOT re-discover brand voice from `business_data_path`. Discovery is for data not already in the handoff.

When `<business_data_path>/strategy/` exists, its files are authoritative for positioning, messaging, audience definition, and tone of voice — they override the raw business folders on those four dimensions. Hard facts (addresses, hours, services offered, credentials, team) always come from the raw business folders. `journey-prescriptions.md` and `proof-and-trust.md` have no raw-folder counterpart, so no precedence applies to them. When the `strategy/SOURCE.md` provenance is older than the raw business folders, surface the staleness to the operator instead of silently trusting the consumable.

## Discovery Algorithm

1. **Check explicit paths first** - skip discovery for data already provided via named inputs
2. **Structural discovery** (Glob/Read) - for known folder patterns:
   | Category | Path Pattern | Method |
   |----------|-------------|--------|
   | Photos/media | `<business_data_path>/media/photos/**/*` | Glob |
   | Media index | `<business_data_path>/media/MEDIA-INDEX.md` | Read |
   | Brand guidelines | `<business_data_path>/brand/guidelines.md` | Read |
   | Brand voice | `<business_data_path>/brand/voice.md` | Read |
   | Business info | `<business_data_path>/business/info.md` | Read |
   | Testimonials | `<business_data_path>/customers/testimonials.md` | Read |
   | Team | `<business_data_path>/team/overview.md` | Read |
   | Legal text | `<business_data_path>/legal/<unit_id>.md` | Read |
   | Logos | `<business_data_path>/media/photos/logos/*` | Glob |
   | Goals | `<business_data_path>/goals/` | Glob `*.md` |
   | Solutions | `<business_data_path>/solutions/` | Glob `*.md` |
   | Industries | `<business_data_path>/industries/` | Glob `*.md` |
   | Strategy: positioning | `<business_data_path>/strategy/positioning.md` | Read |
   | Strategy: audience substrate | `<business_data_path>/strategy/audience-substrate.md` | Read |
   | Strategy: voice and narrative | `<business_data_path>/strategy/voice-and-narrative.md` | Read |
   | Strategy: content pillars | `<business_data_path>/strategy/content-pillars.md` | Read |
   | Strategy: journey prescriptions | `<business_data_path>/strategy/journey-prescriptions.md` | Read |
   | Strategy: keywords and reach | `<business_data_path>/strategy/keywords-and-reach.md` | Read |
   | Strategy: conversion and nurture | `<business_data_path>/strategy/conversion-and-nurture.md` | Read |
   | Strategy: proof and trust | `<business_data_path>/strategy/proof-and-trust.md` | Read |
   | Strategy: provenance | `<business_data_path>/strategy/SOURCE.md` | Read |
3. **Semantic discovery** - when structural paths return nothing for a category, invoke
   `discovery/semantic-search` with the category's query keywords from the templates table.
   Read: `/.claude/skills/_shared/subroutines/discovery/semantic-search.md`

## Fallback Chain

1. Try structural discovery (Glob/Read of known paths from table above)
2. If structural returns nothing for a category, invoke `discovery/semantic-search` subroutine
3. If both return nothing, proceed without it. Do not HALT. The business folder may be sparse in Direct mode.

## Zero-Hit Handling

If discovery returns no results for a category, proceed without that data. Do NOT HALT. The business folder may not contain all categories, especially in Direct mode.

An absent `<business_data_path>/legal/<unit_id>.md` file means standard content, not a halt.
