# Design: claims-need-a-record

## Binding decisions, verbatim

Copied from the chart `issues/chart/wireframe-brief-control/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #712 (issues/chart/wireframe-brief-control/forks/seed-decision-712.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

A topic that asserts a business fact (ownership, years, pricing policy, discounts, a treatment or service) is hosted only when a business record backs it; otherwise it is waived or prohibited. The writer never receives a required topic that forces an unsourced claim.

seed decision from Tamdoma/tamdoma-framework#712, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Claim topics and records (issues/chart/wireframe-brief-control/forks/claim-hosting.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #712; signposts 2a, 3a, 4a; operator values: removing over adding, function over form). Not operator words. Proposed final shape, pending the peers' check (slots/final-shape-brief-<X>.md).

1. Q1, 2a: the pool-stems model reads the business records under `business_data_path` (the same categories the route's prep reads, named in the leaf) and hosts a card topic that asserts a fact about the business (ownership, years, pricing policy, discounts, a treatment or service it does) only when a record states it; otherwise it waives the topic in `omission_waivers` with a reason naming the missing or unverified record. A record that lists the claim as unverified or conflicting does not back it. The same rule binds the sidecar `resolution_brief` text pool-stems writes. The finalize log records each hosted claim topic with the record it rests on, in the log's existing decisions section (the model's recorded choice, standing-design model-choice line). No new key, no new gate (3a).
2. topic-card: a subject that asserts a fact about the business is its own topic, never a sub-point or brief sentence of another topic; the `resolution_brief` states what the searcher needs resolved and never asserts what this business does or offers (U4). pool-stems item 6 drops "opening with the first-sentence answer" the same way.
3. Q2: "waived" is a sidecar `omission_waivers` entry (`consensus | rare`, reason names the record gap); "prohibited" is the existing operator `prohibited_topics` or the existing `not_offered` ban. No new reason value.
4. Q3: U4 lands here (point 2). U5 recorded only: evidence strength, not claims, and the destination does not need it; C's dissent (a second paid re-record if seeded later) recorded.
5. Proof: hand script cases cover the unchanged shapes; the model rule is read by the reviewing seat on one real stage 6 re-record (`hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`, buffalo, national, ecommerce) under the leaf grant (signposts 4a): no hosted topic, sub-point or brief sentence asserts a business fact the case's records do not state, each dropped claim topic has a waiver naming the gap, and neutral subjects survive. The leaf states what stays unproven: a claim the model fails to recognise.
6. Leaf order: blocked-by the #713 leaf, whose output (page-brief section text from the sidecar only) this leaf's "the writer never receives" proof reads (B rebuttal D5).

Rejected: B's typed `business_facts` list and B's flag-plus-typed-ref variant: a true fact held in prose (`info.md` `## Facts`) could never be hosted, and the flag moves the same judgment to a model that sees no records; A's `claim_records` citation (refuted, Findings). Standing dissent (B): the rule enforces only where the finalize model recognises a claim; a missed claim reproduces #712 with the gate passing. Second line: writer-brief § 5 (#722 leaf) and the review lane.

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 1, records (B X2, C 1): "the same categories the route's prep reads" is replaced. Wireframe prep reads no prose record (`plan-units.ts`, `SKILL.md` `business_data_path`), and the Buffalo fixture has no `business/info.md`. pool-stems reads, when present under `business_data_path`: `facts/*.yaml` and `facts/*.md`, `business/info.md`, `services/*`, `locations/*/` records, `policies/*` and `team/*`. It reads no `voc/` or `brand/` file (not records, #722 T4).
- Point 1, sub-points (B X3): a sidecar hosts or waives whole card topics, and sub-points are copied by script. When a card topic carries a claim sub-point that no record states, pool-stems waives the whole topic and names that sub-point in the reason. Cards written before this leaf still parse and nothing detects them. The leaf states in `kit/contracts.md` §Card and the SKILL's rerun notes that a project must rerun its topic-card units to regain the neutral points of such a topic.
- Point 2 (C 2, D): the first-sentence rule is removed in every home: `topic-card.md` step 5, its Card Shape and its Validation checklist, `pool-stems.md` item 6, and `kit/contracts.md` §Card.
- Point 5 (C 5): the three recorded fixtures hold no unverified or conflicting record entry, so "a record that lists the claim as unverified or conflicting does not back it" stays unproven. The leaf lists it with "a claim the model fails to recognise".
- Points 3, 4, 6 hold (B, C, D).

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 1, records (B R4, C 5, D X2): the named list is replaced by one rule that holds on every route: pool-stems reads every markdown and YAML file under `business_data_path` except `voc/` and `brand/` (not records, #722 T4). National keeps offerings in `solutions/` and `industries/`, ecommerce in `products/`, and Buffalo has `business/usp.md` and `media/credentials.md`, so a list drifts.
- Point 2 (B R2): `subroutines/definition/section-skeleton.md` Output is a sixth home of the first-sentence rule, removed with the others.
- Point 5 (B R3, B R1, C 6): the reviewing seat names at least one claim topic waived for a record gap across the three cases, or lists the pool-stems record check as unproven. The fixture README makes "the case recorded wireframes" a stage 7 re-record trigger, and stage 7 checks section ids against the replayed stage 6 set, so the three stage 7 cases are re-recorded by `capture-seo-planning.ts` under the same grant.
- Point 2 (D X3): the re-carding note lives in `kit/contracts.md` §Card.

### Upstream items (issues/chart/wireframe-brief-control/forks/upstream-items.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 3a; operator values: removing over adding). Not operator words.

- U1 recorded only (#722 T1 names `word_ceiling`).
- U2 recorded only: no consumer branches on `consensus` vs `rare`, and place-pages #710 puts it out of scope. D's dissent recorded.
- U3 removed by forks/section-brief.md point 1.
- U4 in the #712 leaf (forks/claim-hosting.md point 2).
- U5 recorded only (forks/claim-hosting.md point 4).

### Exclusions

Seed decisions #713 and #714 and forks/section-brief.md belong to page-briefs-take-the-stem-brief (this leaf's blocker) and override-keys-name-sidecar-sections. The writer-side claim rule (writer-follows-spec #722, writer-brief § 5 "a section brief is not a record") is not redefined here. U1, U2, U5 are recorded only.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the claim judgment is a model choice (standing-design model-choice line). pool-stems decides with the records in view and records the choice in its waivers and log. No script reads claim words, no new key and no new gate (signposts 3a). topic-card and pool-stems prose are model-facing inputs of stage 6, so the three cases are re-recorded by one real run each under the leaf grant (signposts 4a). The fixture README makes the case recorded wireframes a stage 7 trigger, and stage 7 `[seo-c1]` checks recorded SEO section ids against the replayed stage 6 set, so the three stage 7 cases are re-recorded next under the same grant. The re-record also clears the formal staleness left by the prose edits of the two other leaves of this chart. It also clears the formal stage 6 staleness left by the place-pages leaves page-sources-follow-the-office (`plan-units.ts` output, `kit/contracts.md` §Local Area), page-briefs-name-their-area (§Local Area, §Briefs) and child-links-from-the-tree (`libraries/section-patterns.md` `child-links` row), so this leaf is blocked by them and re-records on their merged tree (issues/chart/place-pages/forks/recordings-and-split.md 1, 2026-11-19). Function checks: the replayed suite passes and the gate accepts the re-recorded set. Quality is the reviewing seat's reading of criterion 2. A failed case keeps its partial workspace under `--evidence-root` and is re-run within the grant's bound.

## Held disagreements

- not a decision, the decision stands. Against forks/claim-hosting.md point 1 (model judgment, no deterministic check). B: the rule holds only where the finalize model recognises a claim, so a missed claim reproduces #712 with the gate passing (slots/map-rebuttal-B.md D1, D2). Second line: writer-brief § 5 (#722) and the review lane. State: settled by A's pick, dissent standing.
- not a decision, the decision stands. Against forks/upstream-items.md U5. C: recording U5 separately means a second paid stage 6 re-record if it is seeded later (slots/map-rebuttal-C.md 3). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `arch-create-wireframe/subroutines/patterns/topic-card.md`, `subroutines/finalize/pool-stems.md`, `subroutines/definition/section-skeleton.md`, `kit/contracts.md` §Card (rules and the re-carding note), the re-recorded `.claude/hooks/tests/fixtures/ia-spine/wireframes/{buffalo,national,ecommerce}/` and `seo-planning/{buffalo,national,ecommerce}/`, and the README's stage 6 and 7 lines as needed.

Interfaces: no shape change. Card, sidecar, brief and log shapes stay. A waiver is `{source_name: <topic>, source_tier: consensus | rare, reason: <names the record gap or the claim sub-point>}`.

State changes and consumers: re-recorded cards and sidecars feed the stage 6 replay, stage 8 carry and stage 9 (`hooks/tests/fixtures/ia-spine/stages.json`). Open for the plan: which stage 6 to 9 assertions name recorded topic texts, section ids or counts that the re-records change (for example stage 7 `[seo-c1]` section ids and stage 8 `KEPT_LOCK` `services-grid`); they follow the recordings (script checks over model output), never the reverse. Stage 8 carry reads the stage 7 recorded meta-mapping, which the stage 7 re-record refreshes. No later stage holds a model recording of this chain (stages.json stage 9: "no model stage reruns").

Exclusions: page-brief text source and the sub-point filter (page-briefs-take-the-stem-brief). Override keys (override-keys-name-sidecar-sections). Per-topic tiers and zero-winner topics (recorded only). Re-carding consumer projects: a consumer step after release, recorded in the rerun note.
