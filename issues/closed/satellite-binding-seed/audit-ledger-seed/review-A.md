# Review A: audit-ledger-seed

Base: `89cec7291cc8107c3fcca6f66991a64593c8451c` (AKROGON_BASE)
Reviewed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`
Range: two commits — `8f396ac` planned tests, `13fb789d` product fix. Diff: `audit-core.ts` (+8/−2) and `run-fixtures.ts` (+124/−5).

## Changed behavior

`identityBindingFor` (audit-core.ts:1742) now reads `config_hash` from the ledger at `handoff.inputs.ledger_path` and feeds it to `siteSeed`, replacing the live `sha256(stableJsonForHash(config))`. A non-string or absent field halts `IDENTITY_BINDING_MISMATCH` naming `config_hash`. The `stableJsonForHash` import is gone (line 1745 was its only use).

## Verification against plan, design, brief

- D1–D4: seed source, field-naming halt, single-line drop, no `LedgerDocument` field — all as planned. `identityBindingFor` is reachable only via `checkSchemaValidity` ← `runNamedCheck` ← `auditContract` (lines 409/390), which already throws `MISSING_INPUTS` for absent `ledger_path`/file, so the read can never ENOENT; `as string` matches the same cast in `auditContract` (`:361`) and `heldSitesForComparison` (`:797`).
- D8 confirmed independently: the removed line was the only audit `sha256` over `network_config_path` feeding a planned artifact.
- Lock held: no migration, normalization or rewrite; `resolvePreflight` untouched; ledger schema untouched (`config_hash` stays `required` — a missing field is now caught by the audit's own halt, not schema validation, per criterion 3).
- Fixture independence (D5): `writeRendererArtifacts` reads the recorded `config_hash` from the ledger file rather than recomputing a live hash; `writeLedger` emits the literal `'hash'`, so expectations stay independent of the code under test.
- Tests: all four done-criteria have planned cases shown red on the base (`check audit-ledger-seed: 1`, `check audit-ledger-seed-config-hash: 1` at planning, with `IDENTITY_BINDING_MISMATCH` hash-mismatch output) and green on head (`check audit-ledger-seed: 0`, `check audit-ledger-seed-config-hash: 0` on `13fb789d`). The C2 kept-failure case passed on base and head as designed.
- `akrogon verify`: `verify leaf 13fb789d…: green` (`check-cheap-1792846687832-2374213.log`).
- Docs: `SKILL.md` and `kit/quickref.md` name neither the binding check nor `config_hash` (grep); the plan's "no docs affected" line holds. No `AREA.md` in the diff.

## Findings

Fixes: none.

Nits: none held for record — the `expectHalt` signature growth and the plan's `update_cycles` note vs. the schema (optional under 0.4.0) are word-level, not behavioral.

## Verdict

ready
