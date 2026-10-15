# Recompiling a same-$id schema on a shared Ajv instance throws

Date: 2026-10-14. Leaf: ajv-once (test-cpu/fixtures-schemas).

## Case

Caching compiled validators under a module-scope `const ajv = new Ajv2020(...)` works until a file-backed schema is mutated and recompiled: Ajv registers every schema's `$id` on the instance, so a second `compile` of the same `$id` throws `Error: schema with key or id ... already exists`. Every framework schema file carries `$id` (ledger, satellite-network-config, network-state, persona, photos, favicon-assignment, the three audit schemas, schema.schema.json).

## Evidence

- U1's first draft shared one `ajv` for `validateState` recompiles; the warm-cache drift case (`STATE_MODEL_VERSION_DRIFT` mutating `network-state.schema.json` in a copied module) threw the duplicate-id error instead of validating.
- Fix commit `7b667ef9b` on leaf `ajv-once` switched `preflight.ts`/`generate-persona.ts` to a fresh `new Ajv2020` per schema version, matching `gather-network-state.ts:323-329` (`validateState`) and the audit-core `validatorForSchema` pattern.
- Ajv's own idempotence: `compile` of the same schema object twice returns cached; the failure is only a *different* schema under the same `$id`.

## Learning

When adding a validator cache keyed by file stats, compile each new schema version on a fresh `Ajv2020` instance and keep the module-level instance only for `errorsText` (which is stateless — `errorsText(errors)` reads only its argument). Alternatively `removeSchema($id)` before recompiling, but fresh-instance is smaller and identical to pre-change semantics.

Guard note: no mechanical guard added; the running proof is the warm-cache drift case plus `VALIDATOR_COMPILE_ONCE` in `cast-satellite-status-report/test/run-fixtures.ts`.
