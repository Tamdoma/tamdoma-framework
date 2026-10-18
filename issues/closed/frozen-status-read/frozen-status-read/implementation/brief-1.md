# Sub-brief U1 — status pipeline reads frozen 0.5.0 configs and tear_down_state

Worktree: /home/ivan/.akrogon/worktrees/framework/frozen-status-read-u1

## 1. Goal

Implement plan decisions D1–D5 in `cast-satellite-status-report`: a read schema that accepts frozen 0.5.0-era network-config documents, `tear_down_state` surfaced in gathered state and STATUS, lifecycle recommendations suppressed while teardown is in flight, and site-root resolution that tolerates the teardown layout. Criteria proven red at commit e35f0961d must go green.

## 2. Acceptance criteria

1. `run-fixtures.ts` cases `FROZEN_0_5_0_NETWORK` and `FROZEN_REMOVED_PERSONA_PARTIAL` pass: real `runPerNetwork` on the synthetic 0.5.0 config (fixture already at `test/fixtures/frozen-0-5-0.network-config.json`), no `partial render`, config bytes sha-identical after the run.
2. `run-fixtures.ts` cases `MISSING_CLIENT_INDUSTRY`, `MISSING_GEOGRAPHY_CITY`, `MISSING_GEOGRAPHY_REGION`, `MISSING_PACKAGE_SIZE`, `MISSING_PACKAGE_TIER`, `MISSING_CROSS_LINK_MODE`, `NULL_PACKAGE_TIER` pass: `INVALID_NETWORK_CONFIG` with the dropped field's path in the message.
3. `shutdown-proof.ts` `status.teardown-field` checks pass at `cooldown`, `stage_2_failed`, `stage_1_running`, `archived`, `aborted`, and `none`; `status.<id>.shared-site-root` checks pass (status resolves the same `<networkRoot>/sites/<id>` teardown layout); `status.suppresses.*` pass while teardown is in flight, `status.teardown-recommendation` shows `Teardown <recorded state>`; `status.no-teardown-value` passes pre-stage-1 (`Teardown: none` shown).
4. `status.invalid-config` step passes: `INVALID_NETWORK_CONFIG` thrown, ledger and prior STATUS.html bytes unchanged, no `.tmp` left.
5. `data/network-state.schema.json` gains top-level `teardown` (`type: ["string","null"]`, added to `required`); `_state_model_version` stays `"1.0.0"`. `RULES_VERSION_DRIFT`/`STATE_MODEL_VERSION_DRIFT`/`UNKNOWN_NETWORK_STATE_REJECTED`/`UNKNOWN_SITE_STATE_REJECTED` must still pass.
6. Writer schema is never widened, and `_schema_version` remains unenforced by the read schema — the frozen fixture's `0.5.0` value and `3a60ccc27^`-era extra top-level keys must not halt.

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/{preflight,gather-network-state,run-per-network}.ts`, `scripts/lib/{state-types,paths,halt-codes}.ts`, `scripts/render-network-header.ts`, `scripts/render-maintenance-block.ts`, `data/network-state.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (leaves: `client.industry`, `geography.{city,region}`, `package.{size,tier}`, `cross_link_mode`), `schemas/ledger.schema.json` (`tear_down_state` enum), `lib/network-paths.ts`
- `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` (assertStatus at ~line 380, invalidConfigRefreshCase at ~458) and its fixtures
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

All paths under `.claude/skills/cast-satellite-status-report/`:

