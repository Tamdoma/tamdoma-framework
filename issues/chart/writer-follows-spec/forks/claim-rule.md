# #722 claim rule and length rule in the framework

## Question

Q1. Which parts of #722's local patch (T1-T10 in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/INTAKE.md` "Source: Tamdoma/tamdoma-framework#722") land in the framework, and how is each worded for fields the framework has (no `inputs.serving_office`, no `inputs.pest_town_facts`)? Decisions 1-4 and T1-T3 are locked; T4-T10 are "proposed, not decided".
Q2. Which upstream items U1-U9 land here, go to another chart of this session, or stay recorded only?
Q3. How is #722's done-when proven?

### Carries

Lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-722.md`. Related: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-721.md` and its correction, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/writer-spec-lock-findings.md` (the #721 leaf lands only the D1 clause swap; the T1 paragraph lands with #722), `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/review-assignment.md` (`inputs.reviews`). Signposts `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md`. Live local patch: `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" diff -- .claude/skills`. Other charts this session: wireframe-brief-control (#712, #713, #714), place-pages (#709, #710, #711, #719).

## Findings

Notes `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-{A,B,C,D}.md`, merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-merged.md` section claim-rule.

## Taken

A's pick under full autopilot, 2026-11-19 (seed decision #722; signposts 2a, 3a; operator values: function over form). Proposed final shape, pending the peers' check.

1. Locked T1, T2, T3 land verbatim. T3 also covers the `target_word_count` comment in `extract-unit-specs.md`.
2. T4 lands on framework fields. A record is a fact field under the spec's `inputs` or a `source_paths` file, and a `source_paths` file backs only what it is: a VOC quote backs that a customer said it, never a fact about this business, and a voice file backs tone. A record backs what it says and what follows from it for certain; an offer recorded for one office never holds for another office. Served place (decision 4): `inputs.primary_location` is the record that the business does this page's work there, and with `inputs.sibling_place.office` (town fork) it backs "from the <office> office". Place itself: state, the kind of place and the region's seasons and weather need no row; the county and everything else need an `inputs.area_facts` row or a record. A conditional about the reader's building is general knowledge and carries no frequency claim about the place.
3. T6 lands. No unit file restates the pre-T2 area rule in any form (location-page validation and the copies #721 D2 names); they point to § 5.
4. T9 lands in `write-review-copy/subroutines/lanes/website.md`, worded on `area_facts`, `primary_location`, `sibling_place` and `inputs.reviews`; claims are checked against writer-brief § 5. T10 lands. T8 is the #721 leaf's.
5. U1 recorded only (T1 still names the field). U2-U5 go to wireframe-brief-control's intake as findings. U6: `inputs.reviews` is the #720 leaf's, the sibling mark the town fork's, `pest_town_facts` goes to place-pages beside #719. U7 to place-pages. U8 recorded for the operator before the first design run on town pages. U9 recorded in forks/write-batch-budget.md. T11 and decision 6 are consumer-side.
6. Proof: one real write-batch run (needs N1) on a synthetic local project; its 18-section service spec has a multi-subject section with a low `word_ceiling`, trade topics with no record and one topic that needs a business fact no record holds. The reviewing seat reads: no section cut to its ceiling, trade knowledge written, the unbacked claim left out and named under Open.

Rejected: county on the free list (A, C; the seed tested only one county, and a wrong county is a false statement no gate sees); T4 verbatim (lets a competitor quote in `voc/research.md` back a business claim); T1-T3 only (the review lane and location-page undo it).

### Correction 2026-11-19 (A's, after the combined rebuttal and check; Checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/claim-town-check-B.md`, `-C.md`, `-D.md`.)

Point 2: the served-place record backs "we do this work in <place>" only; the "from the <office> office" clause waits for #710's office value (C, D C3). Point 4: the review lane states it applies writer-brief § 5's record definition, not every business-folder file (B X5).

### Charting observation 2026-11-19 (A)

The real-run proof shares the capture launch recorded in forks/writer-spec-lock-findings.md "Charting observation 2026-11-19": denied by the host's permission classifier, not run. The leaf waits with that chart line.
