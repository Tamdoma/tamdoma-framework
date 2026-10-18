# Implementation report: cadence-inputs

Slot A, phase implement. Delegated run (implement: subagents): wave 1 = U1+U2+U3, wave 2 = U4+U5.

Base: `a050863d7` (AKROGON_BASE, == origin/main at pass start; fetch showed no movement — no rebase needed).
Head: `c292c27c6` on branch `cadence-inputs` (last commit is a trailer-only Test-Change citation commit; verify ran on the code head `8ce32d86d`).

## Commits on the branch

| Commit | Unit | Content |
|---|---|---|
| `3f024024d` | A (plan phase) | Criterion test `test/run-real-inputs.ts` + `scripts/fixture-inputs.ts` |
| `2da3b2654` | U1 (worker, cherry-picked) | Engine rewrite: `--network-id`, `network-paths.ts` resolution, config ban policy, ledger siblings, `CONFIG_HASH_MISMATCH` on 0.4.0, `PUBLISHED_PAGE_MISSING`, log/canned off control root |
| `547a910c5` | U2 (worker, cherry-picked) | Schema `drip_cadence` shape + 11 fixtures/literals to `banned_outbound_domains` |
| `e6fc70093` | U3 (worker, cherry-picked) | runbook, README, both SKILL.md, quickref, 12 subroutine docs |
| `9f4e4ae5d` | A | Test repair: `patchConfig` before the producer (producer validates schema + `config_hash` itself); `refreshConfigHash` after C3 config mutations. `Test-Change` rationale: the committed test's C3 rewrote config without refreshing `ledger.config_hash`, so D5 refused before the ban assertions; producer ordering came from `network-plan.ts:605-613` |
| `6a85f6bf9` | U4 (worker, cherry-picked) | `regenerate-fixture.ts` canonical layout, `run-fixture.ts` rewired, `validate-schemas.ts`, `verify-canned-prompts.ts`, `test-satellite-network-paths.ts`, `package.json` test:drip-cadence, `.gitignore` negation, regenerated committed fixture |
| `191d2a9de` | U5 (worker, cherry-picked) | `seedNetworkConfigAlias` deleted; replay preflight = pool paths + `banned_outbound_domains` array |
| `8ce32d86d` | A | quickref stale `network-config.json` name → canonical control config |

## Proof results

All runs on head `8ce32d86d` in the leaf worktree unless noted.

| Criterion | Proof | Result |
|---|---|---|
| C1 canonical inputs on produced network | `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` | green: `c1/c6` — dry run past config/ledger/domain/ban/page resolution; no artifacts/log on dry run |
| C2 ledger-derived domains | same | green: `c2` — `SATELLITE_SIBLING_TARGET` names `added-sibling.example` |
| C3 ban policy `[]` valid, missing fails by name | same | green: `c3` — `[]` passes; missing key `MISSING_INPUT` naming `banned_outbound_domains`; `banned.example` enforced |
| C4 published-page + valid empty | same | green: `c4` — removed published page fails naming site+slug; no-due-work run exits 0 with 0 bundles |
| C5 wrong-network/refusal byte-safety | same | green: `c5` — `NETWORK_ID_MISMATCH`, `CONFIG_HASH_MISMATCH`, `UPDATE_CYCLE_OPEN`; tree byte-identical after each refusal |
| C6 schema + runbook canonical | same | green: `c6a` schema-validates config with no page-inventory/copied-list keys; `c6b` runbook names canonical files |

Keep-green suite: `run-fixture.ts` → `drip fixture smoke: ok`; `test-satellite-network-paths.ts` → `satellite network paths: ok`; `run-satellite-update-replay.test.ts` → 26 pass; `satellite-config-gate.test.ts` → 6 pass; `verify-canned-prompts.ts` → `{"status":"pass"}`; `bun run framework:verify:cheap` in worktree → exit 0.

`akrogon verify` on committed head `8ce32d86d`: **green** — receipt `implementation/check-cheap-1792278961728-1144103.log`.

