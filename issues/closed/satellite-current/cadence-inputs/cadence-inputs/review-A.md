# Review A: cadence-inputs

Slot A, phase check.review. Blind review (peer review not read).

Base: `a050863d7`. Reviewed head: `c292c27c6` (final commit is a trailer-only Test-Change citation commit; the code head verify ran on is `8ce32d86d`).

## Diff coverage

Reviewed the full `a050863d7...HEAD` diff across all 79 changed files: engine (`run-drip-cadence.ts`), schema + 11 config fixtures/literals, 17 doc files, `regenerate-fixture.ts`, `run-fixture.ts`, `run-real-inputs.ts`, `fixture-inputs.ts`, `validate-schemas.ts`, `verify-canned-prompts.ts`, `test-satellite-network-paths.ts`, `run-satellite-update-replay.ts`, `package.json`, `.gitignore`, and the regenerated committed fixture tree.

## Verified against plan and design

- **D1**: `drip_cadence.banned_outbound_domains` inline `string[]`; `[]` valid; absent/non-array → `MISSING_INPUT` naming the key (`bannedOutboundDomains` at engine `~:545`).
- **D2**: `--network-id` required; `--network-root` gone; `networkConfigPath`/`networkLedgerPath`/`networkControlRoot`/`siteArtifactRoot` used throughout; `config.network_id` asserted `NETWORK_ID_MISMATCH` immediately after config read, before ledger read (engine `:790`); log → `<controlRoot>/drip-cadence.log.jsonl`; canned → sibling `canned-llm-output`.
- **D3**: `bannedDomains` from config only; `siblingDomains` from `ledger.sites[].domain.name`; pool `banned_domains`/`site_domains` unread; empty-list asserts deleted; pool `network_id` and evidence asserts kept.
- **D4**: pools via `resolveRepoPathField`; `.spec`-anchored values resolve under `specBaseDir()`/`TAMDOMA_TEST_SPEC_ROOT` — confirmed by the green scenarioDripDerivedRoot and fixture runs.
- **D5**: `CONFIG_HASH_MISMATCH` inside the `isCycleLedger` block, after `DRIP_APPLY_FROZEN_LEDGER` and `UPDATE_CYCLE_OPEN`, before pool reads; 0.3.0 dry-run path untouched (T7 still passes).
- **D6**: `assertPublishedPages` in the prepared loop for `full` sites: every snapshot `weave-manifest.json` slug must appear in live sitemap, live manifest, and `pages/<slug>.md` → `PUBLISHED_PAGE_MISSING` naming `site: slug`; absent snapshot or absent snapshot manifest treated as "nothing published" (defensible absence semantics).
- **D7**: schema drops the 4 stale keys, adds required `banned_outbound_domains`; `additionalProperties: false` retained; all listed fixtures/literals updated; replay-test `page_inventory_path_pattern` correctly left (top-level config property exercised by `liveNetworkConfig`, not schema, not `drip_cadence`).
- **D8**: `regenerate-fixture.ts` emits the canonical control-root layout; pools via `writeApprovedPools`; real `config_hash` written; committed fixture regenerated deterministically; `.gitignore` negation mirrors the unit-outcome precedent (required to commit the canonical `.spec` fixture).
- **D9**: `seedNetworkConfigAlias` deleted; preflight = pool existence + `banned_outbound_domains` array check; `cannedDir` verified identical resolution to the engine's.
- **D10**: runbook/README/SKILL.mds/quickref/subroutine docs verified against live behavior line-by-line; no stale `network_root`, `--network-root`, or copied-list claims remain (grepped).

## Evidence

- `akrogon verify` green on `8ce32d86d` — `implementation/check-cheap-1792278961728-1144103.log` (`verify leaf ... : green`).
- `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — all 6 criterion blocks green (`c1/c6`, `c2`, `c3`, `c4`, `c5`, `real-inputs: ok`), run by me on the final code head after wave-2 integration.
- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` → `drip fixture smoke: ok`.
- `bun .claude/hooks/tests/test-satellite-network-paths.ts` → `satellite network paths: ok`.
- `bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` → 26 pass. `bun test ./.claude/hooks/tests/satellite-config-gate.test.ts` → 6 pass. `verify-canned-prompts.ts` → `{"status":"pass"}`.
- Test repair `9f4e4ae5d` judged correct under the A correction exception: the producer validates schema + `config_hash` itself (`network-plan.ts:605-613`), so the config patch must precede it, and C3's config writes must refresh `config_hash`; no assertion weakened — the missing-key case still proves `MISSING_INPUT` naming the key.

## Fixes

None.

## Nits

- N1: `assertPublishedPages` runs only for *eligible* `full` sites (after the `shouldRun` gate). A live site whose drip isn't yet due isn't checked until it becomes due — a missing published page is then caught at the first due run anyway. Deferred: plan D6 says "prepared loop," which is the eligible set; criterion 4's scenario is proven on an eligible site. Promotion evidence would be a criterion requiring detection independent of due state, which none names.
- N2: `Config.drip_cadence.banned_outbound_domains` is typed optional while runtime asserts presence — consistent with the engine's runtime-boundary style (schema-required inputs carried as optional TS fields); cosmetic.

## Verdict

`nits` — no Fixes; implementation matches plan, design, and brief; all criteria proven green; checks green.
