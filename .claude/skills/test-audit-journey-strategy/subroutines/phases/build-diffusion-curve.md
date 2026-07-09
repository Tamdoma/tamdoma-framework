---
name: "phases/build-diffusion-curve"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the measured adoption-curve placement part — mechanism and offer curve bands per
  client-declared market — plus the machine verification bundle the r0-diffusion-curve
  checkpoint approves.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing the verified substrate.md and keywords.md."
    - key: "markets"
      type: "array"
      description: "Client-declared target markets confirmed at gate dispatch (operator-locked: no fixed market list)."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/diffusion-curve.md"
    description: "Measured adoption-curve placement part for the client audit run."
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/diffusion-curve-bundle.json"
    description: "Machine verification bundle (scorer output) the r0-diffusion-curve checkpoint approves."
outputs:
  - key: "diffusion_curve_path"
    type: "path"
    description: "Written diffusion-curve audit part."
  - key: "diffusion_curve_bundle_path"
    type: "path"
    description: "Written verification bundle JSON."
---

# Subroutine: phases/build-diffusion-curve

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/diffusion-curve-method/INDEX.md` (then the pack docs it lists: `prediction-law.md`, `mapping-law.md`, `supply-signal.md`, `geo-emulation.md`, `tribe-codebook.md`, `calibration-reference/reference-set.md`)
- `../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` (§D — the `diffusion_*` field contract this part extends)

## Procedure

1. Validate `client_slug`, `run_path`, `markets` (non-empty; client-declared at intake, confirmed at gate dispatch), and upstream `substrate.md` and `keywords.md`.
2. Read the method libraries above. Confirm the tribe codebook ships a language adaptation for each market's language; a missing language means building the adaptation first per `tribe-codebook.md` (contributed back), never classifying with a foreign-language fingerprint.
3. **Budget preflight (BLOCKING).** Run `limitsAndUsage()` through the shared Ahrefs client and project the run's units before the first pull. HALT with `AHREFS_QUOTA_BELOW_PROJECTED_NEED` when remaining units are below the projection. Ceilings: hard 50,000 units per run, target ≤20,000. Record projected-vs-actual rows in the run log as pulls land. Calibration data is NEVER pulled live here — it is served from the tracked snapshot (`calibration-reference/calibration-snapshot.json`); an absent snapshot or a `seed` snapshot is a calibration fail and the scorer demotes.
4. Per market, per curve (MECHANISM, then OFFER — two different chasms):
   - **Predict** the at-maturity query set per `prediction-law.md` (analog transfer + LLM JTBD), recording every keyword with its generating-source label.
   - **Classify** the measured keyword corpus per `tribe-codebook.md`, recording each row's tribe and `classification_basis` (ambiguous head terms: SERP-level classify or exclude).
   - **Observe supply** per `supply-signal.md`: distinct ranking domains via the shared client's `serpOverview`, advertiser density ads-libraries-first (Google Ads Transparency Center) via browser-core with the geo dressing per `geo-emulation.md` (`gl`/`hl`/`uule` + `set_locale`/`set_timezone`/`set_geolocation`). An unavailable ads library records a null density — the scorer widens, never stalls.
   - Write the recorded artifacts (predicted set, classified corpus, supply observations, budget ledger) as the scorer input JSON under `run_path` — these are the deterministic-boundary artifacts.
5. **Score.** Run `scripts/score-diffusion-curve.ts --input <recorded-artifacts> --output <run_path>/diffusion-curve-bundle.json`. The scorer stamps the calibration verdict, band composition, budget check, typed outcome (`calibrated-pass` / `calibrated-fail` / `demoted`), and reproducibility hash. The subroutine never writes or edits the demotion state — the scorer is its only writer.
6. Build `diffusion-curve.md` under `run_path` (run-spine part shape) from the bundle: per market, both curve bands with the bundle's provenance label (`modeled (semantic-mix)` or the demoted `analyst/directional` with its stamped reason), per-curve chasm-crossing strategy, one unified marketing approach per market, and the cross-market sequencing layer; the mechanism-curve `diffusion_*` field extension per `audience-concept-substrate.md` §D; the vocal-left and real-IP bias statements; the AI-assistant blind spot named with its AI-Overview extension hook.
7. Log handoff readiness for the `r0-diffusion-curve` checkpoint: the approval object is `diffusion-curve-bundle.json`, not this part's prose.

## Verification

- [ ] `diffusion-curve.md` and `diffusion-curve-bundle.json` exist under the client run path (the bundle is the catalog-advertised machine side-artifact).
- [ ] Every predicted keyword carries a generating-source label; every classified row carries its `classification_basis`.
- [ ] The bundle's outcome state, provenance label, and demotion reason (if any) are scorer-stamped and the part quotes them verbatim.
- [ ] The run log carries the `limitsAndUsage()` preflight and projected-vs-actual unit rows; actual units are within the hard ceiling.
- [ ] Both curves render as bands, never points; band widenings trace to the composition rules in `mapping-law.md`.
