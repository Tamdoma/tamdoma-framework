# Comparison facts (#925)

## Question

### 1 · How should comparison pages like "Juvederm, Restylane and Radiesse compared" get something real to compare?

`topic-facts.ts` `TOPIC_PAGE_KINDS` leaves out `comparison`, so these pages get no facts and compare provider listing wording only. The framework's own seed records are product and method comparisons (`arch-differentiate-satellite-anatomy/data/page-records/hvac.json` 8/8, fixture network 8/8, pilot recording 9/9).

Research: better-than-training · `topic-facts.ts` `TOPIC_PAGE_KINDS` and boundFactsInput, `schemas/topic-facts.schema.json` page_kind enum, `page-kind-comparison.md`, `page-brief.ts` topic_facts emit, `issues/closed/satellite-topic-facts/topic-facts-research/brief.md` criterion 4, 2026-11-28 · downstream prep, assembly, verify and review already carry facts on any page kind · the fix is the kind list.

- **1a (recommended)** Comparison pages join the fact kinds; the writer template gains `topic_facts[]` and one duty to compare the subject's named options from them, the provider table unchanged. Cost: each comparison page needs one answering excerpt or the freeze halts `TOPIC_FACTS_UNCOVERED` (more research reads per review site); one pilot snapshot re-record (~6-8 minutes, ~$2.9 per earlier run).
- **1b** Research may only write provider-comparison subjects. No script can check it, it contradicts the seed data, and comparison becomes a copy of `topn_list`.
- **1c** Both.

Pitfalls avoided: two copies of the kind list drift, removed by turning the schema enum into a plain string; the fact rule restated in the template, removed by naming only the input and duty (`topic-fact-docs.test.ts`); the fixture network halting uncovered, removed by hand-written judgments for its two comparison pages.

Reply `1a`.

Challenge check: A first held 1b; B and C showed the seed data. B held the template line conditional; C showed no recording replays the template (A checked: its only fixture match is a directory listing in `client-voice-spine/review/satellite/01-review/transcript-child.jsonl`), so B withdrew the objection.

### Carries

Signposts 1a, 5a, 6a, 7a. Standing paid-run answer 3b (2026-11-23).

## Findings

- slots/map-merged.md F3, map-rebuttal-B.md B7, B10, map-rebuttal-C.md 5, final-check-B.md P1, final-check-C.md 3.
- Why #380 missed it (B,C): its kind list was copied from two site types and its criterion 4 accepted "pages of other kinds need no facts".
- The fixture network draws two comparison pages on site-2 (`standard-vs-high-efficiency-heaters`, `acoustic-vs-infrared-leak-detection`); its `topic-facts-judgments.json` covers 40 pages and neither (B P1, C 3). Their committed briefs, evidence and pages exist under `fixture-network/sites/site-2/04-content/`, written by `record-fixture-weave.ts` (recording-meta.json).
- `topic-facts-snapshot.test.ts` asserts the pre-replan snapshot prints `STALE pages`; after a re-record under `--pages plan` it prints `OK` (C).

## Taken

A's pick under full autopilot, not operator words: **1a** (B,C; A after rebuttal).

Reason: signposts 1a and 6a; the page kind's titles are product comparisons in the framework's own data. Rejected 1b (uncheckable, contradicts seeds), 1c (two changes for one outcome). Dissent: none.

Binding decisions:
- `'comparison'` joins `TOPIC_PAGE_KINDS`; finalize/topic-facts.md Purpose and the `topic-facts.ts` kind comment follow.
- `topic-facts.schema.json` `page_kind` becomes a plain string; the constant is the one list.
- `page-kind-comparison.md`: `topic_facts[]` in Inputs to splice plus one duty to compare the subject's named options in prose from the facts; the provider table stays; facts are not required in the table; the fact rule is not restated.
- The fixture network gets hand-written judgments (and captures where missing) for site-2's two comparison pages. The plan lists every test, baseline and recording that reads those two briefs; a writer recording they invalidate is re-recorded with `record-fixture-weave.ts --units site-2/<slug>` under the standing 3b answer, never hand-patched.
- One pilot-trials snapshot re-record (`run-satellite-live-replay.ts trial --record-snapshot`) covers this fork and publisher-source; `topic-facts-snapshot.test.ts` follows the re-recorded state.
