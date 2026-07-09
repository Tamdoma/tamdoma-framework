---
type: ontology
title: Audience & Concept Substrate — Input Ontology for the 7R Factory
description: The engine-free audience and concept input ontology that fuels every 7R prescription — what each input is, its dependencies, production order, and channel mapping.
tags: [substrate, audience, concept, voc, 7r, ontology]
timestamp: 2026-06-18
---

# Audience & Concept Substrate — Input Ontology for the 7R Factory

The engine-free **AUDIENCE + CONCEPT** substrate ontology: the input model that fuels every 7R prescription. It defines what each audience and concept input *is* and what it feeds in the 7R framework, how the inputs depend on one another, the order they are produced in, the per-element production procedure, the source→input harvest map, the 7R × prescription × channel table, the locked design decisions, the corpus evidence schema, and the saturation research posture.

OCEAN trait scoring — brand and audience personality, and the match/mismatch signal between them — is a peer library: see [`../ocean/ocean.md`](../ocean/ocean.md).

Provenance: extracted as portable canon from the `7r-extract` concept document `concept/audience-concept-substrate.md` (design decisions locked 2026-06-05). The source's runtime/build machinery — the harvest TypeScript layers, source connectors, normalize step, orchestrator, corpus-store path, capability-registry, and the OCEAN implementation code — is deliberately excluded; this document carries knowledge only.

---

## 0. Rezime — the shift

The current factory starts from the **technical/SEO audit** and synthesizes a report that ends up ~80% SEO. That inverts the 7R logic, which is psychological (old → limbic → new), not technical.

The overhaul flips the entry point:

| | Current factory | Overhauled factory |
|---|---|---|
| Starts from | Technical/SEO audit | **Audience + Concept**, mined from live VOC + broad web scrape |
| Primary fuel | Ahrefs/GSC/keyword data | **Voice of Customer + sentiment + cultural signal** scraped from social, reviews, forums, SERP |
| Output center of gravity | SEO findings | **Prescriptive brand strategy**: what the brand must DO in each 7R element + which digital-marketing channel covers it |
| SEO's role | The whole thing | **One channel input among many** (lives mostly in R1/R7) |
| Text volume | Thin, analytical | **Substantially larger, prescriptive, sequenced** |

**The new front door of the factory is the AUDIENCE & CONCEPT substrate.** Everything 7R downstream is generated *from* it.

---

## 1. SADRŽAJNO — the input ontology (what each element IS)

### A. PUBLIKA (Audience) — who we are building resonance with

| # | Element | Definition | Feeds (7R) |
|---|---------|------------|------------|
| 1 | **Geography** | Where demand physically originates: regions, locales, languages, seasonality, local anchors (landmarks, events). | R1 reach (geo/locale), R3 place-as-character |
| 2 | **Culture** | Shared codes of the audience: language register, idioms, references, humor, status markers, taboos, rituals, holidays. | R3 relatability, R4 resonance |
| 3 | **Psychology** | The audience's emotional drivers, anxieties (old-brain fears), aspirations (limbic), decision criteria (neocortex), and the audience-side `social brain / Personal Trust / WHO` layer defined in [`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md). Includes the **audience's** OCEAN profile — scored per [`../ocean/ocean.md`](../ocean/ocean.md). | R2 message-map, R3, R4 |
| 4 | **Jobs To Be Done** | The progress the customer is trying to make — functional + emotional + social jobs; the "hiring/firing" criteria. | R2 relevance, brand-job (concept) |

### B. KONCEPT (Concept) — what the brand IS and DOES for them

| # | Element | Definition | Feeds (7R) |
|---|---------|------------|------------|
| — | **Brand-job** ("što nam brand pomaže da postignemo") | The singular transformation the brand uniquely enables — the before→after. The controlling idea (Rule of One). | All R — it is the spine |
| 5 | **Tone of communication** | The brand's verbal register: vocabulary, rhythm, formality, sensory density, humor — calibrated to the audience's own language. | R3, R4, every word |
| 6 | **OCEAN (brand personality)** | The brand's Big-Five profile as a *person*: Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism — target vs. currently-perceived. Scored, and matched against the audience profile, per [`../ocean/ocean.md`](../ocean/ocean.md). | R4 identity, tone, archetype |
| 7 | **Proposed additions (Claude)** | See below — prune as you like. | various |

### C. Element 7 — proposed additions (what I think is needed)

These are the gaps I'd fill so the concept is generative, not decorative:

