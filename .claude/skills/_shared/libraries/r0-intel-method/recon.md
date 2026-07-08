---
type: methodology
title: Recon
description: Run breadth-first native-search reconnaissance and first-class SERP analysis into a provenance-bearing corpus tagged by theme, intent, valence, and brain layer.
tags: [r0, recon, serp, tagging, valence, methodology]
timestamp: 2026-06-18
---

# Recon

Run autonomous native-search reconnaissance of the environment around the brand and a first-class structured SERP analysis, stored as a provenance-bearing corpus tagged by theme, intent, valence, and brain layer. This is the **breadth-first** fuel for the resonance substrate; native search only (no external authority APIs in this layer — that quantitative data stays with intel-sources). Keyless, so it carries the main load when Ahrefs / GSC are absent.

## Collect (native web)

Seed queries from the parsed brief (offerings, audience / segments, competitors, category terms). For each seed, gather:

| Source | What it yields |
|---|---|
| SERP landscape | who ranks for core terms + the dominant intent |
| People-Also-Ask | the audience's actual questions |
| Autocomplete / suggest | demand-side phrasing |
| Related searches | the adjacent problem space |
| Reviews (Google, marketplace, Trustpilot) | pains, delights, exact words, objections |
| Forums (Reddit / Quora / niche) | unfiltered voice, jargon, workarounds |
| Competitor messaging (home / about / ads) | the market voice and its clichés |
| News / PR | the category narrative |
| Social comments | emotional register |

Capture for every record: `text`, `source_url`, `query`, `date`, `source_type`. **Breadth over depth at this stage** — distillation narrows it later; recon must not pre-judge.

## SERP recon (first-class)

For each core / seed term (and its top variants from autocomplete / related), observe the live SERP and capture:

- **Intent** — informational / commercial-investigational / transactional / navigational / local (taxonomy after Broder, "A Taxonomy of Web Search", 2002); classify from what actually ranks, not the query's surface phrasing (Moz, Search Intent Guide).
- **Ranking competitors (top ~10)** — domain, page type, content format, the angle they lead with; read the angle as the rival's strategy-in-use — evidence of what it assumes the audience wants (Porter, *Competitive Strategy*, 1980).
- **SERP features present** — organic, ads (count), People-Also-Ask, local pack, featured snippet (claimed? by whom?), video, images, shopping, reviews / stars, sitelinks, knowledge panel. The feature mix is the strongest observable evidence of how the engine reads the intent (cf. Google, *Search Quality Evaluator Guidelines* — Know / Do / Website / Visit-in-person).
- **Content-type that wins** — the format Google rewards here (long-form guide, gallery / showcase, product page, listicle, video, local profile…).
- **PAA tree** — the chained questions in demand-side language; **expand 1–2 levels**.
- **Gap / opportunity** — weak / outdated results, unclaimed featured snippet, missing format, intent mismatch, thin local presence. **Every gap pairs with a concrete opportunity.**
- **Brain-layer note** — what the winning results lead with (old trust / limbic identity / new feature / `social brain / Personal Trust / WHO`; brain-layer model in [`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md)).

When a SERP can't be fully read, mark that row `estimate`.

## The four tagging axes

Tag every collected record on four axes:

- **theme** — the topic cluster.
- **intent** — info / commercial / nav / local.
- **valence** — one of the four valence pairs below.
- **brain layer** — old (trust / safety) · limbic (identity / emotion) · new (logic / feature) · social (`social brain / Personal Trust / WHO`).

### Valence taxonomy
- **pain · fear**
- **desire · aspiration**
- **trust · distrust**
- **delight · pride**

Cluster records into themes and **rank by frequency × intensity**, surfacing old + limbic material as primary and carrying the social layer whenever WHO-shaped evidence appears.

## serp-map roll-up synthesis

Beyond the per-term analysis, synthesise a roll-up across all terms:

- **Feature frequency** — e.g. PAA present in 8/10 terms, local-pack in 3, featured-snippet unclaimed in 6.
- **Recurring competitors** — which domains rank across how many terms.
- **Intent distribution** — the informational / commercial / local mix.
- **Top opportunities (ranked)** — the prioritised list of where to win.

## FCB grid placement (positioning lens)

Place the brand and its close rivals on the Foote-Cone-Belding grid (thinking↔feeling × high↔low involvement; Vaughn, 1980) from the recon evidence already gathered — recon is the producer home for the report's positioning-grid section, not a render-time step. Derive the two axes from signal recon already owns:

- **thinking↔feeling** — from the rival angles (their strategy-in-use) and the winners' dominant brain-layer notes: feature/spec/price-led angles read thinking; identity/emotion/aspiration-led angles read feeling.
- **high↔low involvement** — from the SERP intent distribution and the commercial/transactional weighting: heavy commercial-investigational / considered intent reads high involvement; habitual / impulse / low-consideration transactional reads low.

Name the quadrant occupants, the quadrant the brand owns or the open gap, and the persuasion order that quadrant implies (e.g. Affective ⇒ feel→learn→do). The lens definition lives in [`../persuasion-doctrine/three-brain-blueprint.md`](../persuasion-doctrine/three-brain-blueprint.md); recon executes it here. Emit these named report-consumable fields into the recon record:

- `fcb_quadrant_occupants` — the brand and named rivals mapped to quadrants.
- `fcb_owned_quadrant_or_gap` — the quadrant the brand owns, or the ownable gap.
- `fcb_persuasion_order` — the learn/feel/do order the owned quadrant implies.
- `fcb_evidence_basis` — the recon signal each placement rests on.
- `fcb_honesty_label` — placement is analyst judgement; label directional unless measured involvement/affect data exists.

## Discipline

Real captured text with provenance only; inferred lines are labelled hypotheses, never fake quotes. Always tag intent and the winners' dominant brain layer — that is what makes recon fuel for resonance, not just SEO.
