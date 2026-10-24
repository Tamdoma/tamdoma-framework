# Plan: legacy-config-compat

Slot A synthesis. `debate: no`, so this integrates the brief, the locked design and the live checkout directly. No operator questions.

## Decisions

- D1 — Schema accepts the four retired `drip_cadence` keys as optional `deprecated: true` properties with their dda95eaaa~1 types: `banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern` (string, minLength 1) and `page_inventory_freshness_threshold_days` (integer, minimum 1). `banned_outbound_domains` leaves `required`; `additionalProperties: false` stays.
- D2 — Exactly one ban source, expressed in the `drip_cadence` block as `allOf: [{ anyOf: [required banned_outbound_domains, required banned_outbound_domains_path] }, { not: { required: [banned_outbound_domains, banned_outbound_domains_path] } }]`. The `anyOf` arm is the neither-refusal, the `not` arm is the both-refusal; each names `/drip_cadence` as the failing path. A single `oneOf` was rejected because its failure cannot distinguish neither from both.
- D3 — One ban resolver in `proposal-inputs.ts`: `bannedOutboundDomains(drip: DripCadenceConfig): readonly string[]`. Signature changes from the inline array to the whole `drip_cadence`. Inline array returns the existing deduped lowercased list. Path form resolves `resolve(repoRoot(), banned_outbound_domains_path)` — absolute used as given, relative against the repo root via `detectRepoRoot` (`CLAUDE_PROJECT_DIR` honoured) — then reads `{ "domains": string[] }`. Refusals: both present `INVALID_INPUT` naming both keys; neither present `MISSING_INPUT` naming both keys (keeps the existing `banned_outbound_domains` substring); missing file `MISSING_INPUT` naming the resolved path; unparseable JSON or no string `domains` array `INVALID_INPUT` naming the resolved path. `[]` either form is a valid empty policy (drip-inputs Taken 3). The resolver double-checks the source pair because the engine and proposal-context read config JSON raw, bypassing the schema; they are the cadence boundary criterion 5's "before any cadence write" names.
- D4 — Call sites pass the cadence block: `proposal-context.ts:59` `bannedOutboundDomains(cadence)`, `run-drip-cadence.ts:442` `bannedOutboundDomains(config.drip_cadence)`. `DripCadenceConfig` gains `banned_outbound_domains_path?: string`; the three read-never keys stay out of the type (YAGNI).
- D5 — `run-satellite-update-replay.ts` stays unchanged. Its only config source is the pilot-trials snapshot, whose `drip_cadence` is the canonical inline shape (verified: inline `banned_outbound_domains`, no legacy path key). The replay can never meet a legacy config, so its inline-array assertion stays.
- D6 — Frozen fixtures committed under `.claude/workspaces/seo/satellite-network/test/fixtures/frozen-configs/`, kept apart from `examples/` so no authoring script can rewrite them: `pre-dda95eaaa.satellite-network-config.json` (bytes of `test/fixture-network/control/satellite-network-config.json` at `dda95eaaa~1`, `_schema_version` 0.6.0, legacy drip keys) and `inline-0-6-0.satellite-network-config.json` (same file at HEAD, inline list plus deprecated `approved_*_pool_path` keys).
- D7 — `readSatelliteConfig`, `assertValidSatelliteConfig` and all hashing (`configHashOf`, `network-plan` config hash, audit `identityBindingFor`) take no code change. The schema change is permissive-only and the config object is never rewritten, defaulted or deleted, so `config_hash`, `siteSeed` and `_identity_binding_hash` hold byte-for-byte. Criterion 2 is the proof.
- D8 — In-process tests pin the repo root with `resetRepoRootCache()` then `setRepoRootOverride(root)` plus `TAMDOMA_TEST_SPEC_ROOT`, and reset again in `afterAll` — `detectRepoRoot` caches the first root per process and `createTempProjectRoot` alone does not clear it (lesson 2026-09-28 repo-root cache; the override binds until the next cache reset).
- D9 — README `## Schema Version` gets one sentence for the 0.6.0 deprecated-key compatibility (the `## Drip Cadence Contract` paragraph stays truthful: it already says only that the block declares the `banned_outbound_domains` policy).
- D10 — No new runner, no `package.json` change. Proofs land inside the existing `test:satellite-network` and `test:drip-cadence` suites, which `framework:verify` already runs; `checks`/`merge_checks` are untouched.
- D11 — Open-for-plan answers: the repo-root helper is `repoRoot` re-exported from `.claude/hooks/infrastructure/paths` (already in the cadence module graph via `network-paths.ts`, no new dependency); `run-satellite-update-replay.ts` stays per D5.