| Add | Definition | Why it matters | Feeds |
|---|---|---|---|
| **7a. Brand archetype** (Jung) | The narrative archetype (Explorer, Sage, Caregiver, Outlaw…) that pairs with OCEAN. | OCEAN scores a personality; archetype gives it a *story engine* for content. | R4, R3 |
| **7b. Category codes & semiotics** | The visual + verbal conventions of the category (what every rival does). | You can only resonate by *conforming or breaking deliberately* — first you must see the code. | R2, R4 design |
| **7c. Competitive whitespace** | Where rivals cluster on the positioning map, and the open gap. | Positioning is relative; resonance needs an ownable space. | R2 positioning |
| **7d. Awareness & decision journey** (Schwartz) | Per segment: unaware → problem → solution → product → most-aware. | Conditions message *depth* and channel per stage; stops one-size content. | R1–R5 channel depth |
| **7e. Demand landscape** | Shape of demand: search + social + seasonal + by-locale. | Tells us where to *meet* demand vs. where to *create* it. | R1 reach, media plan |
| **7f. Channel-presence map** | Where the audience actually congregates: platform × format × moment. | Prevents prescribing channels the audience isn't on. | All R channel mapping |
| **7g. Trust/objection ledger** (old-brain + Personal Trust) | The concrete fears, risks, and objections to neutralize, split between old-brain safety objections and WHO-shaped `social brain / Personal Trust / WHO` objections. | Old-brain trust is the first gate; Personal Trust is the accountable-who gate; this is the proof backlog. | R2 proof, R5/R7 trust |
| **7h. Values & worldview** | What the audience and brand believe; the shared worldview. | The fuel of R4 resonance — belief, not features. | R4 manifesto |

### D. Diffusion & chasm read (staged-market synthesis, docked to 7d/7e)

Element 7d (awareness & decision journey) and 7e (demand landscape) already model where each segment sits and where demand exists; the diffusion/chasm read is the staged-market synthesis that **consumes** those two inputs — substrate is the producer home for the report's market-and-chasm section, not a render-time step. From the awareness-stage distribution (7d) and the demand shape (7e), read the category's position on Rogers' diffusion curve (1962) and the differentiated offer's position relative to Moore's chasm (1991), and name the mechanism that bridges the chasm (usually the fear-killing reassurance content that converts the cautious majority). The lens definition lives in [`../persuasion-doctrine/three-brain-blueprint.md`](../persuasion-doctrine/three-brain-blueprint.md); substrate executes it here. Emit these named report-consumable fields into the substrate:

- `diffusion_category_stage` — where the category sits on the adoption curve.
- `diffusion_offer_stage` — where the differentiated offer sits relative to the chasm.
- `diffusion_bridge_mechanism` — the concrete mechanism that bridges the chasm.
- `diffusion_locale_segment_sequence` — the locale/segment order in which adoption is pursued.
- `diffusion_evidence_basis` — the 7d/7e signal each placement rests on.
- `diffusion_honesty_label` — placement is directional unless measured adoption data exists.

The measured diffusion-curve part (`diffusion-curve.md`, produced by the `r0-diffusion-curve` phase per [`../diffusion-curve-method/INDEX.md`](../diffusion-curve-method/INDEX.md)) supplies measured placement inputs when present, extending this field set for its two curve subjects — the operator-locked curves are the delivery MECHANISM and the OFFER, where the substrate's directional read is category/offer:

- `diffusion_mechanism_band` — the mechanism curve's calibrated tribe-mix band per market (extends `diffusion_category_stage`: the mechanism is the measured, chasm-bearing specialization of the category read).
- `diffusion_offer_band` — the offer curve's calibrated tribe-mix band per market (the measured form of `diffusion_offer_stage`).
- `diffusion_provenance` — the bundle-stamped label: `modeled (semantic-mix)` or the demoted `analyst/directional` (label and demote rule owned by the diffusion-curve method INDEX).

Demote fallback: when the curve part is absent or its bundle is demoted, consumers fall back to this section's directional `diffusion_category_stage`/`diffusion_offer_stage` values — the substrate fields stay directional and must not prebuild the measured curve. There is exactly one diffusion field vocabulary: the curve part extends these fields, never runs a parallel set.

---

## 2. KONSEKVENTNO — dependency graph (what causes what)

**Root fuel:** the **scraped corpus** (VOC + social + sentiment + SERP + competitor + cultural signal). Nothing is invented; everything derives from it.

