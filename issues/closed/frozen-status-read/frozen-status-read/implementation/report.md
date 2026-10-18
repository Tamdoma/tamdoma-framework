# Report: frozen-status-read

Initial implement base `99543924c`, head `6ade8815c`. check.fix refresh 2026-10-18: rebased onto `214021e27` (new base), head `25481d523`. B's check.repair F1 commit lands as `70dd08510` (rebased); prior reviewed head `6ade8815c`, prior base `99543924c`, handed-off head `25481d523`.

## Changed files and reasons

- `cast-satellite-status-report/data/status-read.schema.json` (new, U1/D1) — read schema: six leaf constraints (`client.industry`, `geography.{city,region}`, `package.{size,tier}`, `cross_link_mode`) each `$ref`ing the writer schema's `$id` pointer; `additionalProperties: true` on containing objects; `_schema_version` unconstrained.
- `scripts/preflight.ts` (D2) — network-config validated against the read schema; fresh `Ajv2020` + `addFormats` + `addSchema(writer)` + `compile(read)` per stat-keyed cache entry; ledger validation unchanged. Halt keeps code `INVALID_NETWORK_CONFIG` with `ajv.errorsText` naming the field.
- `scripts/lib/paths.ts` — `SkillDataFile` gains `status-read.schema.json`.
- `scripts/lib/state-types.ts` — `Ledger.tear_down_state?: string`, `ResolvedPaths.networkRoot`, `NetworkState.teardown: string | null`.
- `scripts/gather-network-state.ts` (D3–D5) — `tear_down_state` → `NetworkState.teardown`; `resolveSiteRoot` (canonical → ledger `artifact_root` → `<networkRoot>/sites/<id>`); `nextAction` returns `Teardown <state>` for `stage_1_running | cooldown | stage_2_running | stage_2_failed | archived`, normal recommendations for `none`/absent/`aborted`.
- `data/network-state.schema.json` — `teardown` in `properties` + `required`; `_state_model_version` stays `1.0.0`.
- `scripts/render-network-header.ts` — `Teardown: <value>` line (`none` for null/`'none'`); `<p>` element, not `<dt>/<dd>`, because criterion-3 test asserts the literal `Teardown: cooldown` (worker deviation, accepted).
- Four wrappers `admin-satellite-{status,decommission,decommission-stage2,decommission-abort}/SKILL.md` (U2/D7) — status-refresh draft line gains `--mode direct`; the three decommission wrappers add refresh-failure guidance (own failure with its code, teardown outcome kept, no teardown repeat).
- `.claude/workspaces/seo/satellite-network/runbook.md` — frozen paragraph states status and shutdown run in direct mode.
- `test/shutdown-proof.ts` — `invalid-config.no-partial-write` corrected by A (worker mismatch): awaited `stat` before `.catch` threw ENOENT on a correctly absent temp, and atomic-write names temps `STATUS.html.tmp.<uuid>`; now scans `networkRoot` for `STATUS.html.tmp*` leftovers.

## Worker returns

- U1 commit `f714b4a9c` → cherry-picked `9c5d2a38c`; findings folded into this report (worker transcript `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-frozen-status-read-u1--/2026-10-18T01-02-32-516Z_01a14c88-2244-76f2-b66d-4b24576f33cf.jsonl`). Worker-reported checks: `check u1-fixtures: 0`, `check u1-shutdown-proof: 1` (only `status.invalid-config` red on the wrong `no-partial-write` expectation — corrected in `6ade8815c`), `check u1-frozen-admission: 1` (wrapper case, owned by U2), `check u1-tsc: 0`, `check u1-biome: 0`.
- U2 commit `a1b123370` → cherry-picked `2256c7d38` (transcript `...-u2--/2026-10-18T01-02-34-645Z_01a14c88-2a95-76f2-b66d-4b27d4840e79.jsonl`). Worker checks: `check frozen-status-admission: 0`, `check skills-scan: 0`.

## Commands and proof results

- `check status-fixtures: 0 implementation/check-status-fixtures-1792285547287-4018641.log` — run on `9c5d2a38c`; 51 PASS including `FROZEN_0_5_0_NETWORK`, `FROZEN_REMOVED_PERSONA_PARTIAL` (criterion 1), all seven `MISSING_*`/`NULL_*` negatives (criterion 2). Wall time seconds.
- `check frozen-admission: 0 implementation/check-frozen-admission-1792285550827-4019310.log` — run on `2256c7d38`; 4/4 pass (criterion 5): direct handoff allowed on retired-blueprint state with state.md bytes unchanged, blueprint-mode refused exit 2, `satellite-network` still fails resolution vs `satellite-network-v2`, all four wrappers name `--mode direct`. Seconds.
- `check shutdown-proof: 0 implementation/check-shutdown-proof-1792285561996-4025610.log` — run on `6ade8815c`; all steps pass including `status.invalid-config` (criteria 3, 4): `status.teardown-field` equal to recorded ledger value at `cooldown`, `stage_1_running`, `stage_2_failed`, `archived`, `aborted`, `none`; `status.shared-site-root` confirms status resolves the same `<networkRoot>/sites/<id>`; suppression checks green; `invalid-config.code` `INVALID_NETWORK_CONFIG` with ledger + STATUS bytes unchanged and no tmp leftovers. Wall time ~2 s (fixture teardown is dry-run fast).
- `verify cheap: 0 implementation/check-cheap-1792285598535-4031485.log` — `akrogon verify` green on `6ade8815c` (full `checks` suite on fresh checkout).

## Known limitations

- `resolveSiteRoot` falls back to the canonical root when no candidate exists, so a site with no resolvable artifacts yields partial-render entries rather than a halt (D5 as planned).
- Teardown suppression keys on the recorded string; an unrecorded `tear_down_state` value halts `NETWORK_STATE_MODEL_VERSION_DRIFT` (by design).
- A later writer-schema change to one of the six leaf constraints can reject old configs; the recorded-cohort acceptance stays outside this leaf (#194 remains open).

## check.fix (2026-10-18)

B handed one item: `FROZEN_0_5_0_NETWORK` searched whole-HTML, so a site-root swap stayed green. Repaired as `25481d523`: each business name + deploy id is asserted inside that site's own `<details>` card. Shown red against a deliberate site-1/site-3 swap in `resolveSiteRoot` — `check wrong-binding-break: 1 implementation/check-wrong-binding-break-1792285831705-44412.log` — then reverted and green: `check status-fixtures: 0 implementation/check-status-fixtures-1792285835454-45759.log`. Reruns on `25481d523`: `check frozen-admission: 0 implementation/check-frozen-admission-1792285840170-48433.log`, `check shutdown-proof: 0 implementation/check-shutdown-proof-1792285841483-48651.log`, `verify cheap: 0 implementation/check-cheap-1792285870893-50417.log`.

## Unverified criteria

None.
