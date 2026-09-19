# Intake: legal-source-inputs

## Scope
Legal-page units in write-content: carry operator-supplied legal text into the batch lane without invention or operator hand edits.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#29

## Agent findings
- The framework has no legal-source concept: `units/legal-page.md` composes standard content from business fields, and business discovery lists no `legal` category. The fields the report names (`legal_source_path`, `verbatim_directive`) were improvised by the prep agent for that run and exist in no repo under ~/Work.
- The report's workaround (embedding the text as `legal_source_content`) is the only observed working shape and matches how every other unit-spec input is already embedded.
- `write-batch` `batch.reads.create` is `[spec_path]`; a new read key is possible (`check-batch-reads.ts` skips `null`) but must be present on every manifest row.

## Source: Tamdoma/tamdoma-framework#29

# Legal-page unit specs point at a source file the batch writer may not read

Source: Tamdoma/tamdoma-framework#29
URL: https://github.com/Tamdoma/tamdoma-framework/issues/29

Unverified intake.

## Observation
`prep/extract-unit-specs` wrote legal-page specs carrying `legal_source_path` plus a `verbatim_directive` ("Carry content over verbatim from legal_source_path"), but not the source text itself. The batch writer may only read paths named in its `work.items`, and must not invent legal or SMS program terms, so it failed both units fail-fast:

> privacy: verbatim legal source (legal_source_path) not embedded in unit spec; reads outside work.items are forbidden and SMS/A2P program terms must not be invented

Pasting the source text into the specs as `legal_source_content` let the same writer produce both pages verbatim on the next dispatch.

## Location
`write-content` `prep/extract-unit-specs`, legal-page units (`privacy`, `terms`); consumed by `write-batch` `units/legal-page`. Seen in the local-business-website blueprint, phase content-writing.

## Reproduction
Run content-writing prep for a business with files under `.spec/shared/business/legal/`, then dispatch the batch containing the legal units. Both legal units failed; the service-page unit in the same batch succeeded.

## Expected behavior
Prep embeds the verbatim source content into the spec, or the legal source path is added to the unit's readable set, so a fresh dispatch can write legal pages without operator intervention.

## Urgency
Two pages per local-business build cannot be written by the normal lane. Workaround: embed the source text into each legal unit spec and re-dispatch.
