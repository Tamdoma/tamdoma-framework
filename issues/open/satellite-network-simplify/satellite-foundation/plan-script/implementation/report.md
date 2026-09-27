# Implementation report: plan-script

Base: `409eb0264` (fixture-network head). Committed head: `6842cb004` on branch `plan-script`.
Worktree clean at handoff. 12 sub-briefs, all worker returns folded below.

## Changed files and reasons

Ledger core (brief-1):
- `workspaces/seo/satellite-network/schemas/ledger.schema.json`: `_schema_version` const to enum
  `[0.3.0, 0.4.0]`; `update_cycles` field with 0.3.0 exclusion via
  `then: {properties: {update_cycles: false}}` (Ajv `strictRequired` rejects the `not/required` form).
- `workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `LedgerSchemaVersion`,
  `newLedgerHeader`, `createNetworkLedger`, `updateNetworkLedger` (lock moved from deploy),
  `assertValidSatelliteConfig`; all 8 writers run inside the primitive with unchanged mutations.
- `workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts` (new): six commands, each
  calling the named helper.
- New tests: `test/{ledger-schema,satellite-ledger-core,satellite-ledger-cli}.test.ts` (22 tests).
- Fixture-only repairs in `hooks/tests/*` and `test-satellite-network-blueprint.ts` (schema-invalid
  fixtures now validated).

Writer migration (brief-2):
- `audit-io.ts`, `teardown-core.ts`, `run-drip-cadence.ts`, deploy `ledger.ts`: all ledger writes
  route through the primitive; deploy lock + version upgrade deleted; async propagation into audit
  entry scripts. Seven teardown root fields added to the schema so teardown writes validate.
- New tests: `test/{satellite-ledger-write-paths,satellite-ledger-instructions,
  satellite-ledger-concurrency}.test.ts`; `package.json` wires all three into `framework:verify:core`.

Producers (brief-3):
- `domain-purchase-core.ts`: `effectiveSiteDomain` (+ `SiteDomainConfig` export and widened config
  view in `satellite-ledger.ts`); 3 fixture cases.
- `generate-persona.ts`: `hashIndex` export only.
- `generate-sitemap.ts`: whole-`QuestionRecord` draw, record slug/text, group-cluster parent,
  `QUESTION_RECORD_FIELD_MISSING` / `QUESTION_GROUP_CLUSTER_MISSING`; byte-freeze test for the three
  non-local_qa types; `local_qa` acceptance leg rerouted to coherent fixtures.

New skill (briefs 4-7, 9):
- `arch-plan-satellite-network/scripts/{schema-mapper,link-allocator,slot-planner,init,
  network-plan}.ts` + `test/*.test.ts` (24 + 22 + 6 + 14 + 12 tests) + `SKILL.md` (medium pin).
- `renderSiteSchema` and `allocateSiteLinks` carry optional args beyond the pinned interfaces
  (`client`/`providers`; `clientName`/`link_payload_config`/`excluded_slugs`/`now`) — backward
  compatible, required by template tokens and placement rules.
- `design-bootstrap-image-slots`: `slot-plan.schema.json` (new), `build-image-model.mjs` and
  `load-model.mjs` read the slot plan, parity test, pipeline-contract updates.

Cycles (brief-8): `lib/{update-cycle,deployed-snapshot}.ts` verbatim per design + 20 tests.

Docs (brief-10): page-schema preimage/re-derivation wording (3 files), purchase citations + CLI
rewrites (3 files), decommission CLI rewrite, image-slot claim updates (3 files), workspace README
version line, reference-index count 81→82, regenerated context-loading-coverage row, pins-test counts.

Fixture (brief-11): runner schema/link steps real via `runInit`/`runPlan`; recorded outputs deleted;
`tools/record-model-artifacts.ts` re-records downstream model bytes from real plan output; pools
curated (question_detail=38, de-dashed slugs, `albuquerque-az` keys, `citations.json` 260 records);
planned-name `site_url` in build and deploy preflight.

Enum repair (brief-12): five OWNER_TABLE entries in `verify-satellite-vocabulary-enums.ts`
(`tear_down_state` pinned; `LedgerState` is unexported/double-quoted so the extractor cannot resolve it).

B's direct repairs: reverted brief-10's `low` oracle entry + `effort-check.md` (plan Implementation
notes, 2026-09-26: the approved effort table requires `medium` for this unlisted skill until a paired
check passes; `skill-effort-pins.test.ts` enforces default-medium). Deleted worker-5's stray root logs.

## Commands run with results

- `bun run test:satellite-fixture-network` → PASS: 17 steps, determinism 350 files / 0 mismatches,
  CONTRACT/BOUNDARY/NEGATIVE all PASS.
- `bun run hooks:typecheck` → clean. `bun run skills:scan` → compliant=83, failures=0.
  `bun run contracts:verify` → ok (pre-existing backlink-portfolio warnings).
- `bun test` on every new test file → green (counts above); each worker pasted red→green evidence
  under `.temp/brief-N/` (gitignored).
- Full `framework:verify:core` with only the lint leg removed → exit 0 (`/tmp/verify-nolint3.log`).
- `bun run framework:verify` (literal) → blocked by 9 biome errors in
  `.claude/hooks/infrastructure/*`, files and `biome.json` byte-identical to base (proven via
  `git status`); 0 errors in the 62 leaf-touched source files. Pre-existing, out of scope.
- `bun install` was run once to restore the missing astro binary (environmental; no tracked change).

## Review items (deviations and judgment calls)

- R1 Brief-2 added seven teardown root fields to the ledger schema (brief-1 flagged the collision).
- R2 Brief-9 does not pass `expert_name` to `renderSiteSchema` (passing it would trip the Person
  purity gate); local_qa expert rendering degrades. No criterion pins this behavior.
- R3 Brief-9 invented `PLAN_PEER_INPUT_MISSING` for cycle-opening a never-planned site with peers.
- R4 Brief-9 stages `generatePersona` output at `*.plan-tmp` and patches log paths (non-atomic producer).
- R5 Init reads `--control-root/ledger.json` but creates via the resolved spec-root path; divergent
  roots would split brain (tests coincide via `TAMDOMA_TEST_SPEC_ROOT`). No guard added.
- R6 Fixture pools renamed `albuquerque-nm` → `albuquerque-az`: per-site region derives from network
  geography (the config schema has no per-site region), so the key follows the config. Distinct keys
  preserved; two-city criterion met.
- R7 `tear_down_state` enum is pinned, not owner-linked (see brief-12).

## Known limitations

- Concurrent plan runs on one network are unfenced (plan open limitation; stated once in SKILL.md).
- Single-region networks only: site region derives from network-level geography; multi-region
  networks are not expressible in the current config schema (R6).
- Invalid pool slugs (e.g. trailing `-`) crash `titleize` untyped instead of halting typed; pools
  must be curated valid (fixture pools are).
- `tear_down_state` pin needs hand updates if teardown-core's union changes (R7).
- No live paired effort trial has run; the skill ships `medium` per the table.

## Unverified criteria

- A17 literal `bun run framework:verify`: blocked by the pre-existing lint errors above; every other
  leg verified green. All other criteria A1-A16 verified by the listed tests.

## Repair round 1 (check.fix)

Before: `6842cb004`. After: `1634953b9`. Two workers (briefs 13-14, sequential).

- A-F1: `load-model.mjs` falls back to in-memory `planImageSlots` derivation when
  `slot-plan.json` is absent (legacy v1 + targeted subroutines work unchanged); present-file
  behavior identical; SKILL.md/quickref/subroutines document read-when-present.
  Correction recorded: the legacy halt was typed `MISSING_INPUT`, not untyped ENOENT.
- B-F1: `allocateSiteLinks` takes required config `siteId`; link-plan/dilutors `site_id` pinned
  to `site-1` style; link-id derivation untouched.
- B-F2: pass 2 split into stage+drift-check-all then rename-all; two-site atomic-drift test
  proves no final-path change (bytes + mtimes) on a later-site halt.
- B-F3: `persona.id` → `persona_id` in entity-intake.md:38.
- Nits done: A-N1 (0.4.0 gate), A-N2 (control-root guard on init+plan), B-N1 (seeds before
  create), B-N2 (scope-collapse comment), B-N3 (typed CLI JSON halt), B-N4 (CLI-only reword).
  A-N3/A-N4 intentionally untouched (reviewer-marked correct/harmless).
- Verification: 103 plan/ledger tests pass; full verify chain minus pre-broken lint exit 0
  (`/tmp/verify-repair1.log`); fixture determinism 350/0.
