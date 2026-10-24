# Identity fit

## Question

Q1 How do the 20 editorial identity records fit any niche?
- 1a (recommended) Rewrite all 20 at topic level as reader questions and evidence habits that hold for a trade, a medical or beauty service and a non-physical service. Ids, schema, record count and seeded selection unchanged.
- 1b Niche families with a classifier or config field.
- 1c `{niche}` templating inside the records.
- 1d Network-sourced or model-written identities from research.
- 1e Drop `topic_focus` from the schema.

Q2 What proof catches what #284's proof missed?
- 2a (recommended) Judge every record, not only drawn ones, against three named niches (plumbing, medical spa, family law), recording the judgment of today's pool failing and of the new pool passing in the implementation report; mechanical tests keep ids and same-seed draws.
- 2b Repeat #284's single non-trade replay judged by review.
- 2c A banned-word list.

### Carries

- #325 Expected behavior: "Persona identity fits the client niche, or stays neutral" (INTAKE.md).
- satellite-plan-fit neutral-identities lock: ids and seeded selection unchanged, frozen personas not rewritten, fit judged by review and not a banned-word list.
- [deployed-persona-keep](deployed-persona-keep.md): the record edit must not reach deployed personas.

## Findings

- [merged](../slots/map-merged.md) N2; rebuttals: B no disagreement; C no disagreement, corrects that dropping `topic_focus` is out of scope rather than rejected.
- better-than-training, `editorial-identities.json` read 2026-10-21: all 20 `topic_focus` and `research_method` lines assume physical work or products (estimates, tool lists, materials, warranties, spec sheets, emissions, workmanship) (A,B,C).
- The #284 proof judged one non-trade replay and passed this pool (A,B,C). Judging each record against named niches is the check that would have failed it (C).
- `prepare-briefs.ts` `briefJson` copies the record verbatim, so a live content replay adds no evidence about the record text; no paid model launch is needed (A).
- A standing fixture that runs mechanically cannot judge fit (B); a banned-word list was rejected by the earlier lock (B,C).
- Practitioner search 2026-10-21 found no head-to-head study; persona-diversity papers (PersonaWeaver arXiv 2609.26629; Sethi et al. CHI EA 2025) warn that surface variety can hide sameness, which supports judging records for distinct reader purpose as well as fit (A). The search tool declined the PBN-specific query; no practitioner source on satellite naming was used.

## Taken

2026-10-21, A's pick in autopilot (not an operator answer).

Q1 1a. Reason: removes the trade frame at its one source with no new input, mapping or model stage; matches the report's "or stays neutral". Records must still differ from each other in reader purpose. Rejected: 1b coverage debt and filtered-pool exhaustion (A,B,C); 1c niche words are not niche fit (C); 1d adds a model contract and invented-expertise risk (B,C), kept as the next step only if 1a's records come out interchangeable; 1e schema change across frozen-persona readers, out of scope (C).

Q2 2a. Reason: the per-record, per-niche judgment is the check #284's proof lacked, and recording today's pool failing it shows the check has teeth. Rejected: 2b already passed the broken pool; 2c rejected by the earlier lock. C's standing fixture is not taken: a mechanical fixture cannot judge fit (B). Standing dissent: C prefers a standing fixture.