## Read-first

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`drip_cadence` block)
- `git show dda95eaaa~1:…/satellite-network-config.schema.json` for the historical key shapes
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`assertValidSatelliteConfig`, `readSatelliteConfig`)
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` (`DripCadenceConfig`, `bannedOutboundDomains`, `assert`, `DripCadenceError`)
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts`, `run-drip-cadence.ts` (call sites)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot`, `setRepoRootOverride`, `resetRepoRootCache`, `TEST_SPEC_ROOT_ENV`)
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (fixture harness: `regenerate`, `patchConfig`, `runExpectFailure`, `hashedRunPaths`)
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` (in-process env-pin precedent)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`siteSeed`), `schema-mapper.ts` (`identityBindingHash`), `network-plan.ts` (`runPlan` hash refusal)

## Interfaces

- `bannedOutboundDomains(drip: DripCadenceConfig): readonly string[]` in `proposal-inputs.ts`.
- `DripCadenceConfig` gains `readonly banned_outbound_domains_path?: string`.
- `repoRoot(): string` from `.claude/hooks/infrastructure/paths` (re-export of `_shared/libraries/repo-paths`).

## Units and waves

Two units, disjoint owned paths, no shared test resource, no ordering — one wave of two.

### U1 — Schema legacy keys

Owns: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`, `.claude/workspaces/seo/satellite-network/README.md` (Schema Version section only).

- Return the four retired keys as optional deprecated properties per D1; drop `banned_outbound_domains` from `drip_cadence.required`; add the D2 source guard.
- README: one sentence in `## Schema Version` that 0.6.0 accepts the four deprecated `drip_cadence` keys, only `banned_outbound_domains_path` still read.
- Criteria: 1, 2 (reader acceptance leg), 5 (schema side), 7.

### U2 — Ban resolver and call sites

Owns: `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts`, `proposal-context.ts`, `run-drip-cadence.ts`.

- `bannedOutboundDomains` per D3; `DripCadenceConfig` per D4; both call sites per D4.
- Criteria: 3, 4, 5 (cadence side), 6, 7 (resolver over frozen configs).

