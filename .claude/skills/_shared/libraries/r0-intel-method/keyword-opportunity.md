---
type: methodology
title: Keyword Opportunity
description: Turn search demand into a ranked, intent-aware opportunity map with analyst-judgement scoring and fork-seeds that propagate real demand to downstream phases.
tags: [r0, keywords, opportunity, intent, fork-seeds, methodology]
timestamp: 2026-06-18
---

# Keyword Opportunity

Turn "what people search for" into a ranked, intent-aware opportunity map the rest of the program forks from. Real demand data, framed emotionally — not a raw keyword dump. This is a **foundation, not a side report**: its closing fork-seeds steer downstream phases toward real demand.

## Seeds and locales

Seed terms = the brand's services + jobs-to-be-done + category terms **in the audience's words** (from the brief and, when present, the harvest SERP map / VOC). Map each locale to its country code; **one pass per locale**; dedupe across passes.

## Discover, measure, gap

- **Organic competitors** — discover the rivals the brand actually competes with in search.
- **Keyword gap** — the terms a rival ranks for that the brand does **not**; this is where the demand the brand is missing lives. Carry each term's volume, KD, and best position.
- **Keyword ideas** — expand each seed into matching terms by volume: what people actually type.
- **Keyword overview** — measure the shortlist: volume, KD, CPC, traffic potential. Dedupe across seeds / locales; keep provenance (which command produced it + date).

## KD is competition intensity, not difficulty-to-you

KD (keyword difficulty) is **competition intensity, not difficulty-to-you alone** — it is computed from the backlink profiles of the current top-ranking pages, so it reads link competition, not content difficulty (Ahrefs, Keyword Difficulty documentation) — pair it with the brand's own Domain Rating for realism. A high-KD term can still be winnable for a high-DR brand, and a low-KD term can be hard for a brand with no authority.

**Field-name asymmetry:** the KD field is named differently across the two data surfaces — `keyword_difficulty` in site-explorer (organic-competitors / keyword-gap) vs `difficulty` in keywords-explorer (keyword-ideas / keyword-overview). **Both are 0–100 competition intensity** and mean the same thing.

## Intent → brain layer

Classify each keyword's intent (taxonomy after Broder, "A Taxonomy of Web Search", 2002) and tie it to a brain layer (brain-layer model in [`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md)); where phrasing is ambiguous, the live SERP's result mix is the ground truth for intent, not the phrasing signal alone (Moz, Search Intent Guide):

| Intent | Phrasing signal | Brain layer | Typical use |
|---|---|---|---|
| Informational | "how to", "what is", "best …", questions | new / limbic | content pillars (R3) |
| Commercial | "best X for Y", "X vs Y", "reviews" | limbic → new | comparison / landing (R2) |
| Transactional | "buy", "rent", "near me", "price", brand+city | old (act) | money pages, ads (R1 / R2) |
| Navigational | brand / competitor names, founder-name searches, "who runs X", reputation checks | social (`social brain / Personal Trust / WHO`) when the query checks people or accountability; otherwise old/new by SERP evidence | defend / own |

Lead the read with **demand framed emotionally (old / limbic / new)** plus the `social brain / Personal Trust / WHO` layer where navigational demand checks people, accountability, or reputation, not a raw keyword dump.

## Opportunity score (analyst judgement — label it)

`score = demand × winnability × brand-fit`, where demand≈volume (log-scaled), winnability≈(100 − KD) tempered by the brand's DR, fit≈does serving this advance the brand-job. Surface **quick wins** explicitly: real volume **and** low KD **and** high fit — the standard volume-versus-difficulty prioritization, with brand-fit as the tiebreaker (Moz, Keyword Research Guide). Drop high-volume / low-fit noise (don't chase vanity terms).

This score is **analyst judgement, not a measured metric** — the volume and KD inputs are real data, but the composed score, the intent read, and the fit read are inference and must be labelled as such. The Ahrefs numbers are real; everything inferred (intent, fit, score) is marked.

## Cost discipline

Authority-data calls are expensive — each Ahrefs call costs at least 50 units. Keep cost sane:

- Keep the result `limit` tight; dedupe **before** the overview step.
- Prefer matching-terms (broad ideas) first; run keyword-overview only for fields matching-terms lacks.
- Top ~5 rivals for the gap.
- One pass per locale.

## Fork-seeds (the downstream-propagation law)

The closing section is the point: each top theme becomes a one-line directive other phases inherit — *theme → what to do → which R picks it up.* Downstream skills read this foundation and bend their parameters toward it, so real demand steers the program rather than assumptions:

- → **r0-substrate / VOC** — demand themes that confirm or stretch the JTBD.
- → **R1 reach** — the transactional / commercial terms = the keyword universe to rank / advertise for.
- → **R2 relevance** — each intent cluster = a promise + old-brain proof (message-match).
- → **R3 content** — the informational / long-tail clusters = content pillars.

R0's produced intel — including this opportunity foundation — lands in the brand's knowledgebase (see `INDEX.md` for the destination); the fork-seeds are the propagation law that carries it forward.
