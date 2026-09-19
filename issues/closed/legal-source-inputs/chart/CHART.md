# Chart: legal-source-inputs

## Destination
A legal page whose business folder supplies the legal text is written verbatim from that text by the normal batch lane, with no operator intervention.

## Forks taken
- [legal-source-delivery](forks/legal-source-delivery.md): legal discovery category, prep embeds the source verbatim in the unit spec, unit writes it verbatim, blank source fails the unit (operator A, 2026-09-19)

## Fog
None.

## Off route
- Inventing legal or SMS/A2P program terms when no source exists: the unit keeps today's standard-content path only when the business folder has no source for that page.

## Territory map
- `write-content/subroutines/units/legal-page.md:57,112-123`: writes "standard legal content customized for the business"; inputs are seo, business name, address, email, effective date, voice. No verbatim-source concept exists in the framework.
- `_shared/business-data-discovery.md` discovery table: no `legal` category; prep discovers nothing under `<business_data_path>/legal/`.
- `legal_source_path` and `verbatim_directive` appear nowhere in this repo or any consumer under ~/Work: the reporting prep agent improvised them, then embedded the text as `legal_source_content` and the writer succeeded.
- `write-batch/SKILL.md:43-46` `batch.reads` declares `spec_path` for create; `check-batch-reads.ts:74-86` requires each declared key present on every row and skips `null` values, so an optional per-row read key is possible but must be emitted on every row.
- Lock (chart batch-dispatch-lane, batch-read-inputs): a worker reads exactly the declared keys and nothing else.

Handed off 2026-09-19