Worker-reported unit checks: U1 typecheck clean, criterion test green modulo pre-U2 schema (expected); U2 config-gate 6/6, replay 26/26, schema assert ok; U3 doc greps clean, subroutine-registry + scan-skill-shape 65 pass, scan-context-loading 96 skills; U4 three target commands green + fixture deterministic across double regeneration; U5 replay 26/26, file typecheck clean.

## Deviations and limitations

1. **Test repair** (`9f4e4ae5d`, A): two planned-test defects — config patch must run before the producer (the producer itself validates schema and `config_hash`, `network-plan.ts:605-613`), and C3's config mutations must refresh `ledger.config_hash`. Fixed under the A test-correction exception; no product behavior change.
2. **`.gitignore` negation** (U4): the canonical fixture's control root is `.spec` state by design; added `!.claude/skills/write-satellite-publish-cadence/test/fixtures/**/.spec` mirroring the unit-outcome precedent.
3. **Environment defect (transient)**: `akrogon` crashed on `unrecognized_keys reported,notes` in sibling leaf `shown-prop-coverage/state.yaml` mid-pass (~01:14, between wave-2 review and verify). No installed release writes those keys; the owner rewrote the file cleanly minutes later. All commands retried and succeeded; no leaf action taken on the foreign file.
4. **Pre-existing** (untouched): `tsc -p tsconfig.skills.json` errors in cadence scripts (`regenerate-fixture.ts:390`, `run-real-inputs.ts:308`, `run-fixture.ts:504`) and two `.mjs` declaration errors in unrelated scripts — reproduce on base, no gate covers them.
5. Pool envelopes' `banned_domains`/`site_domains` fields remain schema-required but unread by the engine — locked until cadence-ideation retires them.

## Unverified criteria

None.

## check.fix — 2026-10-18

Refresh: prior base `a050863d7`, new base `77cde526f` (origin/main moved during review); prior head `c292c27c6`, rebased head `f88d9e7dc`, repair head `5c5bf2fd2`. Prior reviewed base/head per B: `a050863d7`/`c292c27c6`; handed-off base/head: `77cde526f`/`5c5bf2fd2`.

Repair (review-B F1, Handed to A): `run-real-inputs.ts` C5 gained a wrong-network ledger case — only `ledger.network_id` changes with the config hash still valid; the run must fail `NETWORK_ID_MISMATCH` and leave the whole consumer tree byte-identical. Shown red with the ledger-id assert disabled (`wrong-network ledger must fail`), green after revert. Commit `5c5bf2fd2` (`Test-Change:` trailer citing review-B F1).

