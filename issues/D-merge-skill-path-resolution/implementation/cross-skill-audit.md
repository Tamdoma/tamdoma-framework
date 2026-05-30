# Cross-Skill Path-Field Audit

## Predicate

A confirmed offender is a skill-owned script that takes a repo-relative path field from a handoff or equivalent boundary input and feeds it to the filesystem without routing that field through the shared path-field resolver.

This audit is interface-bound: a candidate is confirmed only when the path field exists on the parsed handoff/boundary shape and the script consumes that field as a filesystem path. Guessed names are not enough.

## Converted

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
  - `inputs.content_root`
  - `inputs.output_path`
  - `outputs.deliverable_dir`
  - `outputs.content_root`
  - `outputs.log_path`
  - `outputs.report_dir`
  - `inputs.proper_noun_evidence_path`
  - `inputs.unit_specs_path`
- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
  - `inputs.ledger_path`
  - `inputs.network_config_path`
  - `inputs.site_root`
  - `inputs.network_root`
  - `inputs.payload_paths`
  - `inputs.lighthouse_recorded_output`
  - `inputs.exiftool_recorded_output`
  - `outputs.log_path`
  - `outputs.site_audit_dir`
  - `outputs.network_dir`
  - Review repair: kept handoff path-field routing through `resolveRepoPathField`, and removed the unrelated lighthouse sample sort-key rewrite so deterministic sample selection remains `sha256(file_path)`.
  - Fixture repair: `test/run-fixtures.ts` includes a canonical handoff path-field case covering per-site roots, config/ledger inputs, recorded evidence paths, output paths, network root, payload paths, and network output paths.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`
  - `inputs.site_root`
  - `inputs.network_root`
  - `inputs.network_config_path`
  - `inputs.ledger_path`
  - `inputs.pitch_root`
  - `inputs.pitch_ledger_path`
  - `outputs.log_path`
  - Fixture repair: `test/deploy-core.test.ts` covers canonical satellite and pitch handoff path fields.
- `.claude/skills/cast-pbn-status-report/scripts/lib/state-types.ts`
  - `inputs.network_root`
  - `inputs.network_config_path`
  - `inputs.ledger_path`
  - `inputs.operator_ds_root`
  - `inputs.ds_root_override`
  - `outputs.output_path`
  - `outputs.log_path`
  - Fixture repair: `test/run-fixtures.ts` covers canonical network, config, ledger, design-system, output, and log path fields.
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
  - `inputs.network_root`
  - `inputs.archive_root`
  - `outputs.log_path`
  - Fixture repair: `test/run-fixtures.ts` covers canonical network root, archive root, and log path fields.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
  - `inputs.network_config_path`
  - `inputs.dist_path`
  - `outputs.log_path`
  - Fixture repair: `test/manifest-schema.test.ts` covers canonical dist, config, and log path fields.
- `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts`
  - `inputs.persona_path`
  - `outputs.sitemap_path`
  - Fixture repair: `test/acceptance.test.ts` covers canonical persona and sitemap path fields through the CLI entrypoint.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
  - `outputs.persona_path`
  - `outputs.log_path`
  - Fixture repair: `test/generate-persona.test.ts` covers canonical persona and log output path fields.
- `.claude/skills/write-pbn-content/scripts/per-site-dispatch.ts`
  - `output_dir`
  - Fixture repair: `test/content-weaver-contract.test.ts` covers canonical per-site output root fields.

## Validator Parity Conversion

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - Required path input existence check.
  - Required array-of-path input existence check.
  - Output parent-directory warning check.
  - Existing `validatePathSecurity` and `validateOutputPathPolicy` gates remain before resolution.

## Inspected And Cleared

- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` - coverage handoff paths are verifier/producer handoff references and project build roots; no conversion was made in the content-quality worker issue.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` - `phase_handoff_path` is a handoff reference, not a content root or equivalent worker deliverable input.

## Audit Command

`rg -n "\b(resolve|join|existsSync|statSync|readFileSync|writeFileSync|mkdirSync|readdirSync|renameSync|rmSync)\(handoff\.|handoff\.[A-Za-z0-9_]+\.|path\.resolve\(handoff\.|path\.join\(handoff\." .claude/skills -g "*.ts"`
