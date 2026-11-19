# #713 section brief on page briefs

## Question

Q1. On a page brief, does a section's `resolution_brief` come only from the stem's sidecar, or also carry each live card's brief?
Q2. Where does an operator-requested brief change live, and may the targeted route edit `overrides.yaml`?
Q3. Do operator and evidence bans also remove matching card sub-points?

### Carries

Lock: forks/seed-decision-713.md. Related: forks/seed-decision-714.md, forks/claim-hosting.md, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-722.md` (T1 subject grouping by `source.ref`, T2 operator topics as records), `/home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/forks/seed-decision-709.md`, `-710.md` (same `pageSection`). Signposts forks/signposts.md 2a, 3a, 4a, 6a.

## Findings

Maps slots/map-{A,B,C,D}.md, merged slots/map-merged.md (F1, F2, F4), rebuttals slots/map-rebuttal-{B,C,D}.md, 2026-11-19, framework 1b553644e.

- Research: better-than-training · `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` `pageSection` (`resolution_brief: liveCards[0]?.resolution_brief ?? section.resolution_brief`; card sub-points appended without the banned filter) · `kit/contracts.md` §Geo Pages (geo siblings borrow the parent read's card) · `subroutines/targeted/apply-change.md` (sidecar only; overrides operator only) · `hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` (Buffalo case runs a finalize rerun after adding pages).
- Split on Q1: sidecar only (A,B); sidecar plus `topic_briefs` (C,D). After the rebuttal all four accept sidecar only.
- Q2: sidecar only (A,C,D); B proposed `overrides.yaml` `resolution_briefs` written by targeted, then accepted sidecar only and asked for the re-pool loss to be stated (B rebuttal D4).
- Q3: filter sub-points (C,D rebuttals); B lists it as a seed (map-B Q5).

## Taken

A's pick under full autopilot, 2026-11-19 (seed decision #713; signposts 2a, 3a; operator values: removing over adding, speed and price). Not operator words. Proposed final shape, pending the peers' check (slots/final-shape-brief-<X>.md).

1. Q1, 1a: every page brief section's `resolution_brief` is the sidecar section's `resolution_brief`, the same text the stem brief holds. Card `resolution_brief`s never reach page or stem briefs; they stay card evidence the finalize model reads. Card `required_topics` still reach page briefs per read. `heading_directive` keeps its current first-live-card rule (no report names it). Reason: one writer per field removes the precedence question, every sidecar edit reaches every page brief of the stem, the card-brief path of U4 closes, and the writer's input shape does not change, so no writer re-record. Rejected: `topic_briefs` field (C,D first maps): new shape plus writer wording, a paid writer re-record, and stale card text still reaches the writer; concatenation (all).
2. Q2: the targeted route edits sidecars only; `overrides.yaml` stays operator-only (operator topics are the writer's one record exception under #722 T2). `targeted/apply-change.md` states that a finalize rerun rewrites every sidecar, so a fix meant to outlast a re-pool belongs in the operator's `overrides.yaml`. Rejected: model-written `resolution_briefs` in overrides (B first map). Standing dissent (B): a finalize rerun is ordinary (capture-wireframes Buffalo case), so a sidecar fix can still be lost later; B suggests pool-stems keeps existing sidecar briefs on rerun. Recorded under Off route.
3. Q3: assembly applies to each card sub-point the same filters a hosted parent topic gets: a sub-point equal to a banned topic of the page or to an operator-required topic of the stem is not emitted. Literal text equality against an operator or evidence ban, one right answer. Reason: an operator ban otherwise misses sub-points, the #713 class (C,D).
4. Pitfalls removed: place-pages #709/#710 edit the same function, rebase only; recorded briefs regenerate by running assembly (signposts 4a).

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 2 (B X1, C, D): `overrides.yaml` holds only `required_sections`, `prohibited_sections`, `required_topics` and `prohibited_topics` (`_shared/libraries/wireframe/wireframe.ts` `OVERRIDES`, strict keys). `targeted/apply-change.md` says a finalize rerun rewrites every sidecar, that a fix outlasts it only as one of those four override fields (written by the operator), and that a brief text change has no lasting home and must be re-applied after a finalize rerun.
- Points 1, 3, 4 hold (B, C, D).

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 3 (B R5, C 3, D X1): the sub-point filter is the parent rule: a sub-point equal to a banned topic of the page, or to any operator `required_topics` entry of the stem (the stem-wide set assembly already applies to parent topics), is not emitted from the card. The operator entry itself stays, emitted with source `operator` in the section its key names. Recorded: an operator key naming a library id the stem lacks lands nowhere (#714 Not in scope, "the unlanded `required_topics` gap"), and the same topic now also leaves card sub-points, as it already leaves parent topics. It is recorded under Off route for that gap's owner.
