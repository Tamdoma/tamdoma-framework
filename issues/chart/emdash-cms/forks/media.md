# Media

## Question
Q1. Which images go to R2 through `site import`, and how do image transforms stay inside the free tier (5,000 per month) with media served `max-age=0` (#3159)?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- `site import` carries media bytes, 50 MiB upload cap (B,C).
- Gohan-mada (#3232) lost 57 images in a conversion.
