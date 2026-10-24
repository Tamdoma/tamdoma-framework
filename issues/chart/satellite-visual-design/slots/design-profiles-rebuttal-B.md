# Design profiles rebuttal B

## Disagreements

- **D1 — Q1 attribution is wrong.** 1a is not the only option capable of deterministic rebuilds and Q16 pinning. My Q1 notes explicitly allow a recorded, version-frozen model spec to preserve Q16. I reject 1b for recurring model work and the unnecessary producer/adapter contract. `site-dist.ts:699-715` demonstrates today's overwrite problem, not an inherent impossibility of consuming a model spec.
- **D2 — Recorded model output does not become 1a merely by being recorded.** 1a's shared, curated pool and 1b's per-site authoring have different production and acceptance costs. Recording is needed for both. The merge should preserve that distinction rather than dismiss 1b as an unreviewed version of 1a.
- **D3 — The two-weight limit is not my position.** My Q2 notes require the faces actually used and checks against synthetic weights. Two weights can be an initial budget, but neither the repo font precedent nor the cited web.dev guidance establishes it as a universal acceptance condition. Keep this an open budget decision, attributed accordingly.

## Open questions raised

- **Q1 — Palette source:** keep persona-derived color beside the profile, with profile surface/treatment roles consuming the existing validated semantic palette. Do not add an unrelated color-allocation rewrite.
- **Q2 — Pool acceptance:** a named visual reviewer judges representative real-content captures and network comparisons before enforcement, using the operator's accepted examples as the standard. Computed-style equality alone cannot accept the pool.
- **Q3 — Weight budget:** ship only faces the chosen designs actually use, begin with a small budget, and accept it using shipped bytes, load behavior and typography evidence rather than a mandatory two-weight count.

## Where slots differ

- **Q4 — Font storage:** prefer files inside each frozen renderer closure for self-contained rebuilds. A shared immutable SHA-verified store can preserve Q16 only if its referenced files are included in the retained/exported dependency closure and missing or mismatched bytes halt. A SHA reference alone does not preserve availability. The favicon precedent establishes provenance/hash checking, not self-contained storage.
- **Q5 — Pool size:** sixteen for the fifteen-site package, leaving one unused alternative. Fifteen has capacity for initial assignment but no unused profile for a targeted reassignment. Neither count proves that the alternatives look sufficiently different.
