# Brief: read-pages-from-plan

## What

`report.yaml` and the IA take the pages each read serves from the current read plan (`reads-plan.yaml`), never from the page list frozen into the saved read file at read time. `competition-reads.ts` `buildReport` writes each report read's `pages` from its planned read, and `ia-plan.ts` `readInputs` gives each loaded read the `pages` of its `report.yaml` entry. Saved read files stay unchanged as history.

## Why

A saved read keeps the pages it served when it was read. When a later plan changes which pages share that read (a service's office page dropped or added while the read stays planned, for example because the homepage term equals that service's head term), `report.yaml` and the IA still see the old list: a dropped page keeps a read, so it feeds merge bands and title suggestions, and a newly added page has none, so `check-page-plan` reports `READS_MISMATCH`. Which pages a read serves is a fact of the current plan, so it has one home there. Part of Tamdoma/tamdoma-framework#882: `office-pages-list` relies on this when the operator narrows office pages after reads exist.

## Done-criteria

1. Given a run folder whose saved read file lists a page the current `reads-plan.yaml` no longer gives that read, and a second read whose plan entry gives a page its saved file lacks, `report-reads.ts` writes each of those reads' `pages` exactly as the plan entry gives them, and both saved read files are byte-identical before and after. Proof: own test over a hand-written run folder. (A,B,C)
2. Over that run folder, `plan-pages.ts` (`selectPages`) treats the dropped page as having no read (it is in no pair band evidence and in no `suggestions_due` entry) and the added page as read. Proof: own test. (A,B,C)
3. The recorded Buffalo, national and e-commerce read cases still rebuild their recorded `report.yaml` apart from the built date. Proof: the existing recorded-case replay check passes unchanged. (A,B,C)