The criterion tests are committed on this branch during planning: the new file `.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`, the two frozen fixtures, and added cases in `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (`Test-Change` trailer on its commit).

## Criterion proof map

| # | Criterion result | Proof command (run via `akrogon run-check`) | Boundary, before/after, failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Frozen legacy bytes pass both readers | `bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts` | `readSatelliteConfig` + `assertValidSatelliteConfig` on the committed pre-dda95eaaa bytes inside a pinned temp root. Before: `SATELLITE_CONFIG_SCHEMA_MISMATCH` (base red recorded below). After: parses. Catches a regression that re-refuses real legacy configs. | seconds | any edit to the schema `drip_cadence` block or the config readers |
| 2 | Read preserves bytes, hash, seed, binding; edited copy refused by the plan | same command | File sha256 before/after `readSatelliteConfig`; `sha256(stableJsonForHash(parsed))`, `siteSeed(configHash,'site-1')`, `identityBindingHash(intake,'fixture-persona',geo,seed)` equal pre-read values. Spawn `bun network-plan.ts --config <edited copy> --control-root … --artifact-root …` against a ledger holding the unedited hash: exit≠0 with `CONFIG_HASH_MISMATCH`. Catches silent config normalization and hash drift. | seconds | config readers, hash-canonical, `network-plan.ts` input handling |
| 3 | Legacy path publishes into `banned_domains`; engine rejects target `BANNED_DOMAIN_TARGET`; same for inline | `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` | Patch fixture config to legacy path shape, write a domains file listing `banned.example`; spawn `proposal-context.ts`, assert `banned_domains` contains it; mutate recorded proposal to target `banned.example`, engine refuses `BANNED_DOMAIN_TARGET`. Inline leg already covered by existing fixture case + `run-real-inputs` C3. Catches a resolver that drops or ignores the path policy. | ~1 min | resolver, proposal-context, engine policy |
| 4 | Relative path resolves against repo root under foreign cwd; absolute used as given | `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` | Spawn the engine with `cwd` set to a fresh temp dir (no matching file there) and `CLAUDE_PROJECT_DIR`=fixture root: dry run exits 0. Repeat with an absolute path. Catches cwd-relative resolution. | ~1 min | resolver path base, `repoRoot` wiring |
| 5 | Refusals before any cadence write, cause named | both commands | Schema side (legacy test file): config with both keys, and with neither, fail `assertValidSatelliteConfig` naming `/drip_cadence`. Cadence side (run-fixture): both-keys and neither-key configs and missing/malformed-domain files fail the engine dry run naming keys or path, `runExpectFailure` byte-safety on ledger/proposal/log. Acceptance: inline `[]` (existing C3) plus `{"domains":[]}` file run green. Catches silent policy loss and half-enforcement. | seconds–1 min | schema guard, resolver refusal arms |
| 6 | Retired keys accepted and never read | `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` | Legacy config whose `site_domain_list_path`/`page_inventory_path_pattern`/freshness keys point at missing files: engine dry run exits 0. Catches a reader resurrecting the retired inputs. | ~1 min | cadence input reads |
| 7 | Frozen configs gate the next schema change | `bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts` inside `test:satellite-network`; merge gate `framework:verify` | Both frozen files pass `readSatelliteConfig`, `assertValidSatelliteConfig` and the resolver. Deliberate break: adding any new required `drip_cadence` property turns the suite red (verified at planning, recorded below). Catches a required-field addition silently breaking mid-blueprint networks. | seconds (suite minutes at gate) | schema edits; the break check reruns whenever the schema changes |

Recorded-output rule: no model or outside stage; nothing to record or replay.

## Deliberate-break and base evidence

- Criterion 1 base red, observed on `akrogon run-check --name legacy-config-readers` (run d4b2efdf-ad01-4f3b-bdcb-766cc3d5d096, `check legacy-config-readers: 1` at `implementation/check-legacy-config-readers-1792447185608-1250482.log`): `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: …/satellite-network-config.json: _schema_version=0.6.0: first failing path /drip_cadence: must have required property 'banned_outbound_domains'` on the frozen pre-dda95eaaa bytes — 5 fail, 4 pass. The four passes are the dual/neither/dual-resolver refusal arms that already halt for a different reason at base; they are new-behavior assertions shipped green.
- Cadence base red on `akrogon run-check --name legacy-config-cadence` (`check legacy-config-cadence: 1` at `implementation/check-legacy-config-cadence-1792447195586-1253713.log`): `proposal-context.ts` exits `MISSING_INPUT: drip_cadence.banned_outbound_domains` on the legacy path config — the resolver today accepts only the inline array. Every pre-existing run-fixture case before the added block stayed green.
- Criterion 7 break observed: a transient required `deliberate_break_probe` on `drip_cadence` turned both frozen-config reader tests red (`SATELLITE_CONFIG_SCHEMA_MISMATCH … must have required property`); the schema edit was reverted after the observation.

## Docs affected

- `.claude/workspaces/seo/satellite-network/README.md` `## Schema Version`: one sentence (D9). No agent or skill doc names the retired keys (runbook assertions in `run-real-inputs.ts` already keep it clean).

## Implementation notes

- 2026-10-20: Repair F1 by aligning the producer SKILL.md, preflight subroutine and quickref with the shared context's resolved ban policy, including empty policies; brief What requires the legacy config to run the producer unchanged and design decision 1 accepts either ban source.
