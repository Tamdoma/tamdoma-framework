# Brief: page-briefs-take-the-stem-brief

## What

`assemble-wireframes.ts` `pageSection` takes every page-brief section's `resolution_brief` from the stem's sidecar section, the same text the stem brief holds. Card `resolution_brief`s no longer reach page or stem briefs. Card `required_topics` still reach page briefs per read, minus any sub-point equal to a banned topic of that page or to an operator `required_topics` entry of the stem, the same filter parent topics already get. `subroutines/targeted/apply-change.md` states what a finalize rerun keeps and loses.

## Why

The first live card's brief beats the sidecar's, so a targeted sidecar fix reaches only pages without a live card (Buffalo: the hero fix reached 41 of 77 area pages), and an operator ban misses card sub-points (Tamdoma/tamdoma-framework#713).

## Done-criteria

A's criteria under full autopilot (seed decision #713 has no Done when), each covering the lock "an operator-requested change to what a section must resolve reaches every page brief of that stem".

1. In a hand set where a stem's sidecar section hosts topics with live cards on several pages (a split stem and a geo page included), every page brief's section `resolution_brief` equals the sidecar section's. After the sidecar brief is edited and assembly reruns, every page brief of that stem carries the new text and assembly prints `CHANGED <route>` for each. Proof: the leaf's own stage 6 hand-set cases in `bun test ./.claude/hooks/tests/ia-spine.test.ts`, red first on the current code.
2. A card sub-point equal to an operator `prohibited_topics` entry or an evidence ban of that page is absent from that page brief's `required_topics`. One equal to an operator `required_topics` entry of the stem has no card-sourced entry, and the operator entry appears once with source `operator` in the section its key names. The other sub-points of the same topic stay. Same proof form, red first.
3. On the recorded stage 6 replays (buffalo, national, ecommerce), no page brief section `resolution_brief` differs from its sidecar section's, and the ia-spine suite passes with the cases above in stage 6 (`bun test ./.claude/hooks/tests/ia-spine.test.ts`).
4. `subroutines/targeted/apply-change.md` says a finalize rerun rewrites every sidecar, that `overrides.yaml` can keep only section lists, added topics and topic bans, and that a brief text change has no lasting home and must be re-applied after a finalize rerun. Read by the reviewing seat.
