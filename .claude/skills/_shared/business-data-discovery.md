# Business Data Discovery

## When to Use

When your handoff includes `business_data_path`, use this guide to discover relevant business data for your skill's needs.

When your handoff includes `strategy_path`, use the strategy rows below to discover distilled strategy consumables.

## Precedence Rule

Voice order: `brand/approved-copy.md`, then `brand/voice.md`, each read whole. Approved copy wins on tone.

Customer words come from `voc/research.md`, read whole after `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <path>` prints `usable`. An `empty` file is not customer words.

Explicit handoff paths always override discovery. If your handoff already includes `brand_voice_path`, do NOT re-discover brand voice from `business_data_path`. Discovery is for data not already in the handoff.

When `strategy_path` exists, its files are authoritative for positioning, messaging, audience definition, and tone of voice — they override the raw business folders on those four dimensions. Hard facts (addresses, hours, services offered, credentials, team) always come from the raw business folders. `journey-prescriptions.md` and `proof-and-trust.md` have no raw-folder counterpart, so no precedence applies to them. When the `<strategy_path>/SOURCE.md` provenance is older than the raw business folders, surface the staleness to the operator instead of silently trusting the consumable.

## Discovery Algorithm

1. **Check explicit paths first** - skip discovery for data already provided via named inputs
2. **Structural discovery** (Glob/Read) - for known folder patterns:
   | Category | Path Pattern | Method |
   |----------|-------------|--------|
   | Photos/media | `<business_data_path>/media/web/photos/**/*` | Glob |
   | Videos | `<business_data_path>/media/web/videos/**/*` | Glob |
   | Media index | `<business_data_path>/media/MEDIA-INDEX.md` | Read |
   | Brand guidelines | `<business_data_path>/brand/guidelines.md` | Read |
   | Approved copy | `<business_data_path>/brand/approved-copy.md` | Read |
   | Brand voice | `<business_data_path>/brand/voice.md` | Read |
   | Business info | `<business_data_path>/business/info.md` | Read |
   | Testimonials | `<business_data_path>/customers/testimonials.md` | Read |
   | Page reviews | `<business_data_path>/customers/google-reviews-by-page.md` | Read by `write-content/scripts/carry-page-reviews.ts` only (prep Step 5d); never copied by prep |
   | VOC research | `<business_data_path>/voc/research.md` | Read |
   | Team | `<business_data_path>/team/overview.md` | Read |
   | Legal text | `<business_data_path>/legal/<unit_id>.md` | Read |
   | Privacy/consent record | `<business_data_path>/legal/privacy-context.yaml` | Read |
   | Logos | `<business_data_path>/media/web/photos/logos/*` | Glob |
   | Goals | `<business_data_path>/goals/` | Glob `*.md` |
   | Solutions | `<business_data_path>/solutions/` | Glob `*.md` |
   | Industries | `<business_data_path>/industries/` | Glob `*.md` |
   | Strategy: positioning | `<strategy_path>/positioning.md` | Read |
   | Strategy: audience substrate | `<strategy_path>/audience-substrate.md` | Read |
   | Strategy: voice and narrative | `<strategy_path>/voice-and-narrative.md` | Read |
   | Strategy: content pillars | `<strategy_path>/content-pillars.md` | Read |
   | Strategy: journey prescriptions | `<strategy_path>/journey-prescriptions.md` | Read |
   | Strategy: keywords and reach | `<strategy_path>/keywords-and-reach.md` | Read |
   | Strategy: conversion and nurture | `<strategy_path>/conversion-and-nurture.md` | Read |
   | Strategy: proof and trust | `<strategy_path>/proof-and-trust.md` | Read |
   | Strategy: provenance | `<strategy_path>/SOURCE.md` | Read |
3. **Semantic discovery** - when structural paths return nothing for a category, invoke
   `discovery/semantic-search` with the category's query keywords from the templates table.
   Read: `/.claude/skills/_shared/subroutines/discovery/semantic-search.md`

Photo rows above point at the optimizer's managed tree; `<business_data_path>/media/web/photo-map.json` beside it maps each derivative to its source file. The videos glob resolves the same managed tree at `media/web/videos/`, recorded in `<business_data_path>/media/web/video-map.json`.

The privacy/consent record is the authority for confirmed consent regions and the Clarity on/off choice. Its shape:

```yaml
territories:
  operating: [ ... ]   # where the business operates
  targeted: [ ... ]    # where the site targets visitors
legal_jurisdiction: "..."   # optional; jurisdiction named on legal pages
consent_scope:
  regions: [us|us_ca|eu|uk|br, ...]  # confirmed consent regions; [] = global/unknown, deny-first
governing_law: "..."  # governing law for terms
clarity: on | off     # client's explicit Clarity choice
advertising: on | off  # optional; client's advertising-signals choice, absent means off
source: "..."
confirmed_by: "..."
confirmed_at: "YYYY-MM-DD"
```

## Fallback Chain

1. Try structural discovery (Glob/Read of known paths from table above)
2. If structural returns nothing for a category, invoke `discovery/semantic-search` subroutine
3. If both return nothing, proceed without it. Do not HALT. The business folder may be sparse in Direct mode.

## Zero-Hit Handling

If discovery returns no results for a category, proceed without that data. Do NOT HALT. The business folder may not contain all categories, especially in Direct mode.

An absent `<business_data_path>/legal/<unit_id>.md` file means standard content, not a halt.
