# Plan: cadence-inputs

Debate is off (`debate: "no"`); this synthesis derives directly from the locked design and live surfaces.

## Decisions

- **D1** — Design's open question, ban policy key: `drip_cadence.banned_outbound_domains`, an inline `string[]` inside `satellite-network-config.json`. `[]` is valid. A missing key or a non-array value fails `MISSING_INPUT` naming `drip_cadence.banned_outbound_domains`. The config file itself failing schema validation stays with `assertValidSatelliteConfig` consumers.
- **D2** — CLI: `--network-id <id>` replaces `--network-root`. The engine resolves config via `networkConfigPath`, ledger via `networkLedgerPath`, site roots via `siteArtifactRoot` (all `network-paths.ts`). The audit log moves to `<controlRoot>/drip-cadence.log.jsonl`; the canned dir stays `<controlRoot>/../canned-llm-output` (sibling of the network dir, matching update-replay's existing `cannedDir`). `config.network_id === networkId` is asserted `NETWORK_ID_MISMATCH` immediately after config read, before the ledger read. No path-override flags.
- **D3** — Exclusion sources: `bannedDomains` comes only from `drip_cadence.banned_outbound_domains`; `siblingDomains` comes only from `ledger.sites[].domain.name` (lowercased, non-empty). The pool envelope's `banned_domains`/`site_domains` fields become unread by the engine — they stay schema-required until cadence-ideation retires the envelope (locked decision 6). The `banned-domain list is empty` / `site-domain list is empty` asserts and both file reads are deleted.
- **D4** — Pool paths (`approved_authority_pool_path`, `approved_dilutor_pool_path`) resolve through `resolveRepoPathField` so canonical `.spec/...` and repo-relative spellings both resolve under the detected repo root.
- **D5** — `config_hash` refusal (init.ts:105 pattern): `sha256(stableJsonForHash(config)) !== ledger.config_hash` halts `CONFIG_HASH_MISMATCH` naming the ledger path and both hashes, checked after the frozen-ledger and open-cycle checks, before any pool read. Covers the "wrong-network or stale config fails before any write" half of criterion 5.
- **D6** — Published-set check: for each `full`-classified site, when `currentSnapshot` returns a snapshot, every `pages[].slug` of the snapshot tree's `04-content/weave-manifest.json` must appear in the live sitemap, the live weave manifest, and `04-content/pages/<slug>.md`; failure is `PUBLISHED_PAGE_MISSING` naming site and slug. Runs in the prepared loop for both dry and wet paths. No deployed snapshot (live site never deployed) leaves `baselineFor`'s existing gate untouched.
- **D7** — Schema: `drip_cadence` drops `page_inventory_freshness_threshold_days`, `page_inventory_path_pattern`, `banned_outbound_domains_path`, `site_domain_list_path` from `required` and `properties`, and gains required `banned_outbound_domains` (`array` of `minLength: 1` strings). `additionalProperties: false` means every config JSON carrying a dropped key must be edited: the two example configs, `test/fixture-network/control/`, the pilot-trials snapshot stays untouched (test patches at seed time), the three hooks test fixtures (client-voice-spine seed, u7-review-net, u7-update-net), arch-differentiate page-records control config, both write-satellite-content fixture configs, and the TS literals in `cast-satellite-status-report/test/run-fixtures.ts` and `run-satellite-update-replay.test.ts`.
- **D8** — Fixture rewrite: `regenerate-fixture.ts` emits the canonical layout — `satellite-network-config.json` + `ledger.json` under `<fixture>/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/`, pools authored through `scripts/fixture-inputs.ts` `writeApprovedPools`, ban policy inline in config, no banned-domains or site-domains files. `run-fixture.ts`, `validate-schemas.ts`, and `test-satellite-network-paths.ts` move to the new CLI and layout.
- **D9** — `run-satellite-update-replay.ts`: delete `seedNetworkConfigAlias` and its call; the four-key stale-path preflight becomes an assertion that `drip_cadence.banned_outbound_domains` is an array plus the two remaining `approved_*_pool_path` existence checks. `cannedDir` already resolves the canonical location.
- **D10** — Docs: `runbook.md` names `satellite-network-config.json`, `ledger.json`, and the deployed snapshot as the cadence inputs; `README.md` leaf-15 paragraph rewritten; `admin-satellite-publish-cadence/SKILL.md` step 3 uses `--network-id`; `write-satellite-publish-cadence/SKILL.md` description, `kit/quickref.md`, and the subroutine manifests/bodies replace `network_root` with `network_id` and drop the copied-list claims. `site-domains.schema.json` and `page-inventory.schema.json` stay (blueprint gate PCC-SAT2-014 and vocabulary), but README's "consumed by publish cadence" claims for them go.

## Read-first

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — engine; parse args `:251`, config/ledger reads `:772-775`, pool/list reads `:784-792`, `validatePreflight` `:536`, `sitePages` `:347`, `baselineFor` `:378`, main loop `:820`.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkConfigPath`/`networkLedgerPath`/`siteArtifactRoot` `:4-23`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `assertValidSatelliteConfig` `:263`, `NetworkLedger`/`updateNetworkLedger`.
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — `config_hash` refusal `:105`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `drip_cadence` `:330-407` (`additionalProperties: false`).
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — fixture layout to rewrite; `test/run-fixture.ts` — the updated smoke suite; `scripts/validate-schemas.ts` — fixture validation paths.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `seedNetworkConfigAlias` `:1606`, cadence preflight `:1667-1669`, `cannedDir` `:1518`.
- `.claude/workflow/scripts/lib/satellite-trial.ts` — `restoreSnapshot` `:102`; `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` — real case input.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — snapshot layout (`revisions/<r>/tree/` mirrors the site root).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`; `hooks/infrastructure/hash-canonical` — `sha256`/`stableJsonForHash`.
- `.claude/skills/_shared/libraries/build-record.ts`, `.claude/skills/_shared/libraries/tree-hash` — synthetic deploy seeding (existing helpers).
- Docs to edit: `workspaces/seo/satellite-network/runbook.md`, `README.md` (leaf-15 `:145`), `skills/admin-satellite-publish-cadence/SKILL.md` `:33`, `skills/write-satellite-publish-cadence/SKILL.md` + `kit/quickref.md` + `subroutines/**`.
- Config fixtures to edit: `workspaces/seo/satellite-network/examples/satellite-network-config{,.local-qa}.example.json`, `workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json`, `hooks/tests/fixtures/client-voice-spine/satellite-write/seed/control/satellite-network-config.json`, `hooks/tests/fixtures/unit-outcome/{rendered-review,satellite-update}/files/.spec/workspaces/seo/satellite-network/*/satellite-network-config.json`, `skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json`, `skills/write-satellite-content/test/fixtures/{readable-outbound-links,writer-handoff-no-layout-key}/*.json`, `skills/cast-satellite-status-report/test/run-fixtures.ts` `:139`, `workflow/scripts/run-satellite-update-replay.test.ts` `:341`.
- `learnings/LESSONS.md` — leaf-artifacts-authoritative-checkout (plan lives in the registered checkout), leaf-worktree-needs-bun-install, bun-test-path-needs-dot-slash, as-unknown-cast-test-fixtures, stash-shared-across-worker-worktrees.

## Interfaces

Existing: `networkConfigPath`/`networkLedgerPath`/`networkControlRoot`/`siteArtifactRoot` (network-paths.ts), `resolveRepoPathField` (repo-paths), `sha256`/`stableJsonForHash` (hash-canonical), `currentSnapshot` returning `{meta, tree_root}` (deployed-snapshot.ts:20), `restoreSnapshot` (satellite-trial.ts:102), `updateNetworkLedger` (satellite-ledger.ts). New: `scripts/fixture-inputs.ts` `writeApprovedPools` — committed with the test.

## Units and waves

| unit | owned paths | prerequisite | shared test resource |
|---|---|---|---|
| U1 engine rewrite | `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` | — | none |
| U2 schema + config fixtures | `workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`; both example configs; `test/fixture-network/control/satellite-network-config.json`; three hooks fixture configs; `arch-differentiate-satellite-anatomy/.../page-records/control/`; both `write-satellite-content` fixture configs; `cast-satellite-status-report/test/run-fixtures.ts`; `run-satellite-update-replay.test.ts` | — | none |
| U3 docs | `workspaces/seo/satellite-network/runbook.md`, `README.md`; `skills/admin-satellite-publish-cadence/SKILL.md`; `skills/write-satellite-publish-cadence/SKILL.md`, `kit/quickref.md`, `subroutines/**` | — | none |
| U4 cadence fixture + harness | `scripts/regenerate-fixture.ts`, `scripts/validate-schemas.ts`, `test/run-fixture.ts`, `hooks/tests/test-satellite-network-paths.ts`, `package.json` (`test:drip-cadence` wires `run-real-inputs.ts`) | U1, U2 | none |
| U5 update-replay | `workflow/scripts/run-satellite-update-replay.ts` | U1, U2 | none |

- Wave 1: U1, U2, U3 (disjoint paths, plan-stable names).
- Wave 2: U4, U5 (disjoint paths; both need U1's CLI and U2's config shape).
- Not serial-solo: wave 1 holds three units.

## Done-criteria proof

Criterion tests already committed (3f024024d): `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` + `scripts/fixture-inputs.ts`. Proof command for all six: `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` (one invocation of the product at its real CLI boundary; wired into `test:drip-cadence` by U4).

| criterion | observation | boundary / before→after | size | rerun trigger |
|---|---|---|---|---|
| 1 canonical inputs | c1 block: restored pilot-trials snapshot → real `network-plan` run → labelled synthetic content/deploy → `run-drip-cadence.ts --network-id … --dry-run` exits 0 emitting one bundle per site, no files written | engine subprocess; before: `MISSING_INPUT: --network-root is required`; after: exit 0, 4 bundles | minutes (5 consumer builds) | engine input reads, fixture-inputs, snapshot changes |
| 2 ledger-derived domains | c2 block: ledger gains `site-added` (never in a copied list); pool entry on its domain fails `SATELLITE_SIBLING_TARGET` naming `added-sibling.example`; entry withdrawn → pass | preflight vs ledger sites; before: `site-domains.json` file absent → MISSING_INPUT; after: derived set | seconds inside same run | domain derivation |
| 3 ban policy | c3 block: `[]` passes; key absent → `MISSING_INPUT` naming `banned_outbound_domains`; entry on listed domain → `BANNED_DOMAIN_TARGET` | config policy read; before: file at `banned_outbound_domains_path`; after: inline list | seconds | ban-source read, validatePreflight |
| 4 published set + empty work | c4 block: last sitemap page removed → fails naming site and slug; all sites `active` + current `drip_last_run_ts` → exit 0, `bundles: []` | published-set check vs snapshot manifest; before: missing published page silently dropped; after: named failure | seconds | D6 check, eligibility |
| 5 wrong-network + refusals | c5 block: renamed config `network_id` → `NETWORK_ID_MISMATCH`; stale `config_hash` → `CONFIG_HASH_MISMATCH`; `--apply` then rerun → `UPDATE_CYCLE_OPEN`; every refusal leaves the whole consumer tree byte-identical (full-tree hash compare) | preflight ordering; before: no config/config_hash/network-id guards; after: named refusals, zero writes | seconds | check order D2/D5 |
| 6 schema + runbook | c6a: `assertValidSatelliteConfig` passes the canonical config with no page-inventory/path keys; c1 pass = cadence input boundary; c6b: runbook grep names `satellite-network-config.json` and no stale filenames | schema + doc claims; before: required stale keys; after: canonical | seconds | schema drip_cadence, runbook text |

Intended red recorded: `MISSING_INPUT: --network-root is required` at `run-drip-cadence.ts:253` on the produced tree — `check cadence-real-inputs-red: 1 implementation/check-cadence-real-inputs-red-1792278140814-908825.log`. This one check run proves every criterion's failing side at once (the engine cannot resolve any canonical input).

Existing suite kept green: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (fixture rewrite target) and `bun .claude/hooks/tests/test-satellite-network-paths.ts` — both updated to the new CLI/layout in U4; `bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` updated in U2. Blocking merge check: `bun run framework:verify:cheap` via `checks.cheap`.

## Checklist

- U1: `run-drip-cadence.ts` — `--network-id`; canonical path resolution; config-id/network-id asserts; `CONFIG_HASH_MISMATCH`; config-sourced ban policy; ledger-derived siblings; `PUBLISHED_PAGE_MISSING`; drop stale-key reads and file reads.
- U2: schema `drip_cadence`; 11 stale-key config JSONs + 2 TS literals + replay-test literals.
- U3: runbook, README, both SKILL.mds, quickref, 9 subroutine docs.
- U4: regenerate-fixture, run-fixture, validate-schemas, test-satellite-network-paths, package.json wiring.
- U5: update-replay alias/preflight.

Agent docs affected: `admin-satellite-publish-cadence/SKILL.md`, `write-satellite-publish-cadence/SKILL.md` + kit + subroutines. Human docs affected: `runbook.md`, `workspaces/seo/satellite-network/README.md`.

## Limitations

- The approved-pool envelope's `banned_domains`/`site_domains` fields stay schema-required but unread; cadence-ideation retires the envelopes (locked decision 6).
- Noncanonical `--network-root` consumers are off-route (locked decision 1/7).
- `page-inventory.schema.json`/`site-domains.schema.json` persist for other consumers.

## Human-only blockers

None. `akrogon status` shows no `Missing:` env names; the design names no credentials.

## Implementation notes

2026-10-18, discovered while writing the criterion test (constraints for workers, no decision changes):

- Bun's `child_process.spawnSync` result carries `status`, not `exitCode`; harness code spawning the engine uses `Bun.spawnSync` (existing `run-fixture.ts` pattern) or reads `.status`.
- `network-plan` and the engine read cwd-relative `.claude` files (`design-bootstrap-image-slots/data`, `arch-discover-page-schema/schema.schema.json`, prompt templates); consumer builders materialize the needed paths — already encoded in `run-real-inputs.ts`.
- The `config_hash` refusal (D5) applies on 0.4.0 cycle ledgers only: it runs after the `DRIP_APPLY_FROZEN_LEDGER` and `UPDATE_CYCLE_OPEN` guards, so the 0.3.0 frozen read path stays unchanged (T7 in `run-fixture.ts` keeps its 0.3.0 dry-run pass).
- `regenerate-fixture.ts` must write the real `config_hash` (`sha256(stableJsonForHash(config))`) into its ledger — the `"fixture"` sentinel fails D5 immediately.
- The canned dir resolves as sibling-of-control-root `canned-llm-output` (`resolve(controlRoot, "..", "canned-llm-output")`), matching update-replay's `cannedDir`; fixture canned outputs land there under the canonical layout.
