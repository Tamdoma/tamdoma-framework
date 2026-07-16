---
version: "1.1.0"
type: codebook
title: Diffusion Curve — Tribe Codebook
description: The adopter-segment query fingerprints used to classify measured queries, the ambiguous head-term rule, and the per-language adaptation and contribution-back rule.
tags: [diffusion, codebook, tribes, classification]
languages: [en, hr]
timestamp: 2026-07-16
---

# Tribe Codebook

Adopter-segment fingerprints for classifying measured queries. This is a specialization of the Schwartz awareness-stage read the substrate method already performs (element 7d in `../audience-concept-substrate/audience-concept-substrate.md`): awareness stages track how well a searcher understands the solution; adopter tribes track when on the diffusion curve that searcher type buys.

## Fingerprints (en, v1.1.0)

| tribe | anchor question | query fingerprint | example shapes |
|---|---|---|---|
| innovator | "how does this work?" | mechanism words: the technology named directly, how-it-works, API/spec/self-host/build terms, category-forming neologisms | "how does X protocol work", "X open source", "build your own X" |
| early-adopter | "what does this replace?" | replacement words: vs-the-old-way comparisons, switch/migrate/alternative-to-incumbent, first-mover benefit claims | "X vs [old way]", "switch from [incumbent] to X", "is X better than [old way]" |
| pragmatist | "is this proven and what does it cost?" | proof/price/comparison words: best-of lists, reviews, pricing, comparisons among new-way vendors, integration/compatibility | "best X for [use]", "X pricing", "X reviews", "X vs Y [both new-way]" |
| late-majority | "what's the default?" | default/brand words: bare brand navigational queries, "near me", how-to-use-the-obvious-tool, support/troubleshooting of the dominant option | "[brand]", "[brand] login", "X near me", "how to use [brand]" |

Laggards are deliberately not fingerprinted: they do not search the category; their absence is part of the vocal-left bias stated in `INDEX.md`.

## Classification procedure

1. Classify each measured query against the fingerprints in fingerprint order; record `classification_basis` (the fingerprint feature that matched).
2. **Ambiguous head-term rule.** A head term matching no fingerprint or several (e.g. the bare category noun) is resolved at SERP level: classify by what the ranking results collectively answer (a mechanism explainer SERP → innovator; a best-of/review SERP → pragmatist), or EXCLUDE the term with `classification_basis: "excluded-ambiguous-head"` when the SERP read is itself mixed. Never guess from the term alone.
3. **Category-relevance rule.** A brand query is late-majority evidence only when the observed market SERP is dominated by the reference category. Exclude an umbrella-brand query whose SERP mixes unrelated product categories with `tribe: "excluded"` and `classification_basis: "excluded-category-ambiguous-brand"`. For example, bare `samsung` is excluded from a robot-vacuum corpus when its SERP spans phones, televisions, and appliances; `samsung robot vacuum` remains late-majority when its SERP is category-specific.
4. Output the classified rows as the recorded corpus artifact (deterministic boundary, `INDEX.md`): `keyword`, `volume`, `tribe`, `classification_basis`.

## Fingerprints (hr, v1.1.0)

The Croatian adaptation follows search intent rather than literal translation. Common market forms include `kako radi` / `sam svoj majstor` for mechanism intent, `umjesto` / `zamjena za` / `u odnosu na` for replacement intent, `najbolji` / `recenzija` / `iskustva` / `cijena` / `usporedba` / `akcija` for proof and purchase comparison, and category-specific bare brands or models plus `upute` / `servis` / `podrska` for default-option navigation. Apply the same SERP-level ambiguous-head and category-relevance rules used for English; Croatian queries may contain English brand and model names without changing their intent.

## Per-language adaptation

Fingerprints are language-specific: the `languages` frontmatter key lists the shipped adaptations. A market whose language has no adaptation gets one built as a method step during the first client run needing it — translated and culturally adapted (not word-for-word), calibrated by classifying that market slice of the reference categories — and contributed back to this file (append the language section, extend `languages`, bump the minor version).

## Versioning and refresh

The codebook version is a scorer input and appears in every verification bundle; a codebook edit is a version bump. Any version bump requires re-running the rank-order calibration check (`calibration-reference/reference-set.md`) before the new version classifies any client corpus.
