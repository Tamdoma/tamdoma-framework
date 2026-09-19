# Brief: legal-source-embed

## What
Business data discovery gains a `legal` category at `<business_data_path>/legal/<unit_id>.md` (`privacy.md`, `terms.md`, `disclaimer.md`). Write-content prep reads the matching file for each legal-page unit and embeds its full text verbatim in the unit spec under `inputs.legal_source` with the source path recorded beside it. The legal-page unit writes the page body verbatim from `inputs.legal_source` when present, composing only the metadata and frontmatter around it, and keeps today's standard-content path when the field is absent. A source file that exists but is blank fails the unit with a named reason. The batch lane needs no new read key and workers still read only `spec_path`.

## Why
Seed #29: prep wrote `legal_source_path` and a verbatim directive into legal-page specs, but the batch worker may read only declared keys and must not invent legal or SMS/A2P program terms, so both legal units failed until the operator pasted the text into the specs by hand. The framework has no legal-source concept, so the improvisation had nowhere legitimate to land.

## Done-criteria
1. `.claude/skills/_shared/business-data-discovery.md` lists the `legal` category with its path pattern and read method.
2. `write-content/subroutines/prep/extract-unit-specs.md` Step 3 documents `inputs.legal_source` and `inputs.legal_source_path` for `legal-page` units: text copied verbatim, path repo-rooted, both omitted when no file exists, unit failed at prep with reason `LEGAL_SOURCE_EMPTY` when the file is blank.
3. `write-content/subroutines/units/legal-page.md` Input and Process sections: with `inputs.legal_source` the body is the source text unchanged (no rewording, no humanizer restructuring of the source, no invented terms); without it, the existing standard-content steps run unchanged. `kit/contracts.md` unit-spec contract carries the two fields.
4. `write-batch/SKILL.md` `batch.reads` is unchanged and the injected legal-page subroutine text names no file other than `spec_path`.
5. Prep is agent prose with no runner, so the check is a recorded dry run in the implementation report: a scratch business folder with `legal/privacy.md`, the resulting `privacy` unit spec showing `inputs.legal_source` byte-identical to the file, and a blank `legal/terms.md` producing the `LEGAL_SOURCE_EMPTY` failure. `bun run contracts:verify` and `bun run hooks:parity` pass.

## Credentials
None.
