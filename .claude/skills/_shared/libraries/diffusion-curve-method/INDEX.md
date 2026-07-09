---
version: "1.0.0"
type: method-pack
title: Diffusion Curve Method — Index
description: The measured adoption-curve placement method — prediction law, mapping law, supply signal, geo emulation, tribe codebook, and calibration reference — behind the r0-diffusion-curve phase.
tags: [diffusion, chasm, adoption-curve, method, provenance]
timestamp: 2026-07-09
---

# Diffusion Curve Method — Index

The measured adoption-curve placement method: per client-declared market, two curve placements — the client's delivery MECHANISM and the client's OFFER, two different chasms — as volume-weighted semantic tribe-mix BANDS, corroborated by demand-gap coverage and supply saturation, calibrated before any client dot is trusted. Executed by the `journey-strategy-audit` phase `r0-diffusion-curve` through `test-audit-journey-strategy` scope `diffusion-curve`; the deterministic scorer lives in that skill's `scripts/score-diffusion-curve.ts`.

## Contents

- `prediction-law.md` — the "keywords people WOULD type at maturity" baseline: analog-category taxonomy transfer plus LLM-generated JTBD ideal queries, every predicted keyword labeled with its generating source.
- `mapping-law.md` — how data becomes the dot: codebook classification, volume-weighted center of mass, band from spread, corroboration composition, disagreement-widens-band.
- `supply-signal.md` — market saturation: distinct ranking domains plus ads-libraries-first advertiser density, normalized against the calibration reference anchors.
- `geo-emulation.md` — per-market observation dressing: `gl`/`hl` (+`uule`) parameters plus CDP locale/timezone/geolocation overrides, with the real-IP bias stated.
- `tribe-codebook.md` — the adopter-segment fingerprints (versioned), the ambiguous head-term rule, and the per-language adaptation and contribution-back rule.
- `calibration-reference/` — the shipped reference set (2–3 categories with known curve positions), the tracked calibration snapshot, its ledger, and the refresh rule with the mandatory promotion step; seed snapshots are not eligible for the modeled label.

## Provenance label — `modeled (semantic-mix)` (owning definition)

This pack owns the provenance label `modeled (semantic-mix)`. It sits between `measured` and `directional` in the report honesty vocabulary:

- `measured` — the figure is a direct instrument reading (e.g. Ahrefs volume rows).
- `modeled (semantic-mix)` — the placement is computed by the deterministic scorer from measured query volumes classified through the calibrated tribe codebook. It is honest exactly when all three of the acceptance bar hold: **reproducibility** (same recorded corpus + codebook version → same band, proven by the scorer), **calibration pass** (rank-order correctness against a promoted tracked calibration snapshot), and **operator sign-off** at the `r0-diffusion-curve` ◆ gate against the verification bundle.
- `directional` — analyst judgment; today's report §10 posture.

**Demote rule.** If any leg of the acceptance bar is missing — calibration cannot run, calibration fails, the tracked snapshot is absent, or the tracked snapshot is still `seed` instead of `promoted` — the placement auto-demotes to `analyst/directional` and downstream consumers fall back to the substrate's directional `diffusion_category_stage`/`diffusion_offer_stage` fields. A hard budget-ceiling breach is stricter than demotion: the scorer refuses to score (`BUDGET_CEILING_EXCEEDED`), so no bundle and no label ship at all. The demotion stamp is emitted only by the deterministic scorer (typed output states `calibrated-pass` / `calibrated-fail` / `demoted`), never by producer prose. Demotion is not a dead end: it is a fallback to the substrate posture, which still renders.

Report and part surfaces (`report-structure.md` §10/§12, `audience-concept-substrate.md` §D, `report-build-method.md`) reference this definition; they do not redefine it.

## The deterministic boundary (binding execution contract)

The reproducibility bar "same corpus + codebook → same band" is satisfied by an explicit boundary:

- LLM-native steps — predicted-query generation (prediction law) and tribe classification of measured queries (mapping law + codebook) — write their outputs as **recorded artifacts**: the labeled predicted-query set and the classified measured-corpus rows.
- Everything downstream of those artifacts runs in the deterministic scorer (`test-audit-journey-strategy/scripts/score-diffusion-curve.ts`): volume weighting, center of mass, band from spread, coverage ratio, saturation normalization, corroboration composition with band-widening, calibration rank-order verdict, demotion stamping, reproducibility hash, bundle emission.
- "Corpus" in the reproducibility clause means the recorded classified-corpus artifact. The verification bundle carries it, so re-scoring replays bit-identically while the LLM steps remain honestly upstream of the hash.

## Stated biases and blind spots

- **Vocal-left bias.** Search data only sees searchers; the silent later majority is under-observed. Every placement carries this bias in-method; the band, not the dot, is the honest unit.
- **Real-IP bias.** Geo emulation dresses the query context (`gl`/`hl`/`uule` + CDP locale), not the observer's network location; see `geo-emulation.md`.
- **AI-assistant demand (named blind spot, out of scope v1).** ChatGPT/Gemini/AI-Overview demand is not measured. Extension hook: AI Overview presence per SERP is the first cheap proxy — capture it from the SERP observations already made when the extension lands; no contract change required.

## First consumer — tamdoma "curve phase + deltas" re-run

The first consumer of this capability is the tamdoma self-audit re-run, scoped to the curve phase plus its deltas: run `r0-diffusion-curve` on the existing verified substrate and keyword corpus, then re-issue only the parts the dots change — the reach/relevance/reality strategy rows and report §10/§12. The existing four approved commitment gates stand; the consumer website line stays operator-held until this re-run completes.
