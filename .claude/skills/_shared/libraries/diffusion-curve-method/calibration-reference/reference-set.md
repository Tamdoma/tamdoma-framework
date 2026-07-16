---
version: "2.0.0"
type: reference-set
title: Diffusion Curve — Calibration Reference Set
description: The shipped reference categories, rank-order calibration check, refresh rule, and failure-triggered versioned revision procedure.
tags: [diffusion, calibration, reference-set]
timestamp: 2026-07-16
---

# Calibration Reference Set

The codebook is calibrated against framework-shipped categories with known relative curve positions before any client dot is trusted. Calibration is served from the tracked snapshot beside this file, never from implicit live pulls. Version 2 replaces the full v1 roster because the old anchors inverted between the US and Croatia when recomputed from current evidence.

## Reference categories (v2.0.0)

| rank | category | known position | rationale |
|---|---|---|---|
| 1 | cold-plunge tubs | emerging (~0.27, pre-chasm) | Current search demand is still led by mechanism, benefits, protocols, and do-it-yourself intent. A 2025 systematic review found growing popularity but a small and heterogeneous evidence base, consistent with an emerging rather than default practice. |
| 2 | robot vacuums | mainstream (~0.58, crossed) | Proof, best-of, feature, and purchase-comparison intent coexists with established category-specific brands. IDC reported 32.72 million cleaning robots shipped in 2025, up 20.1%, with smart vacuums about three quarters of the market. |
| 3 | game consoles | default mature (~0.78, long crossed) | Demand is dominated by bare console families, models, games, accessories, and support/purchase navigation. Nintendo reported 155.92 million lifetime Switch units and 19.86 million Switch 2 units through 2026-03-31, evidence of a mature default category rather than a new mechanism. |

Research sources: [2025 cold-water immersion systematic review](https://pubmed.ncbi.nlm.nih.gov/39879231/), [IDC 2025 home-cleaning robot market](https://www.idc.com/resource-center/blog/global-home-cleaning-robot-market-2025/), and [Nintendo hardware/software sales](https://www.nintendo.co.jp/ir/en/finance/hard_soft/index.html?level=1).

## Selection criteria and record

A roster qualifies only when all three categories are relevant in both target markets, use one shared rank order, represent materially different adoption stages, and produce at least a 0.10 adjacent-dot margin from the final authored seed rows in both markets. Brand rows must pass the codebook's category-relevance rule. The roster is a calibration ladder, not a claim that the authored seed is measured promotion evidence.

The 2026-07-16 screen used current Ahrefs matching-term volumes in `us` and `hr`, current market/industry research, and Croatian search-intent observations. The accepted trio used six 100-row pulls at 3,200 units each (19,200 units). Earlier API-shape diagnostics and rejected-candidate screens consumed another 25,760 units; total issue evidence cost was 44,960 units. Those pulls selected the roster but were not promoted into the snapshot.

| candidate | disposition | compact evidence record |
|---|---|---|
| cold-plunge tubs | accepted, rank 1 | US demand mixes benefit/mechanism queries with a developing product market; Croatian results remain chiefly benefits, recovery, and how-to explanations. Current clinical synthesis describes a popular but evidence-limited practice. |
| robot vacuums | accepted, rank 2 | Both markets show large best/review/feature clusters plus category-specific iRobot, Shark, Xiaomi, Roborock, and Dreame navigation. Current shipment research confirms broad household adoption. |
| game consoles | accepted, rank 3 | Both markets are dominated by PlayStation, Xbox, Nintendo, model, game, accessory, and retailer navigation. Current first-party unit totals confirm default-category maturity. |
| smart glasses | rejected | [Omdia reported 8.7 million 2025 shipments](https://omdia.tech.informa.com/pr/2026/mar/global-ai-glasses-shipments-reach-8point7-million-units-with-mainland-china-emerging-as-the-fastest-growing-market), but the observed query mix did not preserve a distinct middle position between cold plunge and robot vacuums in both markets. |
| wellness CGMs | rejected | Medical/product ambiguity weakened category relevance and produced no cleaner shared-market anchor than cold-plunge tubs. |
| video doorbells / cloud accounting | replaced | Reclassification of the retained v1 anchors produced opposite US/HR order and only a 0.0045 Croatian gap, so no candidate could repair the roster while retaining them. |

## Calibration check — rank-order correctness

- Score each reference category's recorded corpus for the requested market with the candidate codebook version through the deterministic scorer.
- The check passes when the dots reproduce `cold-plunge-tubs < robot-vacuums < game-consoles`.
- Rank order is the runtime pass criterion. The 0.10 adjacent-dot margin is an authoring gate for a new snapshot version, not a new scorer branch.
- Exact positions are rationale, not runtime pass criteria. A misordered pair fails calibration and every client dot auto-demotes under the method-pack demote rule.

## Tracked snapshot and ledger

- `calibration-snapshot.json` is the calibration-authoritative dataset: per category and market, it records classified corpus rows, volumes, and supply anchors. An absent snapshot or a `seed` snapshot is not eligible for the modeled label and demotes to `analyst/directional`.
- `ledger.md` records one row per changed market slice under each snapshot version: market, language, source, date, and cost.

## Refresh rule

- **Staleness.** A snapshot market slice older than 12 months is stale. The verdict still computes, but the bundle carries a staleness warning for the operator to weigh at the gate.
- **Mandatory promotion step.** Refresh every reference category for one market slice together: pull live query volumes and supply observations, reclassify with the current codebook, verify rank order, then promote that complete slice into `calibration-snapshot.json` and add its ledger row atomically. Promotion is not optional; unpromoted staging evaporates and causes later runs to repay the pulls.
- A codebook version bump always reruns the check against the current snapshot; new pulls are required only when the evidence itself is being refreshed.

## Failure-triggered versioned revision procedure

1. Diagnose a failed calibration before changing the roster: confirm extraction shape and quota accounting, re-run classification with the current codebook, apply category relevance, and distinguish stale evidence from a genuinely invalid ladder.
2. Obtain operator authorization for a roster revision. A failed check alone does not silently rewrite framework truth.
3. Gate every candidate with **selection evidence** in every shipped market: current bounded keyword volumes, observed language and category-relevance SERPs, and current primary or research evidence about adoption. Revalidate the full roster; do not preserve an anchor merely because it appeared in the prior version.
4. Require one shared order and at least 0.10 between adjacent authored dots in every shipped market. If no shared roster qualifies, stop and ask the operator whether to authorize a schema change for per-market rosters.
5. Keep evidence tiers explicit: **selection evidence** chooses the roster; **authored exemplar data** can ship only as a `seed` and costs 0 in the snapshot ledger; **promotion evidence** is the complete recorded live corpus and supply observations that may change the snapshot to `promoted`.
6. Bump the reference-set and snapshot major version when category identity or rank changes; bump the codebook minor version for compatible fingerprint/classification rules. A new or revised authored snapshot is `seed` by definition, even if the prior version was promoted.
7. Update all categories and all required market slices, the snapshot version/status/codebook version, one ledger row per changed market slice, fixtures, and this contract atomically. Snapshot row edits after review require another snapshot version bump.
8. The consumer follow-up stages complete promotion evidence, reruns both-market order checks, replaces the authored rows, records actual per-slice cost, changes `seed` to `promoted`, and only then re-attempts modeled placement.