```
SCRAPED CORPUS (VOC + sentiment + cultural + competitive + demand)
        │
        ├─► Geography ─┐
        ├─► Culture ───┼─► (audience model)
        ├─► Psychology ┤        │
        └─► JTBD ──────┘        │
                                ▼
                          Brand-job (concept core)
                                │
                 ┌──────────────┼───────────────┐
                 ▼              ▼                ▼
              Tone          OCEAN+archetype   Whitespace+codes
                 └──────────────┼───────────────┘
                                ▼
                  7R PRESCRIPTION (per R: what to DO)
                                │
                                ▼
                  CHANNEL MAPPING (per R: which digital marketing)
                                │
                                ▼
                       REPORT (prescriptive, sequenced)
```

**Key consequences (if → then):**
- Geography + Culture **determine** Tone and locale forks.
- Psychology + JTBD **determine** the message-map (pain → promise → proof).
- OCEAN + Archetype **determine** identity, visual codes, and content voice.
- Whitespace + Category codes **determine** positioning (R2).
- Trust ledger **determines** the proof backlog placed across R2/R5/R7.
- Demand + Channel-presence **determine** the media/channel plan per R.
- VOC **overrides** assumptions everywhere — real language beats our phrasing.

---

## 3. SEKVENCIJALNO — the pipeline (order of operations)

1. **HARVEST** — broad intelligent scrape (sources in §6). Store with provenance + timestamp.
2. **DISTILL VOC** — clean, dedupe, language-tag; extract quotes, pains, desires, objections, jobs.
3. **SENTIMENT & THEME** — classify emotion/valence; cluster themes; tag by brain layer (old/limbic/new/social, where `social` references the `social brain / Personal Trust / WHO` owner in `resonance-model.md`).
4. **BUILD AUDIENCE MODEL** — geography → culture → psychology → JTBD (each grounded in corpus).
5. **BUILD CONCEPT** — brand-job → tone → OCEAN+archetype → whitespace/codes → values.
6. **DERIVE 7R PRESCRIPTION** — for each R, what the brand must DO, grounded in audience+concept.
7. **MAP CHANNELS** — for each R action, which digital-marketing channel(s) execute it.
8. **SEQUENCE & PRIORITIZE** — severity × effort × stage; the ordered playbook.
9. **RENDER REPORT** — prescriptive, channel-mapped, 7R-visible. SEO is one section, not the spine.

---

## 4. UVJETOVANO — conditional / branching rules

- **If VOC is thin** (few reviews/social) → widen scrape to category + competitor VOC, label inferences as hypotheses (never invent).
- **If multilingual audience** (e.g., DE/EN/HR) → fork tone + culture + demand per locale; don't auto-translate mood.
- **If review-rich** → lead R7 reality with social proof; if review-poor → R7 prescribes a review-generation system first.
- **If strong existing brand voice** → calibrate to it (mirror); if greenfield → propose archetype-led voice.
- **If local SAB** (single-area business) → demand strategy = *meet* local demand (SEO/maps/OTA); **don't chase** national volume.
- **If broad/ecom brand** → demand strategy can include *create* demand (paid social, content, PR).
- **If high-trust/considered purchase** → weight old-brain (proof, guarantees) heavier in sequence.
- **If impulse/low-consideration** → weight limbic (desire, identity) + reach.
- **If regulated category** → trust ledger gains compliance items; tone constraints tighten.
- **Per awareness stage:** unaware → educational/social-first; most-aware → offer/retargeting-first.

---

## 5. PROCEDURALNO — per-element procedure (how each is produced)

For **every** input element, the same disciplined procedure:

1. **Source** — pull the named sources (§6) for this element.
2. **Extract** — pull raw signal (quotes, numbers, adjectives, threads), with URL + date.
3. **Distill** — synthesize into the element's structure (e.g., JTBD as "when… I want… so I can…").
4. **Ground** — every claim cites ≥1 corpus item; inferences are labelled as hypotheses.
5. **Confidence-tag** — high (multiple sources agree) / medium / low (single/thin).
6. **Cross-link** — connect to the 7R elements it feeds.
7. **Prescribe** — translate into a concrete brand action + the channel that executes it.

---

## 6. Intelligent web harvest map — what we can get per input

> The core of the overhaul: for each input, **which sources, which signal, which method.** All scraping respects robots/rate limits; secrets resolved at call time only.

This section is the source→input *map* — which sources feed which input and the one-line method label per input. It is not the full harvest/VOC method narrative.

