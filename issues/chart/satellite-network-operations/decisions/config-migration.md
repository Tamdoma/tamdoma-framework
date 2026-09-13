# Load-time schema gate only, or also a migration walk?

## Question
Report network-config-migration: a stamped config can be invalid against the current schema and only the last phase notices.

### Carries
Leaf network-config-load-gate.

## Findings
(both) Validate inside `readSatelliteConfig` so every satellite phase halts early naming the version/body divergence. (B) Also add a migration step to the framework-update flow. (A) Gate only: `entity_intake` is operator identity data the framework must not fabricate, so a walk halts on the same configs anyway.

## Resolution
Operator 2026-09-13: "4a". Load-time schema validation in readSatelliteConfig only. Foreclosed: a migration walk.
