---
type: methodology
title: VOC Mining
description: Turn the harvest corpus into the market voice, a voice-of-customer lexicon in the audience's own words, and the five gap kinds the brand can own.
tags: [r0, voc, lexicon, gaps, market-voice, methodology]
timestamp: 2026-06-18
---

# VOC Mining

Turn the harvest corpus into the **market voice**, a structured **voice-of-customer lexicon** in the audience's own words, and the **gaps** the brand can own. This is the resonance fuel R2 Relevance leads with.

## Market voice

Distill how the category itself talks: its dominant frames, conventions, clichés, and — critically — the conventions worth breaking. Cite competitor / source provenance for each observation. The market voice is the backdrop the brand either conforms to or deliberately departs from.

## Where to mine (source selection heuristics)

Different sources reveal different layers of the customer's voice; choose the source for the signal you need:

| Source | What it reveals |
|---|---|
| Reviews (Google, Trustpilot, app stores, marketplace) | pains, delights, exact phrasing, objections |
| Forums / Reddit / niche communities | unfiltered questions, jargon, workarounds |
| SERP People-Also-Ask + autocomplete | demand-side phrasing of problems |
| **Competitor reviews (especially 3★)** | **unmet needs and switching triggers** |
| Support / sales notes (if in the brief) | real objections and decision criteria |
| Social comments | emotional register, in-group language, account/person trust signals |

## What to extract

- **Pains** — the problems in the customer's own words.
- **Desired outcomes** — the "better state" they describe; where the phrasing allows, capture it as a directional outcome statement (minimize / increase + what + in which circumstance), not a vague benefit (Ulwick, *Jobs to Be Done*, 2016).
- **Objections / hesitations** — why they don't buy or switch.
- **Social-trust vocabulary** — WHO-shaped phrasing such as who works on the account, founder or analyst checking, account-layer complaints, faceless-vendor fear, and reputation-check language.
- **Trigger moments** — what makes them start looking: the struggling moment plus the push / pull forces that start a switch, not just the calendar event (Moesta, *Demand-Side Sales 101*, 2020).
- **Vocabulary** — the exact nouns / verbs they use, not the brand's jargon.
- **Emotional register** — frustration, aspiration, fear, pride.

## Lexicon structure

Capture real language with a source tag and a one-word theme; build a vocabulary map; rank themes:

```markdown
# VOC Lexicon — <client>
## Pains
- "exact quote" — [source, date] → theme: <one-word theme>
## Desired Outcomes
- "exact quote" — [source]
## Objections
- "exact quote" — [source]
## Triggers
- ...
## Vocabulary Map
| customer term | brand / industry term | use in copy? |
|---|---|---|
| "leaky boat smell" | "bilge odor" | use customer term |
## Themes (ranked)
1. <theme> — frequency / intensity — representative quote
```

**Rank themes by frequency × intensity, not frequency alone** — a rarely-stated but intensely-felt pain can outrank a common shallow one; this is the importance-versus-satisfaction logic of opportunity scoring, where the underserved outcome wins (Ulwick, *Jobs to Be Done*, 2016). This ranking drives the R2 message map.

## Gaps taxonomy

Identify, as five distinct gap kinds the brand can own:

- **Content gaps** — topics the audience needs that no one covers well.
- **Unanswered questions** — recurring questions the category leaves open.
- **Message gaps** — promises the audience wants to hear that no rival makes.
- **Trust gaps** — the credibility / risk doubts left unaddressed.
- **White space** — the ownable positioning nobody occupies.

## Research file format

`write-research-voc` saves sourced customer quotes to `<business_data_path>/voc/research.md`. This section is the one definition of that file. Its YAML frontmatter is the record:

```yaml
scope:
  offer: <string>
  audience: <string>
  market: <string>            # place or "national" / "online"
  sources: [<source type>, ...]
built: <YYYY-MM-DD>
route: default
sources_tried:
  - { source: <source type or site>, url: <https url>, result: found|none|blocked, reason: <string> }
entries:
  - quote: <verbatim text>
    source_url: <https url>
    context: <who said it, where, about what>
    retrieved: <YYYY-MM-DD>
    source_tag: client|competitor|market
    bucket: pains|desired_outcomes|tried_before|triggers|objections
```

- `scope` records the offer, audience and market the quotes were gathered for. A later run compares it with the business folder to decide reuse or refresh.
- Every entry is a verbatim quote from its `source_url`. `source_tag` says whose customers spoke: the client's, a competitor's, or the wider market's. A competitor or market quote never stands for the client's own outcomes.
- Empty `entries` is valid only when `sources_tried` lists every source tried, each with a reason.
- A body below the frontmatter may group the entries for reading.
- `bun .claude/skills/write-research-voc/scripts/check-voc-research.ts <path>` checks the file and prints `usable` or `empty`.

## Discipline

Quote real language with a source tag; never paraphrase into marketing-speak. When direct sources are thin, label inferred phrasing as a hypothesis — never as a real quote.
