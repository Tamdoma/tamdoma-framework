# How do gates learn about sanctioned deviations?

## Question
Report sanctioned-canon-invisibility: gates fail on deviations the operator already approved. Only per-skill waivers exist (`test-audit-design-impeccable` exceptions file, wireframe `omission_waivers`, skill-shape `--tracker`).

### Carries
Leaf sanctioned-register.

## Findings
(both) Generalize the existing impeccable-exceptions per-workspace pattern into one shared register file with rule id, scope, authority and justification, read by every verify-class gate. Effect is downgrade to WARN citing the entry, never suppress. (A) Entries are hand-written at operator direction; skills never append. Schema lives under `_shared`. (B) asked who writes entries and where the schema lives.

## Resolution
Operator 2026-09-12: "3a". One shared per-workspace register modeled on impeccable-exceptions, hand-written at operator direction, read by every verify gate, downgrade to WARN citing the entry, never suppress. Schema under `_shared`. Foreclosed: per-gate waiver files.
