---
type: methodology
title: Harvest to Saturation
description: Premium deep-research harvest across source classes and locales, driven to a saturation cutoff where a batch adding under 10% new documents stops a class.
tags: [r0, harvest, saturation, research, provenance, methodology]
timestamp: 2026-06-18
---

# Harvest to Saturation

Discover the environment around the brand and harvest it to **saturation** — keep digging until new documents stop adding new signal. This is the premium deep-research fuel store the VOC distillation and every downstream model read: comprehensiveness over speed, PhD-grade, not a sample.

## The seed

Assemble a harvest seed from the parsed brief: `brand`, `domain`, `locales`, `competitors`, `category`, `geo`.

- **Every target locale gets its own full pass — no auto-translate.** Demand, voice, and SERP differ per market; a translated pass hides that.
- **Competitors are premium: aim for 8–15, not 2–3** — direct + adjacent + aggregator, spanning the category's strategic groups rather than just the nearest lookalikes (Porter, *Competitive Strategy*, 1980). A thin competitor set starves the harvest.

## Source classes and depth floors

Go **wide before deep**: discover concrete URLs per source class across every locale, then harvest each at least to its depth floor and keep going while signal still flows.

| Source class | Discover | Depth floor |
|---|---|---|
| Own reviews | the brand's Google / TripAdvisor / Yelp / category listing(s) | all retrievable, every locale |
| Competitor reviews | each competitor's listing(s) | top + critical reviews each |
| Competitor site | each competitor domain | site crawl, ~25 pages each |
| Own site | the brand domain | full crawl |
| Social | brand + competitor public profiles, hashtag / geotag pages | posts **and** comments |
| Forum / Q&A | Reddit threads, niche forums, Quora for category + locale | every relevant thread |
| SERP / PAA / autocomplete | SERP, People-Also-Ask, autocomplete per seed × locale (recurse PAA) | full expansion |
| News | category + brand mention sweep | full sweep |
| Trends / demand | the demand shape per seed × locale | per seed × locale |

## The saturation cutoff

Saturation is reached when a fresh batch of documents stops adding new signal — the grounded-theory test: new material yields only repetition, no new themes or properties (Glaser & Strauss, *The Discovery of Grounded Theory*, 1967). The operational cutoff: **a batch that adds fewer than 10% new documents stops that source class.** Judge saturation **per source class, never for the corpus as a whole** — most new themes surface in the earliest batches and returns diminish fast, so an unsaturated class can hide behind an apparently saturated corpus (Guest, Bunce & Johnson, "How Many Interviews Are Enough?", *Field Methods*, 2006). For every high-value source class that has not yet saturated and still has discoverable surface (next review page, more threads, more competitors), discover more and harvest again until the class either saturates or its discoverable surface is exhausted. Record, per class, what saturated and what hit a ceiling.

## Provenance and the SERP map

- **Every captured document carries provenance**: its URL, source class, capture method, and capture date. Cleaned text is language-tagged and deduped so re-harvesting only adds new material.
- Write a **structured SERP map** — per core term × locale: the ranking competitors, SERP features, intent, the winning content-type, the PAA tree, and the gaps. **Tag each winner's dominant brain layer** (old / limbic / new / social, where `social` references the `social brain / Personal Trust / WHO` owner in [`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md)). This keyless native intel carries the reach load when Ahrefs / GSC are absent.

## Honesty: depth of research is itself a trust signal

A harvest summary states, per source class, how much was harvested, whether saturation was reached, the dominant languages, and any coverage gaps. **Thin coverage is stated, never hidden.** The depth and honesty of the research is itself a trust signal the rest of the program inherits; inferred lines are labelled hypotheses, never presented as captured material.
