---
name: digital-pr-angles
model: claude-opus-4-8
effort: low
version: 1.0.0
description: |
  Research-backed reference library for data-led digital PR angle work: what
  journalists respond to (triggers), an angle extraction algorithm, reusable
  angle formulas, an angle scoring matrix with a pass gate, kill rules, a
  source hierarchy, red flags, and an evidence ledger of real agency campaigns.
  This is the provenance source the reconciled `data-led-pr-campaign` prompt
  phases are built from. Reference only — not runtime-injected.
allowed-tools:
  - Read
---

# Digital PR Angles — Reference Library

This library is the **research source of record** for the `data-led-pr-campaign`
angle methodology. Its content is reconciled *into* the campaign's prompt
surfaces (library precedence on conflict); the library itself is read for
provenance and re-derivation, not loaded at runtime.

## What this is (and is not)

- It **is** the canonical, research-grounded home for the operator's digital-PR
  angle material: triggers, formulas, scoring, kill rules, source hierarchy,
  red flags, and the agency-campaign proof ledger.
- It **is not** a runtime-injected library. It is **not** `force_load`ed onto any
  skill. (`browser-core` — the only browser lane — lives outside the skill
  registry, so `library-injection` cannot reach it; and the methodology belongs
  in the prompt ChatGPT receives, not in a worker fork.)
- It **is not** a PR-domain authoring skill. The merged `03p-pr-skill-contracts`
  zero-writers contract stands: the framework authors no campaign copy.

## Contents

| File | What it holds |
|---|---|
| `digital-pr-angle-library.md` | Journalist triggers JT01–JT09; extraction algorithm Steps A–E; reusable formulas F01–F25; angle scoring matrix; present-to-operator rules; kill rules; proof patterns; worked example; source IDs. |
| `digital-pr-proof-ledger.md` | Journalist/publisher preference evidence; agency case studies (Digitaloft, NeoMam, JBH, Rise at Seven); cross-case conclusions; recommended source hierarchy; red flags. |
| `pr-angle-agent-checklist.md` | Minimum viable angle; journalist filters; data-scan order; high-probability formulas; proof-backed triggers; angle output format; scorecard; kill rules; human-unit conversion prompts. |

See `INDEX.md` for the provenance map: which research section backs which
reconciled prompt phase, and which leaf owns that reconciliation.

## How it is consumed

The angle methodology is reconciled directly into the campaign prompt surfaces.
Each phase owner reconciles its own phase against this library, with the library
taking precedence wherever it conflicts with the prior prompt text:

- Merged angle phases (generation, format menu, scoring, selection) → owned by
  issue `pr-angle-library` editing the merged `04s`/`05s` runtime-pack surfaces.
- Open phases → each open leaf reconciles its own phase: `06s` (sourcing ⟵ source
  hierarchy / red flags / human-unit conversion), `07s` (QA ⟵ scoring matrix as a
  deterministic check + kill rules + red flags), `10p` (pitch ⟵ JT01–JT09 +
  journalist filters + pitch output format).