### Cross-cutting sources (feed everything)
SERP + People-Also-Ask + autocomplete · Google Reviews / Business Profile · TripAdvisor / Yelp / category review sites · Reddit + niche forums · Instagram / Facebook / TikTok / YouTube (posts, captions, **comments**) · competitor websites + their socials · news / blogs / press · marketplaces & aggregators (OTAs for travel) · Quora · hashtags + geotags · Google Trends · keyword/demand tools (Ahrefs/GSC where available) · Wikipedia / Knowledge Graph · tourism boards / census / stats portals.

| Input | What the internet can yield | Signal extracted | Method |
|---|---|---|---|
| **1. Geography** | Trends-by-region, locale traffic mix, review-language distribution, tourism-board arrivals, seasonality curves, local landmarks/events | Demand origin, languages, seasonality, geo-anchors | Geo-SERP queries, Trends geo, review-language tagging, stats portals |
| **2. Culture** | In-language social/forum posts, native reviews, memes, idioms, holidays, influencer content, subreddit norms | Cultural codes, in-group language, humor register, taboos, status markers | Per-locale social/forum scrape + topic modeling + native-text reading |
| **3. Psychology** | Review/forum/Reddit/Quora text; complaint sites; comment sections; founder/team/accountability checks | Emotional drivers, fears (old-brain), aspirations (limbic), decision criteria, audience OCEAN, Personal Trust demand | Sentiment + emotion classification, motivation/fear/desire mining, WHO-shaped trust-signal extraction |
| **4. JTBD** | Reviews ("we used it to…"), "best X for Y" + "how do I" queries, comparison content, PAA | Functional/emotional/social jobs, hiring/firing criteria | JTBD pattern extraction, query-intent clustering |
| **Brand-job** | Own reviews (transformation language), competitor promises, aspirational category content | The unique before→after the brand enables | Synthesis from VOC + positioning gap |
| **5. Tone** | Own + top-engagement content, audience's own register, competitor tone | Vocabulary, rhythm, formality, sensory density; what *engages* | Voice analysis of high-engagement content + audience mirroring |
| **6. OCEAN** | Brand content + customer adjectives ("friendly", "pro", "adventurous"), competitor personalities | Big-Five profile: current-perceived vs. target | Trait classification of content + review-adjective scoring |
| **7a. Archetype** | Brand narrative + category archetypes + customer story-language | Dominant + supporting archetype | Archetype classification vs. content/VOC |
| **7b. Category codes** | Competitor sites/socials, category imagery, stock-photo conventions, common claims | Visual + verbal conventions to conform/break | Comparative semiotic scan of N competitors |
| **7c. Whitespace** | Competitor positioning lines, review gaps ("nobody does X"), unmet complaints | Open, ownable positioning space | Positioning-map clustering + gap detection |
| **7d. Awareness journey** | Query intent spread, funnel-stage content, "vs/alternative/best" searches | Stage distribution per segment | Intent classification of demand corpus |
| **7e. Demand landscape** | Search volumes, Trends seasonality, social volume/hashtags, OTA demand | Where demand exists vs. must be created; seasonal shape | Demand aggregation across search + social |
| **7f. Channel-presence** | Where the brand/competitors get engagement; platform follower/engagement mix | Which platforms × formats × moments the audience uses | Cross-platform presence + engagement audit |
| **7g. Trust/objection ledger** | Negative reviews, "is X safe/legit", refund/cancellation threads, Q&A, founder/team/reputation checks | Concrete old-brain fears and WHO-shaped Personal Trust objections to neutralize | Negative-sentiment + objection mining plus social-trust signal naming |
| **7h. Values/worldview** | What audience celebrates/criticizes, cause/affinity signals, manifesto-style competitor content | Shared beliefs to build resonance on | Values extraction from high-affect VOC |

---

## 7. 7R × prescription × channel (why the report stops being 80% SEO)

Each 7R element gets **(a) what to do** and **(b) which digital marketing covers it.** SEO is just R1/R7's slice.

This table is the **single canonical owner** of the 7R × prescription × channel mapping for the pack. The report-render projection in [`../report-structure.md`](../report-structure.md) and the execution restatement (Law 2) in [`../r1-r7-execution-method.md`](../r1-r7-execution-method.md) derive from it; on any disagreement, this table is authoritative.

