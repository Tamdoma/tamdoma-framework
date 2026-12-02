# Raw config read skips a nested schema default

## Case

attested-dilutor-sources, check.review A, reviewed head `326f97557`. `strategy.audit_evidence_ttl_days` is optional in `satellite-network-config.schema.json`, with `"default": 30`. The audit's `readConfig` (`audit-io.ts:67-71`) returns the config as raw JSON, and the new attestation window halted `MISSING_INPUTS` when the field was absent. Both shipped example configs omit the field.

## Evidence

- `satellite-network-config.schema.json:222-226`: the field is not in `strategy.required` and has a default of 30.
- `examples/satellite-network-config.example.json` and `.local-qa.example.json`: `strategy.audit_evidence_ttl_days` is absent.
- `audit-core.ts:1224-1227`: a halt on `undefined`.
- `resolve-gate.ts:181`: the same raw read gives `NaN` and never goes stale.
- `satelliteConfigSchemaDefault` (`satellite-ledger.ts:345`) resolves only top-level defaults.

## Learning

When a reader parses the config without applying schema defaults, an optional field that has a schema default is absent on valid configs. A new reader of such a field must resolve the schema's own default, nested ones included, or it will refuse a config the schema accepts. A plan that reads an optional config field should check whether the schema marks it optional with a default, and should look at the shipped example configs.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/990