Proof on `5c5bf2fd2`: `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — all blocks green including the new wrong-ledger assertion. `akrogon verify` green — receipt `implementation/check-cheap-1792279246420-1272071.log`.

## check.fix — merge-red repairs, 2026-10-18

Merge rejected the leaf on `akrogon verify --attempt` (reproducing command recorded in `review-B.md`: `bun run framework:verify` inside the install-lock wrapper; B's memberless red run `check-verify-1792304525579-1306204.log` at head `a1fd9e974`). Reproducing command run in the leaf worktree: `bun run framework:verify` via `akrogon run-check`. Red on the rejected head, green after repairs; final rerun on the rebased head.

### Refresh

Prior reviewed base/head per B's last merge entry: `10aa51d88`/`a1fd9e974` (red stack top `141bc30a6`). Handed-off base: `10aa51d88`. Repair-chain head before this pass's refresh: `da3edd772`. Opening refresh of this pass: fetched origin; main had advanced to `2d181d46d` (28 new commits). Clean rebase; new base `2d181d46d`, new head `a6963eb2e`. Reproducing command rerun on `a6963eb2e`: `check repro-framework-verify-8: 0 implementation/check-repro-framework-verify-8-1792315168993-929491.log` (verify:core wall 714.8s, exit 0). `akrogon verify` green — receipt `implementation/check-cheap-1792315216438-1531908.log`, `verify leaf a6963eb2efab1e5cb2b470d659282460bd9a0692: green`.

### Repairs (each own commit, `Test-Change:` trailers)

| Commit | Repair | Merge red |
|---|---|---|
| `43084130f` | `validate-handoff-schema.test.ts` rows `network_root`→`network_id` | F2 (hooks:selftest 9 fails) |
| `0d6aab694` | `seeded-files.json` sha/bytes for the two edited config mirrors | F3 (unit-outcome spine) |
| `091289cdd` | Re-record `fixture-network/sites/*/{04-content,07-build}` under new config-hash seeds (live recipe: buildFixtureSites + reconcile + manifest rebuild + renderSiteDist + commitFavicon); 332 trailers | `route_page_missing` ×13 (satellite-fixture-network) |
| `1c61f2c93` | site-nav seed offset 175→101 (roots fit row caps); photo slug `mission-vision-and-values`→`approach-to-sustainability` | site-nav + photo tests (render-satellite) |
| `a3e340996` | Pilot-trials snapshot config to new drip_cadence shape + ledger config_hash; re-record plumbing baseline; page-records offset 0→3 + peer fixture + `need 36→44` | SATELLITE_CONFIG_INVALID (network-plan tests); PAGE_RECORD_POOL_TOO_SMALL (anatomy) |
| `f57fb88ff` | Pilot snapshot manifest sha refresh | satellite-trial snapshot-sha-mismatch |
| `0663605d5` | page-records offset 3→5 (joint fit incl. appended-page-records e2e); peer bytes re-recorded; `need 44→39` | PAGE_RECORD_GROUP_CAPACITY (appended-page-records) |
| `a6963eb2e` | fixture-network offset 0→76 (contact profiles all inside minimal/standard/detailed for frozen renderers 1.4.0–1.6.2); sites re-recorded; all 13 renderer-expectations re-recorded; photo slug → `licensed-bonded-and-insured`; tight-list `<li` regex scoped to real `<li>` (planned-test defect: prefix-matched `<link>`) | renderer-expectations CONTACT_PAIR_INVALID + all-version drift; tight-list regex fail |

### Known limitation

Fixture seeds are load-bearing across ~6 suites (`site-draws-preview`, `page-records-e2e`, `appended-page-records-e2e`, `satellite-fixture-network`, `render-satellite`, `renderer-expectations`). Any control-config byte change re-triggers the cascade; the offset lever and re-record recipe are now proven.

### Rebase continuation, 2026-10-18 (second refresh this pass)

Main advanced again before phase move: fetched origin, `2d181d46d` -> `00ea78f4c` (18 commits, purchase-capture). Clean rebase, all 18 leaf commits equivalent (`git range-diff`); head `a6963eb2e` -> `619f1623`. Upstream delta touches only `client-voice-spine/replay.ts` (additive `ecommerceRoot`/`ecommerceCaseDir` exports) and `capture-*.ts` scripts plus ecommerce fixture trees — zero file overlap with the leaf diff, no behavior change in the seed materialization path.

Reproducing command rerun on the resolved head: `check repro-framework-verify-9: 0 implementation/check-repro-framework-verify-9-1792316174492-1677857.log` — `bun run framework:verify` exit 0 (base `00ea78f4c`, head `619f1623`; prior green run was base `2d181d46d`, head `a6963eb2e`). Covers `hooks:selftest` (F2 handoff-schema rows, F3 seed-hash replays), `test:drip-cadence` = `run-fixture.ts` + `run-real-inputs.ts` (all six done-criteria including the wrong-ledger F1 case), `satellite-fixture-network`, `render-satellite`, `renderer-expectations`, `satellite-network-plan`, anatomy e2e, satellite-trial, network-paths, unit-outcome spine.

`akrogon verify` on committed head `619f1623`: green — receipt `implementation/check-cheap-1792316211423-2378107.log`, `verify leaf 619f162315ef506b03f953a24be5a243452a616b: green`.

Trailer-citation repairs (no file changes, prior pass gap): `5ca752605` cites 24 existing re-recorded/reseeded files; `8f3ea42a1` cites 120 re-record-added page/dist artifacts from `619f16231`. `akrogon phase cadence-inputs check.review --slot A`: `moved check.review` on head `8f3ea42a1`.
