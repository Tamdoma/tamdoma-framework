# landing_services writer and band check

## Question

Who writes `landing_services` and what checks it? Options: a) script bands, model writes, plan check refuses; b) script writes the field; c) computed at carry time.

## Findings

Findings: slots/merged/open-forks-notes-1.md (notes A, B; rebuttal open-forks-rebuttal-1). Standing dissent: none. Evidence: walk ia-plan.ts landingServices/landingProblems, plan-pages.ts. Pitfall: the bands reuse merge_min_shared and keep_max_shared, stated in the contract as one shared setting.

## Taken

A's pick, 2026-12-14: a. `landingServices` bands page-1 landing counts with the merge settings, `plan-pages.ts` prints the rows, the IA model lists every landing-band service and any accepted model-band service (reason under Handoff Notes Decisions) on each `gbp_landing_page` entry, `check-page-plan` refuses `LANDING_SERVICES_MISMATCH`. Decided by the decision text (banded like merges) and the existing merge pattern. Rejected: b cannot judge the model band; c hides the model choice from the plan check.
