# Operations

## Question
Q1. Who owns backups (the JSON backup cannot be restored), EmDash upgrades and core migrations (`emdash migrate --check`) after handoff to the client?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- B map F12, C map Q4.
