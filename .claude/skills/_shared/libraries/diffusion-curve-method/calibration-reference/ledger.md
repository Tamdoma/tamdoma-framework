---
version: "1.0.0"
type: ledger
title: Diffusion Curve — Calibration Snapshot Ledger
description: One row per calibration-snapshot content change — version, market, language, source, date, cost.
tags: [diffusion, calibration, ledger]
timestamp: 2026-07-09
---

# Calibration Snapshot Ledger

| snapshot version | market | language | source | date | cost (Ahrefs units) |
|---|---|---|---|---|---|
| 1.0.0 | us | en | authored-seed (method-authored exemplar corpus and anchors; no live pulls yet — `snapshot_status: seed`) | 2026-07-09 | 0 |

The first live refresh of a market slice replaces its authored-seed rows with promoted live pulls, sets `snapshot_status: promoted`, and records the actual pull cost here (refresh rule: `reference-set.md`).
