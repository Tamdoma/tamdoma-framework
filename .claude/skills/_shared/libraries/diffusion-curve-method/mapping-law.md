---
version: "1.0.0"
type: method
title: Diffusion Curve — Mapping Law
description: How measured data becomes the dot — tribe-mix classification, volume-weighted center of mass, band from spread, and corroboration composition where disagreement widens the band.
tags: [diffusion, mapping, tribe-mix, band]
timestamp: 2026-07-09
---

# Mapping Law

Semantic tribe-mix is the PRIMARY placement engine. It is an extension of the Schwartz awareness-stage read the substrate method already performs (`../audience-concept-substrate/audience-concept-substrate.md` element 7d), specialized to adopter segments.

## Step 1 — classify the measured corpus

Classify every measured query in the market corpus by adopter-segment fingerprint using `tribe-codebook.md`: innovator (mechanism words), early adopter (replacement words), pragmatist (proof/price/comparison words), late majority (default/brand words). Classification is an LLM-native step; its output — the classified measured-corpus rows, each carrying `keyword`, `volume`, `tribe`, and `classification_basis` — is a recorded deterministic-boundary artifact (see `INDEX.md`). Ambiguous head terms follow the codebook's classification rule: SERP-level classify or exclude, never guess.

## Step 2 — center of mass and band (deterministic, scorer-owned)

Each tribe carries a fixed curve-position anchor on the [0, 1] adoption axis — this table is the single owner of the anchors; the scorer implements them:

| tribe | anchor |
|---|---|
| innovator | 0.10 |
| early-adopter | 0.30 |
| pragmatist | 0.55 |
| late-majority | 0.80 |

The volume-weighted mean of the classified corpus's anchors is the **dot**; the volume-weighted standard deviation of anchors around it is the **spread**. The rendered placement is always the BAND `[dot − spread, dot + spread]` (clamped to [0, 1]) — never a false-precision point.

## Step 3 — corroboration composition (deterministic, scorer-owned)

Two corroborating signals each imply their own placement:

- **Demand-gap coverage ratio** — actual measured volume on predicted queries ÷ predicted-at-maturity expectation (prediction law). Low coverage implies early; the scorer maps the ratio linearly onto the adoption axis.
- **Supply-saturation index** — per `supply-signal.md`, normalized against the calibration reference anchors.

Composition rule: signal disagreement WIDENS the band and never picks a winner. The band grows on each side by the distance between the tribe-mix dot and each disagreeing corroborating placement. An absent corroborating signal (e.g. an ads-library outage) widens the band by the scorer's fixed absent-signal margin and does not demote the dot.

## Step 4 — two curves, one synthesis

The law runs twice per market — once for the MECHANISM corpus slice, once for the OFFER corpus slice — because they are two different chasms. Each curve gets its own chasm-crossing strategy; a synthesis derives ONE unified marketing approach per market; a cross-market sequencing layer sits above the per-market syntheses. The strategies and syntheses are producer-authored prose in the audit part; the placements they rest on are scorer-stamped.

## Honesty rails

- No dot ships uncalibrated: the codebook must pass the rank-order calibration check (`calibration-reference/reference-set.md`) before any client placement is trusted; failure or absence auto-demotes per the `INDEX.md` demote rule.
- The vocal-left bias (search data only sees searchers) is stated with every placement.
