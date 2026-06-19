---
type: reference
title: OCEAN — Big-Five Trait Scoring
description: An engine-free, auditable method for inferring brand and audience Big-Five personality signal from lexicon hits over a harvested corpus, plus their match/mismatch.
tags: [ocean, big-five, personality, scoring, brand, audience]
timestamp: 2026-06-18
---

# OCEAN — Big-Five Trait Scoring (engine-free reference)

A reproducible, auditable method for inferring Big-Five (OCEAN) personality signal — for a **brand** and for an **audience**, and the match/mismatch between them — from a harvested text corpus. Scores come from **counted lexicon hits** over the corpus, not from a vibe.

This is the knowledge companion to [`../audience-concept-substrate/audience-concept-substrate.md`](../audience-concept-substrate/audience-concept-substrate.md), which invokes OCEAN at the audience-psychology input (§1.A.3), the brand-personality input (§1.B.6), and the brand↔audience match/mismatch decision (§8).

Provenance: extracted as portable canon from the `7r-extract` harvest knowledge (`ocean-lexicon.ts`, `ocean-signals.ts`). The TypeScript implementation is excluded; the lexicon, the scoring rubric, and the output shape are transcribed here as language-neutral knowledge.

---

## Honest limits (epistemics)

Read these before using a score:

- **Heuristic, not a validated psychometric instrument.** It is lexicon-counting, not a clinical Big-Five measure.
- **Poles overlap.** One term can increment more than one trait (e.g. "calm" signals low-Neuroticism *and* low-Extraversion).
- **Review corpora skew positive.** Most review text leans favorable, so the lexicon over-samples the positive poles.
- **Output is evidence-weighted inference, never a measured constant.** The counts and the high/low lean are measured; a model may refine *within* the reported range, but must not assert the counts.

---

## Lexicon (EN / DE / HR, high vs low pole per trait)

The lexicon is a heuristic **starter seed**, domain-tuned on a pilot. Some tokens are pilot-specific, not universal psychometric canon — e.g. `cove`, `dolphin`, `wild` under Openness reflect a coast/travel pilot, and the Neuroticism affect-only rule below was hardened by a validity bug found on the **FruFru pilot**. Re-tune the term lists per domain rather than shipping these as settled vocabulary.

Terms are matched case-insensitively as substrings (multi-word terms such as `like new` and `no worries` are matched verbatim).

### O — Openness
- **High** — EN: explore, discover, hidden, secret, adventure, unique, cove, dolphin, wild · DE: entdecken, abenteuer, versteckt, geheim, neu · HR: istražiti, otkriti, skriveno, avantura, pustolovina
- **Low** — EN: usual, ordinary, standard, typical, same as · DE: gewöhnlich, üblich · HR: uobičajeno, standardno

### C — Conscientiousness
- **High** — EN: clean, well-maintained, well maintained, reliable, like new, excellent condition, organised, organized, on time, prepared, explained, careful, tidy · DE: sauber, gepflegt, zuverlässig, wie neu, pünktlich, erklärt · HR: čisto, pouzdano, uredno, kao novo, objasnio
- **Low** — EN: dirty, messy, late, unreliable, broken, disorganised · DE: schmutzig, unzuverlässig, kaputt, verspätet · HR: prljavo, nepouzdano, kasni, pokvaren

### E — Extraversion
- **High** — EN: fun, lively, energetic, exciting, party, thrill, high speed, fast, loud · DE: spaß, lebhaft, aufregend, schnell · HR: zabava, uzbudljivo, brzo, živo
- **Low** — EN: quiet, private, peaceful, reserved, calm, slow, unhurried, intimate · DE: ruhig, privat, gemütlich, entspannt · HR: tiho, privatno, mirno, opušteno

### A — Agreeableness
- **High** — EN: friendly, helpful, kind, warm, welcoming, nice, caring, patient, uncomplicated · DE: freundlich, hilfsbereit, nett, herzlich, unkompliziert · HR: ljubazan, pomaže, srdačan, drag, susretljiv
- **Low** — EN: rude, cold, unhelpful, arrogant, unfriendly · DE: unfreundlich, kalt, arrogant · HR: bezobrazan, hladan, neljubazan

### N — Neuroticism
- **High** — EN: worried, worry, afraid, scared, anxious, nervous, unsure, confused, confusing, overwhelmed, overwhelming, stressful, intimidating, frustrated, frustrating · DE: ängstlich, besorgt, nervös, unsicher, überfordert, verwirrend · HR: zabrinut, uznemiren, nesiguran, zbunjen, nervozan
- **Low** — EN: relaxed, calm, easy, uncomplicated, reassured, no worries, smooth, no problem, stress-free, effortless · DE: entspannt, unkompliziert, einfach, sorglos, ruhig, problemlos · HR: opušteno, jednostavno, bez brige, smireno, bez problema

---

## Neuroticism validity rule

Neuroticism counts **affect words only — never topic words.** Words like "licence", "safe", "risk" are *topics* that appear when a brand **reassures**, so counting them falsely reads the brand as anxious — a validity bug found on the FruFru pilot. Topic fears belong in the **trust/objection ledger** (§7g of the substrate), not in OCEAN-N. Because pure keyword counting cannot attribute a speaker (who is anxious — the brand, or the reviewer quoting a fear?), **N stays the least reliable trait** — keep its lexicon affect-tight.

---

## Scoring rubric

Per trait, over a set of documents:

1. **Count hits.** For each document, count case-insensitive occurrences of every high-pole term and every low-pole term. Sum across all documents into `highHits` and `lowHits`.
2. **Evidence width.** `docs` = number of documents containing at least one trigger (high or low) for the trait — the "n quotes" behind the signal.
3. **Total and floor.**

```
MIN_HITS = 3                         // below this, evidence is too thin to score
total    = highHits + lowHits

if total < MIN_HITS:
    score = null                     // report highHits, lowHits, docs, terms — but no score
    range = null
else:
    score = round(clamp(50 + 50 * (highHits - lowHits) / total, 0, 100))
    half  = round(clamp(35 / sqrt(total), 4, 30))
    range = [clamp(score - half, 0, 100), clamp(score + half, 0, 100)]
```

- `score` is a 0–100 lean toward the **high** pole (50 = balanced).
- `half` is the half-width of the evidence band: thinner evidence (smaller `total`) gives a wider band, capped to `[4, 30]`.
- `range` is the score ± `half`, clamped to `[0, 100]`.

---

## Output shape — `TraitSignal`

```
TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }
```

| Field | Meaning |
|---|---|
| `trait` | One of `O`, `C`, `E`, `A`, `N`. |
| `label` | The trait name (Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism). |
| `highHits` | Total counted occurrences of high-pole terms. |
| `lowHits` | Total counted occurrences of low-pole terms. |
| `docs` | Documents with ≥1 trigger for this trait (evidence width). |
| `score` | 0–100 lean toward the high pole, or `null` when `total < MIN_HITS`. |
| `range` | `[low, high]` evidence-width band around the score (wider = thinner evidence), or `null`. |
| `terms` | Distinct matched terms — a sample, surfaced for auditor transparency. |

---

## Source-filtered scoring

Scoring can run over a **source-filtered subset** of the corpus (e.g. only `reviews`, or only brand-owned documents), producing per-source-class profiles. This underwrites the **brand-vs-audience** OCEAN distinction: score the brand's own content for the brand profile, score audience/review content for the audience profile, then compare the two. The match/mismatch between the brand and audience profiles is the first-class tone/message signal the substrate's §8 decision relies on.
