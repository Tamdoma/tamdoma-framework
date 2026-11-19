# #712 claim topics and records

## Question

Q1. Which stage decides that a topic asserts a business fact and that a record backs it, and how is that recorded?
Q2. What do "waived or prohibited" mean in the files?
Q3. Where do U4 (first-sentence business answers) and U5 (zero-winner topics) land?

### Carries

Lock: forks/seed-decision-712.md. Related: forks/section-brief.md, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/claim-rule.md` and `seed-decision-722.md` (writer-side rule "a section brief is not a record"; not redefined here). Signposts 2a, 3a, 4a, 7a.

## Findings

Maps slots/map-{A,B,C,D}.md, merged slots/map-merged.md (F3, F4, F6), rebuttals slots/map-rebuttal-{B,C,D}.md, 2026-11-19, framework 1b553644e.

- Research: better-than-training · `.claude/skills/arch-create-wireframe/subroutines/patterns/topic-card.md` (unit reads one input and nothing else; step 5 "opens with the first-sentence answer the page should give") · `subroutines/finalize/pool-stems.md` (receives `business_data_path`, Step 2 reads no business record; item 2 host or waive every card topic; item 6 sidecar brief "opening with the first-sentence answer") · `scripts/verify-section-traceability.ts` `resolve` (a non-trust `client_fact` ref checks file existence, or a top-level YAML key) · `scripts/wireframe-evidence.ts` `countTopics` (`not_offered` only from a topic's `service`) · Buffalo `.spec/shared/business/business/info.md` (`## Facts` line 10 records founding 2022 and 15 years of individual experience; `## Unverified claims` lists family ownership) and `W/_section-source-map/home.yaml` (hand waiver "No client record backs this claim"), read 2026-11-19.
- Q1: pool-stems decides with records, topic-card splits claim subjects (A,C,D); typed `business_facts` card key checked against `facts/trust.yaml` (B). A proposed a sidecar `claim_records` citation written into the topic `source`; B, C and D all refuted it: the ref check proves only that a file exists (B D1, D D1), a shared record ref merges distinct topics into one subject for the writer under #722 T1 (C 1, D D1), and it overwrites the card provenance. B's remaining position: an optional card `claim` flag plus a refusal for a flagged topic without a typed YAML ref (B D1b, D2). C corrected the merged RC6: the 2026-11-18 run's "15+ years" matched `info.md:10`, so it was not a misjudgment.
- Q2: waive in `omission_waivers`, prohibit only through operator overrides, no new enum (A,B,C,D).
- Q3: U4 in this leaf (A,B,C,D). U5 recorded (A,B,D); in this leaf (C, to avoid a second paid re-record).

## Taken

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
