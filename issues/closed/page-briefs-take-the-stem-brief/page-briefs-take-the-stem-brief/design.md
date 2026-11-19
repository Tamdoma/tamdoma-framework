# Design: page-briefs-take-the-stem-brief

## Binding decisions, verbatim

Copied from the chart `issues/chart/wireframe-brief-control/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #713 (issues/chart/wireframe-brief-control/forks/seed-decision-713.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

An operator-requested change to what a section must resolve reaches every page brief of that stem, so the targeted route can actually apply operator fixes.

seed decision from Tamdoma/tamdoma-framework#713, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Section brief on page briefs (issues/chart/wireframe-brief-control/forks/section-brief.md, Taken)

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

### Upstream items (issues/chart/wireframe-brief-control/forks/upstream-items.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 3a; operator values: removing over adding). Not operator words.

- U1 recorded only (#722 T1 names `word_ceiling`).
- U2 recorded only: no consumer branches on `consensus` vs `rare`, and place-pages #710 puts it out of scope. D's dissent recorded.
- U3 removed by forks/section-brief.md point 1.
- U4 in the #712 leaf (forks/claim-hosting.md point 2).
- U5 recorded only (forks/claim-hosting.md point 4).

### Exclusions

Seed decision #712 and forks/claim-hosting.md belong to claims-need-a-record, which is blocked by this leaf. Seed decision #714 belongs to override-keys-name-sidecar-sections. U1, U2 and U5 are recorded only. `heading_directive` keeps its first-live-card rule.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: one writer per page-brief field, written where the brief is created (2a). Script change plus one prose note: `kit/contracts.md` §Briefs names no source for the section brief today, so it is not edited, and the code is the record. `targeted/apply-change.md` is arch-create-wireframe prose, which the fixture README Restart boundary names as a re-record trigger, but no recorded case runs route targeted. Stage 6 becomes formally stale only by that literal trigger, and claims-need-a-record, blocked by this leaf, re-records stage 6 under its grant (precedent: page-plan-carries-identity design). The sub-point filter is literal text equality against an operator or evidence ban, one right answer. Proof is hand sets in stage 6 plus the recorded replays. No paid call. Downstream: stage 8 carry and stage 9 rerun on the replayed briefs, and the new brief texts flow into the carried unit specs. No writer recording replays from them (stages.json stage 9: "no model stage reruns").

## Leaf architecture

Owned surfaces: `arch-create-wireframe/scripts/assemble-wireframes.ts` `pageSection` (brief source and sub-point filter), `subroutines/targeted/apply-change.md` Domain Notes, and stage 6 cases in `.claude/hooks/tests/ia-spine.test.ts`.

Interfaces: page-brief `SectionEntry.resolution_brief` = sidecar section `resolution_brief`. `SectionEntry.required_topics` = for each hosted topic not banned, the topic, then its card `required_topics` minus entries equal to a member of the page's banned set or of the stem's operator `required_topics` set (`operatorRequired`, the set parent topics are filtered by). No shape change.

State changes and consumers: `write-content/scripts/carry-wireframe-briefs.ts` carries `sections.<id>.brief` from the page brief (`_shared/libraries/wireframe/wireframe.ts` `sectionBriefs`), so carried briefs change text, not shape. `verify-section-traceability.ts` checks sources, not brief text: Open for the plan: confirm no gate code compares a page-brief brief with a card brief. Committed recorded briefs under `fixtures/ia-spine/wireframes/<case>/run/deliverables/architecture/wireframes/<case>/wireframes/` and Buffalo's `wireframes/buffalo/first/deliverables/architecture/wireframes/buffalo/wireframes/`: `[wf-c4a-recorded]` and `[e2e-c2]` seed assembly from `first/` and expect some first-round route untouched, so both sets are regenerated by running assembly on the recorded cards and sidecars (signposts 4a), never hand-edited. place-pages #709/#710 edit `pageSection` too: rebase only, no blocked-by.

Exclusions: claim rules in topic-card and pool-stems (claims-need-a-record). Override key validation (override-keys-name-sidecar-sections). Per-topic tiers (U2, recorded). Registering a gate on route `targeted` (Off route). The unlanded operator `required_topics` key: with a key naming a library id the stem lacks, the topic lands in no section and now also leaves equal card sub-points (Off route, owner the #714 Not in scope gap).
