# Team in ecommerce intake

## Question

Q1: How does ecommerce info-gathering cover the team record `write-content` requires?

### Carries

- [lane-home](lane-home.md) Taken: ecommerce info-gathering collects team; products stay with the late lane.
- Map: [slots/map-merged.md](../slots/map-merged.md) F3; [C rebuttal](../slots/map-rebuttal-C.md) M5.

## Findings

- (A,B,C) `.claude/workspaces/website/blueprints/ecommerce-website.md` Phase 0 business tree has no `team/`; `local-business-website.md` has `team/overview.md`. `write-content/SKILL.md` Step 0.5 halts all of prep with `MISSING_BUSINESS_DATA: team` for eight in-scope types; `extract-unit-specs.md` reads `team/overview.md`.
- (B) Product records known from an existing catalog can be asked early, but completeness only shows after IA; per-unit `PRODUCT_RECORD_MISSING` already lists every failed product, so no new list behavior is needed (B: extra behavior, not automatic).
- Research: better-than-training, the files above read 2026-10-21.

## Taken

A's pick under autopilot, 2026-10-21 (round 3 "1a"): add `team/overview.md` to the ecommerce blueprint's Phase 0 business tree, Phase 1 required information and Phase 1 exit validation criteria, mirroring local-business, so the record `write-content` Step 0.5 requires is asked at info-gathering. Text only. Rejected: a TypeScript checkpoint validator for team (machinery no other blueprint has for team), team optional for ecommerce (lets generic copy through on eight page types). Product coverage stays per unit and is completed through the lane.

Correction 2026-10-21 (A under autopilot, from leaf review [B R5](../slots/leaf-review-B.md) and [C D4](../slots/leaf-review-C.md)): local-business and national-brand list `team/overview.md` only in their Phase 0 business tree, so "mirroring local-business" holds for the tree only. Ecommerce adds the Phase 0 tree line and a Phase 1 required-information line and leaves its exit validation criteria unchanged; the agreement check covers the Phase 0 tree of every website blueprint that runs `write-content`. This replaces "and Phase 1 exit validation criteria" in the pick above. Reason: an exit gate on team would make ecommerce stricter than the other blueprints and block stores without a team page at info-gathering.