| 7R element | What the brand must DO (prescriptive) | Digital-marketing channel(s) |
|---|---|---|
| **R1 Reach** | Be findable where demand originates, in every locale | SEO, SEA/PPC, paid-social prospecting, local/maps, OTA/marketplace listings |
| **R2 Relevance** | Match message to segment + JTBD; own the whitespace | Landing pages, audience targeting, message-match, dynamic creative |
| **R3 Relatability** | Mirror the audience's life in their own language | Content/blog, organic social storytelling, UGC, short video |
| **R4 Resonance** | Express belief + identity (archetype + OCEAN + values) | Brand identity, manifesto/hero content, influencer/values campaigns, video |
| **R5 Relationship** | Stay present, nurture, personalize | Email/CRM, retargeting, messaging (WhatsApp), community, loyalty |
| **R6 Reliance** | Become the default; build habit + ecosystem | Review systems, retention offers, partnerships, lifecycle automation |
| **R7 Reality** | Be the recognized standard of the category | Digital PR, authority backlinks, thought leadership, category-defining content |

---

## 8. Locked decisions (2026-06-05)

1. **Element 7 additions** — ✅ keep **all 8 (7a–7h)**.
2. **OCEAN scope** — ✅ model **brand + audience**; the match/mismatch between them is a first-class signal for tone and message — scored per [`../ocean/ocean.md`](../ocean/ocean.md).
3. **Build order** — ✅ **Harvest + VOC engine first** (the fuel motor; models are empty without it).

Still open at the time of the source lock (non-blocking for the engine, needed before the report): scrape posture/ethics, report length target, channel catalogue locked to Tamdoma packages.

---

## 9. Corpus evidence schema

The substrate is built from a harvested corpus of provenance-bearing documents. Only the data shapes are canon here; the harvest runtime that produces them is out of scope (see Provenance).

**Raw document shape** — every harvested document is normalized to:

`RawDoc { url, source, lang, fetchedAt, text, meta, confidence }`

**Per-document enrichment** — after distillation, each document additionally carries `method` (how it was retrieved) plus the distillation tags `theme`, `valence`, `brain-layer`, `which-input-it-feeds`, and `confidence`. `brain-layer` admits `social` by reference to the `social brain / Personal Trust / WHO` owner in [`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md).

Together these are the single fuel store every downstream input reads: per document — `source`, `url`, `lang`, `fetchedAt`, `method`, raw `text`, and the distillation tags.

*Excluded as machinery (named for provenance only — none of this is part of this canon, and nothing here instructs the framework to build, wire, run, or register any of it):* the source's §9 build plan also specified a harvest TypeScript runtime, capability-gated source connectors, a normalize step, an orchestrator, a corpus-store path, a capability-registry extension, and the component-#1 ship-list. Those are deliberately left behind; only the two field-lists above are knowledge.

---

## 10. Research posture — PREMIUM, military/corporate-grade (locked 2026-06-05)

This factory is a **premium deep-research product**, not a fast automated report. Posture: **comprehensiveness over speed — "let it take as long as it takes."** Time is not the constraint; coverage is. PhD-grade, not student-grade.

### 10.1 Saturation, not sampling — operational definition
The harvest does not stop at a token sample. It runs to **signal saturation**: keep harvesting a source class until new documents stop adding new themes/quotes/objections (diminishing-returns threshold), then move on. Concretely, default depth targets per brand (floors, not caps — go further if signal is still flowing):

| Source class | Depth floor (go deeper if signal continues) |
|---|---|
| Own reviews (all platforms) | **ALL** retrievable, every locale — not a page |
| Competitor set | **8–15** competitors (direct + adjacent + aggregator), not 2–3 |
| Competitor reviews | top + critical reviews for each competitor |
| Social (IG/FB/TikTok/YouTube) | brand + competitor public posts **and comments**, by hashtag + geotag |
| Reddit / forums / Quora | every relevant thread for the category + locale |
| SERP / PAA / autocomplete | full expansion per seed × locale (recursive PAA) |
| News / press / blogs | full category + brand mention sweep |
| Locales | **every** target locale gets its own full pass (no auto-translate) |

### 10.2 Saturation loop (conditional, per source class)
```
for each source class:
   harvest batch → distill new signal → measure novelty (new themes / total)
   if novelty > threshold (e.g. >10%):  harvest deeper (next batch)
   else:                                 mark saturated, move on
record per class: docs harvested, saturation reached y/n, coverage notes
```
The corpus index records, per source class, whether saturation was reached — so the report can **prove** the depth of the research (a trust signal in itself).

### 10.3 Consequence for posture
Thoroughness beats shortcuts: the research is built for depth and iteration, in both the harvest and the produced content. (The source's engine-build specifics for this consequence are runtime machinery and are excluded here.)
