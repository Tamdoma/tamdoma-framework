---
version: "2.0.0"
type: ledger
title: Diffusion Curve — Calibration Snapshot Ledger
description: One row per changed calibration-snapshot market slice under each version — market, language, source, date, and cost.
tags: [diffusion, calibration, ledger]
timestamp: 2026-07-16
---

# Calibration Snapshot Ledger

| snapshot version | market | language | source | date | cost (Ahrefs units) |
|---|---|---|---|---|---|
| 1.0.0 | us | en | authored-seed (method-authored exemplar corpus and anchors; no live pulls) | 2026-07-09 | 0 |
| 2.0.0 | us | en | authored-seed (v2 exemplar corpus and supply anchors; roster informed by separate selection evidence, not copied live rows) | 2026-07-16 | 0 |
| 2.0.0 | hr | hr | authored-seed (v2 exemplar corpus and supply anchors; roster informed by separate selection evidence, not copied live rows) | 2026-07-16 | 0 |

A refresh replaces every category in one market slice together, changes the snapshot to `promoted` only after the order check passes, and records that slice's actual pull cost in a new version row. Selection-screen and diagnostic costs belong in `reference-set.md`, not in this snapshot-content ledger.
