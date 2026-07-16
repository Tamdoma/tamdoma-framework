# Seeded Issue

## User Intent Snapshot

The operator approved the first live calibration refresh with promotion for the diffusion-curve method pack during the tamdoma curve re-run (markets hr, us): pull the reference categories live, re-classify with the current codebook, verify the reference rank order, then PROMOTE the result into `calibration-snapshot.json` with ledger rows. The operator expected the refresh to end the seed-snapshot era so modeled placements stop auto-demoting.

## Observed Symptom

The refresh ran to completion but promotion had to be withheld: the mandatory rank-order verification (`smart rings < video doorbells < cloud accounting` by `centerOfMass`) failed in BOTH market slices. US: video doorbells scored 0.623, above cloud accounting at 0.571 (pair inverted). HR: fully scrambled with separations ≤0.012. Snapshot remains `seed`/v1.0.0, ledger untouched, and every scorer bundle in the first consumer run is stamped `demoted` / `analyst/directional`. Evidence staged under the run: `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/calibration-refresh/` (incl. `rank-check.json`).

## Expected Behavior

A live refresh executed exactly per `calibration-reference/reference-set.md` on healthy reference categories should pass rank-order verification and be promotable. The reference set exists precisely so a refresh has a stable yardstick.

## Violated Intent

The reference-set v1.0.0 known positions no longer describe reality. Measured during the refresh: `oura ring` at 1,520,000/mo US navigational volume versus 27,100/mo authored into the seed — smart rings have plausibly crossed the chasm since authoring; the HR slice additionally carries a Samsung default-brand entry that compresses separations toward zero. The verification failure is therefore a true positive about the reference set, not about the refresh procedure — but it makes promotion unreachable by any consumer, forever, until the reference set itself is revised.

## Why This Is Systemic

- The reference set ships in the framework's shared method pack (`_shared/libraries/diffusion-curve-method/`), so every consumer repo inherits the same unpromotable state.
- The demote rule then forces `analyst/directional` on all modeled placements in every run, permanently, defeating the method pack's core promise of measured placement.
- Reference categories are real markets that drift; the pack has no revision cadence or staleness check for its own yardstick.

## Broken Systemic Contract

`reference-set.md` treats its known positions as stable ground truth with no versioned revision procedure. The refresh rule can detect staleness (rank check fails) but has no sanctioned path from "reference set stale" to "reference set revised" — the only downstream action defined is withholding promotion.

## Scope Of The Problem

- `calibration-reference/reference-set.md`: known positions need re-authoring against current market reality (smart rings post-chasm; HR slice brand-default handling), plus a defined revision/staleness procedure.
- After revision: promotion can be re-attempted per market slice; the tamdoma run's staged refresh pulls are reusable, only re-classification + rank check + promote need to re-run.
- First consumer affected: tamdoma journey-strategy curve re-run (2026-07-16), closed honestly under the demote fallback; its report/parts cite the demotion and can be upgraded by a later promoted re-score.
