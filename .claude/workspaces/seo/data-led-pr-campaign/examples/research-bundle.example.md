---
_schema_version: "1.0.0"
status: ready
source_inputs:
  - .spec/workspaces/seo/data-led-pr-campaign/clearwater-solar/2026-05/selected-angle.md
handoff_notes: "QA should verify that each cited utility rate is current for the stated publication month."
client_slug: clearwater-solar
run_id: 2026-05
produced_by_phase: 02p-pr-artifact-contracts
---

# Research Bundle

## Evidence Ledger

| Source | Publisher | Date | Usage |
|---|---|---|---|
| NOAA Climate Normals sunshine observations | National Oceanic and Atmospheric Administration | 2026 access | Monthly sunshine baseline. |
| Florida residential electricity price table | U.S. Energy Information Administration | 2026 access | Utility price input for payback estimate. |
| City population table | U.S. Census Bureau | 2026 access | Municipality eligibility filter. |

## Method

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years. The ranking favors shorter payback periods and higher sunshine availability.

## Findings

Clearwater, St. Petersburg, and Largo rank highest in the sample because they combine strong sunshine availability with above-baseline electricity cost exposure.

## Limitations

The estimate does not include property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption. The ranking supports a public-interest comparison, not a quote or guarantee for any homeowner.
