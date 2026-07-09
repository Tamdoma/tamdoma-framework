---
version: "1.0.0"
type: method
title: Diffusion Curve — Supply Signal
description: The market-saturation corroborating signal — distinct ranking domains plus ads-libraries-first advertiser density, normalized against the calibration reference anchors.
tags: [diffusion, supply, saturation, advertiser-density]
timestamp: 2026-07-09
---

# Supply Signal

How many suppliers already serve the market indicates saturation, which corroborates (never overrides) the tribe-mix placement. Two components:

## Distinct ranking domains

Count distinct domains ranking across the market's commercial query set, from the shared Ahrefs client's SERP-overview surface (`../ahrefs-client/index.ts` — `serpOverview`). Pulls run under the phase's budget rails: mandatory `limitsAndUsage()` preflight, hard per-run ceiling 50,000 units, target ≤20,000, projected-vs-actual recorded in the run log.

## Advertiser density (ads-libraries-first)

Advertiser counts per commercial query cluster are sourced ads-libraries-FIRST via browser-core:

- **v1 provider: Google Ads Transparency Center** — the single ads-library provider in v1. Meta Ad Library attaches later without contract change (the signal shape — advertiser count per query cluster per market — is provider-agnostic).
- SERP ad-slot observation is the fallback only where the library cannot answer per-query, at a low-rate posture (respect rate limits; sample, don't sweep).
- Every browser observation is geo-emulated per `geo-emulation.md`.

Ads-library surfaces are hostile to automation and will drift; advertiser density is therefore a corroborating signal that can be **absent**. An absent signal widens the band by the scorer's fixed absent-signal margin and never demotes the dot — an ads-library outage cannot stall a run.

## Calibrated normalization

Raw counts mean nothing across markets of different sizes. Saturation is read RELATIVE to the calibration reference anchors: the reference categories' recorded distinct-domain counts and advertiser densities per market (`calibration-reference/`) define what "saturated" and "sparse" look like in that market, and the client's counts are placed between those anchors. Normalization is calibrated, not a formula denominator.

The recorded supply observations (domain counts, advertiser counts, provider, observation dates) are scorer inputs carried in the verification bundle.
