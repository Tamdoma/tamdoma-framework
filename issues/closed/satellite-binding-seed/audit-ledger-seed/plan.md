# Plan: audit-ledger-seed

Synthesis: `debate: "no"` (state.yaml), so this plan derives directly from `brief.md` and `design.md` (both read at pass start). Standing design confirms: no model or outside stage, no live run, no machinery; proof is the audit's own fixture tests at the `runNamedCheck`/`runPerSite` boundary.

## Read-first paths

- `issues/open/satellite-binding-seed/audit-ledger-seed/brief.md`, `design.md` — scope, done-criteria, binding decisions (Q1 1a verbatim)
- `issues/chart/satellite-binding-seed/forks/binding-seed.md` — source of the taken decisions and the operator lock (nothing migrated/normalized/rewritten)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `identityBindingFor` (`:1737`–`:1757`), `checkSchemaValidity` (`:1714`), `auditContract` (`:355`), `runNamedCheck` (`:406`), `failPerSite` (`:499`), `LedgerDocument` (`:289`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `readJson`, `appendPhaseLogEvent` (`:45`), `readConfig` (`:68`)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — `siteSeed` (`:52`), ledger `config_hash` written at `:307`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `seed: siteSeed(configHash, siteId)` (`:919`, `:946`), `seedHex` passed to the schema writer (`:972`)
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` — `identityBindingHash` (`:248`), `_identity_binding_hash` emit (`:451`)
- `.claude/skills/_shared/libraries/build-record.ts` — `ledgerBuildContract`, `BuildRecordHalt` (halt-code precedent for naming the field)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `config_hash` required, `type: string` (`:10`, `:45`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `writeLedger` (`:416`), `writeRendererArtifacts` (`:715`), `makeSite` (`:626`), `expectHalt` (`:1243`), identity-binding case (`:3733`), effective-geography case (`:2986`)
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — calibration workflow the defect blocks (`THRESHOLDS_NOT_CALIBRATED` then rerun audit)
- `learnings/LESSONS.md` — 2026-09-30 fixture-pins lesson (in-process `CLAUDE_PROJECT_DIR` pin + `chdir` is the existing, correct mechanism; `run-fixtures.ts` already does it)

## Decisions

- D1. `identityBindingFor` seeds `siteSeed` from the ledger's recorded `config_hash`, never the live config hash. Read `handoff.inputs.ledger_path` via `resolveRepoPathField`, `readJson`, take `config_hash`. Presence and file existence are already guaranteed upstream: every path into `check-schema-validity`/`identityBindingFor` passes `auditContract` (`runNamedCheck:409`, `resolvePreflight:391`, `runNetworkComparisonStrict:844`), which throws `MISSING_INPUTS` for an absent `ledger_path` or ledger file. No fallback to a live hash — that is the defect (lock Q1 1a).
- D2. Missing or non-string ledger `config_hash` halts `IDENTITY_BINDING_MISMATCH` with `config_hash` named in the message (format `<ledgerPath>: config_hash missing` / `expected string, got <typeof>`). Existing halts in the same function use `IDENTITY_BINDING_MISMATCH` for binding inputs that cannot be re-derived; naming the field follows `BuildRecordHalt`'s field convention. This code is a behavior change (criterion 3) — a non-`AuditHalt` `Error` would pass `runPerSite`'s catch unwrapped and lose the halt code.
- D3. Identity inputs stay live (unchanged): `site.entity_intake ?? null`, `persona.persona_id`, `effectiveSiteGeography(config, siteId)`. The drop is a single line: `const configHash = sha256(stableJsonForHash(readJson(...network_config_path)))` becomes `const configHash = ledgerConfigHash(...)`. Remove the `stableJsonForHash` import — it has no other use in audit-core (line 1745 is the only use).
- D4. `LedgerDocument` (`audit-core.ts:289`) does not gain a `config_hash` field; `identityBindingFor` reads `{ config_hash?: unknown }` locally. `LedgerDocument` is the `phase_log`-typed shape used by `validateLedgerDeliverables`; the binding read is its own narrow type, keeping the field's `unknown` state until checked.
- D5. Fixture model: `run-fixtures.ts` `writeRendererArtifacts` derives the binding's seed by reading `config_hash` from the ledger file at `ledgerPath` — the recorded plan-time hash, independent of the code under test (it previously recomputed `sha256(stableJsonForHash(liveConfig))`, which the design forbids keeping). `writeLedger` already writes `config_hash: 'hash'`, so `siteSeed('hash', siteId)` is the fixture's plan-time seed. The effective-geography case's inline expectation (`run-fixtures.ts:3003`) reads the ledger `config_hash` instead of hashing the config. No other spot derives expected bindings.
- D6. JSON-LD binding coverage: `SiteOptions` gains `ldBinding?: boolean`; `writeRendererArtifacts` embeds the already-computed `_identity_binding_hash` into each dist page's JSON-LD payload before computing `distHash`, only when the option is set. Dist bytes and `input_hashes` stay self-consistent because injection happens inside the same writer. No reorder of `makeSite`.
- D7. Criterion-4 semantics: the identity-binding read writes nothing; the proof asserts the ledger, config and schema files byte-identical around `runNamedCheck('check-schema-validity', ...)` (a check-only entry that never reaches `appendPhaseLogEvent`) and an unedited `runPerSite` result unchanged. On the full `runPerSite` path the audit's standing phase-log append is a declared ledger write, not part of this leaf — the criterion is proven at the check boundary plus the unchanged unedited run.
- D8. Open for the plan (design's question) — resolved: `identityBindingFor` (`audit-core.ts:1745`) is the only audit check that hashes the live config and compares it to a planned artifact. `grep` of `sha256(` in audit-core shows every other use is a run id, output hash, content shingle, or sort key — none re-hash `network_config_path` or compare to a plan artifact. `assertFitCurrent`/`configHash` in `network-plan.ts` are the planner, not the audit. Change only `identityBindingFor`.
- D9. `expectHalt` gains an optional `messageIncludes?: string` parameter (mirrors `runPerSiteExpecting`'s existing optional args at `:2952`) so criterion 2's "naming the site" and criterion 3's "naming the field" are asserted in place.
- D10. New fixture cases live in `run-fixtures.ts` beside the existing `'IDENTITY_BINDING_MISMATCH'` expectHalt (`:3733`), reuse `reset()`/`writeLedger`/`makeSite`/`perSiteHandoff`/`networkHandoff`, and write `update_cycles: []` on any ledger JSON edited by hand (schema `additionalProperties` where applicable — the handoff-side handoffs already do this).

## Needed interfaces

- None exported. `identityBindingFor` stays private; the ledger read is a local `readJson<{ config_hash?: unknown }>` guarded by `typeof`.
- Fixture-side: `SiteOptions.ldBinding?: boolean` (D6), `expectHalt` fourth arg (D9).

## Wave checklist

One unit. Serial-solo: A implements the plan itself.

- U1 `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (D1–D4) + `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (D5, D6, D9, new cases D10). Owns both surfaces per the design's "Owned surfaces" (audit-core `identityBindingFor` and its tests are one leaf); no second unit is possible because the fixture edits must land in the test commit and would be red under an unchanged audit only in the committed new cases — mixing units would split one logical change across two commits.

No shared test resource (all runs are in-process fixture runs on the temp scratch root). No docs affected: `SKILL.md` and `kit/quickref.md` name no halt codes or seed source for the binding check (verified by grep); one optional quickref line for `IDENTITY_BINDING_MISMATCH` is not required by any criterion.

## Criterion proofs

- C1 (non-identity-only config drift passes schema + JSON-LD binding for every site):
  - New case `captureCase('identity binding passes after non-identity config edit', ...)`: `reset()`; `makeSite('site-1', { ldBinding: true })`; `makeSite('site-2', { pages: 2, ldBinding: true })`; apply a non-identity edit to `satellite-network-config.json` (change `lighthouse_sample_size_per_site`, `sitemap_lastmod_band_days_min`, and add a `drip_cadence` block — the calibration fields `resolvePreflight` orders edited, #384's exact scenario); `runPerSite` both sites; `runNetworkComparison`; assert `overall_status === 'pass'`/`'pass'`.
  - Boundary observed: `checkSchemaValidity` compares `schema.json._identity_binding_hash` and each embedded JSON-LD `_identity_binding_hash` against the re-derived value; on the old code this halts because the ledger seed and live-hash seed diverge.
  - Command: `akrogon run-check --name 'audit-ledger-seed' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'identity binding'`
  - Planned red: recorded below.
  - Size: seconds. Rerun trigger: any edit to `identityBindingFor`, `writeRendererArtifacts`, or `siteSeed`.
- C2 (identity edit still halts `IDENTITY_BINDING_MISMATCH` naming the site):
  - New case `captureCase('identity binding halts on identity edits', ...)`: `reset()`; `makeSite('site-1')`; for each of four edits — `target_city: 'Sierra Vista'`, `sites[0].region: 'WA'`, `entity_intake` added to the site entry, `persona.json` `persona_id` rewritten — restore base state, apply the edit, and call `runNamedCheck('check-schema-validity', perSiteHandoff('site-1', siteRoot))`; assert `AuditHalt` with `code === 'IDENTITY_BINDING_MISMATCH'` and message including `'site-1'`.
  - Green on the base code today (kept failure, design): it halts because the live hash also changes; proven for the post-fix code where the ledger seed is stable so only the live identity inputs differ.
  - Command: same `audit-ledger-seed` run (`--only 'identity binding'` covers it).
  - Size: seconds. Rerun: identity-input list changes.
- C3 (missing or non-string ledger `config_hash` halts naming the field, incl. where the live hash would have matched):
  - New case `captureCase('missing config_hash halts naming the field', ...)`: `reset()`; `makeSite('site-1')`; rewrite `ledger.json` without `config_hash`; `expectFieldHalt` asserts `IDENTITY_BINDING_MISMATCH` with `'config_hash'` in the message.
  - Sub-case (live-hash-match proof): a second `captureCase` builds the site while `config_hash` is set to `sha256(stableJsonForHash(readJsonFile(configPath)))` (the live hash), then rewrites the ledger with `config_hash: 42` (non-string) and asserts the same field-naming halt — under the old code this audit would pass, so the case is red on the base.
  - Command: same `audit-ledger-seed` run (`--only 'config_hash'` covers the pair).
  - Planned red: recorded below.
  - Size: seconds. Rerun: ledger-read changes.
- C4 (unedited audit result unchanged; audit writes no ledger/config/schema bytes):
  - New case `captureCase('identity binding audit writes no config, ledger or schema bytes', ...)`: `reset()`; `makeSite('site-1')`; snapshot bytes of `satellite-network-config.json`, `ledger.json`, `02-schema/schema.json`; apply the same non-identity edit as C1; run `runNamedCheck('check-schema-validity', ...)`; assert the three files byte-identical and the check result `status === 'pass'` (old code: halts, red). The unedited-run half is covered by the standing 'byte-identical' + renderer-contract cases re-green under the fix.
  - Command: same `audit-ledger-seed` run (included in `--only 'identity binding'`).
  - Size: seconds.

Proof-command note: `run-fixtures.ts` (the leaf's own test runner) exists at `AKROGON_BASE`; `--only <substring>` is its committed filter (`:146`). No new proof machinery needed. `test:audit-satellite-network` (`package.json:32`) remains the merge-adjacent suite the leaf re-greens; it is not a per-criterion command.

## Planned red evidence

Recorded on the unmodified base (HEAD `89cec729`), test file staged but uncommitted, `akrogon run-check` lines:

- `check audit-ledger-seed: 1 implementation/check-audit-ledger-seed-1792846517165-2222336.log` (`--only 'identity binding'`):
  - FAIL `identity binding passes after non-identity config edit` (C1): `site-1/02-schema/schema.json: e2c9f056…52ae != 806d8d94…8bbd` — `IDENTITY_BINDING_MISMATCH` thrown by `identityBindingFor` (audit-core.ts:1753) because the audit re-derived the seed from the drifted live config while the fixture wrote the binding under the ledger's `config_hash`. Intended red.
  - FAIL `identity binding audit writes no config, ledger or schema bytes` (C4): `schema.json: e2c9f056…52ae != 31373ba7…b2c9` — the same live-hash halt fires inside `runNamedCheck('check-schema-validity', …)` before the byte-identity assertion. Intended red.
  - FAIL `identity binding re-derives shared effective-site geography` and `renderer contract payload and identity binding` (pre-existing cases): same `IDENTITY_BINDING_MISMATCH` signature — the fixture now seeds from the ledger's `config_hash: 'hash'` while the base audit still hashes the live config. Expected collateral red; both re-green under the fix since both sides then derive `siteSeed('hash', siteId)`.
  - PASS `identity binding halts on identity edits` (C2): kept failure, as designed — target_city, region, entity_intake and persona_id edits each halted `IDENTITY_BINDING_MISMATCH` naming `site-1`.
- `check audit-ledger-seed-config-hash: 1 implementation/check-audit-ledger-seed-config-hash-1792846548948-2263023.log` (`--only 'config_hash'`):
  - FAIL `missing config_hash halts naming the field` (C3): the check halted `IDENTITY_BINDING_MISMATCH` but the message was `schema.json: e2c9f056…52ae != 6dd8a0ff…b987` — a hash mismatch, never naming `config_hash`. `expectHalt`'s new `messageIncludes` assertion is what went red.
  - FAIL `non-string config_hash halts naming the field even when the live hash would match` (C3 sub-case): `action did not halt with IDENTITY_BINDING_MISMATCH` — the audit passed because the fixture bound the site under the live config hash, exactly the "no live fallback" scenario the lock requires.

## Operator blockers

None. `akrogon status audit-ledger-seed` printed no `Missing:` lines; `env_names: []`; no `grants[]` or `produces[]` operations exist in this leaf.