- **New** `data/status-read.schema.json` (D1): `{"$schema": "https://json-schema.org/draft/2020-12/schema", "$id": ".../status-read.schema.json", "type":"object", "additionalProperties": true, "required": ["client","geography","package","cross_link_mode"], "properties": { "client": {"type":"object","required":["industry"],"properties":{"industry":{"$ref":"<writer $id>#/properties/client/properties/industry"},"additionalProperties":true}}, ...` — each leaf `$ref`s the writer schema's absolute `$id` with a JSON pointer to its leaf constraint; `cross_link_mode` itself `$ref`s `#/properties/cross_link_mode`. `additionalProperties: true` on every containing object so frozen-era keys pass.
- `scripts/preflight.ts` (D2): validate `network-config.json` against the read schema instead of `foundationSchemaPaths().networkConfig`; ledger validation unchanged. New `Ajv2020` instance per compile, `addFormats`, `addSchema(writerSchema)` then `compile(readSchema)`; cache keyed on both files' stat pairs next to the existing `schemaValidators` cache (same pattern, separate map or composite key). Failure: `StatusHalt(INVALID_NETWORK_CONFIG, "<path>:<ajv.errorsText>")`.
- `scripts/lib/state-types.ts` + `data/network-state.schema.json` (D3): `Ledger` gains `tear_down_state?: string`; `NetworkState` gains `teardown: string | null`; schema gains it in `properties` + `required`.
- `scripts/gather-network-state.ts` (D3, D5): read `ledger.tear_down_state ?? null` into `NetworkState.teardown`; add `resolveSiteRoot` — first existing dir among canonical `siteArtifactRoot(ledger.network_id, site.site_id)`, `resolveRepoPathField(site.artifact_root)` when present, `join(networkRoot, 'sites', site.site_id)`; fallback canonical root. `resolvePaths`/`ResolvedPaths` gains `networkRoot` in `lib/paths.ts` if not already returned (check — it likely already resolves it; reuse what exists).
- `scripts/render-network-header.ts` (D3): `<dt>Teardown</dt><dd>` showing `none` for `null`/`'none'`, else recorded value — keep it in whatever definition-list/table the header uses; match existing style.
- Recommendation source (`state-types.ts` `nextAction` or wherever recommendations flow — find it; D4): when `teardown` is one of `stage_1_running | cooldown | stage_2_running | stage_2_failed | archived`, `nextAction` returns `Teardown <recorded state>`; `none`/absent/`aborted` keep normal recommendations. `LIFECYCLE_RECOMMENDATIONS` in the test names the strings that must not appear: check the test file for the exact list.

Owned paths: only files listed above. Shared test resource: none. Must land first: nothing (wave 1).

## 5. Do-not, reasons and exceptions

- Do not touch writer schema `satellite-network-config.schema.json` or any teardown code — status is a reader; the leaf forbids writer edits.
- Do not write or edit any test file — a red or wrong planned test is a mismatch returned to A.
- Do not gate `teardown` on an enum — unrecorded values must halt `NETWORK_STATE_MODEL_VERSION_DRIFT`, not be swallowed; exception: none.
- Do not add `site_type`-style config reads beyond the six named fields — that is the regression #194 fixes.
- Do not weaken the ledger or other validations; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `data/status-read.schema.json` — write it, then run a quick `bun -e` sanity compile against the writer schema (D1/D2 shape). Criterion 1.
2. `preflight.ts` — swap config validation to read schema per D2. Run `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` → expect `FROZEN_0_5_0_NETWORK` + negatives green. Criteria 1, 2.
3. `state-types.ts`, `network-state.schema.json`, `gather-network-state.ts` — teardown field + `resolveSiteRoot`. Criteria 3, 4.
4. `render-network-header.ts` + recommendation suppression. Criterion 3.
5. Full targeted runs in section 7.

Advisory size: ~6 files, ~30 turns.

## 7. Commands

- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — the whole status fixture suite (your changes must not break existing cases: `STATE_MODEL_VERSION_DRIFT`, `UNKNOWN_NETWORK_STATE_REJECTED`, `HEALTHY_10_SITE`, `MALFORMED_NETWORK_CONFIG` still expects a JSON parse/type halt, `NO_DS_RENDER` etc.)
- `bun .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` — extended proof; expect all `status.*` checks green. This runs real stage-1/stage-2 teardown; takes minutes.
- `bun test ./.claude/hooks/tests/frozen-status-admission.test.ts` — must stay green except the wrapper `--mode direct` case which belongs to a parallel unit; treat that one case's failure as expected.

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All section-2 criteria green with `check <label>: <exit>` citations; commit as one commit `feat(status): read frozen configs and surface teardown state` (or similar) on the worktree's detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
