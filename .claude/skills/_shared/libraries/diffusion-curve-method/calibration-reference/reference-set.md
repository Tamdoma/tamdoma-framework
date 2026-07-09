---
version: "1.0.0"
type: reference-set
title: Diffusion Curve — Calibration Reference Set
description: The shipped reference categories with known curve positions, the rank-order calibration check, and the refresh rule with its mandatory promotion step.
tags: [diffusion, calibration, reference-set]
timestamp: 2026-07-09
---

# Calibration Reference Set

The codebook is calibrated against these framework-shipped categories with known curve positions before any client dot is trusted. Calibration is served from the tracked snapshot beside this file — never from implicit live pulls.

## Reference categories (v1.0.0)

| category | known position | rationale |
|---|---|---|
| smart rings | early adopter (~0.30, pre-chasm) | Category demand is dominated by replacement comparisons against wrist wearables and first-mover health claims; no default brand owns navigational demand; mainstream proof/price demand is thin relative to enthusiast demand. |
| video doorbells | early majority (~0.55, crossed) | Best-of/review/pricing demand dominates; multiple established vendors compete on proof and integration; the chasm is behind it (pragmatist buying is the norm) but bare-brand default demand has not yet swallowed the category. |
| cloud accounting software | late majority (~0.80, long crossed) | Demand is overwhelmingly navigational brand queries and support/how-to on dominant defaults; the category is the boring standard; mechanism and replacement demand is residual. |

## Calibration check — rank-order correctness

The check is DIRECTIONAL, not absolute — trustworthy at n=3 where absolute calibration is not:

- Score each reference category's recorded corpus with the candidate codebook version through the deterministic scorer.
- The check passes when the scored dots reproduce the known order: smart rings < video doorbells < cloud accounting software.
- Exact positions are rationale, not pass criteria; a codebook that misorders any pair fails calibration and every client dot it would classify auto-demotes (`../INDEX.md` demote rule).

## Tracked snapshot and ledger

- `calibration-snapshot.json` — the calibration-authoritative dataset: per category and market, the recorded classified corpus rows, volumes, and supply anchors the scorer calibrates and normalizes against. The scorer reads this tracked file; an absent snapshot or a `seed` snapshot is not eligible for the modeled label and demotes to `analyst/directional`.
- `ledger.md` — one row per snapshot content change: version, market, language, source, date, cost.

## Refresh rule

- **Staleness.** A snapshot market slice older than 12 months is stale: the calibration verdict still computes, but the bundle carries the staleness warning for the operator to weigh at the gate.
- **Mandatory promotion step.** Refreshing a market slice means: pull the reference categories' live query volumes and supply observations for that market (staged under the run's `.spec/` path), re-classify with the current codebook, verify rank-order correctness, then PROMOTE the refreshed slice into `calibration-snapshot.json` by setting `snapshot_status: promoted` with a ledger row in the same change. Promotion is not optional: an unpromoted refresh evaporates on the next checkout and every later run re-pays the pulls, which the budget law forbids — calibration pulls are paid once and reused across clients. `.spec/` holds only pre-promotion staging and per-run client pulls.
- A codebook version bump always re-runs the check against the current snapshot (no new pulls required).
